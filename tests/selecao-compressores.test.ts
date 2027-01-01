/**
 * PET-AD-001: o catálogo dá UMA capacidade por compressor, na condição da primeira aplicação da lista.
 * Numa outra faixa esse número não vale, e o compressor não pode ser comparado com a carga.
 */
import { describe, expect, it } from 'vitest';
import { calcularAdega } from '../src/core/adega/cargaAdega';
import { CATALOGO_COMPRESSORES, type Aplicacao, type Compressor } from '../src/core/compressores';
import { selecionar, type EntradaSelecao } from '../src/core/selecao';
import { FORM_PADRAO, paraProjeto } from '../src/ui/cargaAdega';

const { compressores, condicoesCapacidade } = CATALOGO_COMPRESSORES;
const achar = (modelo: string) => compressores.find((c) => c.modelo === modelo)!;

/** Temperatura da adega que, com DT de 8 K, leva a evaporação para cada faixa (5, −2 e −18 °C). */
const TI: Record<Aplicacao, number> = { HBP: 13, MBP: 6, LBP: -10 };
const entrada = (faixa: Aplicacao, fluido: string, qReq_kW: number): EntradaSelecao =>
  ({ qReq_kW, perfil: 'adega', ti_C: TI[faixa], altitudeM: 800, dtProjetoK: 8, dtCatalogoK: 8, tAmbCondC: 32, ctoaK: 11, fluido });

/** Os sete de mais de uma faixa conferidos na auditoria PET-AD-E00: [modelo, faixa da capacidade, outra faixa]. */
const DUAS_FAIXAS: [string, Aplicacao, Aplicacao][] = [
  ['NE6210Z', 'MBP', 'HBP'], ['NJ6220Z', 'MBP', 'HBP'], ['SLV15CNK.2', 'LBP', 'MBP'], ['MTZ28JE4AVE', 'MBP', 'HBP'],
  ['ZB15KQE-TFD', 'MBP', 'HBP'], ['ZB21KQE-TFD', 'MBP', 'HBP'], ['ZB26KQE-TFD', 'MBP', 'HBP'],
];

describe('seleção de compressor: a capacidade do catálogo só vale na faixa dela', () => {
  it('caso da auditoria (adega base, 441 W): o NE6210Z não aparece como 850 W em HBP', () => {
    const r = calcularAdega(paraProjeto({ ...FORM_PADRAO, c: '3', l: '2', a: '2,4' }, 800));
    expect(r.qReq_W).toBeCloseTo(441, 0);
    const comp = r.selecao!.compressor;
    expect(comp.aplicacao).toBe('HBP');
    expect(comp.candidatos.map((x) => x.c.modelo)).not.toContain('NE6210Z');
    expect(comp.candidatos[0].c.modelo).toBe('AE4430Y');
    const fora = comp.semCapacidadeNaFaixa.find((x) => x.c.modelo === 'NE6210Z')!;
    expect(fora.faixa).toBe('MBP');
    expect(fora.condicao).toBe(condicoesCapacidade.MBP);
    expect(fora).not.toHaveProperty('razao');
  });

  it.each(DUAS_FAIXAS)('%s: compara com a carga só em %s; em %s fica de fora, com a condição certa', (modelo, ref, outra) => {
    const c: Compressor = achar(modelo);
    expect(c.aplicacao).toEqual([ref, outra]);
    const naRef = selecionar(entrada(ref, c.fluido, 0.1), [c]).compressor;
    expect(naRef.candidatos).toEqual([{ c, razao: expect.closeTo(c.capacidade_W / 100, 9), condicao: condicoesCapacidade[ref] }]);
    expect(naRef.semCapacidadeNaFaixa).toEqual([]);
    const naOutra = selecionar(entrada(outra, c.fluido, 0.1), [c]).compressor;
    expect(naOutra.candidatos).toEqual([]);
    expect(naOutra.semCapacidadeNaFaixa).toEqual([{ c, faixa: ref, condicao: condicoesCapacidade[ref] }]);
  });

  it('em todo o catálogo, nenhum candidato vem de capacidade medida em outra faixa', () => {
    const fluidos = [...new Set(compressores.map((c) => c.fluido))];
    for (const faixa of ['LBP', 'MBP', 'HBP'] as Aplicacao[]) {
      for (const fluido of fluidos) {
        const comp = selecionar(entrada(faixa, fluido, 0.05)).compressor;
        expect(comp.aplicacao).toBe(faixa);
        for (const x of comp.candidatos) {
          expect(x.c.aplicacao[0], x.c.modelo).toBe(faixa);
          expect(x.condicao).toBe(condicoesCapacidade[faixa]);
        }
        for (const x of comp.semCapacidadeNaFaixa) {
          expect(x.c.fluido).toBe(fluido);
          expect(x.c.aplicacao).toContain(faixa);
          expect(x.faixa).toBe(x.c.aplicacao[0]);
          expect(x.faixa).not.toBe(faixa);
        }
      }
    }
  });
});
