/** As quatro cenas 3D do gráfico do alicate. Comprimento = tempo, altura = valor. */
import { realce, valorEm, type Amostra } from '../../core/historicoAlicate';
import { Dados, chao, corDaRampa, criarMotor, entre, limpar, novoPincel, seg, vezes, type Camera, type Motor, type PontoRelevo, type V3 } from './motor3d';
import { GIRO_DO_APARELHO, X_GARRA, montarCorrente, montarPeca, montarTensao, pintarFrente, type Peca } from './pecas';
import type { Desenho, Modelo, PontoTela, QuadroGrafico, Rotulos } from './quadro';

export type Modelo3D = Exclude<Modelo, 'linha'>;
export const CAMERAS: Record<Modelo3D, { camera: Camera; alvo: V3; deitada: number }> = {
  '3d': { camera: { az: 31, el: 17, dist: 19 }, alvo: [-0.45, 1.35, 0], deitada: 0.8 },
  partidas: { camera: { az: 31, el: 31, dist: 18.5 }, alvo: [0, -0.1, -1.4], deitada: 0.92 },
  alicate: { camera: { az: 40, el: 14, dist: 19.8 }, alvo: [-0.6, -2.75, 0], deitada: 1.05 },
  canais: { camera: { az: 31, el: 24, dist: 18.5 }, alvo: [-0.1, 0.25, -1.1], deitada: 0.8 },
};
export interface Cena3D extends Desenho { camera: Camera }
type Cena = { onde: (p: Amostra) => V3; desenhar: (q: QuadroGrafico) => Rotulos };

const QUENTE = [[0, [1, 0.86, 0.02]], [0.45, [1, 0.5, 0]], [1, [1, 0.13, 0.3]]] as const satisfies [number, V3][];
/** Amarelo no valor comum, laranja e vermelho no pico. */
export const corDoRealce = (k: number): V3 => corDaRampa(QUENTE, k);
const FRIA = [[0, [0.11, 0.17, 1]], [0.18, [0.12, 0.42, 1]], [0.33, [0, 0.88, 0.91]], [0.47, [0.16, 0.94, 0.48]], [0.62, [1, 0.88, 0]], [0.78, [1, 0.48, 0]], [0.95, [1, 0.12, 0.35]]] as const satisfies [number, V3][];
export const COR_CANAL: Record<'corrente' | 'alta' | 'baixa', V3> = { corrente: [1, 0.88, 0], alta: [1, 0.24, 0.72], baixa: [0.12, 0.85, 1] };

const ESCALA: V3 = [0.07, 0.36, 0.68], RISCO: V3 = [0.05, 0.27, 0.52], CHAO: V3 = [0.03, 0.16, 0.32];
/** 1 = câmera de frente (hora de ler na escala); 0 = de lado. */
const deFrente = (c: Camera) => entre(1 - (Math.hypot(c.az, c.el) - 2) / 14, 0, 1);
const TEMPOS = [0, 0.5, 1];

/** Parede com a escala. De frente, ela vem para junto da linha: o valor lido no eixo bate certo. */
function parede(e: Motor, d: Dados, q: QuadroGrafico, X: number, fundo: number, frente: number, py: (v: number) => number, topo: number, colunas: number) {
  const f = deFrente(e.camera), z = fundo + (frente - fundo) * f;
  for (let i = 0; i <= colunas; i++) { const x = -X + (i * 2 * X) / colunas; seg(d, [x, 0, z], [x, topo, z], RISCO); }
  for (const v of q.eixo.marcas) seg(d, [-X, py(v), z], [X, py(v), z], ESCALA);
  return { z, f };
}
function bolas(e: Motor, lista: [V3, V3][]) {
  const d = new Dados();
  for (const [p, c] of lista) seg(d, p, p, c);
  e.linhas(d, 4.5, 16, 0.6);
}
function risco(e: Motor, pontos: V3[]) {
  const d = new Dados();
  for (let i = 1; i < pontos.length; i++) seg(d, pontos[i - 1], pontos[i], [0.75, 0.85, 1]);
  e.linhas(d, 0.7, 2, 0);
}

