/**
 * Leitura dos números de 7 segmentos no visor endireitado do HULTER.
 * O visor tem três faixas separadas por linhas: em cima TL | fluido | TH, no meio dois valores,
 * embaixo pressão de baixa | pressão de alta. Todos os valores têm uma casa decimal.
 */
import { componentes, type Cinza } from './imagem';

/** Máscara de pixels escuros com limiar local (aguenta luz desigual e reflexo). */
export function binarizar(img: Cinza, janela = 41, c?: number): Uint8Array {
  const { largura: w, altura: h, px } = img;
  if (c === undefined) {
    // Foto tremida ou com pouco contraste: limiar mais brando.
    const ord = Array.from(px).sort((a, b) => a - b);
    const faixa = ord[Math.floor(ord.length * 0.97)] - ord[Math.floor(ord.length * 0.03)];
    c = Math.max(5, Math.min(14, faixa * 0.1));
  }
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let linha = 0;
    for (let x = 0; x < w; x++) {
      linha += px[y * w + x];
      integral[(y + 1) * (w + 1) + x + 1] = integral[y * (w + 1) + x + 1] + linha;
    }
  }
  const r = janela >> 1;
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const soma = integral[y1 * (w + 1) + x1] - integral[y0 * (w + 1) + x1] - integral[y1 * (w + 1) + x0] + integral[y0 * (w + 1) + x0];
      const media = soma / ((x1 - x0) * (y1 - y0));
      m[y * w + x] = px[y * w + x] < media - c ? 1 : 0;
    }
  }
  return m;
}

interface Mascara { m: Uint8Array; w: number; h: number; /** inclinação dos dígitos (x anda para a direita conforme sobe) */ incl: number }

const escuro = (k: Mascara, x: number, y: number) =>
  x >= 0 && y >= 0 && x < k.w && y < k.h ? k.m[(y | 0) * k.w + (x | 0)] : 0;

/** Linhas horizontais longas do visor (as divisórias), em y. */
export function linhasHorizontais(k: Mascara): number[] {
  const ys: number[] = [];
  for (let y = 0; y < k.h; y++) {
    // Divisória: escura numa fatia larga e contínua; procura a maior sequência na linha.
    let seq = 0, maior = 0;
    for (let x = 0; x < k.w; x++) { if (k.m[y * k.w + x]) { seq++; if (seq > maior) maior = seq; } else seq = 0; }
    if (maior > k.w * 0.35) ys.push(y);
  }
  const grupos: number[] = [];
  for (let i = 0; i < ys.length; i++) {
    let j = i;
    while (j + 1 < ys.length && ys[j + 1] - ys[j] <= 3) j++;
    grupos.push((ys[i] + ys[j]) / 2);
    i = j;
  }
  return grupos;
}

/**
 * Linha vertical (divisória da faixa de baixo), em x, entre y0 e y1.
 * Precisa ser contínua: o traço vertical de um dígito tem um vão no meio.
 */
function linhaVertical(k: Mascara, y0: number, y1: number): number | null {
  let melhor: number | null = null, melhorN = 0;
  for (let x = Math.round(k.w * 0.4); x < k.w * 0.6; x++) {
    let seq = 0, maior = 0;
    for (let y = y0; y < y1; y++) { if (escuro(k, x, y)) { seq++; if (seq > maior) maior = seq; } else seq = 0; }
    if (maior > melhorN) { melhorN = maior; melhor = x; }
  }
  return melhorN > (y1 - y0) * 0.8 ? melhor : null;
}

interface Caixa { x0: number; x1: number; y0: number; y1: number }

/** Inclinação típica dos dígitos do LCD do Hulter visto de frente. */
const INCLINACAO = 0.12;

/**
 * Acha a faixa de altura dos dígitos (maior sequência de linhas com pixels escuros) e,
 * dentro dela, os caracteres pela projeção vertical (descontando a inclinação).
 */
