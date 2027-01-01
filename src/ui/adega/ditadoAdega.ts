/** Dados da adega falados: texto → campos, para o técnico conferir antes de aplicar. Puro, nunca lança erro. */
import type { TipoVidro } from '../../core/cargaTermica';
import type { UsoAdega } from '../../core/adega/microclima';
import { NOMES_SUPERFICIE, type FormAdega, type IdSuperficie, type SuperficieForm } from '../cargaAdega';
import { lerContagem, lerInteiro } from '../numeros';

const PALAVRAS: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13,
  quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40,
  cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300,
  trezentas: 300, quatrocentos: 400, quatrocentas: 400, quinhentos: 500, quinhentas: 500, seiscentos: 600, seiscentas: 600,
  setecentos: 700, setecentas: 700, oitocentos: 800, oitocentas: 800, novecentos: 900, novecentas: 900,
};
const valor = (t: string | undefined): number | null => (t === undefined ? null : /^\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) : PALAVRAS[t] ?? null);

/** Algarismos com ponto de milhar ("1.200"): ficam como vieram, e cada campo decide se é milhar ou decimal. */
const COM_MILHAR = /^[1-9]\d{0,2}(\.\d{3})+$/;

/** Um número menor que mil a partir de t[i], com o índice da última palavra usada. */
function grupo(t: string[], i: number): { v: number; i: number } | null {
  let v = valor(t[i]);
  if (v === null) return null;
  for (;;) {
    const metro = /^(metros?|m)$/.test(t[i + 1] ?? '') && t[i + 2] === 'e';
    const j: number = metro ? i + 2 : i + 1;
    if (t[j] === 'virgula' || t[j] === 'ponto') {
      const d = valor(t[j + 1]);
      if (d === null || !Number.isInteger(v) || !Number.isInteger(d)) break;
      v = Number(`${v}.${d}`); i = j + 1; continue;
    }
    if (t[j] !== 'e') break;
    if (/^mei[oa]$/.test(t[j + 1] ?? '') && Number.isInteger(v)) { v += 0.5; i = j + 1; break; }
    const b = valor(t[j + 1]);
    if (b === null || !Number.isInteger(b) || !Number.isInteger(v)) break;
    if (metro) { if (b >= 100) break; v += b / 100; i = j + 1; break; }
    if ((v >= 100 && v % 100 === 0 && b < 100) || (v >= 20 && v % 10 === 0 && b < 10)) { v += b; i = j + 1; continue; }
    if (v < 10 && b >= 10 && b < 100) { v += b / 100; i = j + 1; }
    break;
  }
  return { v, i };
}

/** Números falados viram algarismos: "dois e quarenta" → 2,4; "vinte e sete" → 27; "mil e duzentas" → 1200. */
export function numerosFalados(texto: string): string {
  const t = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d)\s*[x×]\s*(?=\d)/g, '$1 por ').replace(/(\d)\s*(m2|m²|m|°c|°|%)(?![a-z])/g, '$1 $2').replace(/([,.;])(?=\s|$)/g, ' $1 ')
    .split(/\s+/).filter(Boolean);
  const s: string[] = [];
  for (let i = 0; i < t.length; i++) {
    if (COM_MILHAR.test(t[i])) { s.push(t[i]); continue; }
    const inicio = i, g = t[i] === 'mil' ? { v: 1, i: i - 1 } : grupo(t, i);
    if (g === null) { s.push(t[i]); continue; }
    let v = g.v; i = g.i;
    if (t[i + 1] === 'mil') {
      v *= 1000; i += 1;
      if (t[i + 1] === 'e' && /^mei[oa]$/.test(t[i + 2] ?? '')) { v += 500; i += 2; }
      else {
        const comE = t[i + 1] === 'e', resto = grupo(t, i + (comE ? 2 : 1));
        // Sem o "e", só centena ("mil duzentas"): um número pequeno depois de "mil" já é outro assunto.
        if (resto && Number.isInteger(resto.v) && resto.v < 1000 && (comE || resto.v >= 100)) { v += resto.v; i = resto.i; }
      }
    }
    // Grande demais: segue como algarismos, para o campo recusar (em notação "1e+22" sobraria só o 22).
    if (!(v <= Number.MAX_SAFE_INTEGER)) { s.push(t.slice(inicio, i + 1).includes('mil') ? `${t[inicio]}000` : t[inicio]); continue; }
    s.push(String(Math.round(v * 1000) / 1000));
  }
  return s.join(' ').replace(/ ([,.;]) /g, '$1 ');
}