function telaOsciloscopio(e: Motor): Cena {
  const X = 4.8, A = 4.8, FR = 0.9, FU = -0.9, PA = -1.6, k = novoPincel(), grade = new Dados(), piso = new Dados();
  chao(piso, -X, X, PA, 6.4, 0.8, CHAO);
  let onde = (_p: Amostra): V3 => [0, 0, 0];
  return {
    onde: (p) => onde(p),
    desenhar(q) {
      const { lo, hi, marcas } = q.eixo, px = (t: number) => -X + ((t - q.de) / (q.ate - q.de)) * 2 * X, py = (v: number) => ((v - lo) / (hi - lo)) * A;
      onde = (p) => [px(p.t), py(p.v), FR];
      grade.n = 0; limpar(k);
      const { z, f } = parede(e, grade, q, X, PA, FR, py, A, 12);
      for (const a of e.camera.az >= 0 ? [...q.trechos].reverse() : q.trechos) {
        e.relevo(k, a.map((p) => ({ x: px(p.t), y: py(p.v), c: corDoRealce(realce(p.v, q.ref)) })),
          { frente: FR, fundo: FU, base: entre(py(0), 0, A), parede: [0.8, 0.1], corBase: [0.85, 0.5, 0], tampa: [0.86, 0.72], luzFundo: 0.62, desmaia: true });
      }
      e.chaoPolido(0, 60, 0, 0, [0.16, 0.1, 0.01]);
      e.linhas(piso, 0.55, 1.6, 0, true); e.linhas(grade, 0.55, 1.6, 0, true);
      e.corte = [-0.01, A + 0.03];
      e.faces(k.tampa, -1, 0.16); e.faces(k.face, -1, 0.16); e.faces(k.tampa); e.linhas(k.borda, 0.7, 1.9, 0); e.faces(k.face);
      e.linhas(k.halo, 0, 22, 0.62); e.linhas(k.miolo, 1.5, 3, 0);
      const fim = q.trechos.at(-1)?.at(-1), b: [V3, V3][] = fim ? [[onde(fim), [1, 0.95, 0.55]]] : [];
      if (q.marca) { const x = px(q.marca.t); risco(e, [[x, 0, FR], [x, A, FR], [x, A, z], [x, 0, z]]); b.push([onde(q.marca), [1, 1, 1]]); }
      bolas(e, b);
      const lado = e.camera.az >= 0 ? -X - 0.35 : X + 0.35;
      return { valores: marcas.map((v) => ({ v, ...e.em([lado, py(v), z]) })), tempos: TEMPOS.map((t) => ({ f: t, ...e.em([-X + t * 2 * X, -0.55 * f, 2.1 - 1.2 * f]) })) };
    },
  };
}

function partidas(e: Motor): Cena {
  const X = 4.6, A = 4.4, Z0 = 1.9, k = novoPincel(), grade = new Dados();
  let onde = (_p: Amostra): V3 => [0, 0, 0];
  return {
    onde: (p) => onde(p),
    desenhar(q) {
      const { lo, hi, marcas } = q.eixo, ini = -2000, vao = 16_000, n = q.partidas.length;
      const px = (t: number) => -X + ((t - ini) / vao) * 2 * X, py = (v: number) => ((v - lo) / (hi - lo)) * A;
      // Poucas partidas ficam mais afastadas entre si, para encher a cena.
      const passo = Math.min(1.3, 7.5 / Math.max(1, n - 1)), z = (j: number) => Z0 - j * passo, prof = Math.min(0.55, passo * 0.5);
      const maior = Math.max(...q.partidas.map((p) => p.pico), 1e-9), fundo = Math.min(z(Math.max(0, n - 1)) - prof - 0.4, -1.6);
      onde = (p) => [px(p.t - (q.ate - 14_000)), py(p.v), Z0];
      grade.n = 0;
      chao(grade, -X, X, fundo, 3.2, 0.92, [0.09, 0.09, 0.36]);
      const { z: zp, f } = parede(e, grade, q, X, fundo, Z0, py, A, 8);
      e.chaoPolido(0, 60, 0, 0, [0.02, 0.09, 0.13]);
      e.linhas(grade, 0.55, 1.6, 0, true);
      e.corte = [-0.01, A + 0.03];
      for (let j = n - 1; j >= 0; j--) {
        const o = 1 - (j / Math.max(n, 6)) * 0.35;
        limpar(k);
        const pts: PontoRelevo[] = q.partidas[j].pontos.map((p) => ({ x: px(p.t), y: py(p.v), c: vezes(corDaRampa(FRIA, (p.v / maior) * 0.95), o) }));
        e.relevo(k, pts, { frente: z(j), fundo: z(j) - prof, base: entre(py(0), 0, A), parede: [0.92, 0.96], corBase: [0.03, 0.02, 0.13], tampa: [0.85, 0.55], luzFundo: 0.5 });
        e.linhas(k.borda, 0.6, 1.7, 0); e.faces(k.tampa); e.faces(k.face);
        if (j === 0) e.linhas(k.halo, 0, 20, 0.55);
        e.linhas(k.miolo, j ? 0.8 : 1.6, j ? 2 : 3.2, 0);
      }
      const fim = q.trechos.at(-1)?.at(-1), b: [V3, V3][] = fim ? [[onde(fim), [0.85, 1, 1]]] : [];
      if (q.marca) { const [x] = onde(q.marca); risco(e, [[x, 0, Z0], [x, A, Z0]]); b.push([onde(q.marca), [1, 1, 1]]); }
      bolas(e, b);
      const lado = e.camera.az >= 0 ? -X - 0.35 : X + 0.35;
      return { valores: marcas.map((v) => ({ v, ...e.em([lado, py(v), zp]) })), tempos: [2 / 16, 7 / 16, 12 / 16].map((t) => ({ f: t, ...e.em([-X + t * 2 * X, -0.55 * f, 2.9 - f]) })) };
    },
  };
}

