import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020';
import schema from '../src/data/compressores.schema.json';
import dados from '../src/data/compressores.json';
import {
  CATALOGO_COMPRESSORES, ERROS_CATALOGO_COMPRESSORES, FABRICANTES, buscarCompressores, distanciaNoTrecho, fichaTecnica,
  fluidosDoCatalogo, lerCatalogo, normalizarCodigo, textoEletrica, wParaBtuH, type Compressor,
} from '../src/core/compressores';

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validar = ajv.compile(schema);
const clone = () => JSON.parse(JSON.stringify(dados));
const modelos = (l: Compressor[]) => l.map((c) => c.modelo);

describe('catálogo de compressores (JSON)', () => {
  it('segue o schema', () => {
    const ok = validar(dados);
    expect(validar.errors ?? []).toEqual([]);
    expect(ok).toBe(true);
  });

  it('é lido inteiro, sem itens recusados', () => {
    expect(ERROS_CATALOGO_COMPRESSORES).toEqual([]);
    expect(CATALOGO_COMPRESSORES.compressores.length).toBe(dados.compressores.length);
    expect(CATALOGO_COMPRESSORES.versao).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('cobre as cinco marcas, as três faixas e os fluidos mais comuns no Brasil', () => {
    const l = CATALOGO_COMPRESSORES.compressores;
    for (const f of FABRICANTES) expect(l.some((c) => c.fabricante === f)).toBe(true);
    for (const a of ['LBP', 'MBP', 'HBP']) expect(l.some((c) => c.aplicacao.includes(a as never))).toBe(true);
    expect(fluidosDoCatalogo()).toEqual(expect.arrayContaining(['R-134a', 'R-404A', 'R-290', 'R-600a', 'R-22', 'R-410A']));
  });

  it('tem os modelos citados como exemplo', () => {
    for (const m of ['EM2U60HLP', 'FFI12HBX', 'NJ9232GK', 'ZB21KQE']) expect(buscarCompressores(m).length).toBeGreaterThan(0);
  });

  it('a partida pelo drive é a única sem LRA', () => {
    for (const c of CATALOGO_COMPRESSORES.compressores) expect(c.lra_A === null).toBe(c.partida === 'Inverter');
  });

  it('o schema recusa fabricante, aplicação e óleo fora da lista', () => {
    const a = clone(); a.compressores[0].fabricante = 'genérico'; expect(validar(a)).toBe(false);
    const b = clone(); b.compressores[0].aplicacao = ['XBP']; expect(validar(b)).toBe(false);
    const c = clone(); c.compressores[0].oleo = 'Sintético'; expect(validar(c)).toBe(false);
    const d = clone(); delete d.compressores[0].rla_A; expect(validar(d)).toBe(false);
  });
});

describe('leitura do catálogo (lerCatalogo)', () => {
  it('deixa de fora só o item com problema e diz por quê', () => {
    const a = clone();
    a.compressores[1].rla_A = 'dois';
    a.compressores[2].partida = 'Mágica';
    const { catalogo, erros } = lerCatalogo(a);
    expect(catalogo.compressores.length).toBe(dados.compressores.length - 2);
    expect(erros).toHaveLength(2);
    expect(erros[0]).toContain(dados.compressores[1].modelo);
    expect(erros[0]).toContain('RLA');
    expect(erros[1]).toContain('partida desconhecida');
  });

  it('recusa id e modelo repetidos (modelo comparado sem espaço e hífen)', () => {
    const a = clone();
    a.compressores.push({ ...a.compressores[0] });
    a.compressores.push({ ...a.compressores[0], id: 'outro_id', modelo: 'em2u-60 hlp' });
    const { catalogo, erros } = lerCatalogo(a);
    expect(catalogo.compressores.length).toBe(dados.compressores.length);
    expect(erros[0]).toContain('id repetido');
    expect(erros[1]).toContain('modelo repetido');
  });

  it('recusa LRA menor que a RLA', () => {
    const a = clone();
    a.compressores[0].lra_A = 0.5;
    expect(lerCatalogo(a).erros[0]).toContain('LRA tem de ser maior');
  });

  it('não quebra com JSON vazio ou estranho', () => {
    for (const x of [null, 42, 'texto', [], {}, { compressores: 'nada' }]) {
      const r = lerCatalogo(x);
      expect(r.catalogo.compressores).toEqual([]);
      expect(r.erros.length).toBe(1);
    }
  });

  it('aceita item novo com campos opcionais (apelidos e obs)', () => {
    const a = clone();
    a.compressores.push({ ...a.compressores[0], id: 'teste_novo', modelo: 'XYZ123', apelidos: ['XYZ'], obs: 'teste' });
    const r = lerCatalogo(a);
    expect(r.erros).toEqual([]);
    expect(r.catalogo.compressores.at(-1)?.modelo).toBe('XYZ123');
  });
});

describe('busca de compressores', () => {
  it('normaliza ignorando maiúsculas, espaço, hífen e ponto', () => {
    expect(normalizarCodigo(' em2u 60-hlp ')).toBe('EM2U60HLP');
    expect(normalizarCodigo('FR8.5G')).toBe('FR85G');
  });

  it('acha pelo código completo, digitado de qualquer jeito', () => {
    for (const t of ['EM2U60HLP', 'em2u60hlp', 'EM2U 60HLP', 'em-2u-60-hlp']) {
      expect(buscarCompressores(t)[0].modelo).toBe('EM2U60HLP');
    }
  });

  it('código exato vem antes do que só começa com o texto', () => {
    const r = buscarCompressores('FFI12HBX');
    expect(modelos(r).slice(0, 2)).toEqual(['FFI12HBX', 'FFI12HBX1']);
  });

  it('acha por parte do código, do começo ou do meio', () => {
    expect(modelos(buscarCompressores('NJ92'))).toContain('NJ9232GK');
    expect(modelos(buscarCompressores('9232'))).toContain('NJ9232GK');
    expect(buscarCompressores('ZB21')[0].modelo).toBe('ZB21KQE-TFD');
  });

  it('acha pelo apelido sem o sufixo de tensão', () => {
    expect(buscarCompressores('ZB21KQE')[0].modelo).toBe('ZB21KQE-TFD');
    expect(buscarCompressores('mtz28')[0].modelo).toBe('MTZ28JE4AVE');
  });

  it('tolera um erro de digitação', () => {
    expect(buscarCompressores('NJ9223GK')[0].modelo).toBe('NJ9232GK'); // dois números trocados de lugar
    expect(buscarCompressores('EM2U6OHLP')[0].modelo).toBe('EM2U60HLP'); // letra O no lugar do zero
    expect(buscarCompressores('FFI2HBX').map((c) => c.modelo)).toContain('FFI12HBX'); // número faltando
  });

  it('acha com letras pulando trechos do código', () => {
    expect(modelos(buscarCompressores('NJGK'))).toContain('NJ9232GK');
  });

  it('o nome do fabricante também serve de busca', () => {
    const r = buscarCompressores('tecumseh');
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((c) => c.fabricante === 'tecumseh')).toBe(true);
  });

  it('texto vazio devolve todos, por fabricante', () => {
    const r = buscarCompressores('');
    expect(r.length).toBe(CATALOGO_COMPRESSORES.compressores.length);
    expect(r[0].fabricante).toBe('embraco');
    expect(r.at(-1)?.fabricante).toBe('copeland');
  });

  it('sem resultado para texto que não existe', () => {
    expect(buscarCompressores('QQQQQQ')).toEqual([]);
  });

  it('filtra por fabricante, fluido e aplicação, juntos ou separados', () => {
    expect(buscarCompressores('', { fabricante: 'danfoss' }).every((c) => c.fabricante === 'danfoss')).toBe(true);
    expect(buscarCompressores('', { fluido: 'R-290' }).every((c) => c.fluido === 'R-290')).toBe(true);
    expect(buscarCompressores('', { aplicacao: 'HBP' }).every((c) => c.aplicacao.includes('HBP'))).toBe(true);
    const r = buscarCompressores('', { fabricante: 'copeland', fluido: 'R-404A', aplicacao: 'LBP' });
    expect(modelos(r)).toEqual(['ZF09K4E-TFD']);
    expect(buscarCompressores('NJ9232GK', { fluido: 'R-134a' })).toEqual([]);
  });

  it('distância dentro de um trecho do código', () => {
    expect(distanciaNoTrecho('9232', 'NJ9232GK')).toBe(0);
    expect(distanciaNoTrecho('9233', 'NJ9232GK')).toBe(1);
    expect(distanciaNoTrecho('XXXX', 'AB')).toBe(4);
  });
});

describe('ficha técnica para copiar', () => {
  const c = buscarCompressores('NJ9232GK')[0];

  it('traz todos os dados da etiqueta', () => {
    const t = fichaTecnica(c);
    expect(t).toContain('Embraco NJ9232GK');
    expect(t).toContain('Fluido: R-404A');
    expect(t).toContain('Aplicação: LBP');
    expect(t).toContain('220 V 60 Hz');
    expect(t).toContain('2 HP');
    expect(t).toContain(`${wParaBtuH(c.capacidade_W).toLocaleString('pt-BR')} BTU/h`);
    expect(t).toContain('RLA: 11,5 A');
    expect(t).toContain('LRA: 58 A');
    expect(t).toContain('CSR');
    expect(t).toContain('Óleo: POE');
  });

  it('avisa quando o valor ainda não foi conferido e explica a falta de LRA no inverter', () => {
    expect(fichaTecnica(c)).toContain('confirme na etiqueta');
    const inv = buscarCompressores('VEMC9C')[0];
    expect(fichaTecnica(inv)).toContain('LRA: não se aplica');
    expect(fichaTecnica({ ...c, conferido: true })).not.toContain('confirme na etiqueta');
  });

  it('escreve trifásico como 3F e converte W para BTU/h', () => {
    expect(textoEletrica({ tensao_V: 380, fases: 3, frequencia_Hz: 60 })).toBe('380 V 3F 60 Hz');
    expect(textoEletrica({ tensao_V: 115, fases: 1, frequencia_Hz: 60 })).toBe('115 V 60 Hz');
    expect(wParaBtuH(1000)).toBe(3412);
  });
});