const N = '(\\d+(?:\\.\\d+)*)';
const M = '(?:\\s*(?:metros?|m))?';
const PAREDE: [RegExp, IdSuperficie][] = [[/\bfrente\b|\bparede da porta\b/, 'frente'], [/\bfundos?\b/, 'fundo'], [/\besquerd[ao]\b/, 'esquerda'], [/\bdireit[ao]\b/, 'direita'], [/\bteto\b/, 'teto']];

function tipoVidro(t: string): TipoVidro | null {
  const lowe = /low ?-?e\b|lowe|baixo emissivo|baixa emissividade/.test(t), arg = /argonio/.test(t);
  if (/tripl/.test(t)) return 'triplo_lowe_argonio';
  if (lowe) return arg ? 'lowe_argonio' : 'lowe_ar';
  if (/dupl|insulado/.test(t)) return arg ? 'duplo_argonio' : 'duplo_ar';
  if (/laminado/.test(t)) return 'laminado';
  if (/comum|simples|monolitico|temperado/.test(t)) return 'monolitico';
  return null;
}

const USOS: [RegExp, UsoAdega][] = [[/barrica/, 'barricas'], [/espumante/, 'servico_espumante'], [/vinhos? brancos?|\brose/, 'servico_branco_rose'],
  [/tintos? jove/, 'servico_tinto_jovem'], [/tintos? encorpado/, 'servico_tinto_encorpado'], [/\bguarda\b|envelhec/, 'guarda']];

export interface DitadoAdega { mudanca: Partial<FormAdega>; arSala?: 'ligado' | 'desligado'; itens: string[] }

