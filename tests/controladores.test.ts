import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import schema from '../assets/controladores/controlador.schema.json';
import { acharCircuito } from '../src/core/diagramas/catalogo';
import { CONTROLADORES, acharControlador, marcas, modelosDaMarca, validarControlador, vistaDaLigacao } from '../src/core/controladores/catalogo';
import { buscarEm, buscarModelos, buscarParametros, chaveCodigo } from '../src/core/controladores/busca';
import { CATEGORIAS, type Controlador } from '../src/core/controladores/tipos';

const PASTA = join(__dirname, '../assets/controladores');
const arquivos = readdirSync(PASTA, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(PASTA, d.name)).filter((f) => f.endsWith('.json')).map((f) => join(d.name, f)));
const ler = (f: string) => JSON.parse(readFileSync(join(PASTA, f), 'utf8')) as Controlador;

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validar = ajv.compile(schema);
const clone = (c: Controlador) => JSON.parse(JSON.stringify(c)) as Controlador;
const tc900 = () => clone(acharControlador('fullgauge_tc900e_power')!);

describe('schema dos controladores', () => {
  it('cada arquivo de modelo passa no schema e nas checagens extras', () => {
    expect(arquivos.length).toBeGreaterThanOrEqual(3);
    for (const f of arquivos) {
      const c = ler(f);
      expect(validar(c), `${f}: ${ajv.errorsText(validar.errors)}`).toBe(true);
      expect(validarControlador(c), f).toEqual([]);
    }
  });

  it('todos os arquivos entram no catálogo do app, sem id repetido', () => {
    expect(CONTROLADORES).toHaveLength(arquivos.length);
    expect(new Set(CONTROLADORES.map((c) => c.id)).size).toBe(CONTROLADORES.length);
  });

  it('os modelos base estão presentes', () => {
    for (const id of ['fullgauge_tc900e_power', 'fullgauge_mt512e_2hp', 'coel_tlz11']) expect(acharControlador(id), id).toBeDefined();
  });

  it('todo modelo tem setpoint, diferencial e aviso de contatora', () => {
    for (const c of CONTROLADORES) {
      expect(c.parametros.some((p) => p.codigo === 'SP' || /set ?point/i.test(p.nome)), c.id).toBe(true);
      expect(buscarParametros(c, 'diferencial').length, c.id).toBeGreaterThan(0);
      expect(c.ligacao.avisos.some((a) => /contatora/i.test(a)), c.id).toBe(true);
    }
  });

  it('modelo não conferido tem que dizer de onde vieram os valores', () => {
    for (const c of CONTROLADORES) if (c.conferencia.status === 'a_conferir') expect(c.conferencia.fonte.length).toBeGreaterThan(20);
  });

  it('schema recusa campo desconhecido, categoria inválida e conferido sem versão do manual', () => {
    const a = tc900() as unknown as Record<string, unknown>; a.extra = 1;
    expect(validar(a)).toBe(false);
    const b = tc900(); (b.parametros[0] as { categoria: string }).categoria = 'inexistente';
    expect(validar(b)).toBe(false);
    const c = tc900(); c.conferencia = { status: 'conferido', fonte: 'manual' };
    expect(validar(c)).toBe(false);
    const d = tc900(); d.ligacao.reles[0].correnteMax_A = 0;
    expect(validar(d)).toBe(false);
  });
});

describe('checagens que o schema não faz', () => {
  it('padrão fora da faixa e mínimo maior que máximo', () => {
    const c = tc900(); c.parametros[2].padrao = 999;
    expect(validarControlador(c).join()).toMatch(/fora da faixa/);
    const d = tc900(); d.parametros[2].min = 50;
    expect(validarControlador(d).join()).toMatch(/mínimo maior/);
  });

  it('código e borne repetidos', () => {
    const c = tc900(); c.parametros.push({ ...c.parametros[1], codigo: 'f01' });
    expect(validarControlador(c).join()).toMatch(/código repetido/);
    const d = tc900(); d.ligacao.bornes[1].numero = d.ligacao.bornes[0].numero;
    expect(validarControlador(d).join()).toMatch(/borne repetido/);
  });

  it('padrão precisa ser uma das opções', () => {
    const c = tc900(); const p = c.parametros.find((x) => x.opcoes)!; p.opcoes = p.opcoes!.filter((o) => o.valor !== p.padrao);
    p.opcoes.push({ valor: p.padrao === 0 ? 1 : 0, rotulo: 'outra' });
    expect(validarControlador(c).join()).toMatch(/padrão não está entre as opções/);
  });

  it('ligação sem esquema no manual não pode trazer bornes inventados', () => {
    const c = tc900(); c.ligacao.semEsquema = true;
    expect(validarControlador(c).join()).toMatch(/sem esquema não pode trazer bornes/);
    const d = tc900(); d.ligacao.semEsquema = true; d.ligacao.bornes = []; d.ligacao.reles = d.ligacao.reles.map((r) => ({ ...r, bornes: [] }));
    expect(validarControlador(d)).toEqual([]);
  });

  it('relé precisa apontar para bornes que existem', () => {
    const c = tc900(); c.ligacao.reles[0].bornes = [6, 30];
    expect(validarControlador(c).join()).toMatch(/borne 30, que não existe/);
    const d = tc900(); d.ligacao.reles = d.ligacao.reles.filter((r) => r.funcao !== 'rele_degelo');
    expect(validarControlador(d).join()).toMatch(/sem relé descrito/);
  });
});

