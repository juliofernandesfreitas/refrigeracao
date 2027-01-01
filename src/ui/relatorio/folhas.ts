/** As folhas A4 do relatório de visita em SVG (modelos A e C), que o app converte em PDF. */
import { marcasY } from '../GravacaoGraficos';
import { marcado, temDado, type DadosVisita } from './dados';
import { reduzir, type Grafico } from './series';

export const LARGURA = 794, ALTURA = 1123;

export type Modelo = 'A' | 'C';
export type Marca = 1 | 2 | 3;
export interface OpcoesRelatorio {
  modelo: Modelo;
  marca: Marca;
  marcados: Record<string, boolean>;
  /** Logo completo e só o símbolo, em data URI: dentro do SVG, arquivo externo não carrega. */
  logos: { completo: string; simbolo: string };
}

const TINTA = '#1E2430', SUAVE = '#596273', GRADE = '#9AA8C7';
/** Margem lateral, largura útil e onde o texto para. */
const M = 40, W = LARGURA - 2 * M, FIM = ALTURA - 56;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

const txt = (x: number, y: number, s: string, tam: number, cor = TINTA, extra = '') => `<text x="${x}" y="${y}" font-size="${tam}" fill="${cor}" ${extra}>${esc(s)}</text>`;
const ret = (x: number, y: number, w: number, h: number, cor: string, raio = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${raio}" fill="${cor}" ${extra}/>`;
const NEGRITO = 'font-weight="700"';

/** Quebra em linhas pela largura (aproximada: 0,55 do tamanho da letra por caractere). */
function quebrar(texto: string, largura: number, tam: number): string[] {
  const max = Math.max(8, Math.floor(largura / (tam * 0.55)));
  const out: string[] = [];
  for (const paragrafo of texto.split('\n')) {
    let atual = '';
    for (let palavra of paragrafo.split(/\s+/).filter(Boolean)) {
      while (palavra.length > max) { if (atual) { out.push(atual); atual = ''; } out.push(palavra.slice(0, max)); palavra = palavra.slice(max); }
      if (!atual) atual = palavra;
      else if (atual.length + 1 + palavra.length <= max) atual += ` ${palavra}`;
      else { out.push(atual); atual = palavra; }
    }
    if (atual) out.push(atual);
  }
  return out;
}

/** Um pedaço indivisível da folha: a altura e o desenho a partir de `y`. */
interface Bloco { h: number; svg: (y: number) => string }

/* ---------- Texto ---------- */

function estilo(modelo: Modelo) {
  const a = modelo === 'A';
  const cor = a ? '#2437B8' : '#0B3D91';
  let secao = 0;
  const titulo = (nome: string): Bloco => {
    const t = a ? nome : `${++secao}. ${nome.toUpperCase()}`;
    return a
      ? { h: 38, svg: (y) => ret(M, y + 14, 7, 18, '#FF7A00', 2) + txt(M + 16, y + 28, t, 16, cor, NEGRITO) }
      : { h: 34, svg: (y) => ret(M, y + 12, W, 22, cor) + txt(M + 9, y + 28, t, 13, '#FFFFFF', NEGRITO) };
  };
  /** Rótulo à esquerda e o valor, em linhas. */
  const campo = (rotulo: string, valor: string): Bloco => {
    const ls = quebrar(valor, W - 130, 13);
    const h = ls.length * 17 + (a ? 6 : 10);
    return {
      h,
      svg: (y) => (a ? '' : ret(M, y, 110, h, '#E6ECFA', 0, `stroke="${GRADE}"`) + ret(M + 110, y, W - 110, h, 'none', 0, `stroke="${GRADE}"`))
        + txt(M + (a ? 0 : 9), y + 16, rotulo, 13, a ? SUAVE : TINTA, a ? '' : NEGRITO) + ls.map((l, i) => txt(M + 120, y + 16 + i * 17, l, 13)).join(''),
    };
  };
  /** Um item de lista (ou um parágrafo), em linhas; cada linha pode ir para a folha seguinte. */
  const itens = (texto: string, marcador: boolean): Bloco[] => quebrar(texto, W - 36, 13).map((l, i) => ({
    h: 19,
    svg: (y) => (a ? '' : `<line x1="${M}" y1="${y + 19}" x2="${M + W}" y2="${y + 19}" stroke="${GRADE}"/>`)
      + (marcador && i === 0 ? txt(M + (a ? 2 : 10), y + 14, a ? '•' : '✓', 13, a ? TINTA : '#0A8A3A', NEGRITO) : '')
      + txt(M + (marcador ? (a ? 16 : 30) : (a ? 0 : 9)), y + 14, l, 13),
  }));
  const medidas = (m: [string, string][]): Bloco[] => {
    const porLinha = a ? 4 : 2;
    const out: Bloco[] = [];
    for (let i = 0; i < m.length; i += porLinha) {
      const parte = m.slice(i, i + porLinha);
      out.push(a ? {
        h: 66,
        svg: (y) => parte.map(([r, v], k) => {
          const x = M + k * 181, rs = quebrar(r, 165, 11).slice(0, 2);
          return ret(x, y, 171, 58, '#E9EDFF', 9) + rs.map((l, j) => txt(x + 10, y + 15 + j * 12, l, 11, SUAVE)).join('') + txt(x + 10, y + 49, v, 18, cor, NEGRITO);
        }).join(''),
      } : {
        h: 24,
        svg: (y) => parte.map(([r, v], k) => {
          const x = M + k * (W / 2);
          return ret(x, y, 245, 24, '#E6ECFA', 0, `stroke="${GRADE}"`) + ret(x + 245, y, W / 2 - 245, 24, 'none', 0, `stroke="${GRADE}"`)
            + txt(x + 8, y + 16, quebrar(r, 236, 12)[0], 12) + txt(x + W / 2 - 8, y + 16, v, 12.5, TINTA, `${NEGRITO} text-anchor="end"`);
        }).join(''),
      });
    }
    return out;
  };
  return { cor, titulo, campo, itens, medidas };
}

/** Os blocos de texto, na ordem da folha. O primeiro de cada parte leva o título junto, para não ficar solto. */
function blocosDeTexto(d: DadosVisita, o: OpcoesRelatorio): Bloco[] {
  const e = estilo(o.modelo);
  const out: Bloco[] = [];
  const parte = (id: string, nome: string, blocos: () => Bloco[]) => {
    if (!marcado(id, o.marcados) || !temDado(id, d)) return;
    const t = e.titulo(nome), [primeiro, ...resto] = blocos();
    out.push({ h: t.h + primeiro.h, svg: (y) => t.svg(y) + primeiro.svg(y + t.h) }, ...resto);
  };
  parte('cliente', 'Cliente e aparelho', () => d.cliente.map(([r, v]) => e.campo(r, v)));
  parte('relato', 'Relato do cliente', () => e.itens(d.relato, false));
  parte('medicoes', 'Medições', () => e.medidas(d.medicoes));
  parte('diagnostico', 'Diagnóstico', () => e.itens(d.diagnostico!.texto, false));
  parte('conferido', 'Conferido em campo', () => d.conferido.flatMap((x) => e.itens(x, true)));
  parte('servicos', 'Serviços executados', () => d.servicos.flatMap((x) => e.itens(x, true)));
  parte('pecas', 'Peças trocadas', () => d.pecas.flatMap((x) => e.itens(x, true)));
  parte('recomendacoes', 'Recomendações', () => e.itens(d.recomendacoes, false));
  parte('obs', 'Observação', () => e.itens(d.observacao, false));
  return out;
}

/* ---------- Cabeçalho ---------- */

function cabecalho(d: DadosVisita, o: OpcoesRelatorio): Bloco {
  const quando = [d.data, d.horario].filter(Boolean).join(' · ');
  const titulo = 'Relatório técnico de visita';
  if (o.modelo === 'A') {
    return {
      h: 128,
      svg: () => `<image href="${o.logos.completo}" x="${M}" y="14" width="178" height="90"/>` + txt(244, 60, titulo, 27, '#2437B8', NEGRITO)
        + txt(244, 86, quando, 14) + ret(0, 114, LARGURA, 8, '#FF7A00') + ret(0, 114, LARGURA / 2, 8, '#2437B8'),
    };
  }
  const borda = `stroke="${GRADE}"`;
  return {
    h: 130,
    svg: () => ret(M, 30, 180, 92, 'none', 0, borda) + ret(M + 180, 30, W - 320, 92, 'none', 0, borda) + ret(M + W - 140, 30, 140, 92, 'none', 0, borda)
      + `<image href="${o.logos.completo}" x="${M + 14}" y="38" width="152" height="77"/>`
      + txt(M + 180 + (W - 320) / 2, 83, titulo.toUpperCase(), 19, '#0B3D91', `${NEGRITO} text-anchor="middle"`)
      + txt(M + W - 128, 62, 'Data', 12) + txt(M + W - 128, 82, d.data, 13, TINTA, NEGRITO) + txt(M + W - 128, 101, d.horario, 12),
  };
}

const assinaturas: Bloco = {
  h: 74,
  svg: (y) => [['Técnico', M], ['Cliente', M + W / 2 + 25]].map(([n, x]) =>
    `<line x1="${x}" y1="${y + 48}" x2="${Number(x) + W / 2 - 25}" y2="${y + 48}" stroke="${SUAVE}"/>`
    + txt(Number(x) + (W / 2 - 25) / 2, y + 65, String(n), 12, TINTA, 'text-anchor="middle"')).join(''),
};

/* ---------- Gráficos ---------- */

const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function grafico(g: Grafico, modelo: Modelo): Bloco {
  const a = modelo === 'A';
  const cor = a ? '#2437B8' : '#0B3D91';
  const resumo = quebrar(`${g.unidade} · ${g.resumo}`, W - 16, 11.5);
  const alto = 150, topo = (a ? 48 : 46) + resumo.length * 15, h = topo + alto + 30;
  const todos = g.linhas.flatMap((l) => l.pts.map((p) => p[1])).filter((v): v is number => v !== null);
  const tempos = g.linhas.flatMap((l) => l.pts.map((p) => p[0]));
  const t0 = tempos.reduce((x, y) => Math.min(x, y)), t1 = Math.max(tempos.reduce((x, y) => Math.max(x, y)), t0 + 1000);
  const x0 = M + 52, larg = W - 66;
  const x = (t: number) => x0 + ((t - t0) / (t1 - t0)) * larg;
  const menor = todos.reduce((p, q) => Math.min(p, q)), maior = todos.reduce((p, q) => Math.max(p, q));
  let escala: (v: number) => number, marcas: number[];
  if (g.log) {
    const l0 = Math.floor(Math.log10(Math.max(10, menor))), h0 = Math.max(l0 + 1, Math.ceil(Math.log10(Math.max(10, maior))));
    escala = (v) => (Math.log10(Math.max(v, 10 ** l0)) - l0) / (h0 - l0);
    marcas = [];
    for (let e = l0; e <= h0; e++) marcas.push(10 ** e);
  } else {
    const folga = Math.max((maior - menor) * 0.1, 0.5), lo = menor - folga, hi = maior + folga;
    escala = (v) => (v - lo) / (hi - lo);
    marcas = marcasY(lo, hi);
  }
  return {
    h,
    svg: (y) => {
      const yy = (v: number) => y + topo + alto - escala(v) * alto;
      const cabeca = a
        ? ret(M, y + 14, 7, 18, '#FF7A00', 2) + txt(M + 16, y + 28, g.titulo, 16, cor, NEGRITO)
        : ret(M, y + 10, W, 22, cor) + txt(M + 9, y + 26, g.titulo.toUpperCase(), 13, '#FFFFFF', NEGRITO);
      const grade = marcas.map((m) => `<line x1="${x0}" y1="${yy(m)}" x2="${x0 + larg}" y2="${yy(m)}" stroke="#D9DEEA"/>`
        + txt(x0 - 7, yy(m) + 4, (Number(m.toFixed(3)) || 0).toLocaleString('pt-BR'), 10, SUAVE, 'text-anchor="end"')).join('');
      const eixo = [[t0, 'start'], [(t0 + t1) / 2, 'middle'], [t1, 'end']]
        .map(([t, ancora]) => txt(x(Number(t)), y + topo + alto + 16, hora(Number(t)), 10, SUAVE, `text-anchor="${ancora}"`)).join('');
      const linhas = g.linhas.map((l) => {
        const pts = g.pontos ? l.pts : reduzir(l.pts, 320);
        let caminho = '', solto = true;
        for (const [t, v] of pts) {
          if (v === null) { solto = true; continue; }
          caminho += `${solto ? 'M' : 'L'}${x(t).toFixed(1)},${yy(v).toFixed(1)}`;
          solto = false;
        }
        const bolas = g.pontos ? l.pts.filter((p): p is [number, number] => p[1] !== null).map(([t, v], _, todas) =>
          `<circle cx="${x(t).toFixed(1)}" cy="${yy(v).toFixed(1)}" r="4" fill="#FFFFFF" stroke="${l.cor}" stroke-width="2"/>`
          + (todas.length <= 14 ? txt(x(t), yy(v) - 8, v.toLocaleString('pt-BR', { minimumFractionDigits: 1 }), 10, TINTA, 'text-anchor="middle"') : '')).join('') : '';
        return `<path d="${caminho}" fill="none" stroke="${l.cor}" stroke-width="2" stroke-linejoin="round"/>${bolas}`;
      }).join('');
      return cabeca + resumo.map((r, i) => txt(M + (a ? 16 : 9), y + 46 + i * 15, r, 11.5, SUAVE)).join('') + grade + eixo + linhas;
    },
  };
}

/* ---------- Marca d'água ---------- */

function marcaDagua(o: OpcoesRelatorio): string {
  const estiloDaMarca = 'class="marca" style="mix-blend-mode:multiply"';
  if (o.marca === 1) return `<image ${estiloDaMarca} href="${o.logos.simbolo}" x="117" y="285" width="560" height="555" opacity="0.10"/>`;
  if (o.marca === 2) return `<image ${estiloDaMarca} href="${o.logos.completo}" x="67" y="397" width="660" height="334" opacity="0.10"/>`;
  const usos = Array.from({ length: 48 }, (_, i) => `<use href="#logo" x="${(i % 6) * 270}" y="${Math.floor(i / 6) * 190}"/>`).join('');
  return `<defs><image id="logo" href="${o.logos.completo}" width="200" height="101"/></defs><g ${estiloDaMarca} opacity="0.08" transform="rotate(-30 397 561) translate(-420 -160)">${usos}</g>`;
}

/* ---------- Folhas ---------- */

export function paginasDoRelatorio(d: DadosVisita, graficos: readonly Grafico[], o: OpcoesRelatorio): string[] {
  const folhas: string[][] = [];
  let y = 0;
  const topoDaFolha = 30;
  const nova = () => {
    folhas.push(o.modelo === 'A' && folhas.length > 0 ? [ret(0, 0, LARGURA, 10, '#FF7A00'), ret(0, 0, LARGURA / 2, 10, '#2437B8')] : []);
    y = topoDaFolha;
  };
  const por = (b: Bloco) => {
    if (y + b.h > FIM && y > topoDaFolha) nova();
    folhas[folhas.length - 1].push(b.svg(y));
    y += b.h;
  };

  nova();
  const cab = cabecalho(d, o);
  folhas[0].push(cab.svg(0));
  y = cab.h;
  for (const b of blocosDeTexto(d, o)) por(b);
  if (marcado('assinaturas', o.marcados)) {
    // No pé da última folha de texto.
    if (y + assinaturas.h > FIM) nova();
    y = Math.max(y, FIM - assinaturas.h);
    por(assinaturas);
  }
  const escolhidos = graficos.filter((g) => marcado(g.id, o.marcados));
  if (escolhidos.length > 0) {
    nova();
    for (const g of escolhidos) por(grafico(g, o.modelo));
  }

  const marca = marcaDagua(o);
  return folhas.map((conteudo, i) => {
    const pagina = txt(LARGURA - M, ALTURA - 20, `Página ${i + 1} de ${folhas.length}`, 11, SUAVE, 'text-anchor="end"');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="0 0 ${LARGURA} ${ALTURA}" font-family="Roboto, Arial, sans-serif">${ret(0, 0, LARGURA, ALTURA, '#FFFFFF')}${conteudo.join('')}${pagina}${marca}</svg>`;
  });
}