function caracteres(k: Mascara, r: Caixa): { faixa: [number, number]; chars: Caixa[] } | null {
  const linhas: number[] = [];
  for (let y = r.y0; y < r.y1; y++) {
    let n = 0;
    for (let x = r.x0; x < r.x1; x++) n += escuro(k, x, y);
    linhas.push(n);
  }
  // Faixa dos dígitos: maior bloco contínuo com tinta (aceita pequenos vãos entre segmentos).
  let melhor: [number, number] = [0, 0], ini = -1, vao = 0;
  const minimo = 2;
  for (let i = 0; i <= linhas.length; i++) {
    const tem = i < linhas.length && linhas[i] >= minimo;
    if (tem) { if (ini < 0) ini = i; vao = 0; }
    else if (ini >= 0) {
      vao++;
      if (vao > 4 || i === linhas.length) {
        const fim = i - vao + 1;
        if (fim - ini > melhor[1] - melhor[0]) melhor = [ini, fim];
        ini = -1; vao = 0;
      }
    }
  }
  const altura = melhor[1] - melhor[0];
  if (altura < (r.y1 - r.y0) * 0.25) return null;
  const fy0 = r.y0 + melhor[0], fy1 = r.y0 + melhor[1];
  // Projeção vertical endireitando a inclinação.
  // Ignora a parte de baixo da faixa na projeção, para o ponto decimal não grudar no dígito.
  const corte = fy1 - Math.round(altura * 0.16);
  const cols: number[] = [];
  for (let x = r.x0; x < r.x1; x++) {
    let n = 0;
    for (let y = fy0; y < corte; y++) n += escuro(k, x + k.incl * (fy1 - y), y);
    cols.push(n);
  }
  const chars: Caixa[] = [];
  let c0 = -1;
  for (let i = 0; i <= cols.length; i++) {
    const tem = i < cols.length && cols[i] >= 1;
    if (tem && c0 < 0) c0 = i;
    if (!tem && c0 >= 0) {
      // Altura real do caractere (para separar °C, ponto e traço).
      let cy0 = fy1, cy1 = fy0;
      for (let y = fy0; y < fy1; y++) {
        for (let x = c0; x < i; x++) if (escuro(k, r.x0 + x + k.incl * (fy1 - y), y)) { if (y < cy0) cy0 = y; if (y > cy1) cy1 = y; break; }
      }
      // Encostado na borda da região: é moldura ou divisória, não dígito.
      if (c0 > 1 && i < cols.length - 1) chars.push({ x0: r.x0 + c0, x1: r.x0 + i, y0: cy0, y1: cy1 + 1 });
      c0 = -1;
    }
  }
  return { faixa: [fy0, fy1], chars };
}

/** Padrões dos segmentos a b c d e f g. */
const DIGITOS: Record<string, number> = {
  '1111110': 0, '0110000': 1, '1101101': 2, '1111001': 3, '0110011': 4,
  '1011011': 5, '1011111': 6, '1110000': 7, '1111111': 8, '1111011': 9,
  '0011111': 6, '1110011': 9, // 6 e 9 sem a perninha
};

/** Lê um dígito numa caixa com a altura da faixa. Devolve null se o padrão não existir. */
function lerDigito(k: Mascara, c: Caixa, fy0: number, fy1: number, depurar?: (msg: string) => void): number | null {
  const H = fy1 - fy0;
  const W = c.x1 - c.x0;
  if (W < H * 0.32) return 1; // o "1" do LCD é só a coluna da direita
  const sx = (fx: number, fy: number) => c.x0 + fx * W + k.incl * (fy1 - (fy0 + fy * H));
  const proporcao = (pts: [number, number][]) => {
    let n = 0;
    for (const [fx, fy] of pts) {
      // amostra uma pequena vizinhança
      let a = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) a += escuro(k, sx(fx, fy) + dx, fy0 + fy * H + dy);
      if (a >= 2) n++;
    }
    return n / pts.length;
  };
  const linhaH = (fy: number): [number, number][] => [0.3, 0.4, 0.5, 0.6, 0.7].map((fx) => [fx, fy]);
  const linhaV = (fx: number, a: number, b: number): [number, number][] => [0, 0.25, 0.5, 0.75, 1].map((t) => [fx, a + (b - a) * t]);
  const seg = [
    proporcao(linhaH(0.06)), // a
    proporcao(linhaV(0.88, 0.18, 0.4)), // b
    proporcao(linhaV(0.88, 0.6, 0.82)), // c
    proporcao(linhaH(0.94)), // d
    proporcao(linhaV(0.12, 0.6, 0.82)), // e
    proporcao(linhaV(0.12, 0.18, 0.4)), // f
    proporcao(linhaH(0.5)), // g
  ];
  const chave = seg.map((p) => (p >= 0.4 ? '1' : '0')).join('');
  depurar?.(`caixa x${c.x0}-${c.x1} H${H} W${W} seg ${seg.map((p) => p.toFixed(1)).join(' ')} → ${chave}`);
  return DIGITOS[chave] ?? null;
}