describe('navegação por marca e modelo', () => {
  it('marcas em ordem e modelos de cada marca', () => {
    expect(marcas()).toEqual(['Coel', 'Full Gauge']);
    const fg = modelosDaMarca('Full Gauge').map((c) => c.modelo);
    expect(fg).toEqual([...fg].sort((a, b) => a.localeCompare(b, 'pt-BR')));
    expect(fg).toEqual(expect.arrayContaining(['MT-512E 2HP', 'MT-512E Faston', 'MT-512E Log', 'MT-512G', 'TC-900E 2HP', 'TC-900EL Power', 'TC-900E Power', 'MT-516E', 'TC-900E Log', 'PCT-410E Plus', 'RCK-862 Plus', 'VX-1025E Plus', 'D-Core']));
  });

  it('variantes com manual próprio: ids separados, mesma tabela só onde o manual confirma', () => {
    const power = acharControlador('fullgauge_tc900e_power')!;
    const codigos = (id: string) => acharControlador(id)!.parametros.map((p) => p.codigo);
    // TC-900E 2HP e TC-900EL Power: tabelas lidas nos manuais deles e iguais à do Power Ver.07.
    expect(codigos('fullgauge_tc900e_2hp')).toEqual(codigos('fullgauge_tc900e_power'));
    expect(codigos('fullgauge_tc900el_power')).toEqual(codigos('fullgauge_tc900e_power'));
    expect(power.parametros).toHaveLength(58);
    expect(acharControlador('fullgauge_tc900e_2hp')!.ligacao.reles[0].potenciaMax).toMatch(/2 HP/);
    expect(acharControlador('fullgauge_tc900el_power')!.alimentacao).toMatch(/12 ou 24 V/);
    // MT-512E Faston: mesma tabela do 2HP (Ver.13), bornes próprios (alimentação 7-8/7-9, saída 13-14).
    expect(codigos('fullgauge_mt512e_faston')).toEqual(codigos('fullgauge_mt512e_2hp'));
    const faston = acharControlador('fullgauge_mt512e_faston')!;
    expect(faston.ligacao.reles[0].bornes.sort()).toEqual([13, 14]);
    // MT-512E Log Ver.10: F01 setpoint, F02 offset, F05 histerese.
    const log = acharControlador('fullgauge_mt512e_log')!;
    const f = (cod: string) => log.parametros.find((p) => p.codigo === cod)!;
    expect(f('F01').papel).toBe('setpoint');
    expect(f('F02').categoria).toBe('calibracao');
    expect(f('F05').papel).toBe('diferencial');
    expect(log.parametros).toHaveLength(30);
    // MT-512G: tabela própria do manual Ver.02, sem copiar a do MT-512E.
    expect(codigos('fullgauge_mt512g')).toEqual(expect.arrayContaining(['Cd', 'F1', 'r1', 't6']));
    for (const id of ['fullgauge_tc900e_2hp', 'fullgauge_tc900el_power', 'fullgauge_mt512e_log', 'fullgauge_mt512e_faston', 'fullgauge_mt512g']) {
      expect(acharControlador(id)!.conferencia.status, id).toBe('conferido');
    }
  });
  it('todas as categorias usadas existem', () => {
    const ids = CATEGORIAS.map((c) => c.id);
    for (const c of CONTROLADORES) for (const p of c.parametros) expect(ids).toContain(p.categoria);
  });
});

