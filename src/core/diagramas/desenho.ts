/**
 * Renderização em SVG do diagrama elétrico. Só gera texto: recebe o circuito, o esquema montado e a conferência,
 * e devolve o SVG com cada peça marcada em data-g (grupos de destaque: "b15" borne, "k1" ramo, "L", "N"…).
 * Não conhece a tela; o mesmo SVG serve para ver, exportar em SVG, PNG e PDF.
 * Fundo branco e cores fixas de propósito: é um desenho técnico, legível em qualquer tema e ao imprimir.
 */
import { COMPONENTES } from './catalogo';
import type { CircuitoControlador, Esquema, Instancia, Ramo, RamoForca, Validacao } from './tipos';

export interface Regiao { x: number; y: number; w: number; h: number }

export interface Desenho {
  svg: string;
  largura: number;
  altura: number;
  /** Trechos do desenho para os atalhos (visão geral, comando, caixa, sensores, potência). */
  regioes: { geral: Regiao; comando: Regiao; caixa: Regiao; sensores: Regiao; potencia: Regiao };
}

const COR = { tinta: '#1b2733', suave: '#5b6b7b', linha: '#c62828', neutro: '#1565c0', saida: '#e65100', sinal: '#607d8b', papel: '#ffffff', caixa: '#eef2f6', ok: '#1b7f3b', erro: '#b3261e', aviso: '#8a5a00' };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n1 = (v: number) => Math.round(v * 10) / 10;

