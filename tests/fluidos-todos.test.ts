import { describe, it, expect } from 'vitest';
import info from '../src/data/fluidos-info.json';
import { faixaTabela, FLUIDOS, FLUIDOS_COMUNS, fluido, glide, pressaoSaturacao, temperaturaSaturacao } from '../src/core/saturacao';
import { densidadeLiquido, srNaValvula, temDensidade } from '../src/core/linhaLiquido';
import { fluidoNoCircuito, inflamabilidade } from '../src/core/simulador/model/estadoCircuito';
import { avaliarPrint } from '../src/foto/leitorLocal';

const psig = (p: number) => (p + 14.696) * 6.894757;
const celsius = (f: number) => (f - 32) / 1.8;

describe('todos os fluidos', () => {
  it('traz antigos, novos e os 26 comuns na frente', () => {
    expect(FLUIDOS.length).toBeGreaterThanOrEqual(240);
    expect(FLUIDOS_COMUNS).toHaveLength(26);
    expect(FLUIDOS.slice(0, 26)).toEqual(FLUIDOS_COMUNS);
    for (const id of ['R11', 'R500', 'R401A', 'R764', 'R40', 'R1336mzzE', 'R471A', 'R515B', 'R466A']) expect(fluido(id).id).toBe(id);
    expect(new Set(FLUIDOS.map((f) => f.id)).size).toBe(FLUIDOS.length);
    expect(new Set(FLUIDOS.map((f) => f.rotulo)).size).toBe(FLUIDOS.length);
  });

  // Tabela publicada (°F, bolha e orvalho em psig), conferida até 1,25 K.
  it.each([
    ['R401A', 40, 49.4, 39.5, 'CERN'], ['R409A', 40, 51.6, 37.7, 'CERN'], ['R408A', 80, 162.1, 160.8, 'Arkema'],
    ['R402A', 40, 92.8, null, 'Hudson'], ['R417A', 40, null, 54.0, 'DuPont'], ['R500', 40, 46, 45.9, 'CERN'],
    ['R407B', 100, 252.2, 236.4, 'CERN'], ['R437A', 40, 46.6, 41.3, 'Hudson'], ['R453A', 32, 62.77, 47.39, 'Gas Servei'],
    ['R503', -60, 66.1, null, 'Honeywell'], ['R23', -60, 51.7, null, 'Honeywell'], ['R11', 100, 8.9, null, 'CERN'],
    ['R1270', 40, 82.5, null, 'CERN'], ['R125', 40, 97, null, 'CERN'],
  ] as const)('%s a %d °F confere com a segunda fonte', (id, tF, bolha, orvalho, _fonte) => {
    if (bolha !== null) expect(Math.abs(temperaturaSaturacao(id, psig(bolha), 'bolha')! - celsius(tF))).toBeLessThan(1.25);
    if (orvalho !== null) expect(Math.abs(temperaturaSaturacao(id, psig(orvalho), 'orvalho')! - celsius(tF))).toBeLessThan(1.25);
  });

  it('água ferve a 100 °C ao nível do mar', () => {
    expect(temperaturaSaturacao('R718', 101.325, 'bolha')).toBeCloseTo(100, 0);
  });

  it('pressão sobe com a temperatura, bolha nunca abaixo do orvalho, e a conta vai e volta', () => {
    for (const f of FLUIDOS) {
      const { tmin, tmax } = faixaTabela(f.id);
      expect(tmax - tmin, f.id).toBeGreaterThan(30);
      let antes = 0;
      for (let t = tmin; t < tmax; t++) {
        const b = pressaoSaturacao(f.id, t, 'bolha')!, o = pressaoSaturacao(f.id, t, 'orvalho')!;
        expect(b, `${f.id} ${t}`).toBeGreaterThan(antes);
        expect(b, `${f.id} ${t}`).toBeGreaterThanOrEqual(o * 0.998);
        antes = b;
      }
      const meio = Math.round((tmin + tmax) / 2) + 0.5;
      expect(temperaturaSaturacao(f.id, pressaoSaturacao(f.id, meio, 'orvalho')!, 'orvalho')!, f.id).toBeCloseTo(meio, 1);
      expect(glide(f.id, meio), f.id).toBeLessThan(45);
    }
  });

  it('a última linha da tabela mostra a pressão', () => {
    expect(pressaoSaturacao('R22', 70, 'bolha')).toBe(fluido('R22').bolha[120]);
    expect(pressaoSaturacao('R22', 71, 'bolha')).toBeNull();
  });

  it('todo fluido tem ficha com a mesma classe, e o simulador monta com qualquer um', () => {
    for (const f of FLUIDOS) {
      const ficha = info.fluidos.find((x) => x.id === f.id);
      expect(ficha?.classe, f.id).toBe(f.classe);
      expect(ficha?.classeTexto, f.id).toBeTruthy();
      const comp = (ficha as { composicao?: { massa: number }[] }).composicao;
      if (f.tipo === 'mistura') expect(comp!.reduce((a, c) => a + c.massa, 0), f.id).toBeCloseTo(100, 0);
      expect(fluidoNoCircuito(f.id, 0).rotulo).toBe(f.rotulo);
    }
  });

  it('fluido sem classe publicada só avisa quando é inflamável', () => {
    expect(inflamabilidade('sem classe')).toBeNull();
    expect(inflamabilidade('sem classe (inflamável)')?.texto).toMatch(/Inflamável/);
    expect(inflamabilidade('B1')).toBeNull();
    expect(inflamabilidade('B2')?.texto).toMatch(/tóxico/);
  });

  it('linha de líquido: usa a densidade do fluido novo e não inventa quando ela não existe', () => {
    expect(densidadeLiquido('R123', 25)).toBeGreaterThan(1400);
    expect(densidadeLiquido('R718', 25)).toBeCloseTo(997, -1);
    expect(temDensidade('R40')).toBe(true);
    expect(temDensidade('R13B1')).toBe(false);
    expect(srNaValvula({ fluido: 'R13B1', unidade: 'psig', altitude: 0, pAlta: 200, tLiquido: 25, desnivel: 3 })).toBeNull();
  });

  it('foto: fluido raro só entra quando o número está escrito no print', () => {
    const T = (id: string, p: number, lado: 'bolha' | 'orvalho') => Math.round(temperaturaSaturacao(id, psig(p), lado)! * 10) / 10;
    const base = { pBaixa: 25, pAlta: 180, tl: null, th: null, ev: T('R409A', 25, 'orvalho'), co: T('R409A', 180, 'bolha'), sh: null, sc: null };
    expect(avaliarPrint({ ...base, numeroFluido: '409' } as never, 'R22').fluido).toBe('R409A');
    expect(FLUIDOS_COMUNS.concat(fluido('R22')).map((f) => f.id)).toContain(avaliarPrint({ ...base, numeroFluido: null } as never, 'R22').fluido);
  });
});