type Ligacao = 'corrente' | 'alternada' | 'continua' | Peca;
const PECAS: Record<string, Peca> = { Resistência: 'resistor', Continuidade: 'fio', Diodo: 'diodo', Capacitância: 'capacitor' };
/** O que o alicate está medindo, pelo nome da função. Frequência e ciclo ativo são medidos na rede. */
export const ligacaoDe = (nome: string): Ligacao => PECAS[nome] ?? (/tens/i.test(nome) ? (/DC/.test(nome) ? 'continua' : 'alternada') : /corrente/i.test(nome) || !nome ? 'corrente' : 'alternada');
const ELETRICA = [[0, [0.05, 0.85, 1]], [0.45, [0.35, 0.45, 1]], [1, [1, 0.15, 0.75]]] as const satisfies [number, V3][];
const VERDE = [[0, [0.1, 1, 0.5]], [0.45, [0.75, 1, 0.1]], [1, [1, 0.3, 0.2]]] as const satisfies [number, V3][];

function saindoDoAlicate(e: Motor): Cena {
  const X0 = -5.4, A = 3.1, Y0 = 0.15, k = novoPincel(), grade = new Dados(), piso = new Dados(), ondas = new Dados(), energia = new Dados();
  chao(piso, -8, 8, -6, 7.4, 0.96, [0.03, 0.1, 0.2], 0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 48; j++) {
    const r = 0.36 + i * 0.2, p = (a: number): V3 => [X_GARRA - 0.95, Math.cos((a * Math.PI) / 24) * r, Math.sin((a * Math.PI) / 24) * r];
    seg(ondas, p(j), p(j + 1), vezes([0.25, 0.78, 1], 0.8 - i * 0.22));
  }
  // Corrente: o fio passa na garra. Tensão e o resto: as pontas de prova encostam nos dois fios.
  const pecas: Partial<Record<Ligacao, ReturnType<Motor['malha']>>> = {}, cv = document.createElement('canvas');
  let pintado = '', alturaPiso = 0, onde = (_p: Amostra): V3 => [0, 0, 0];
  return {
    onde: (p) => onde(p),
    desenhar(q) {
      const lig = ligacaoDe(q.visor.nome), corrente = lig === 'corrente', peca = lig !== 'alternada' && lig !== 'continua' && !corrente, X1 = corrente ? 2.45 : 1.2;
      const { lo, hi, marcas } = q.eixo, px = (t: number) => X0 + ((t - q.de) / (q.ate - q.de)) * (X1 - X0), py = (v: number) => Y0 + ((v - lo) / (hi - lo)) * A;
      onde = (p) => [px(p.t), py(p.v), 0];
      const novo = `${q.visor.texto}|${q.visor.unidade}|${q.visor.nome}|${q.visor.escala}|${q.visor.manual}`;
      if (novo !== pintado) { pintarFrente(cv, q.visor); e.figura(cv); pintado = novo; }
      grade.n = 0; limpar(k);
      if (q.trechos.length) for (const v of marcas) if (py(v) > Y0 + 0.01) seg(grade, [X0, py(v), -0.02], [X1, py(v), -0.02], [0.24, 0.36, 0.5]);
      const cor = (p: Amostra): V3 => { const c = realce(p.v, q.ref); if (!corrente) return corDaRampa(peca ? VERDE : ELETRICA, c); const o = corDoRealce(c); return [o[0], o[1] * 0.82, o[2]]; };
      for (const a of q.trechos) e.relevo(k, a.map((p) => ({ x: px(p.t), y: py(p.v), c: cor(p) })), { frente: 0, fundo: 0, base: entre(py(0), Y0, Y0 + A), parede: [0.72, 0.12], corBase: corrente ? [1, 0.36, 0] : peca ? [0, 0.35, 0.25] : [0.1, 0.25, 1], tampa: [0, 0], luzFundo: 1 });
      const luzPeca: V3 = corrente ? [1, 0.72, 0.25] : peca ? [0.3, 1, 0.5] : [0.25, 0.75, 1], CHAO_Y = corrente ? -9.25 : -10.7;
      const malha = (pecas[lig] ??= e.malha(corrente ? montarCorrente() : peca ? montarPeca(lig as Peca) : montarTensao(lig === 'continua')));
      e.solido(malha, luzPeca, CHAO_Y, true);
      e.chaoPolido(CHAO_Y, X_GARRA, 0, GIRO_DO_APARELHO, vezes(luzPeca, 0.24));
      if (alturaPiso !== CHAO_Y) { alturaPiso = CHAO_Y; piso.n = 0; chao(piso, -8, 8, -6, 7.4, 0.96, [0.03, 0.1, 0.2], CHAO_Y); }
      e.linhas(piso, 0.4, 1.3, 0, true);
      e.solido(malha, luzPeca, CHAO_Y);
      e.linhas(grade, 0.5, 1.5, 0);
      if (corrente) e.linhas(ondas, 0.7, 3, 0.25);
      // Com corrente no fio, uma luz corre por ele até a garra. É enfeite: não representa a onda.
      const ultima = q.trechos.at(-1)?.at(-1);
      if (corrente && ultima && Math.abs(ultima.v) > q.ref * 0.05) {
        energia.n = 0;
        for (let i = 0; i < 4; i++) {
          const f = (q.ate / 2600 + i / 4) % 1, x = -7 + f * 9.6, k = Math.sin(f * Math.PI);
          for (let j = 0; j < 6; j++) seg(energia, [x - (j + 1) * 0.16, 0.05, 0.14], [x - j * 0.16, 0.05, 0.14], vezes([1, 0.62, 0.2], k * (1 - (j + 1) / 6)), vezes([1, 0.75, 0.35], k * (1 - j / 6)));
        }
        e.linhas(energia, 1.1, 9, 0.7);
      }
      e.corte = [Y0 - 0.01, Y0 + A + 0.03];
      e.faces(k.face); e.linhas(k.halo, 0, 22, 0.6); e.linhas(k.miolo, 1.6, 3.2, 0);
      const fim = q.trechos.at(-1)?.at(-1), b: [V3, V3][] = fim ? [[onde(fim), corrente ? [1, 0.9, 0.6] : [0.75, 0.97, 1]]] : [];
      if (q.marca) { const x = px(q.marca.t); risco(e, [[x, Y0, 0], [x, Y0 + A, 0]]); b.push([onde(q.marca), [1, 1, 1]]); }
      bolas(e, b);
      // Só OL ou sem leitura: nada de escala inventada.
      if (!fim) return { valores: [], tempos: [] };
      return { valores: marcas.filter((v) => py(v) > Y0 + 0.01).map((v) => ({ v, ...e.em([X0 - 0.15, py(v), 0]) })), tempos: [0.05, 0.5, 1].map((t, i) => ({ f: i / 2, ...e.em(t < 1 ? [X0 + t * (X1 - X0), peca ? -1.35 : -0.72, 0.6] : [X1, py(fim.v) + 0.6, 0]) })) };
    },
  };
}