/** Quebra o texto em linhas de no máximo `max` caracteres. */
export function quebrar(texto: string, max: number): string[] {
  const linhas: string[] = [];
  let atual = '';
  for (const p of texto.split(/\s+/).filter(Boolean)) {
    if (atual && (atual + ' ' + p).length > max) { linhas.push(atual); atual = p; } else atual = atual ? `${atual} ${p}` : p;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function texto(x: number, y: number, s: string, o: { tam?: number; peso?: number; cor?: string; ancora?: 'start' | 'middle' | 'end'; halo?: boolean; g?: string } = {}): string {
  const { tam = 14, peso = 400, cor = COR.tinta, ancora = 'start', halo = false, g } = o;
  const classe = [g ? 'e' : '', halo ? 'halo' : ''].filter(Boolean).join(' ');
  return `<text x="${n1(x)}" y="${n1(y)}" font-size="${tam}" font-weight="${peso}" fill="${cor}" text-anchor="${ancora}"${classe ? ` class="${classe}"` : ''}${g ? ` data-g="${g}"` : ''}>${esc(s)}</text>`;
}

const fio = (d: string, cor: string, g: string, largura = 3.2, tracejado = false) =>
  `<path class="e w" d="${d}" stroke="${cor}" stroke-width="${largura}"${tracejado ? ' stroke-dasharray="7 5"' : ''} fill="none" stroke-linejoin="round" data-g="${g}"/>`;
const ponto = (x: number, y: number, cor: string, g: string) => `<circle class="e" cx="${n1(x)}" cy="${n1(y)}" r="5" fill="${cor}" data-g="${g}"/>`;

/** Símbolos dos componentes (caixa 100×50, desenho à esquerda, nome à direita). */
const LC = 100, AC = 50;
function glifo(simbolo: string, x: number, y: number): string {
  const c = COR.tinta;
  const cx = x + 24, cy = y + AC / 2;
  switch (simbolo) {
    case 'bobina': return `<rect x="${x + 10}" y="${cy - 9}" width="28" height="18" fill="none" stroke="${c}" stroke-width="2.4"/><line x1="${x + 6}" y1="${cy}" x2="${x + 10}" y2="${cy}" stroke="${c}" stroke-width="2.4"/><line x1="${x + 38}" y1="${cy}" x2="${x + 42}" y2="${cy}" stroke="${c}" stroke-width="2.4"/>`;
    case 'solenoide': return `<rect x="${x + 10}" y="${cy - 9}" width="28" height="18" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M${x + 18} ${cy - 9} V${cy - 16} H${x + 30} V${cy - 9}" fill="none" stroke="${c}" stroke-width="2.4"/>`;
    case 'ventilador': return `<circle cx="${cx}" cy="${cy}" r="15" fill="none" stroke="${c}" stroke-width="2.4"/><text x="${cx}" y="${cy + 6}" font-size="17" font-weight="700" text-anchor="middle" fill="${c}">M</text>`;
    case 'compressor': return `<circle cx="${cx}" cy="${cy}" r="15" fill="none" stroke="${c}" stroke-width="2.4"/><text x="${cx}" y="${cy + 1}" font-size="15" font-weight="700" text-anchor="middle" fill="${c}">M</text><text x="${cx}" y="${cy + 12}" font-size="10" text-anchor="middle" fill="${c}">~</text>`;
    case 'carga': return `<rect x="${cx - 16}" y="${cy - 12}" width="32" height="24" rx="3" fill="none" stroke="${c}" stroke-width="2.4"/><text x="${cx}" y="${cy + 5}" font-size="13" font-weight="700" text-anchor="middle" fill="${c}">X</text>`;
    case 'lampada': return `<circle cx="${cx}" cy="${cy}" r="14" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M${cx - 9} ${cy - 9} L${cx + 9} ${cy + 9} M${cx + 9} ${cy - 9} L${cx - 9} ${cy + 9}" stroke="${c}" stroke-width="2.2"/>`;
    case 'pressostato_alta':
    case 'pressostato_baixa':
    case 'termico_comando':
    case 'contato_seco':
      return `<circle cx="${x + 8}" cy="${cy + 8}" r="3" fill="${c}"/><circle cx="${x + 40}" cy="${cy + 8}" r="3" fill="${c}"/><path d="M${x + 8} ${cy + 8} L${x + 36} ${cy - 10}" stroke="${c}" stroke-width="2.4" fill="none"/><path d="M${x + 24} ${cy - 2} v-9" stroke="${c}" stroke-width="1.6" stroke-dasharray="3 2" fill="none"/>`;
    default: return `<rect x="${x + 10}" y="${cy - 9}" width="28" height="18" fill="none" stroke="${c}" stroke-width="2.4"/>`;
  }
}

/** Um componente do comando, com o centro do topo em (cx, y). Devolve o SVG. */
function componente(i: Instancia, cx: number, y: number, g: string): string {
  const simbolo = COMPONENTES[i.tipo]?.simbolo ?? 'generico';
  const x = cx - LC / 2;
  return `<g class="e" data-g="${g}"><rect x="${x}" y="${y}" width="${LC}" height="${AC}" rx="8" fill="${COR.papel}" stroke="${COR.tinta}" stroke-width="2"/>${glifo(simbolo, x, y)}${texto(x + 52, y + 31, i.rotulo, { tam: 19, peso: 700 })}</g>` +
    (i.sub ? texto(cx, y + AC + 17, i.sub, { tam: 12, cor: COR.suave, ancora: 'middle', halo: true, g }) : '');
}

interface Layout {
  tensao: { linha: number; retorno: number };
  xTerm: Map<number, number>;
}

/** Ordena e distribui as faixas de desvio para os fios não se cruzarem (os da esquerda ficam nas faixas mais afastadas). */
function faixas(itens: { id: string; xa: number; xb: number }[], primeira: number, passo: number): Map<string, number> {
  const dir = itens.filter((i) => i.xb >= i.xa).sort((a, b) => a.xa - b.xa);
  const esq = itens.filter((i) => i.xb < i.xa).sort((a, b) => b.xa - a.xa);
  const r = new Map<string, number>();
  let k = 0;
  for (const i of [...dir, ...esq]) r.set(i.id, primeira + passo * k++);
  return r;
}

function simboloDisjuntor(x: number, y: number, rotulo: string, sub: string, g: string): string {
  return `<g class="e" data-g="${g}"><rect x="${x - 17}" y="${y - 20}" width="34" height="40" rx="5" fill="${COR.papel}" stroke="${COR.tinta}" stroke-width="2"/><path d="M${x - 9} ${y + 10} L${x + 9} ${y - 10}" stroke="${COR.tinta}" stroke-width="2.4"/><circle cx="${x - 9}" cy="${y + 10}" r="2.6" fill="${COR.tinta}"/>${texto(x, y - 27, rotulo, { tam: 15, peso: 700, ancora: 'middle', halo: true })}${texto(x, y + 38, sub, { tam: 11, cor: COR.suave, ancora: 'middle', halo: true })}</g>`;
}

/** Circuito de potência na horizontal: 2 ou 3 condutores passando por disjuntor, contatos, térmico e a carga. */
function potenciaRamo(r: RamoForca, x0: number, y0: number, titulo: string, nomesCond: string[]): { svg: string; altura: number } {
  const n = r.polos;
  const passo = 26;
  const alt = (n - 1) * passo;
  const g = r.id === 'compressor' ? 'pcomp k1' : 'pdegelo k2';
  const xs = { q: x0 + 90, k: x0 + 220, f: x0 + 350, m: x0 + 520 };
  const partes: string[] = [];
  partes.push(texto(x0, y0 - 54, titulo, { tam: 17, peso: 700, g }));
  const cores = ['#6d4c41', '#37474f', '#9e9e9e'];
  for (let i = 0; i < n; i++) {
    const y = y0 + i * passo;
    const cor = n === 2 ? (i === 0 ? COR.linha : COR.neutro) : cores[i];
    partes.push(fio(`M${x0 + 28} ${y} H${r.id === 'compressor' ? xs.m - 36 : xs.m - 30}`, cor, g, 3));
    partes.push(texto(x0 + 20, y + 5, nomesCond[i] ?? '', { tam: 13, peso: 700, cor, ancora: 'end', g }));
  }
  const caixa = (xc: number, inst: Instancia, simb: 'q' | 'k' | 'f') => {
    const w = 64, h = alt + 30, x = xc - w / 2, y = y0 - 15;
    let marcas = '';
    for (let i = 0; i < n; i++) {
      const yy = y0 + i * passo;
      if (simb === 'k') marcas += `<path d="M${xc - 14} ${yy} H${xc - 6} L${xc + 8} ${yy - 8} M${xc + 8} ${yy} H${xc + 14}" fill="none" stroke="${COR.tinta}" stroke-width="2.2"/>`;
      else if (simb === 'q') marcas += `<path d="M${xc - 14} ${yy} H${xc - 6} L${xc + 8} ${yy - 8} M${xc + 8} ${yy} H${xc + 14}" fill="none" stroke="${COR.tinta}" stroke-width="2.2"/><path d="M${xc} ${yy - 3} v-4" stroke="${COR.tinta}" stroke-width="1.6"/>`;
      else marcas += `<path d="M${xc - 14} ${yy} h6 l3 -6 l4 12 l4 -12 l3 6 h6" fill="none" stroke="${COR.tinta}" stroke-width="2"/>`;
    }
    return `<g class="e" data-g="${g}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${COR.papel}" stroke="${COR.tinta}" stroke-width="2"/>${marcas}${texto(xc, y - 8, inst.rotulo, { tam: 15, peso: 700, ancora: 'middle', halo: true })}${inst.sub ? texto(xc, y + h + 16, inst.sub, { tam: 11, cor: COR.suave, ancora: 'middle', halo: true }) : ''}</g>`;
  };
  partes.push(caixa(xs.q, r.disjuntor, 'q'));
  partes.push(caixa(xs.k, r.contatos, 'k'));
  if (r.termico) partes.push(caixa(xs.f, r.termico, 'f'));
  // Carga
  const cy = y0 + alt / 2;
  if (r.id === 'compressor') {
    partes.push(`<g class="e" data-g="${g}"><circle cx="${xs.m}" cy="${cy}" r="40" fill="${COR.papel}" stroke="${COR.tinta}" stroke-width="2.4"/>${texto(xs.m, cy - 2, 'M', { tam: 26, peso: 700, ancora: 'middle' })}${texto(xs.m, cy + 22, r.carga.sub ?? '', { tam: 15, ancora: 'middle' })}${texto(xs.m, cy + 62, `${r.carga.rotulo} · compressor`, { tam: 13, cor: COR.suave, ancora: 'middle', halo: true })}</g>`);
    for (let i = 0; i < n; i++) partes.push(`<path class="e w" d="M${xs.m - 36} ${y0 + i * passo} H${xs.m - 28}" stroke="${COR.tinta}" stroke-width="3" data-g="${g}"/>`);
  } else {
    partes.push(`<g class="e" data-g="${g}"><rect x="${xs.m - 62}" y="${cy - 18}" width="124" height="36" rx="4" fill="${COR.papel}" stroke="${COR.tinta}" stroke-width="2.4"/><path d="M${xs.m - 50} ${cy} h10 l5 -9 l10 18 l10 -18 l10 18 l10 -18 l5 9 h10" fill="none" stroke="${COR.tinta}" stroke-width="2.2"/>${texto(xs.m, cy + 40, `${r.carga.rotulo} · resistência de degelo`, { tam: 13, cor: COR.suave, ancora: 'middle', halo: true })}</g>`);
    for (let i = 0; i < n; i++) partes.push(`<path class="e w" d="M${xs.m - 66} ${y0 + i * passo} H${xs.m - 62}" stroke="${COR.tinta}" stroke-width="3" data-g="${g}"/>`);
  }
  return { svg: partes.join(''), altura: alt + 120 };
}

export function desenhar(c: CircuitoControlador, e: Esquema, v: Validacao, versaoManual?: string): Desenho {
  const W = 1600;
  const P = 70; // passo entre bornes
  const Bx = 110, By = 740, Bh = 250;
  const yN = 150, yC = 222, yTap = 552, yL = 580, yFaixa = 620, passoFaixa = 24;
  const partes: string[] = [];

  // ---- caixa do controlador: posições dos bornes ----
  const xTerm = new Map<number, number>();
  const linhas = c.caixa.linhas;
  const nMax = Math.max(...linhas.map((l) => l.bornes.length));
  const Bw = nMax * P + 70;
  linhas.forEach((l, li) => {
    l.bornes.forEach((b, i) => {
      xTerm.set(b.n, Bx + 45 + i * P);
    });
  });
  const yTopoBorne = By + 12; // borda superior dos bornes de potência
  const yBaseBorne = By + Bh - 12; // borda inferior dos bornes de sinais
  const tensao = c.tensoes.find((t) => t.id === e.opcoes.tensao)!;
  const xl = xTerm.get(tensao.linha)!, xr = xTerm.get(tensao.retorno)!;

  // ---- colunas do comando ----
  interface Coluna { ramo: Ramo; chave: number; x: number; yFim: number }
  const colunas: Coluna[] = e.ramos.map((r) => {
    let chave = 0;
    if (r.origem.tipo === 'borne') chave = xTerm.get(r.origem.borne) ?? 0;
    else if (r.origem.tipo === 'linha') chave = -1;
    return { ramo: r, chave, x: 0, yFim: 0 };
  });
  for (const col of colunas) if (col.ramo.origem.tipo === 'derivado') {
    const de = col.ramo.origem.de;
    col.chave = (colunas.find((x) => x.ramo.id === de)?.chave ?? 0) + 0.5;
  }
  colunas.sort((a, b) => a.chave - b.chave);
  const maxTerm = Math.max(...[...xTerm.values()]);
  const xc0 = Math.max(maxTerm + 150, 830);
  const larg = Math.min(170, (W - 60 - 60 - xc0) / Math.max(1, colunas.length - 1) || 170);
  colunas.forEach((col, k) => { col.x = xc0 + k * larg; });
  const colDe = (id: string) => colunas.find((x) => x.ramo.id === id)!;

  // faixas dos fios dos ramos que saem de um borne
  const daBorne = colunas.filter((c0) => c0.ramo.origem.tipo === 'borne');
  const lanes = faixas(daBorne.map((c0) => ({ id: c0.ramo.id, xa: xTerm.get((c0.ramo.origem as { borne: number }).borne)!, xb: c0.x })), yFaixa, passoFaixa);

  // ---- barramentos e alimentação ----
  const xRede = 70;
  const xLfim = Math.max(...colunas.filter((c0) => c0.ramo.origem.tipo === 'linha').map((c0) => c0.x), xl, ...c.comuns.map((m) => xTerm.get(m.borne)!)) + 20;
  const xNfim = Math.max(...colunas.map((c0) => c0.x), xr) + 40;
  partes.push(fio(`M${xRede} ${yL} H${xLfim}`, COR.linha, 'L', 4));
  partes.push(fio(`M${xRede} ${yN} H${xNfim}`, COR.neutro, 'N', 4));
  partes.push(texto(xRede - 12, yL + 5, 'L', { tam: 20, peso: 700, cor: COR.linha, ancora: 'end', g: 'L' }));
  partes.push(texto(xRede - 12, yN + 5, 'N', { tam: 20, peso: 700, cor: COR.neutro, ancora: 'end', g: 'N' }));
  partes.push(e.alimentacaoCargas
    ? texto(150, yL - 14, `Cargas: ${e.alimentacaoCargas.rotulo}`, { tam: 14, peso: 700, cor: COR.linha, g: 'L', halo: true })
    : texto(xLfim + 14, yL + 5, `Comando ${e.tensaoRotulo}`, { tam: 14, peso: 700, cor: COR.linha, g: 'L' }));
  partes.push(simboloDisjuntor(112, yL, 'Q1', 'Disjuntor 2P', 'L N'));
  partes.push(simboloDisjuntor(112, yN, 'Q1', '', 'L N'));

  // ---- alimentação do controlador ----
  if (e.alimentacaoCargas) {
    // Alimentação do controlador em baixa tensão, de fonte própria: não toca nas barras L e N das cargas.
    const xa = Math.min(xl, xr) - 36, xb = Math.max(xl, xr) + 36, yF1 = yTopoBorne - 100, yF2 = yTopoBorne - 54;
    const gF = `b${tensao.linha} b${tensao.retorno}`;
    partes.push(fio(`M${xl} ${yTopoBorne} V${yF2}`, COR.sinal, gF));
    partes.push(fio(`M${xr} ${yTopoBorne} V${yF2}`, COR.sinal, gF));
    partes.push(`<g class="e" data-g="${gF}"><rect x="${xa}" y="${yF1}" width="${xb - xa}" height="${yF2 - yF1}" rx="8" fill="${COR.papel}" stroke="${COR.tinta}" stroke-width="2"/>${texto((xa + xb) / 2, yF1 + 20, tensao.rotulo, { tam: 14, peso: 700, ancora: 'middle' })}${texto((xa + xb) / 2, yF1 + 36, 'fonte do controlador', { tam: 11, cor: COR.suave, ancora: 'middle' })}</g>`);
  } else {
    partes.push(fio(`M${xl} ${yTopoBorne} V${yL}`, COR.linha, `b${tensao.linha} L`));
    partes.push(ponto(xl, yL, COR.linha, `b${tensao.linha} L`));
    partes.push(fio(`M${xr} ${yTopoBorne} V${yN}`, COR.neutro, `b${tensao.retorno} N`));
    partes.push(ponto(xr, yN, COR.neutro, `b${tensao.retorno} N`));
  }
  // comuns dos relés
  for (const m of c.comuns) {
    const x = xTerm.get(m.borne)!;
    if (m.borne === tensao.linha) continue;
    partes.push(fio(`M${x} ${yTopoBorne} V${yL}`, COR.linha, `b${m.borne} L`));
    partes.push(ponto(x, yL, COR.linha, `b${m.borne} L`));
  }

  // ---- colunas ----
  for (const col of colunas) {
    const r = col.ramo;
    const g = `${r.grupo}${r.origem.tipo === 'borne' ? ` b${r.origem.borne}` : ''}`;
    const yS = yC + 84; // topo da primeira peça em série
    const yUlt = yS + (r.serie.length - 1) * 84 + AC; // fundo da última peça em série
    const yBase = r.serie.length ? yUlt + 30 : yC + AC + 30;
    col.yFim = yBase;
    // fio da carga para baixo
    if (r.origem.tipo === 'borne') {
      const xb = xTerm.get(r.origem.borne)!;
      const yl = lanes.get(r.id)!;
      partes.push(fio(`M${xb} ${yTopoBorne} V${yl} H${col.x} V${yC + AC}`, COR.saida, g));
    } else if (r.origem.tipo === 'linha') {
      partes.push(fio(`M${col.x} ${yL} V${yC + AC}`, COR.linha, `${r.grupo} L`));
      partes.push(ponto(col.x, yL, COR.linha, `${r.grupo} L`));
    } else {
      const pai = colDe(r.origem.de);
      partes.push(fio(`M${col.x} ${yTap} V${yC + AC}`, COR.saida, `${r.grupo} ${pai.ramo.grupo}`));
      partes.push(fio(`M${col.x} ${yTap} H${pai.x}`, COR.saida, `${r.grupo} ${pai.ramo.grupo}`));
      partes.push(ponto(pai.x, yTap, COR.saida, `${r.grupo} ${pai.ramo.grupo}`));
    }
    // carga em cima, ligada ao neutro
    partes.push(fio(`M${col.x} ${yC} V${yN}`, COR.neutro, `${r.grupo} N`));
    partes.push(ponto(col.x, yN, COR.neutro, `${r.grupo} N`));
    partes.push(componente(r.carga, col.x, yC, g));
    r.serie.forEach((s, j) => partes.push(componente(s, col.x, yS + j * 84, g)));
    quebrar(r.titulo, 20).forEach((l, i, a) => partes.push(texto(col.x + 8, yC - 14 - (a.length - 1 - i) * 15, l, { tam: 12.5, peso: 600, cor: COR.suave, ancora: 'middle', halo: true, g })));
  }

  // ---- sensores (embaixo da caixa) ----
  const ySensT = yBaseBorne;
  const ySens = By + Bh + 150;
  const sxMin = Bx + 70;
  const sens = c.sensores.map((s) => ({ s, xa: Math.min(...s.bornes.map((b) => xTerm.get(b)!)), xb: Math.max(...s.bornes.map((b) => xTerm.get(b)!)) }));
  sens.sort((a, b) => (a.xa + a.xb) - (b.xa + b.xb));
  let ultimo = sxMin - 150;
  const posSens = sens.map((q) => { const centro = Math.max((q.xa + q.xb) / 2, ultimo + 150); ultimo = centro; return { ...q, cx: centro }; });
  // faixas por borne de sinal usado
  const bornesSinal = [...new Set(posSens.flatMap((q) => q.s.bornes))];
  const itensS = bornesSinal.map((b) => {
    const alvos = posSens.filter((q) => q.s.bornes.includes(b)).map((q) => {
      const ord = q.s.bornes.slice().sort((a, z) => xTerm.get(a)! - xTerm.get(z)!);
      const k = ord.indexOf(b);
      return q.cx + (ord.length === 2 ? (k === 0 ? -22 : 22) : -30 + (60 * k) / (ord.length - 1));
    });
    return { id: String(b), xa: xTerm.get(b)!, xb: alvos.reduce((a, z) => a + z, 0) / alvos.length, alvos };
  });
  // do mais perto da caixa ao mais longe: os da esquerda ficam nas faixas mais afastadas (embaixo)
  const faixaS = faixas(itensS.map((i) => ({ id: i.id, xa: -i.xa, xb: -i.xb })), By + Bh + 40, 20);
  for (const it of itensS) {
    const yl = faixaS.get(it.id)!;
    const gsens = posSens.filter((q) => q.s.bornes.includes(Number(it.id))).map((q) => q.s.id).join(' ');
    const xs0 = Math.min(it.xa, ...it.alvos), xs1 = Math.max(it.xa, ...it.alvos);
    partes.push(fio(`M${it.xa} ${ySensT} V${yl} H${xs0 === it.xa ? xs1 : xs0}`, COR.sinal, `b${it.id} ${gsens}`, 2.6));
    for (const a of it.alvos) {
      partes.push(fio(`M${a} ${yl} V${ySens}`, COR.sinal, `b${it.id} ${gsens}`, 2.6));
    }
    if (it.alvos.length > 1) for (const a of it.alvos) partes.push(ponto(a, yl, COR.sinal, `b${it.id} ${gsens}`));
  }
  for (const q of posSens) {
    const x = q.cx - 40;
    partes.push(`<g class="e" data-g="${q.s.id}"><rect x="${x}" y="${ySens}" width="80" height="44" rx="8" fill="${COR.papel}" stroke="${COR.tinta}" stroke-width="2"${q.s.opcional ? ' stroke-dasharray="6 4"' : ''}/>${q.s.id.startsWith('d') ? glifo('contato_seco', x + 12, ySens - 3) : `<path d="M${x + 16} ${ySens + 32} L${x + 36} ${ySens + 12}" stroke="${COR.tinta}" stroke-width="2.4"/><path d="M${x + 24} ${ySens + 12} H${x + 64} " stroke="none"/><text x="${x + 54}" y="${ySens + 29}" font-size="16" font-weight="700" fill="${COR.tinta}" text-anchor="middle">t°</text>`}</g>`);
    partes.push(texto(q.cx, ySens + 66, q.s.rotulo, { tam: 15, peso: 700, ancora: 'middle', g: q.s.id }));
    partes.push(texto(q.cx, ySens + 84, q.s.sub, { tam: 12, cor: COR.suave, ancora: 'middle', g: q.s.id }));
    if (q.s.opcional) partes.push(texto(q.cx, ySens + 100, 'opcional', { tam: 11, cor: COR.suave, ancora: 'middle', g: q.s.id }));
  }
  const yFimSens = ySens + 110;

  // ---- caixa do controlador ----
  const caixaSvg: string[] = [];
  caixaSvg.push(`<rect x="${Bx}" y="${By}" width="${Bw}" height="${Bh}" rx="14" fill="${COR.caixa}" stroke="${COR.tinta}" stroke-width="2.6"/>`);
  caixaSvg.push(texto(Bx + Bw / 2, By + Bh / 2 + 6, c.titulo, { tam: 26, peso: 700, ancora: 'middle', cor: COR.tinta }));
  caixaSvg.push(texto(Bx + Bw / 2, By + Bh / 2 + 30, 'vista esquemática dos bornes', { tam: 13, ancora: 'middle', cor: COR.suave }));
  linhas.forEach((l, li) => {
    for (const b of l.bornes) {
      const x = xTerm.get(b.n)!;
      const y = li === 0 ? By + 12 : By + Bh - 12 - 34;
      const usado = !b.livre;
      const outraTensao = c.tensoes.some((t) => (t.linha === b.n || t.retorno === b.n) && t.id !== e.opcoes.tensao) && b.n !== tensao.linha && b.n !== tensao.retorno;
      const apagado = !usado || outraTensao;
      const cor = e.alimentacaoCargas && (b.n === tensao.linha || b.n === tensao.retorno) ? COR.sinal : b.n === tensao.linha || c.comuns.some((m) => m.borne === b.n) ? COR.linha : b.n === tensao.retorno ? COR.neutro : c.saidas.some((s) => s.borne === b.n) ? COR.saida : COR.sinal;
      caixaSvg.push(`<g class="e t" data-g="b${b.n}" data-borne="${b.n}" role="button" aria-label="Borne ${b.n}">` +
        `<rect x="${x - 22}" y="${y}" width="44" height="34" rx="6" fill="${apagado ? '#e3e8ee' : COR.papel}" stroke="${apagado ? '#9aa7b4' : cor}" stroke-width="${apagado ? 1.6 : 3}"${apagado ? ' stroke-dasharray="5 3"' : ''}/>` +
        texto(x, y + 24, b.rotulo, { tam: 19, peso: 700, ancora: 'middle', cor: apagado ? COR.suave : COR.tinta }) +
        (b.sub ? texto(x, li === 0 ? y + 52 : y - 8, b.sub, { tam: 11.5, ancora: 'middle', cor: apagado ? '#8794a1' : COR.tinta }) : '') + '</g>');
      if (b.livre) caixaSvg.push(texto(x, li === 0 ? y + 66 : y - 22, 'sem uso', { tam: 10.5, ancora: 'middle', cor: '#8794a1' }));
      else if (outraTensao) caixaSvg.push(texto(x, li === 0 ? y + 66 : y - 22, 'outra tensão', { tam: 10.5, ancora: 'middle', cor: '#8794a1' }));
    }
  });
  // Os bornes ficam por cima dos fios.
  partes.push(caixaSvg.join(''));

  // ---- circuito de potência ----
  const xF = 880;
  const yF0 = By + 90;
  const cond3 = ['L1', 'L2', 'L3'];
  const cond2 = ['L', 'N'];
  let yAtual = yF0;
  let yFimForca = yF0;
  if (e.semCompressor) {
    partes.push(`<g class="e" data-g="pgenerica"><rect x="${xF}" y="${yAtual - 30}" width="610" height="96" rx="10" fill="none" stroke="${COR.suave}" stroke-width="2" stroke-dasharray="8 6"/>${texto(xF + 305, yAtual + 4, 'Cargas ligadas direto nas saídas do controlador', { tam: 16, peso: 600, cor: COR.suave, ancora: 'middle' })}${texto(xF + 305, yAtual + 26, 'o manual não diz que equipamento cada saída comanda', { tam: 13, cor: COR.suave, ancora: 'middle' })}${texto(xF + 305, yAtual + 46, 'confira a corrente e a potência de cada relé nas observações', { tam: 13, cor: COR.suave, ancora: 'middle' })}</g>`);
    yAtual += 150;
    yFimForca = yAtual;
  } else if (e.opcoes.montagem === 'carga_direta') {
    partes.push(`<g class="e" data-g="m1"><rect x="${xF}" y="${yAtual - 30}" width="610" height="76" rx="10" fill="none" stroke="${COR.suave}" stroke-width="2" stroke-dasharray="8 6"/>${texto(xF + 305, yAtual + 2, 'Compressor ligado direto no relé do controlador', { tam: 16, peso: 600, cor: COR.suave, ancora: 'middle' })}${texto(xF + 305, yAtual + 24, 'sem contatora nem circuito de potência separado (monofásico)', { tam: 13, cor: COR.suave, ancora: 'middle' })}</g>`);
    yAtual += 150;
  }
  const grupoForca = e.forca.map((f) => {
    const r = potenciaRamo(f, xF, yAtual, f.id === 'compressor' ? `Potência do compressor (${f.polos === 3 ? 'trifásico' : 'monofásico'})` : 'Potência do degelo (resistência)', f.polos === 3 ? cond3 : cond2);
    yAtual += r.altura + 70;
    yFimForca = yAtual - 70 + 10;
    return r.svg;
  });
  partes.push(...grupoForca);
  if (e.semDegelo) {
    partes.push(`<g class="e" data-g="pdegelo"><rect x="${xF}" y="${yAtual - 30}" width="610" height="76" rx="10" fill="none" stroke="${COR.suave}" stroke-width="2" stroke-dasharray="8 6"/>${texto(xF + 305, yAtual + 6, 'Degelo natural: sem saída nem resistência de degelo', { tam: 16, peso: 600, cor: COR.suave, ancora: 'middle' })}</g>`);
    yFimForca = yAtual + 60;
  }

  // ---- cabeçalho ----
  const topoSvg: string[] = [];
  topoSvg.push(texto(40, 52, e.titulo, { tam: 30, peso: 700 }));
  topoSvg.push(texto(40, 86, e.subtitulo, { tam: 18, cor: COR.suave }));
  const ok = v.validado;
  const sello = ok ? 'BORNES CONFERIDOS NO MANUAL' : 'NÃO VALIDADO';
  topoSvg.push(`<rect x="${W - 440}" y="26" width="400" height="${ok ? 54 : 54}" rx="10" fill="none" stroke="${ok ? COR.ok : COR.erro}" stroke-width="3"/>${texto(W - 240, 51, sello, { tam: 18, peso: 700, cor: ok ? COR.ok : COR.erro, ancora: 'middle' })}${texto(W - 240, 70, ok ? (versaoManual ?? 'ficha conferida') : `${v.erros.length} inconsistência${v.erros.length === 1 ? '' : 's'}`, { tam: 12, cor: COR.suave, ancora: 'middle' })}`);

  // ---- observações ----
  const yNotas = Math.max(yFimSens, yFimForca) + 50;
  const itensNota: { t: string; cor: string }[] = [];
  if (!ok) for (const er of v.erros) itensNota.push({ t: `NÃO VALIDADO: ${er}`, cor: COR.erro });
  itensNota.push({ t: e.semCompressor
    ? 'Montagem externa (disjuntor de comando e proteção de cada carga): montagem típica sugerida, não vem do manual do controlador. Dimensione e valide para a instalação.'
    : e.opcoes.montagem === 'carga_direta'
    ? 'Montagem externa (disjuntor de comando e proteção do compressor): montagem típica sugerida, não vem do manual do controlador. Dimensione e valide para a instalação.'
    : 'Montagem externa (disjuntores, contatoras, pressostatos, relé térmico e solenoide): montagem típica sugerida, não vem do manual do controlador. Dimensione e valide para a instalação.', cor: COR.aviso });
  for (const p of c.pendencias) itensNota.push({ t: `A confirmar: ${p}`, cor: COR.aviso });
  for (const a of e.avisos) itensNota.push({ t: a, cor: COR.tinta });
  const nota: string[] = [texto(40, yNotas, 'Observações e pendências', { tam: 18, peso: 700 })];
  let yy = yNotas + 28;
  for (const it of itensNota) {
    quebrar(it.t, 165).forEach((l, i) => { nota.push(texto(i === 0 ? 40 : 58, yy, `${i === 0 ? '• ' : ''}${l}`, { tam: 14, cor: it.cor })); yy += 20; });
    yy += 6;
  }
  // legenda de cores
  yy += 8;
  const leg: [string, string][] = [[COR.linha, 'Linha L (fase)'], [COR.neutro, 'Neutro N'], [COR.saida, 'Saída comandada pelo controlador'], [COR.sinal, 'Sensores e entradas (baixa tensão)']];
  let xl2 = 40;
  for (const [cor, nome] of leg) { nota.push(`<path d="M${xl2} ${yy} h34" stroke="${cor}" stroke-width="4"/>${texto(xl2 + 44, yy + 5, nome, { tam: 13 })}`); xl2 += 300; }
  const H = yy + 40;

  const estilo = `<style>.halo{paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}.t{cursor:pointer}.e.dim{opacity:.16}.w{stroke-linecap:round}</style>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Atkinson Hyperlegible Next, Arial, Helvetica, sans-serif" role="img" aria-label="${esc(e.titulo)}">${estilo}<rect width="${W}" height="${H}" fill="${COR.papel}"/>${topoSvg.join('')}${partes.join('')}${nota.join('')}</svg>`;

  const geral = { x: 0, y: 0, w: W, h: H };
  return {
    svg, largura: W, altura: H,
    regioes: {
      geral,
      comando: { x: 0, y: 100, w: W, h: yFaixa + passoFaixa * 4 - 60 },
      caixa: { x: Bx - 60, y: By - 60, w: Bw + 120, h: Bh + 120 },
      sensores: { x: Bx - 40, y: By + Bh - 20, w: Math.max(Bw, ultimo + 140 - Bx), h: yFimSens - (By + Bh) + 40 },
      potencia: { x: xF - 100, y: By + 10, w: W - xF + 60, h: Math.max(300, yFimForca - By) },
    },
  };
}