export function interpretarAdega(fala: string, f: FormAdega): DitadoAdega {
  const t = numerosFalados(fala);
  const m: Partial<FormAdega> = {};
  const itens: string[] = [];
  const br = (x: string) => x.replace('.', ',');
  const por = (campo: 'c' | 'l' | 'a', nome: string, v: string | undefined) => { if (v && !m[campo]) { m[campo] = br(v); itens.push(`${nome} ${br(v)} m`); } };
  const achar = (re: string) => new RegExp(re).exec(t)?.[1];

  por('a', 'Altura', achar(`${N}${M} de (?:altura|pe direito)`) ?? achar(`(?:altura|pe direito)(?: de)? ${N}`));
  const medidas = new RegExp(`${N}${M}\\s+por\\s+${N}${M}(?:\\s+por\\s+${N})?`).exec(t);
  por('c', 'Comprimento', medidas?.[1] ?? achar(`${N}${M} de comprimento`) ?? achar(`comprimento(?: de)? ${N}`));
  por('l', 'Largura', medidas?.[2] ?? achar(`${N}${M} de (?:largura|profundidade)`) ?? achar(`(?:largura|profundidade)(?: de)? ${N}`));
  por('a', 'Altura', medidas?.[3]);

  // Paredes: cada trecho vai de uma parede até a próxima, ou até outro assunto.
  const sups: Partial<Record<IdSuperficie, Partial<SuperficieForm>>> = {};
  const por2 = (id: IdSuperficie, x: Partial<SuperficieForm>, texto: string) => { sups[id] = { ...sups[id], ...x }; itens.push(`${NOMES_SUPERFICIE[id]}: ${texto}`); };
  const pos = PAREDE.flatMap(([re, id]) => [...t.matchAll(new RegExp(re.source, 'g'))].map((x) => ({ id, i: x.index!, fim: x.index! + x[0].length }))).sort((a, b) => a.i - b.i);
  const corte = /\b(?:sala|garrafas?|aberturas?|abre|adega|luz|pessoas?|ar condicionado)\b/;
  const descreve = (id: IdSuperficie, trecho: string) => {
    if (/\bvidro/.test(trecho) && !/\bsem vidro/.test(trecho)) {
      const area = new RegExp(`${N}\\s*(?:metros? quadrados?|m2|m²)`).exec(trecho)?.[1];
      const tipo = tipoVidro(trecho);
      por2(id, { ...(area ? { vidroM2: br(area), vidroTodo: false } : { vidroTodo: true, vidroM2: '' }), ...(tipo ? { vidro: tipo } : {}) },
        `${area ? `${br(area)} m² de vidro` : 'toda de vidro'}${tipo ? '' : ' (tipo não dito)'}`);
    }
    if (/\bsol\b/.test(trecho) && !/(?:\bsem|\bnao (?:pega|bate|tem|toma)) sol\b/.test(trecho)) {
      const o = /\b(norte|sul|leste|oeste)\b/.exec(trecho)?.[1];
      por2(id, { lado: 'rua-sol', ...(o ? { orientacao: o[0].toUpperCase() as 'N' | 'S' | 'L' | 'O' } : {}) }, `pega sol${o ? `, ${o}` : ' (diga o lado: norte, sul, leste ou oeste)'}`);
    } else if (/\brua\b/.test(trecho) && !new RegExp(`\\brua (?:a |com |em )?${N}`).test(trecho)) por2(id, { lado: 'rua-sombra' }, 'dá para a rua, na sombra');
  };
  pos.forEach((p, k) => {
    const resto = t.slice(p.fim, pos[k + 1]?.i ?? t.length);
    const c = corte.exec(resto);
    // "vidro duplo na frente", "sol no fundo": o assunto vem antes da parede.
    const antes = /\b((?:vidro|sol)\b[^,.;]{0,40}?)\s(?:na|no|pela|pelo|da|do)\s(?:parede\s)?(?:da\s|do\s)?$/.exec(t.slice(pos[k - 1]?.fim ?? 0, p.i))?.[1] ?? '';
    let depois = resto.slice(0, c?.index ?? resto.length);
    if (k + 1 < pos.length) depois = depois.replace(/\b(?:vidro|sol)\b[^,.;]{0,40}?\s(?:na|no|pela|pelo|da|do)\s(?:parede\s)?$/, '');
    descreve(p.id, `${antes} ${depois}`);
  });
  if (Object.keys(sups).length) m.superficies = f.superficies.map((s) => ({ ...s, ...sups[s.id] }));

  const grau = (nome: string) => achar(`\\b${nome}\\s+(?:esta\\s+|fica\\s+)?(?:a|em|com|de)?\\s*${N}(?!${M.replace('(?:\\s*', '\\s*(?:')}\\s*(?:por|de)\\b)(?!\\.?\\d)`);
  const sala = grau('sala'), rua = grau('rua'), dentro = grau('adega');
  if (sala) { m.salaT = br(sala); itens.push(`Sala a ${br(sala)} °C`); }
  if (rua) { m.ruaT = br(rua); itens.push(`Rua a ${br(rua)} °C`); }
  if (dentro && !/^\s*(?:por|metros?|m)\b/.test(t.slice(t.indexOf(dentro, t.indexOf('adega')) + dentro.length))) { m.ti = br(dentro); itens.push(`Adega a ${br(dentro)} °C`); }

  // Nas quantidades o ponto é milhar ("1.200 garrafas"); o que sobrar quebrado não entra, e a lista diz.
  const quantia = (dito: string | undefined, nome: string, ler = lerInteiro): string | undefined => {
    if (!dito) return undefined;
    const q = ler(dito);
    if (q === undefined) { itens.push(`${nome}: não entendi “${br(dito)}”, confira`); return undefined; }
    return br(String(q));
  };
  const ab = quantia(achar(`${N} (?:aberturas?|vezes)`) ?? achar(`abre ${N}`), 'Porta', lerContagem);
  if (ab) { m.portas = { ...f.portas, passagens: ab }; itens.push(`Porta: ${ab} aberturas por dia`); }
  const gDia = quantia(achar(`${N} garrafas?(?: novas)? por dia`), 'Garrafas que entram'), g = quantia(achar(`${N} garrafas?\\b(?! (?:novas )?por dia)`), 'Garrafas guardadas');
  if (gDia) { m.repDia = gDia; itens.push(`Entram ${gDia} garrafas por dia`); }
  if (g) { m.estoque = g; itens.push(`${g} garrafas guardadas`); }
  const uso = USOS.find(([re]) => re.test(t))?.[1];
  if (uso) { m.uso = uso; itens.push(`Uso: ${uso.replace(/_/g, ' ')}`); }

  let arSala: DitadoAdega['arSala'];
  if (!sala) {
    if (/\bsem ar\b|\bar (?:condicionado )?(?:fica )?desligado/.test(t)) arSala = 'desligado';
    else if (/\bar (?:condicionado )?(?:fica )?ligado o dia/.test(t)) arSala = 'ligado';
    if (arSala) itens.push(`Ar da sala ${arSala === 'ligado' ? 'ligado o dia todo' : 'não fica ligado o dia todo'}`);
  }
  return { mudanca: m, ...(arSala ? { arSala } : {}), itens };
}
