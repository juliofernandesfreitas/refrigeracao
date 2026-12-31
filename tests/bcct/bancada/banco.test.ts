/**
 * BCCT · etapa R, Fase 2 · gerador do banco sintético. Tudo aqui é fictício: tabela, referência e ruído são inventados
 * para testar o mecanismo e nunca servem de evidência.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gerarBanco, type PedidoDeBanco } from '../../../tools/bcct/bancada/banco';
import { RAIZ } from '../amostras';
import { caminho, ler, type Doc } from './ajudantes';

const SUB = 'subresfriamento';
const COR = 'corrente-do-compressor';
const mag = (valor: string, unidade: string, base = 'absoluta') => ({ valor, unidade, base });

/** Tabela com a primeira linha do exemplo e as que o teste pedir, nas mesmas condições. */
function tabela(linhas: Doc[]): Doc {
  const d = ler('tabela-de-sentidos');
  const [modelo, vazia] = d.linhas;
  d.falhas = [...new Set(linhas.map((l) => l.falha ?? 'falha-de-exemplo'))].map((id) => ({ id, definicao: 'Falha inventada para o teste.' }));
  d.linhas = linhas.map((l) => {
    const { condicoes, ...resto } = l;
    const base = structuredClone(l.sentido === 'sem-evidencia' ? { ...vazia, condicoes: modelo.condicoes } : modelo);
    return { ...base, ...resto, condicoes: { ...base.condicoes, ...condicoes } };
  });
  return d;
}

/** C8 fictícia do exemplo (subresfriamento 5 K, corrente 10 A), com a mudança que o teste pedir. */
const maquina = (mudar: (d: Doc) => void = () => {}) => { const doc = ler('maquina-sem-falha'); doc.id = 'maquina-ficticia'; mudar(doc); return { doc, caminho: caminho('maquina-sem-falha') }; };
const pedido = (linhas: Doc[], mudar: Partial<PedidoDeBanco> = {}): PedidoDeBanco => ({
  tabela: tabela(linhas), caminho: caminho('tabela-de-sentidos'),
  referencias: [maquina()],
  ruido: { entradas: [SUB, COR].map((nome) => ({ nome, u: 0, distribuicao: 'normal', graus: Infinity })) },
  repeticoes: 1, semente: 5, ...mudar,
});
const gerar = (linhas: Doc[], mudar?: Partial<PedidoDeBanco>) => gerarBanco(RAIZ, pedido(linhas, mudar));

