/** Acha o visor (LCD) do manifold na foto e devolve a imagem dele endireitada. */
import { componentes, endireitar, otsu, type Cinza, type Componente, type Ponto } from './imagem';

/** Tamanho padrão do visor endireitado (proporção do visor do Hulter, ~1,75 : 1). */
export const VISOR_L = 700;
export const VISOR_A = 400;

function areaQuad(q: Ponto[]): number {
  let s = 0;
  for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a.x * b.y - b.x * a.y; }
  return Math.abs(s) / 2;
}

function dist(a: Ponto, b: Ponto) { return Math.hypot(a.x - b.x, a.y - b.y); }

/** Nota de "parece um visor": grande, quase retangular, proporção de 1,3 a 2,3. */
function nota(c: Componente, w: number, h: number): number {
  const [se, sd, id, ie] = c.cantos;
  const aq = areaQuad(c.cantos);
  if (aq < w * h * 0.03) return 0;
  const preenchimento = c.area / aq; // visor cheio: perto de 1 (os dígitos são buracos e não contam como borda)
  const largura = (dist(se, sd) + dist(ie, id)) / 2;
  const altura = (dist(se, ie) + dist(sd, id)) / 2;
  const prop = largura / Math.max(1, altura);
  if (prop < 1.2 || prop > 2.6) return 0;
  // Quanto mais "quadrilátero limpo", melhor (bordas retas: área ≈ área do quadrilátero dos cantos).
  const retangular = Math.max(0, 1 - Math.abs(1 - preenchimento) * 1.5);
  const tamanho = Math.min(1, aq / (w * h * 0.25));
  return retangular * (0.5 + tamanho) * (1 - Math.abs(prop - 1.75) / 2);
}

/** Erosão quadrada de raio r (tira as bordas finas da máscara). */
function erodir(m: Uint8Array, w: number, h: number, r: number): Uint8Array {
  // separável: primeiro na horizontal, depois na vertical
  const tmp = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let seq = 0;
    for (let x = 0; x < w; x++) { seq = m[y * w + x] ? seq + 1 : 0; if (seq > 2 * r) tmp[y * w + x - r] = 1; }
  }
  for (let x = 0; x < w; x++) {
    let seq = 0;
    for (let y = 0; y < h; y++) { seq = tmp[y * w + x] ? seq + 1 : 0; if (seq > 2 * r) out[(y - r) * w + x] = 1; }
  }
  return out;
}

/** Dilatação quadrada de raio r. */
function dilatar(m: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const inv = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) inv[i] = m[i] ? 0 : 1;
  const e = erodir(inv, w, h, r);
  for (let i = 0; i < w * h; i++) e[i] = e[i] ? 0 : 1;
  return e;
}

/** Fechamento só na vertical: atravessa as divisórias horizontais do visor sem grudar nas laterais. */
function fecharVertical(m: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const out = new Uint8Array(m);
  for (let x = 0; x < w; x++) {
    let ultimo = -1;
    for (let y = 0; y < h; y++) {
      if (!m[y * w + x]) continue;
      if (ultimo >= 0 && y - ultimo > 1 && y - ultimo <= 2 * r) for (let yy = ultimo + 1; yy < y; yy++) out[yy * w + x] = 1;
      ultimo = y;
    }
  }
  return out;
}

export interface VisorAchado {
  visor: Cinza;
  cantos: [Ponto, Ponto, Ponto, Ponto];
  confianca: number;
}

/** Quadriláteros parecidos (cantos a menos de 3% da imagem) contam como o mesmo candidato. */
function parecidos(a: Ponto[], b: Ponto[], w: number): boolean {
  return a.every((p, i) => dist(p, b[i]) < w * 0.03);
}

/**
 * Procura candidatos a visor: regiões claras, grandes e retangulares, com vários limiares e
 * três jeitos de limpar a máscara (a foto muda muito com luz, reflexo e tremida).
 * Devolve os melhores primeiro; quem chama lê cada um e fica com a leitura que confere.
 * `cinza` deve estar reduzida (lado maior ~900 px) para ser rápido.
 */
export function candidatosVisor(cinza: Cinza, saturacao?: Uint8ClampedArray, maximo = 6): { cantos: [Ponto, Ponto, Ponto, Ponto]; nota: number }[] {
  const { largura: w, altura: h, px } = cinza;
  const limiar = otsu(px);
  const limiares = new Set<number>([limiar - 10, limiar]);
  for (let t = limiar + 15; t < 235; t += 15) limiares.add(t);
  const limpezas: ((m: Uint8Array) => Uint8Array)[] = [
    (m) => erodir(m, w, h, 2),
    (m) => erodir(erodir(dilatar(m, w, h, 4), w, h, 4), w, h, 2),
    (m) => erodir(fecharVertical(erodir(dilatar(m, w, h, 3), w, h, 3), w, h, 9), w, h, 2),
  ];
  const todos: { cantos: [Ponto, Ponto, Ponto, Ponto]; nota: number }[] = [];
  for (const t of limiares) {
    const bruta = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) bruta[i] = px[i] > t && (!saturacao || saturacao[i] < 170) ? 1 : 0;
    for (const limpar of limpezas) {
      for (const c of componentes(limpar(bruta), w, h, (w * h) / 100)) {
        const n = nota(c, w, h);
        if (n > 0.3) todos.push({ cantos: c.cantos, nota: n });
      }
    }
  }
  todos.sort((a, b) => b.nota - a.nota);
  const unicos: typeof todos = [];
  for (const c of todos) {
    if (!unicos.some((u) => parecidos(u.cantos, c.cantos, w))) unicos.push(c);
    if (unicos.length >= maximo) break;
  }
  return unicos;
}

/** O melhor candidato, já endireitado. */
export function acharVisor(cinza: Cinza, saturacao?: Uint8ClampedArray): VisorAchado | null {
  const [c] = candidatosVisor(cinza, saturacao, 1);
  if (!c) return null;
  return { visor: endireitar(cinza, c.cantos, VISOR_L, VISOR_A), cantos: c.cantos, confianca: c.nota };
}
