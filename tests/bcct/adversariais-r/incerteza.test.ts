/**
 * BCCT · etapa R, Fase 2 · testes de referência independentes e adversariais da frente R-B
 * sobre propagação de incerteza e sorteio (`incerteza.ts` e `aleatorio.ts`).
 *
 * Referência: docs/bcct/coordenacao/revisoes/F2-fila-por-r-b.md (item 3)
 * Commit conferido da R-A: 487dcdc (PR #162).
 *
 * Exemplos publicados independentes (não usados nos testes da R-A):
 * - JCGM 100:2008, Anexo H.2, Tabelas H.2, H.3 e H.5 (pp. 86–89): medição simultânea de R, X e Z com entradas correlacionadas.
 * - JCGM 101:2008, §9.3, Tabelas 5 e 6 (pp. 40–41): calibração de massa (modelo não linear onde GUF1 falha frente a MCM).
 */
import { afterAll, describe, expect, it } from 'vitest';
import { gerador } from '../../../tools/bcct/bancada/aleatorio';
import { PASTA_EXEMPLOS } from '../../../tools/bcct/bancada/contratos';
import { doContrato, propagarGUM, propagarMonteCarlo, type Correlacao, type EntradaIncerta } from '../../../tools/bcct/bancada/incerteza';
import { RAIZ } from '../amostras';
import { ler, limpar } from '../bancada/ajudantes';

afterAll(limpar);