/** Conta traços "-" (curtos, deitados, na mesma altura): o "----" de sensor desligado. */
function contarTracos(k: Mascara, r: Caixa): number {
  const w = r.x1 - r.x0, h = r.y1 - r.y0;
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = escuro(k, r.x0 + x, r.y0 + y);
  const tracos = componentes(m, w, h, 6).filter((c) => {
    const cw = c.x1 - c.x0 + 1, ch = c.y1 - c.y0 + 1;
    return cw >= ch * 1.8 && cw > h * 0.08 && cw < h * 0.6 && c.area > cw * ch * 0.5;
  });
  if (tracos.length < 3) return tracos.length;
  // mesma altura (a linha dos traços)
  const ys = tracos.map((c) => (c.y0 + c.y1) / 2).sort((a, b) => a - b);
  const meio = ys[Math.floor(ys.length / 2)];
  return tracos.filter((c) => Math.abs((c.y0 + c.y1) / 2 - meio) < h * 0.12).length;
}

export interface Numero { valor: number | null; texto: string; tracos: boolean }

/**
 * Lê o número de uma região: dígitos altos, traço de sinal (curto, no meio),
 * ignora °C, rótulos pequenos e o ponto. Uma casa decimal.
 */
export function lerNumero(k: Mascara, r: Caixa, depurar?: (msg: string) => void): Numero {
  const res = caracteres(k, r);
  if (!res) return { valor: null, texto: '', tracos: false };
  // Faixa real dos dígitos: mediana das caixas altas (rótulos como "Ev", "Co" ficam de fora).
  let [fy0, fy1] = res.faixa;
  const altas = res.chars.filter((c) => c.y1 - c.y0 >= (fy1 - fy0) * 0.55);
  if (altas.length <= 1 && contarTracos(k, r) >= 3) return { valor: null, texto: '----', tracos: true };
  if (altas.length) {
    const med = (v: number[]) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
    fy0 = med(altas.map((c) => c.y0));
    fy1 = med(altas.map((c) => c.y1));
  }
  const H = fy1 - fy0;
  let texto = '';
  let tracos = 0;
  let digitos = 0;
  let falhou = false;
  depurar?.(`regiao ${r.x0}-${r.x1} ${r.y0}-${r.y1} faixa ${fy0}-${fy1} chars ${res.chars.map((c) => `[${c.x0}-${c.x1} ${c.y0}-${c.y1}]`).join(' ')}`);
  for (const c of res.chars) {
    const h = c.y1 - c.y0;
    const w = c.x1 - c.x0;
    const meio = (c.y0 + c.y1) / 2;
    if (h < H * 0.25 && w > H * 0.2 && meio > fy0 + H * 0.3 && meio < fy0 + H * 0.7) {
      // traço: sinal de menos (antes dos dígitos) ou "----" (sem leitura)
      if (digitos === 0) { texto += '-'; tracos++; }
      continue;
    }
    if (h < H * 0.8) continue; // °C, rótulos, ponto
    // Largura só dentro da faixa do dígito (um rótulo acima, como "Co", não alarga a caixa).
    let x0 = c.x1, x1 = c.x0;
    for (let y = Math.round(fy0 + H * 0.04); y < fy1 - H * 0.16; y++) {
      for (let x = c.x0; x < c.x1; x++) {
        if (escuro(k, x + k.incl * (fy1 - y), y)) { if (x < x0) x0 = x; if (x + 1 > x1) x1 = x + 1; }
      }
    }
    if (x1 <= x0) continue;
    const d = lerDigito(k, { x0, x1, y0: fy0, y1: fy1 }, fy0, fy1, depurar);
    if (d === null) { falhou = true; texto += '?'; } else texto += d;
    digitos++;
  }
  if (digitos === 0) return { valor: null, texto, tracos: tracos >= 2 };
  if (falhou) return { valor: null, texto, tracos: false };
  const negativo = texto.startsWith('-') && tracos === 1;
  const numeros = texto.replace(/-/g, '');
  const valor = Number(numeros) / 10;
  return { valor: negativo ? -valor : valor, texto, tracos: false };
}

export interface LeituraBruta {
  tl: Numero; th: Numero;
  meioEsq: Numero; meioDir: Numero;
  baixa: Numero; alta: Numero;
}

/** Lê os seis números do visor do HULTER endireitado. */
/**
 * Corrige a sobra de inclinação depois de endireitar (foto de lado): acha o cisalhamento que
 * deixa as divisórias mais "deitadas" (projeção por linha mais concentrada).
 */
