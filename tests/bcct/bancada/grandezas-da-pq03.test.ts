/**
 * BCCT · etapa R, Fase 2 · GRZ-0016 a 0024 (RSV-0080), com as fontes da F2-RB-1. Grandezas de mesma dimensão não se
 * trocam: manométrica × absoluta, potência × capacidade, COP × umidade relativa.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { grandezasDoRegistro } from '../../../tools/bcct/bancada/medidas';
import { especieConhecida } from '../../../tools/bcct/grandezas';
import { RAIZ } from '../amostras';
import { cenarioReal, limpar, type Doc } from './ajudantes';

afterAll(limpar);

const eixo = (grandeza: string, unidade: string) => cenarioReal((d: Doc) => {
  d.situacao = 'congelado';
  const g = d.grandezas.find((x: Doc) => x.papel === 'entrada');
  Object.assign(g, { grz: grandeza, unidade });
  delete d.dominio.excluidas;
  Object.assign(d.dominio.variaveis[0], { grandeza, unidade });
});

const NOVAS: [string, string, string[]][] = [
  ['GRZ-0016', 'pressao-manometrica', ['Pa', 'kPa', 'MPa', 'bar']],
  ['GRZ-0017', 'diferenca-de-pressao', ['Pa', 'kPa', 'bar']],
  ['GRZ-0018', 'potencia-eletrica-ativa', ['W', 'kW']],
  ['GRZ-0019', 'capacidade-frigorifica', ['W', 'kW']],
  ['GRZ-0020', 'vazao-massica', ['kg/s', 'g/s', 'kg/h']],
  ['GRZ-0021', 'cop-de-resfriamento', ['1']],
  ['GRZ-0022', 'umidade-relativa', ['1']],
  ['GRZ-0023', 'umidade-absoluta', ['kg/m3', 'g/m3']],
  ['GRZ-0024', 'razao-de-mistura', ['1', 'g/kg']],
];

describe('RSV-0080 · grandezas que faltavam à PQ-03', () => {
  it.each(NOVAS)('%s (%s) está no registro, com espécie conhecida', (id, especie) => {
    expect(grandezasDoRegistro(RAIZ).get(id)?.especie).toBe(especie);
    expect(especieConhecida(especie)).toBe(true);
  });
  it.each(NOVAS.flatMap(([id, , us]) => us.map((u) => [id, u] as const)))('oráculo com eixo %s em %s pode ser congelado', (id, u) => {
    expect(eixo(id, u).validarOraculo()).toEqual([]);
  });
  it('cada espécie tem uma só GRZ: a dimensão igual não junta grandezas', () => {
    const especies = [...grandezasDoRegistro(RAIZ).values()].map((g) => g.especie);
    expect(new Set(especies).size).toBe(especies.length);
  });
  it('oráculo em pressão absoluta não serve a resultado em pressão manométrica', () => {
    const c = eixo('GRZ-0001', 'kPa');
    const trocado = c.validar((d) => { Object.assign(d.dominio_avaliado.variaveis[0], { grandeza: 'GRZ-0016', unidade: 'kPa' }); });
    expect(trocado).toContain('dominio-fora-do-oraculo');
    expect(c.validar((d) => { Object.assign(d.dominio_avaliado.variaveis[0], { grandeza: 'GRZ-0001', unidade: 'kPa' }); })).toEqual([]);
  });
  it('porcentagem não é unidade de umidade relativa: vai como fração', () => {
    expect(eixo('GRZ-0022', '%').validarOraculo()).toContain('unidade-invalida');
  });
});