describe('R-B · item 3 · exemplos publicados independentes (JCGM 100 H.2 e JCGM 101 §9.3)', () => {
  // JCGM 100:2008, Anexo H.2, Tabelas H.2, H.3 e H.5 (pp. 86–89):
  // V = 4,9990 V (s = 0,0032 V), I = 19,6610 mA = 0,0196610 A (s = 0,0000095 A), phi = 1,04446 rad (s = 0,00075 rad)
  // r(V, I) = -0,36; r(V, phi) = +0,86; r(I, phi) = -0,65
  const entradasH2: EntradaIncerta[] = [
    { nome: 'V', x: 4.9990, u: 0.0032, distribuicao: 'normal', graus: Infinity },
    { nome: 'I', x: 0.0196610, u: 0.0000095, distribuicao: 'normal', graus: Infinity },
    { nome: 'phi', x: 1.04446, u: 0.00075, distribuicao: 'normal', graus: Infinity },
  ];
  const correlacoesH2: Correlacao[] = [
    { a: 'V', b: 'I', r: -0.36 },
    { a: 'V', b: 'phi', r: 0.86 },
    { a: 'I', b: 'phi', r: -0.65 },
  ];
  const fR = ([V, I, phi]: readonly number[]) => (V / I) * Math.cos(phi);
  const fX = ([V, I, phi]: readonly number[]) => (V / I) * Math.sin(phi);
  const fZ = ([V, I]: readonly number[]) => V / I;

  it('JCGM 100 H.2 (Tabelas H.3 e H.5, pp. 87–89): GUM reproduz R, X, Z com e sem correlação 3×3', () => {
    const rCorr = propagarGUM(fR, entradasH2, { correlacoes: correlacoesH2 });
    const xCorr = propagarGUM(fX, entradasH2, { correlacoes: correlacoesH2 });
    const zCorr = propagarGUM(fZ, entradasH2, { correlacoes: correlacoesH2 });
    expect(rCorr.y).toBeCloseTo(127.732, 2);
    // Com os coeficientes arredondados a 2 dígitos da Tabela H.2 (r = -0,36; 0,86; -0,65), u_c(R) = 0,0700 Ω vs. 0,071 Ω da Tabela H.3
    expect(rCorr.u).toBeCloseTo(0.070, 3);
    expect(Math.abs(rCorr.u - 0.071)).toBeLessThan(0.0015);
    expect(xCorr.y).toBeCloseTo(219.847, 2);
    expect(Math.abs(xCorr.u - 0.295)).toBeLessThan(0.001);
    expect(zCorr.y).toBeCloseTo(254.260, 2);
    expect(Math.abs(zCorr.u - 0.236)).toBeLessThan(0.001);

    // Tabela H.5 (p. 89): sem correlações
    const rSem = propagarGUM(fR, entradasH2);
    const xSem = propagarGUM(fX, entradasH2);
    const zSem = propagarGUM(fZ, entradasH2);
    expect(Math.abs(rSem.u - 0.195)).toBeLessThan(0.0015);
    expect(Math.abs(xSem.u - 0.201)).toBeLessThan(0.0015);
    expect(Math.abs(zSem.u - 0.204)).toBeLessThan(0.0015);
  });

  it('JCGM 100 H.2 (Tabela H.3, p. 87): Monte Carlo 3×3 correlacionado concorda com u_c(R), u_c(X) e u_c(Z)', () => {
    const rMc = propagarMonteCarlo(fR, entradasH2, { semente: 1001, M: 200_000, correlacoes: correlacoesH2 });
    const xMc = propagarMonteCarlo(fX, entradasH2, { semente: 1002, M: 200_000, correlacoes: correlacoesH2 });
    const zMc = propagarMonteCarlo(fZ, entradasH2, { semente: 1003, M: 200_000, correlacoes: correlacoesH2 });
    expect(rMc.media).toBeCloseTo(127.732, 2);
    expect(rMc.u).toBeCloseTo(0.070, 2);
    expect(xMc.media).toBeCloseTo(219.847, 2);
    expect(xMc.u).toBeCloseTo(0.295, 2);
    expect(zMc.media).toBeCloseTo(254.260, 2);
    expect(zMc.u).toBeCloseTo(0.236, 2);
  });

  it('JCGM 101 §9.3 (Tabelas 5 e 6, pp. 40–41): calibração de massa reproduz GUF1 e MCM (intervalo mais curto)', () => {
    // Modelo (24), p. 40: dm = (mRc + dmRc) * (1 + (rho_a - 1.2) * (1/rho_W - 1/rho_R)) - 100000 mg
    const sqrt3 = Math.sqrt(3);
    const entradas93: EntradaIncerta[] = [
      { nome: 'mRc', x: 100_000.0, u: 0.050, distribuicao: 'normal', graus: Infinity },
      { nome: 'dmRc', x: 1.234, u: 0.020, distribuicao: 'normal', graus: Infinity },
      { nome: 'rho_a', x: 1.20, u: 0.10 / sqrt3, distribuicao: 'retangular', graus: Infinity },
      { nome: 'rho_W', x: 8000, u: 1000 / sqrt3, distribuicao: 'retangular', graus: Infinity },
      { nome: 'rho_R', x: 8000, u: 50 / sqrt3, distribuicao: 'retangular', graus: Infinity },
    ];
    const modelo93 = ([mRc, dmRc, rhoA, rhoW, rhoR]: readonly number[]) =>
      (mRc + dmRc) * (1 + (rhoA - 1.2) * (1 / rhoW - 1 / rhoR)) - 100_000;

    const gum = propagarGUM(modelo93, entradas93, { p: 0.95 });
    expect(gum.y).toBeCloseTo(1.2340, 4);
    expect(gum.u).toBeCloseTo(0.0539, 4);
    expect(gum.intervalo?.inferior).toBeCloseTo(1.1285, 3);
    expect(gum.intervalo?.superior).toBeCloseTo(1.3395, 3);
    // Achado documentado: curvatura univariada é ~0 (nível de ruído float64 em 1e5) mesmo com erro de 40 % por termo cruzado!
    expect(gum.avisos).toEqual([]);
    expect(gum.parcelas.every((p) => Math.abs(p.curvatura) < 1e-10)).toBe(true);

    const mc = propagarMonteCarlo(modelo93, entradas93, { semente: 9301, M: 200_000, p: 0.95, intervalo: 'mais-curto' });
    expect(mc.media).toBeCloseTo(1.2341, 3);
    expect(mc.u).toBeCloseTo(0.0754, 2);
    expect(mc.intervalo.inferior).toBeCloseTo(1.0834, 2);
    expect(mc.intervalo.superior).toBeCloseTo(1.3825, 2);
  });

  it('aleatorio.ts: distribuições triangular e em-u respeitam média 0, variância 1 e suporte exato', () => {
    const g = gerador(2026);
    const n = 50_000;
    for (const [dist, lim] of [['triangular', Math.sqrt(6)], ['em-u', Math.SQRT2]] as const) {
      let s = 0;
      let s2 = 0;
      let maxAbs = 0;
      for (let i = 0; i < n; i++) {
        const z = g.padronizada(dist, Infinity);
        s += z;
        s2 += z * z;
        if (Math.abs(z) > maxAbs) maxAbs = Math.abs(z);
      }
      expect(s / n).toBeCloseTo(0, 1);
      expect(s2 / n).toBeCloseTo(1, 1);
      expect(maxAbs).toBeLessThanOrEqual(lim + 1e-12);
    }
  });

  it('domínio, unidade e correlação: recusas válidas em doContrato e propagarMonteCarlo', () => {
    const c4 = ler('incerteza-de-entrada');
    const caminho = `${PASTA_EXEMPLOS}/incerteza-de-entrada.yaml`;
    const idDom = c4.entradas.find((e: { dominio?: { variaveis?: unknown[] } }) => e.dominio?.variaveis?.length === 1);
    expect(idDom).toBeTruthy();
    // Leitura muito acima da faixa declarada no domínio do exemplo
    expect(() => doContrato(RAIZ, c4, caminho, { [idDom.id]: { valor: 1e9, unidade: idDom.unidade } })).toThrow(/domínio/i);
    // Unidade da mesma grandeza mas escala diferente (mA vs A) para entrada com parte relativa (exige unidade_da_leitura)
    const idRel = c4.entradas.find((e: { unidade_da_leitura?: string }) => e.unidade_da_leitura)?.id;
    expect(idRel).toBeTruthy();
    expect(() => doContrato(RAIZ, c4, caminho, { [idRel]: { valor: 1000, unidade: 'mA' } })).toThrow(/unidade da leitura/i);
    // Correlação não normal recusada no Monte Carlo (RSV-0091)
    const doisRet: EntradaIncerta[] = [
      { nome: 'a', x: 10, u: 1, distribuicao: 'retangular', graus: Infinity },
      { nome: 'b', x: 20, u: 1, distribuicao: 'retangular', graus: Infinity },
    ];
    expect(() => propagarMonteCarlo(([a, b]) => a + b, doisRet, { semente: 7, M: 200_000, correlacoes: [{ a: 'a', b: 'b', r: 0.8 }] })).toThrow(/conjunta normal/i);
  });
});