export function corrigirInclinacao(visor: Cinza): Cinza {
  const { largura: w, altura: h } = visor;
  const m = binarizar(visor);
  let melhor = 0, melhorNota = -1;
  for (let s = -0.1; s <= 0.1001; s += 0.005) {
    const linhas = new Float64Array(h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x += 2) {
        if (!m[y * w + x]) continue;
        const yy = Math.round(y - s * (x - w / 2));
        if (yy >= 0 && yy < h) linhas[yy]++;
      }
    }
    let n = 0;
    for (let y = 0; y < h; y++) n += linhas[y] * linhas[y];
    if (n > melhorNota) { melhorNota = n; melhor = s; }
  }
  if (Math.abs(melhor) < 0.004) return visor;
  const px = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ys = y + melhor * (x - w / 2);
      const y0 = Math.floor(ys), f = ys - y0;
      const a = y0 >= 0 && y0 < h ? visor.px[y0 * w + x] : 255;
      const b = y0 + 1 >= 0 && y0 + 1 < h ? visor.px[(y0 + 1) * w + x] : 255;
      px[y * w + x] = a * (1 - f) + b * f;
    }
  }
  return { largura: w, altura: h, px };
}

export function lerVisorHulter(original: Cinza, depurar?: (msg: string) => void): LeituraBruta | null {
  const visor = corrigirInclinacao(original);
  const k: Mascara = { m: binarizar(visor), w: visor.largura, h: visor.altura, incl: INCLINACAO };
  const ls = linhasHorizontais(k);
  const A = visor.altura, L = visor.largura;
  // Sem as divisórias (foto tremida), usa a posição de costume no visor.
  const l1 = ls.find((y) => y > A * 0.2 && y < A * 0.5) ?? A * 0.33;
  const l2 = ls.find((y) => y > A * 0.55 && y < A * 0.85) ?? A * 0.66;
  // Apaga as divisórias da máscara, para não virarem "dígitos": as linhas achadas e
  // qualquer trecho horizontal comprido demais para ser segmento (sobras de linha, moldura).
  for (const y of ls) {
    for (let yy = Math.max(0, Math.round(y) - 4); yy <= Math.min(A - 1, Math.round(y) + 4); yy++) k.m.fill(0, yy * L, (yy + 1) * L);
  }
  const maxSegmento = L * 0.14;
  for (let y = 0; y < A; y++) {
    let ini = -1;
    for (let x = 0; x <= L; x++) {
      const e = x < L && k.m[y * L + x];
      if (e && ini < 0) ini = x;
      if (!e && ini >= 0) { if (x - ini > maxSegmento) k.m.fill(0, y * L + ini, y * L + x); ini = -1; }
    }
  }
  const margem = 4;
  const topo = Math.max(0, l1 - (l2 - l1) * 0.85);
  const fundo = Math.min(A, l2 + (l2 - l1) * 1.1);
  depurar?.(`inclinacao ${k.incl.toFixed(2)}`);
  const achada = linhaVertical(k, Math.round(l2 + margem), Math.round(fundo - margem));
  const div = achada ?? L * 0.5;
  if (achada !== null) for (let y = Math.round(l2); y < Math.round(fundo); y++) for (let x = achada - 6; x <= achada + 6; x++) k.m[y * L + x] = 0;
  const caixa = (x0: number, x1: number, y0: number, y1: number): Caixa => ({ x0: Math.round(x0), x1: Math.round(x1), y0: Math.round(y0), y1: Math.round(y1) });
  const ler = (): LeituraBruta => ({
    tl: lerNumero(k, caixa(L * 0.01, L * 0.4, topo + margem, l1 - margem)),
    th: lerNumero(k, caixa(L * 0.64, L * 0.97, topo + margem, l1 - margem)),
    meioEsq: lerNumero(k, caixa(L * 0.03, L * 0.5, l1 + margem, l2 - margem)),
    meioDir: lerNumero(k, caixa(L * 0.5, L * 0.97, l1 + margem, l2 - margem)),
    baixa: lerNumero(k, caixa(L * 0.03, div - margem * 2, l2 + margem, fundo - margem)),
    alta: lerNumero(k, caixa(div + margem * 2, L * 0.98, l2 + margem, fundo - margem)),
  });
  // A inclinação aparente dos dígitos muda com o ângulo da foto: tenta algumas e fica com a que lê mais campos.
  let melhor: LeituraBruta | null = null, melhorN = -1;
  for (const incl of [0.12, 0.06, 0.18, 0, 0.24, 0.3]) {
    k.incl = incl;
    const r = ler();
    const n = Object.values(r).filter((x) => x.valor !== null || x.tracos).length;
    depurar?.(`inclinacao ${incl} lidos ${n}`);
    if (n > melhorN) { melhorN = n; melhor = r; }
    if (n === 6) break;
  }
  return melhor;
}