describe('busca de parâmetros', () => {
  const tc = acharControlador('fullgauge_tc900e_power')!;
  const tlz = acharControlador('coel_tlz11')!;

  it('código com e sem zero, com e sem ponto, maiúscula ou minúscula', () => {
    expect(chaveCodigo('F01')).toBe(chaveCodigo('f1'));
    expect(buscarParametros(tc, 'F01')[0].codigo).toBe('F01');
    expect(buscarParametros(tc, 'f2')[0].codigo).toBe('F02');
    expect(buscarParametros(tlz, 'rd')[0].codigo).toBe('r.d');
    expect(buscarParametros(tlz, 'R.D')[0].codigo).toBe('r.d');
    expect(buscarParametros(tc, 'f26')[0].codigo).toBe('F26');
  });

  it('F1 não traz F10 a F19', () => {
    expect(buscarParametros(tc, 'F1').map((p) => p.codigo)).toEqual(['F01']);
  });

  it('palavra na descrição, sem acento, todas as palavras', () => {
    const degelo = buscarParametros(tc, 'degelo');
    expect(degelo.length).toBeGreaterThan(3);
    expect(degelo.every((p) => /degelo/i.test(`${p.nome} ${p.descricao} ${p.categoria} ${(p.opcoes ?? []).map((o) => o.rotulo).join(' ')}`))).toBe(true);
    expect(buscarParametros(tc, 'calibracao').length).toBeGreaterThan(0);
    expect(buscarParametros(tc, 'retardo').map((p) => p.codigo)).toContain('F06');
    expect(buscarParametros(tc, 'sensor evaporador').map((p) => p.codigo)).toContain('F13');
    expect(buscarParametros(tc, 'xyzxyz')).toEqual([]);
  });

  it('vazia devolve todos; busca no catálogo inteiro diz o modelo', () => {
    expect(buscarParametros(tc, '  ')).toHaveLength(tc.parametros.length);
    const a = buscarEm(CONTROLADORES, 'diferencial');
    expect(new Set(a.map((x) => x.controlador.id)).size).toBe(CONTROLADORES.length);
    expect(buscarEm(CONTROLADORES, 'F02').every((x) => x.porCodigo)).toBe(true);
  });
});

describe('busca de modelos na lista', () => {
  const ids = (t: string) => buscarModelos(CONTROLADORES, t).map((c) => c.id);
  it('texto vazio devolve todos', () => expect(ids('  ')).toHaveLength(CONTROLADORES.length));
  it('acha por fabricante, sem maiúsculas', () => {
    expect(ids('FULL gauge')).toHaveLength(modelosDaMarca('Full Gauge').length);
    expect(ids('coel')).toEqual(['coel_e34b_wifi', 'coel_tlz11']);
  });
  it('acha por modelo ou parte, ignorando hífen e espaço', () => {
    expect(ids('tc900e')).toContain('fullgauge_tc900e_power');
    expect(ids('TC-900 E')).toContain('fullgauge_tc900e_log');
    expect(ids('mt 512')).toContain('fullgauge_mt512e_2hp');
  });
  it('acha pelo código de identificação', () => expect(ids('fullgauge_tc900e_power')).toEqual(['fullgauge_tc900e_power']));
  it('várias palavras: todas precisam aparecer', () => {
    expect(ids('full 900')).toContain('fullgauge_tc900e_power');
    expect(ids('coel 900')).toEqual([]);
  });
});

const FULL_GAUGE_17 = [
  'fullgauge_vx1025e_plus', 'fullgauge_microsol2e_plus', 'fullgauge_mt512e_2hp', 'fullgauge_mt512e_faston', 'fullgauge_mt512e_log',
  'fullgauge_mt512g', 'fullgauge_mt516e', 'fullgauge_mt530e_super', 'fullgauge_mt543e_plus', 'fullgauge_pct410e_plus',
  'fullgauge_rck862_plus', 'fullgauge_rt607e_plus', 'fullgauge_tc900e_2hp', 'fullgauge_tc900e_log', 'fullgauge_tc900e_power',
  'fullgauge_tc900el_power', 'fullgauge_tic17rgti',
];