describe('R-B · item 3 · ataques adversariais e brechas em incerteza.ts (I3-1 a I3-4)', () => {
  it.fails('I3-1: GUM de 1ª ordem em f(x)=x³ (x=1, u=1) deve dar u_c=3,0, não 4,0 (viés de passo h=u)', () => {
    const res = propagarGUM(([x]) => x ** 3, [{ nome: 'x', x: 1, u: 1, distribuicao: 'normal', graus: Infinity }]);
    expect(res.u).toBeCloseTo(3.0, 2);
  });

  it.fails('I3-2: GUM em f(x)=sqrt(x) suave em x=0,5 com u=0,6 não deveria falhar por avaliar x-u=-0,1 fora do domínio', () => {
    const res = propagarGUM(([x]) => Math.sqrt(x), [{ nome: 'x', x: 0.5, u: 0.6, distribuicao: 'normal', graus: Infinity }]);
    expect(res.u).toBeCloseTo(0.6 / (2 * Math.sqrt(0.5)), 2);
  });

  it.fails('I3-3: GUM em f(x1,x2)=x1²+0,001·x2 em (0,0) deveria avisar quando uma parcela tem derivada nula e curvatura >> u', () => {
    const res = propagarGUM(
      ([x1, x2]) => x1 * x1 + 0.001 * x2,
      [
        { nome: 'x1', x: 0, u: 1, distribuicao: 'normal', graus: Infinity },
        { nome: 'x2', x: 0, u: 1, distribuicao: 'normal', graus: Infinity },
      ],
    );
    expect(res.avisos.some((a) => a.includes('modelo-nao-linear'))).toBe(true);
  });

  it.fails('I3-4: doContrato não deveria lançar erro não tratado de lerUnidade quando C4 válido tem grz null e unidade fora de unidades.ts', () => {
    const c4 = ler('incerteza-de-entrada');
    const e = c4.entradas[3];
    e.grandeza = 'rotacao de ventilador de exemplo';
    e.grz = null;
    e.grz_justificativa = 'grandeza sem GRZ';
    e.unidade = 'rpm';
    e.unidade_da_leitura = 'rpm';
    const r = doContrato(RAIZ, c4, `${PASTA_EXEMPLOS}/incerteza-de-entrada.yaml`, { [e.id]: { valor: 1200, unidade: 'rpm' } });
    expect(r.entradas[0].x).toBe(1200);
  });
});
