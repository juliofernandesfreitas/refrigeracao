import { describe, expect, it } from 'vitest';
import { calcular, formulario, type EntradaAdega3D } from '../src/adega-3d/carga';
import { CAVES, TE_CAVE, cabeCave, capacidadeCave, escolherCave } from '../src/adega-3d/evaporadora';
import { LISTA_MODELOS, MODELOS_3D, type IdModelo, type Medidas } from '../src/adega-3d/modelos';
import { calcularAdega } from '../src/core/adega/cargaAdega';
import { paraProjeto } from '../src/ui/cargaAdega';

const entrada = (modelo: IdModelo, mais: Partial<EntradaAdega3D> = {}): EntradaAdega3D =>
  ({ modelo, med: MODELOS_3D[modelo].med, uso: 'guarda', vidro: 'lowe_argonio', cidade: 1, sala: 25, ti: 13, garrafas: 0, horas: 20, ...mais });
const ok = (e: EntradaAdega3D) => { const r = calcular(e); if (!r.ok) throw new Error(r.erros.join()); return r; };
const canto = (m: IdModelo, i: 0 | 1): Medidas => { const l = MODELOS_3D[m].limites; return { c: l.c[i], l: l.l[i], a: l.a[i] }; };

describe('evaporadora preta da adega', () => {
  it('a tabela está inteira e sobe com a evaporação e com o tamanho', () => {
    CAVES.forEach((e, n) => {
      expect(e.cap).toHaveLength(TE_CAVE.length);
      for (let i = 1; i < e.cap.length; i++) expect(e.cap[i], e.modelo).toBeGreaterThan(e.cap[i - 1]);
      if (n) e.cap.forEach((v, i) => expect(v).toBeGreaterThan(CAVES[n - 1].cap[i]));
    });
  });
  it('a capacidade com DT de 8 K é a da tabela dividida por 1,55', () => {
    expect(capacidadeCave(CAVES[1], 5)).toBeCloseTo((4284 * 4186.8) / 3600 / 1.55, 6);
  });
  it('escolhe a menor que atende e cabe; sem nenhuma, avisa', () => {
    const um = capacidadeCave(CAVES[0], 5);
    expect(escolherCave(um * 0.99, 5, 3.4)).toMatchObject({ e: CAVES[0], falta: false });
    expect(escolherCave(um * 1.01, 5, 3.4)).toMatchObject({ e: CAVES[1], falta: false });
    expect(escolherCave(um * 1.01, 5, 1.2)).toMatchObject({ e: CAVES[0], falta: true });
    expect(escolherCave(1e9, 5, 6)).toMatchObject({ e: CAVES[3], falta: true });
  });
  it('pelo menos uma cabe na menor medida de cada modelo', () => {
    for (const m of LISTA_MODELOS) expect(cabeCave(CAVES[0], MODELOS_3D[m].limites.c[0]), m).toBe(true);
  });
});

describe('carga da adega 3D', () => {
  it('é a mesma conta da carga térmica de adega do app', () => {
    const e = entrada('moderna');
    expect(ok(e).qW).toBe(calcularAdega(paraProjeto(formulario(e), 0)).qReq_W);
  });
  it('os dez modelos calculam na medida de partida, na menor e na maior, e o equipamento atende', () => {
    for (const m of LISTA_MODELOS) for (const med of [MODELOS_3D[m].med, canto(m, 0), canto(m, 1)]) {
      const r = ok(entrada(m, { med }));
      expect(r.qW, m).toBeGreaterThan(0);
      if (!r.cave.falta) expect(r.cave.cap).toBeGreaterThanOrEqual(r.paraEvap);
      expect(r.motor.falta).toBe(false); expect(r.motor.cap * r.motor.qtd).toBeGreaterThanOrEqual(r.motorMin);
      expect(r.valvula.falta).toBe(false);
    }
  });
  it('o vidro nunca passa da área da parede', () => {
    for (const m of LISTA_MODELOS) for (const med of [MODELOS_3D[m].med, canto(m, 0), canto(m, 1)])
      for (const s of paraProjeto(formulario(entrada(m, { med })), 0).superficies) expect(s.vidroM2, `${m} ${s.nome}`).toBeLessThanOrEqual(s.areaM2 + 1e-9);
  });
  it('mais comprimento, adega mais fria ou vidro comum pedem mais carga', () => {
    const q = ok(entrada('moderna')).qW;
    expect(ok(entrada('moderna', { med: { c: 5, l: 2.2, a: 2.5 } })).qW).toBeGreaterThan(q);
    expect(ok(entrada('moderna', { uso: 'servico_espumante', ti: 6 })).qW).toBeGreaterThan(q);
    expect(ok(entrada('moderna', { vidro: 'monolitico' })).qW).toBeGreaterThan(q);
  });
  it('em escada e abóbada o volume usa a altura média', () => {
    const e = ok(entrada('escada')), m = MODELOS_3D.escada.med;
    expect(e.V).toBeCloseTo(m.c * m.l * (m.a + 0.3) / 2, 2);
    expect(ok(entrada('porao')).V).toBeLessThan(3.4 * 2.2 * 2.65);
  });
});