function tresCanais(e: Motor): Cena {
  const X = 4.6, A = 2.9, VIDRO = 0.26, k = novoPincel(), piso = new Dados(), quadro = new Dados();
  chao(piso, -X, X, -4.8, 3.4, 0.92, CHAO);
  let onde = (_p: Amostra): V3 => [0, 0, 0];
  const Z = { corrente: 1.5, alta: -1.1, baixa: -3.7 } as const;
  return {
    onde: (p) => onde(p),
    desenhar(q) {
      const px = (t: number) => -X + ((t - q.de) / (q.ate - q.de)) * 2 * X, { lo, hi } = q.eixo;
      const canais = [
        { id: 'baixa' as const, trechos: q.baixa.trechos, y: (v: number) => (v / q.baixa.topo) * A },
        { id: 'alta' as const, trechos: q.alta.trechos, y: (v: number) => (v / q.alta.topo) * A },
        { id: 'corrente' as const, trechos: q.trechos, y: (v: number) => ((v - lo) / (hi - lo)) * A },
      ];
      onde = (p) => [px(p.t), canais[2].y(p.v), Z.corrente];
      e.chaoPolido(0, 60, 0, 0, [0.04, 0.06, 0.14]);
      e.linhas(piso, 0.55, 1.6, 0, true);
      const b: [V3, V3][] = [];
      for (const { id, trechos, y } of canais) {
        const cor = COR_CANAL[id], z = Z[id], base = entre(y(0), 0, A);
        limpar(k); quadro.n = 0;
        const c = vezes(cor, 0.42);
        for (const [p, r] of [[[-X, 0, z], [-X, A, z]], [[-X, A, z], [X, A, z]], [[X, A, z], [X, 0, z]], [[-X, 0, z], [X, 0, z]]] as [V3, V3][]) seg(quadro, p, r, c);
        for (const a of trechos) e.relevo(k, a.map((p) => ({ x: px(p.t), y: y(p.v), c: cor })), { frente: z, fundo: z - VIDRO, base, parede: [0.62, 0.1], corBase: vezes(cor, 0.7), tampa: [0.85, 0.75], luzFundo: 0.6 });
        e.corte = [-1e6, 1e6]; e.linhas(quadro, 0.5, 1.5, 0);
        e.corte = [-0.01, A + 0.03];
        if (id !== 'corrente') { e.faces(k.tampa, -1, 0.12); e.faces(k.face, -1, 0.12); }
        e.faces(k.tampa); e.linhas(k.borda, 0.6, 1.8, 0); e.faces(k.face); e.linhas(k.halo, 0, 20, 0.55); e.linhas(k.miolo, 1.4, 3, 0);
        const fim = trechos.at(-1)?.at(-1);
        if (fim) b.push([[px(fim.t), y(fim.v), z], cor]);
      }
      if (q.marca) { const x = px(q.marca.t); 
        // O corte atravessa os três vidros na mesma hora, com um ponto em cada linha.
        risco(e, [[x, 0, Z.baixa], [x, 0, Z.corrente], [x, A, Z.corrente], [x, A, Z.baixa], [x, 0, Z.baixa]]);
        for (const { id, trechos, y } of canais) { const v = valorEm(trechos, q.marca.t); if (v !== null) b.push([[x, y(v), Z[id]], [1, 1, 1]]); }
      }
      bolas(e, b);
      const f = deFrente(e.camera), lado = e.camera.az >= 0 ? -X : X;
      return {
        valores: [], tempos: TEMPOS.map((t) => ({ f: t, ...e.em([-X + t * 2 * X, -0.5 * f, 2.6 - f]) })),
        topos: canais.filter((c) => c.trechos.length).map((c) => ({ canal: c.id, ...e.em([f > 0.5 ? { corrente: -X, alta: -1.6, baixa: X }[c.id] : lado, A + 0.28, Z[c.id]]) })),
      };
    },
  };
}

const CENAS = { '3d': telaOsciloscopio, partidas, alicate: saindoDoAlicate, canais: tresCanais };

export function criarCena3D(canvas: HTMLCanvasElement, modelo: Modelo3D): Cena3D | null {
  const e = criarMotor(canvas);
  if (!e) return null;
  const cena = CENAS[modelo](e);
  const c: Cena3D = {
    camera: { ...CAMERAS[modelo].camera },
    tamanho: e.tamanho,
    desenhar(q) { e.camera = c.camera; e.comecar(CAMERAS[modelo].alvo, CAMERAS[modelo].deitada); return cena.desenhar(q); },
    onde: (p): PontoTela => e.em(cena.onde(p)),
    soltar: e.soltar,
  };
  return c;
}