describe('as 17 controladoras Full Gauge do pacote do Júlio', () => {
  const BORNES = join(PASTA, 'full-gauge/bornes');
  const FOTOS = join(__dirname, '../assets/catalogo-fotos');
  const desenhosNoDisco = readdirSync(BORNES);
  const fotos = readdirSync(FOTOS);

  it('cada uma tem foto, revisão do manual e desenho fixo da ligação com página', () => {
    for (const id of FULL_GAUGE_17) {
      const c = acharControlador(id)!;
      expect(c, id).toBeDefined();
      expect(c.conferencia.status, id).toBe('conferido');
      expect(c.conferencia.versaoManual, id).toMatch(/Ver\.\d+/);
      expect(fotos, id).toContain(`${id}.webp`);
      const ds = c.ligacao.desenhos ?? [];
      expect(ds.length, id).toBeGreaterThan(0);
      for (const d of ds) {
        expect(desenhosNoDisco, `${id}: ${d.arquivo}`).toContain(d.arquivo);
        expect(d.pagina, id).toBeGreaterThanOrEqual(1);
      }
    }
    // Nenhum desenho solto na pasta sem ficha que o use.
    const usados = new Set(CONTROLADORES.flatMap((c) => (c.ligacao.desenhos ?? []).map((d) => d.arquivo)));
    for (const a of desenhosNoDisco) expect(usados.has(a), a).toBe(true);
  });

  it('a aba Diagrama elétrico mostra o diagrama gráfico onde há circuito e o desenho do manual nas demais Full Gauge', () => {
    for (const id of FULL_GAUGE_17) {
      const comCircuito = !!acharCircuito(id);
      expect(vistaDaLigacao(acharControlador(id)!, comCircuito), id).toBe(comCircuito ? 'interativo' : 'desenho_fixo');
    }
    expect(['fullgauge_mt512e_2hp', 'fullgauge_tc900e_power', 'fullgauge_tc900e_2hp', 'fullgauge_tc900e_log', 'fullgauge_mt512e_faston', 'fullgauge_mt512e_log', 'fullgauge_mt516e'].every((id) => !!acharCircuito(id))).toBe(true);
    // Os outros modelos seguem como estavam: COEL E34B com o diagrama interativo.
    expect(vistaDaLigacao(acharControlador('coel_e34b_wifi')!, true)).toBe('interativo');
    expect(vistaDaLigacao(acharControlador('fullgauge_dcore_eco')!, false)).not.toBe('desenho_fixo');
  });

  it('sem padrão de fábrica no manual, a ficha diz isso e não usa o mínimo no lugar', () => {
    const semPadrao = (id: string, cod: string) => acharControlador(id)!.parametros.find((p) => p.codigo === cod)!;
    for (const [id, cod] of [['fullgauge_tic17rgti', 'SP'], ['fullgauge_mt516e', 'SP1'], ['fullgauge_mt516e', 'SP2'], ['fullgauge_mt530e_super', 'SP1'],
      ['fullgauge_mt543e_plus', 'SP1'], ['fullgauge_rt607e_plus', 'SP'], ['fullgauge_mt512e_2hp', 'F01']] as const) {
      const p = semPadrao(id, cod);
      expect(p, `${id} ${cod}`).toBeDefined();
      expect(p.padrao, `${id} ${cod}`).toBeUndefined();
      expect(p.padraoManual, `${id} ${cod}`).toBe('Não informado pelo fabricante');
    }
    const d = tc900(); delete d.parametros[0].padrao; delete d.parametros[0].padraoManual;
    expect(validarControlador(d).join()).toMatch(/sem padrão e sem padraoManual/);
  });

  it('PCT-410E Plus Ver.05: curva de gás com os códigos G01 a G21 do visor', () => {
    const pct = acharControlador('fullgauge_pct410e_plus')!;
    const g = pct.parametros.filter((p) => /^G\d\d$/.test(p.codigo)).map((p) => p.codigo);
    expect(g).toHaveLength(21);
    expect(pct.parametros.some((p) => /^P\d\d$/.test(p.codigo))).toBe(false);
    expect(pct.parametros.find((p) => p.codigo === 'F08')!.padrao).toBe(10);
  });

  it('RCK-862 Plus: ficha parcial dita na conferência, com o que ficou de fora', () => {
    const r = acharControlador('fullgauge_rck862_plus')!;
    expect(r.conferencia.observacao).toMatch(/FICHA PARCIAL/);
    expect(r.conferencia.observacao).toMatch(/FORA DA FICHA/);
    expect(r.ligacao.bornes).toHaveLength(48);
    expect(r.parametros.filter((p) => p.codigo.startsWith('1.1.'))).toHaveLength(28);
  });

  it('TIC-17RGTi: bloqueio de fábrica no 8, passa para o 9 em 115 Vac', () => {
    const t = acharControlador('fullgauge_tic17rgti')!;
    const b = (n: number) => t.ligacao.bornes.find((x) => x.numero === n)!.detalhe ?? '';
    expect(b(8)).toMatch(/bloqueio \(H\) vem no 8/);
    expect(b(9)).toMatch(/mantenha o bloqueio \(H\) no 8/);
  });
});