describe('banco sintético', () => {
  it('efeito absoluto e relativo somados à referência sem falha', () => {
    const b = gerar([{ magnitude: mag('1.0', 'K') }, { indicador: COR, sentido: 'diminui', magnitude: mag('-0.2', '1', 'relativa-a-referencia') }]);
    const caso = b.casos.find((c) => c.falha === 'falha-de-exemplo')!;
    expect(caso.valores).toEqual({ [SUB]: 6, [COR]: 8 });
    expect(caso.linhas).toEqual({ [SUB]: 0, [COR]: 1 });
    expect(caso).toMatchObject({ referencia: 'maquina-ficticia', severidade: 'nível 1 fictício', ficticio: true });
  });
  it('cada referência tem também o caso sem falha', () => {
    const b = gerar([{}], { repeticoes: 3 });
    const normais = b.casos.filter((c) => c.falha === null);
    expect(normais).toHaveLength(3);
    expect(normais[0].valores).toEqual({ [SUB]: 5, [COR]: 10 });
    expect(b.casos).toHaveLength(6);
    expect(new Set(b.casos.map((c) => c.id)).size).toBe(6);
  });
  it.each([
    ['sentido sem magnitude', { magnitude: null }, 'sem-magnitude'],
    ['depende', { sentido: 'depende', magnitude: null }, 'depende'],
    ['sem evidência', { sentido: 'sem-evidencia' }, 'sem-evidencia'],
  ])('%s: não vira número, e a falha fica fora com o motivo', (_nome, linha, motivo) => {
    const b = gerar([linha]);
    expect(b.casos.every((c) => c.falha === null)).toBe(true);
    expect(b.fora).toEqual([expect.objectContaining({ falha: 'falha-de-exemplo', motivo: expect.stringContaining(motivo) })]);
  });
  it('indicador que a tabela não sustenta fica nulo no caso, com o motivo; não herda o valor sem falha', () => {
    const caso = gerar([{}, { indicador: COR, sentido: 'sem-evidencia' }]).casos.find((c) => c.falha)!;
    expect(caso.valores).toEqual({ [SUB]: 6, [COR]: null });
    expect(caso.sem_valor).toEqual({ [COR]: expect.stringContaining('sem-evidencia') });
    expect(gerar([{}]).casos.find((c) => c.falha)!.sem_valor).toEqual({ [COR]: expect.stringContaining('sem-linha') });
  });
  it('sem mudança medida mantém o valor da referência', () => {
    const caso = gerar([{ sentido: 'sem-mudanca', magnitude: null }, { indicador: COR, magnitude: mag('2', 'A') }]).casos.find((c) => c.falha)!;
    expect(caso.valores).toEqual({ [SUB]: 5, [COR]: 12 });
  });
  it('condição diferente não é extrapolada: a linha fica fora', () => {
    const b = gerar([{ condicoes: { expansao: 'capilar' } }]);
    expect(b.casos.every((c) => c.falha === null)).toBe(true);
    expect(b.fora[0].motivo).toMatch(/sem-referencia/);
  });
  it('falhas simultâneas ficam fora', () => {
    const b = gerar([{}, { falha: 'outra-falha', condicoes: { falhas_simultaneas: ['falha-de-exemplo'] } }]);
    expect(b.casos.some((c) => c.falha === 'outra-falha')).toBe(false);
    expect(b.fora).toEqual([expect.objectContaining({ falha: 'outra-falha', motivo: expect.stringContaining('simultaneas') })]);
  });
  it('severidades diferentes são casos diferentes', () => {
    const b = gerar([{}, { magnitude: mag('3', 'K'), condicoes: { severidade: 'nível 2 fictício' } }]);
    expect(b.casos.filter((c) => c.falha).map((c) => [c.severidade, c.valores[SUB]])).toEqual([['nível 1 fictício', 6], ['nível 2 fictício', 8]]);
  });
  it.each([['GRZ-0002', false], [null, false], ['GRZ-0013', true]])('fração de um valor em K, com grz %s: vale? %s', (grz, vale) => {
    const p = pedido([{ magnitude: mag('0.1', '1', 'relativa-a-referencia') }]);
    const indicador = (p.tabela as Doc).indicadores[0];
    const valor = (p.referencias[0].doc as Doc).indicadores[0];
    if (grz) for (const m of [indicador, valor]) { delete m.grz_justificativa; m.grz = grz; }
    const b = gerarBanco(RAIZ, p);
    expect(b.casos.find((c) => c.falha)?.valores[SUB]).toBe(vale ? 5.5 : undefined);
    if (!vale) expect(b.fora[0].motivo).toMatch(/fracao-de-temperatura/);
  });
  it('faixa é sorteada dentro dela, e o ruído tem o desvio pedido', () => {
    const { valor: _v, ...faixa } = { ...mag('0', 'K'), min: '1', max: '3' } as Doc;
    const semRuido = gerar([{ magnitude: faixa }], { repeticoes: 4000 }).casos.filter((c) => c.falha).map((c) => c.valores[SUB]! - 5);
    expect(Math.min(...semRuido)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...semRuido)).toBeLessThanOrEqual(3);
    expect(semRuido.reduce((a, b) => a + b) / 4000).toBeCloseTo(2, 1);
    const comRuido = gerar([{}], { repeticoes: 4000, ruido: { entradas: [{ nome: SUB, u: 0.5, distribuicao: 'normal', graus: Infinity }, { nome: COR, u: 0, distribuicao: 'normal', graus: Infinity }] } });
    const v = comRuido.casos.filter((c) => c.falha).map((c) => c.valores[SUB]! - 6);
    expect(Math.sqrt(v.reduce((a, b) => a + b * b, 0) / v.length)).toBeCloseTo(0.5, 1);
    expect(comRuido.casos.find((c) => c.falha)!.sem_ruido[SUB]).toBe(6);
  });
  it('ruído correlacionado: r = 1 anda junto', () => {
    const entradas = [SUB, COR].map((nome) => ({ nome, u: 1, distribuicao: 'normal', graus: Infinity }));
    for (const c of gerar([{}], { repeticoes: 50, ruido: { entradas, correlacoes: [{ a: SUB, b: COR, r: 1 }] } }).casos.filter((y) => !y.falha)) expect(c.valores[SUB]! - 5).toBeCloseTo(c.valores[COR]! - 10, 9);
  });
  it('mesma semente, mesmo banco; outra semente, outro', () => {
    const com = (semente: number) => gerar([{}], { semente, repeticoes: 5, ruido: { entradas: [SUB, COR].map((nome) => ({ nome, u: 1, distribuicao: 'normal', graus: Infinity })) } });
    expect(com(1)).toEqual(com(1));
    expect(com(1).casos).not.toEqual(com(2).casos);
  });
  it('o banco conta o que tem e o que ficou fora', () => {
    const b = gerar([{}, { falha: 'outra-falha', magnitude: null }], { repeticoes: 2 });
    expect(b.resumo).toEqual({ casos: 4, sem_falha: 2, falhas_na_tabela: 2, falhas_com_caso: ['falha-de-exemplo'], falhas_sem_caso: ['outra-falha'] });
    expect(b).toMatchObject({ ficticio: true, semente: 5 });
  });
  it('indicador que a fonte da máquina sem falha não traz fica nulo, sem impedir os outros', () => {
    const b = gerar([{}, { indicador: COR, magnitude: mag('2', 'A') }], { referencias: [maquina((d) => { d.indicadores.pop(); })] });
    const motivo = { [COR]: expect.stringContaining('sem-valor-de-referencia') };
    expect(b.casos.find((c) => !c.falha)).toMatchObject({ valores: { [SUB]: 5, [COR]: null }, sem_valor: motivo });
    expect(b.casos.find((c) => c.falha)).toMatchObject({ valores: { [SUB]: 6, [COR]: null }, sem_valor: motivo, linhas: { [SUB]: 0 } });
  });
  it('falha em que nenhum indicador tem valor de partida fica fora, e não vira caso vazio', () => {
    const b = gerar([{ indicador: COR, magnitude: mag('2', 'A') }], { referencias: [maquina((d) => { d.indicadores.pop(); })] });
    expect(b.casos.every((c) => c.falha === null)).toBe(true);
    expect(b.fora).toEqual([expect.objectContaining({ falha: 'falha-de-exemplo', motivo: expect.stringContaining('sem-valor-de-referencia') })]);
  });
  it.each([
    ['indicador sem ruído declarado', { ruido: { entradas: [{ nome: SUB, u: 0, distribuicao: 'normal', graus: Infinity }] } }, /ruído/],
    ['máquina sem falha que o contrato C8 recusa', { referencias: [maquina((d) => { d.indicadores[0].valor = '6'; })] }, /conversao-errada/],
    ['outro contrato no lugar da C8', { referencias: [{ doc: ler('tabela-de-sentidos'), caminho: caminho('tabela-de-sentidos') }] }, /C8/],
    ['indicador em outra unidade', { referencias: [maquina((d) => { Object.assign(d.indicadores[1], { valor: '10000', unidade: 'mA' }); })] }, /corrente-do-compressor.*mA/],
    ['indicador com outra grandeza', { referencias: [maquina((d) => { d.indicadores[1].grz = 'GRZ-0014'; delete d.indicadores[1].grz_justificativa; })] }, /corrente-do-compressor.*GRZ-0014/],
    ['duas referências para as mesmas condições', { referencias: ['a', 'b'].map((id) => maquina((d) => { d.id = id; })) }, /mesmas condições/],
    ['repetições inválidas', { repeticoes: 0 }, /repetições/],
  ])('%s é recusado', (_nome, mudar, erro) => expect(() => gerar([{}], mudar as Partial<PedidoDeBanco>)).toThrow(erro));
  it('tabela que o validador recusa não gera banco', () => expect(() => gerar([{ magnitude: mag('-1', 'K') }])).toThrow(/sinal-incoerente/));
  it('o gerador não lê o app: a tabela vem de fora do motor avaliado', () => {
    for (const f of ['banco', 'incerteza', 'aleatorio']) expect(readFileSync(join(RAIZ, `tools/bcct/bancada/${f}.ts`), 'utf8')).not.toMatch(/from\s+'[^']*src\//);
  });
});
