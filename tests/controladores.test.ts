import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import schema from '../assets/controladores/controlador.schema.json';
import { CONTROLADORES, acharControlador, marcas, modelosDaMarca, validarControlador } from '../src/core/controladores/catalogo';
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

  it('variantes sem manual próprio: mesmas funções do modelo-base, marcadas a conferir', () => {
    const familias: [string, string[]][] = [
      ['fullgauge_tc900e_power', ['fullgauge_tc900e_2hp', 'fullgauge_tc900el_power']],
      ['fullgauge_mt512e_2hp', ['fullgauge_mt512e_log', 'fullgauge_mt512e_faston', 'fullgauge_mt512g']],
    ];
    for (const [base, variantes] of familias) {
      const b = acharControlador(base)!;
      for (const id of variantes) {
        const v = acharControlador(id)!;
        expect(v, id).toBeDefined();
        // A ficha-base foi refeita do manual oficial; a variante sem manual guarda a tabela antiga e avisa.
        expect(v.conferencia.observacao, id).toMatch(/NÃO foi conferida/);
        expect(v.parametros.length, id).toBeGreaterThan(0);
        expect(b.conferencia.status, base).toBe('conferido');
        expect(v.conferencia.status, id).toBe('a_conferir');
        expect(v.conferencia.observacao, id).toMatch(/sem o manual próprio/);
      }
    }
    expect(acharControlador('fullgauge_tc900e_2hp')!.ligacao.reles[0].potenciaMax).toBe('2 HP');
    expect(acharControlador('fullgauge_tc900el_power')!.alimentacao).toMatch(/12 ou 24 V/);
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
