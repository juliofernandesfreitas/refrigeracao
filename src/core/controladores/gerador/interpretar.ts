/**
 * Intérprete do texto livre em português: tira do que o técnico escreveu (ou ditou) a aplicação, o setpoint,
 * o diferencial, o degelo, os tempos, os sensores e o ventilador. Só regras fixas (palavras-chave e números
 * com unidade): o que não estiver escrito fica de fora, nunca é inventado.
 */
import { semAcento } from '../busca';
import type { Aplicacao, CampoPedido, Pedido, TipoDegelo } from './tipos';

export interface Interpretacao {
  pedido: Pedido;
  /** Pedaço do texto de onde saiu cada campo (para o técnico conferir o que foi entendido). */
  trechos: Partial<Record<CampoPedido, string>>;
  /** Números com unidade que não deu para encaixar em nenhum campo. */
  ignorados: string[];
}

const UNIDADES: Record<string, number> = {
  zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9,
  dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19,
};
const DEZENAS: Record<string, number> = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 };
const PALAVRA_UNIDADE = Object.keys(UNIDADES).sort((a, b) => b.length - a.length).join('|');
const PALAVRA_DEZENA = Object.keys(DEZENAS).join('|');

/** Minúsculas, sem acento, números por extenso viram algarismos e "menos 18" vira "-18". */
export function normalizar(texto: string): string {
  let t = semAcento(texto)
    .replace(/[−–—]/g, '-')
    .replace(/º/g, '°')
    .replace(/\s+/g, ' ');
  // "vinte e dois" → 22; "dezoito" → 18.
  t = t.replace(new RegExp(`\\b(${PALAVRA_DEZENA})(?: e (${PALAVRA_UNIDADE}))?\\b`, 'g'), (_, d: string, u?: string) => String(DEZENAS[d] + (u ? UNIDADES[u] ?? 0 : 0)));
  t = t.replace(new RegExp(`\\b(${PALAVRA_UNIDADE})\\b`, 'g'), (p) => String(UNIDADES[p]));
  t = t.replace(/\bmenos\s+(\d)/g, '-$1');
  return t.trim();
}

type Unidade = 'C' | 'min' | 'h' | 's' | 'vezes' | 'sensores' | '';

interface Quantidade { valor: number; unidade: Unidade; inicio: number; fim: number; texto: string }

const NUM = String.raw`(-\s?)?(\d+(?:[.,]\d+)?)`;
const UNIDADE = String.raw`\s*(°\s?c\b|°|graus(?:\s+c(?:elsius)?)?\b|c\b|minutos?\b|mins?\b|horas?\b|hrs?\b|h\b|segundos?\b|seg\b|s\b|vez(?:es)?\b|x\b|degelos?\b|sensor(?:es)?\b|sondas?\b)?`;

function unidadeDe(u: string | undefined): Unidade {
  if (!u) return '';
  const x = u.replace(/\s/g, '');
  if (x.startsWith('°') || x.startsWith('graus') || x === 'c') return 'C';
  if (x.startsWith('min')) return 'min';
  if (x.startsWith('h')) return 'h';
  if (x.startsWith('s') && !x.startsWith('sensor') && !x.startsWith('sonda')) return 's';
  if (x.startsWith('vez') || x === 'x' || x.startsWith('degelo')) return 'vezes';
  return 'sensores';
}

/** Trechos separados por pontuação (vírgula e ponto entre algarismos não separam: 2,5 °C). */
function oracoes(t: string): { texto: string; inicio: number }[] {
  const r: { texto: string; inicio: number }[] = [];
  const sep = /[;!?\n]+|[.,](?!\d)|\s+e\s+(?=(?:degelo|ventilador|protecao|retardo|diferencial|histerese|com|sem|\d))/g;
  let ini = 0;
  for (const m of t.matchAll(sep)) {
    r.push({ texto: t.slice(ini, m.index), inicio: ini });
    ini = m.index! + m[0].length;
  }
  r.push({ texto: t.slice(ini), inicio: ini });
  return r.filter((o) => o.texto.trim());
}

function quantidades(oracao: string): Quantidade[] {
  const r: Quantidade[] = [];
  const re = new RegExp(NUM + UNIDADE, 'g');
  for (const m of oracao.matchAll(re)) {
    const antes = oracao[m.index! - 1];
    if (antes && /[a-z]/.test(antes)) continue; // parte de um código (F02, r1)
    const n = Number(m[2].replace(',', '.'));
    const valor = m[1] ? -n : n;
    r.push({ valor, unidade: unidadeDe(m[3]), inicio: m.index!, fim: m.index! + m[0].length, texto: m[0].trim() });
  }
  return r;
}

const tem = (s: string, re: RegExp) => re.test(s);

const APLIC: readonly [Aplicacao, RegExp][] = [
  ['congelados', /congelad|congelamento|freezer|sorvete|ultracongel/],
  ['cervejeira', /cervej|chope|chopp/],
  ['adega', /adega|vinho/],
  ['balcao', /balcao|expositor|vitrine|gondola|ilha/],
  ['resfriados', /resfriad|refrigerad|laticin|hortifruti|frutas|verduras|acougue|carnes? fresc|bebidas/],
];

const DEGELO: readonly [TipoDegelo, RegExp][] = [
  ['gas_quente', /gas quente|hot gas|inversao de ciclo/],
  ['eletrico', /eletric|resistencia/],
  ['natural', /degelo natural|natural|por parada|parada do compressor|degelo por ar|off ?cycle|sem resistencia/],
];

const RE = {
  degelo: /degel/,
  fimDegelo: /fim d[eo] degelo|termin|encerr|acaba|finaliz|para o degelo|sai do degelo/,
  alarme: /alarme/,
  alta: /alta|maxim|acima|superior/,
  baixa: /baixa|minim|abaixo|inferior/,
  diferencial: /diferencial|histerese|banda/,
  setpoint: /setpoint|set point|\bsp\b|temperatura|trabalh|manter|a$/,
  intervalo: /cada|intervalo|de \S+ em|entre (os )?degelos/,
  duracao: /dura|tempo de degelo|degelo de|por$|maximo|max\b/,
  gotejamento: /gotej|dren|escorr|pingar/,
  compressor: /compressor|protecao|retardo|religa|desligad|atraso|partida|espera/,
  ventilador: /ventilador|ventoinha|forcador|motor do evaporador/,
  retornoVent: /volta|retorn|religa|liga (so )?(depois|abaixo|quando)/,
  porDia: /dia|24 ?h|diari/,
};

/** Lê o texto do técnico e devolve o que foi entendido. */
export function interpretarTexto(texto: string): Interpretacao {
  const t = normalizar(texto);
  const pedido: Pedido = {};
  const trechos: Interpretacao['trechos'] = {};
  const ignorados: string[] = [];
  if (!t) return { pedido, trechos, ignorados };

  const por = <K extends CampoPedido>(campo: K, valor: Pedido[K], trecho: string) => {
    // Campo já preenchido: o mesmo valor dito de novo conta como entendido; um valor diferente fica de fora.
    if (pedido[campo] !== undefined) return pedido[campo] === valor;
    pedido[campo] = valor;
    trechos[campo] = trecho.trim();
    return true;
  };

  for (const [a, re] of APLIC) {
    const m = t.match(re);
    if (m) {
      // A palavra inteira (congelados, cervejeira), para mostrar o que foi entendido.
      const ini = t.slice(0, m.index).search(/\S*$/);
      const fim = m.index! + m[0].length + t.slice(m.index! + m[0].length).search(/[^a-z]|$/);
      por('aplicacao', a, t.slice(ini, fim));
      break;
    }
  }

  for (const o of oracoes(t)) {
    const frase = o.texto.trim();
    const qs = quantidades(o.texto);

    // Palavras sem número: tipo de degelo, ventilador e sensores.
    if (pedido.degelo === undefined) {
      for (const [d, re] of DEGELO) if (re.test(frase) && (d !== 'natural' || RE.degelo.test(frase) || /parada/.test(frase))) { por('degelo', d, frase); break; }
    }
    if (tem(frase, RE.ventilador)) {
      if (/(desligad|parad|para|off|nao liga)\w* (no|durante o|com) degelo|(no|durante o) degelo\w* (desligad|parad)/.test(frase)) por('ventiladorNoDegelo', false, frase);
      else if (/ligad\w* (no|durante o) degelo|(no|durante o) degelo\w* ligad/.test(frase)) por('ventiladorNoDegelo', true, frase);
      if (/continu|sempre ligad|direto|o tempo todo|24 ?h/.test(frase)) por('ventilador', 'continuo', frase);
      else if (/junto|acompanha|com o compressor|liga com|ciclad|paralelo/.test(frase)) por('ventilador', 'com_compressor', frase);
    }
    if (/sem (sensor|sonda) (no|de|do) (evaporador|degelo)|(so|apenas|somente) (1 )?(sensor|sonda)( ambiente| de ambiente)?\b/.test(frase)) por('sensores', 1, frase);
    else if (/(sensor|sonda) (no|de|do) (evaporador|degelo)|com (sensor|sonda) (no|de) evaporador/.test(frase)) por('sensores', 2, frase);

    qs.forEach((q, i) => {
      const antes = o.texto.slice(i === 0 ? 0 : qs[i - 1].fim, q.inicio).trim();
      const depois = o.texto.slice(q.fim, i === qs.length - 1 ? o.texto.length : qs[i + 1].inicio).trim();
      const perto = `${antes} | ${depois}`;
      const ok = classificar(q, antes, depois, perto, frase, por);
      if (!ok && q.unidade !== '') ignorados.push(q.texto);
    });
  }
  return { pedido, trechos, ignorados };
}

type Por = <K extends CampoPedido>(campo: K, valor: Pedido[K], trecho: string) => boolean;

function classificar(q: Quantidade, antes: string, depois: string, perto: string, frase: string, por: Por): boolean {
  const v = q.valor;
  switch (q.unidade) {
    case 'C': {
      if (RE.alarme.test(perto)) {
        if (RE.alta.test(perto)) return por('alarmeAltaC', v, frase);
        if (RE.baixa.test(perto)) return por('alarmeBaixaC', v, frase);
        return false;
      }
      if (RE.fimDegelo.test(antes) || (RE.degelo.test(antes) && /\bate\b|\ba\b|em$/.test(antes))) return por('fimDegeloC', v, frase);
      if (RE.diferencial.test(antes) || RE.diferencial.test(depois.split(' ').slice(0, 3).join(' '))) return por('diferencial', Math.abs(v), frase);
      if (RE.ventilador.test(antes) && RE.retornoVent.test(antes)) return false;
      return por('setpoint', v, frase);
    }
    case 'min': case 'h': case 's': {
      const min = q.unidade === 'h' ? v * 60 : q.unidade === 's' ? v / 60 : v;
      if (RE.gotejamento.test(perto)) return por('gotejamentoMin', min, frase);
      if (RE.compressor.test(perto)) return por('retardoCompressorMin', min, frase);
      if (RE.alarme.test(perto)) return false;
      if (RE.intervalo.test(antes)) return por('intervaloDegeloH', min / 60, frase);
      if (RE.degelo.test(frase)) {
        if (RE.duracao.test(antes) || RE.duracao.test(depois.split(' ').slice(0, 3).join(' '))) return por('duracaoDegeloMin', min, frase);
        if (q.unidade === 'h') return por('intervaloDegeloH', v, frase);
        return por('duracaoDegeloMin', min, frase);
      }
      return false;
    }
    case 'vezes':
      if (RE.porDia.test(depois) || RE.porDia.test(antes)) return por('degelosPorDia', v, frase);
      return false;
    case 'sensores':
      if (v === 1 || v === 2) return por('sensores', v as 1 | 2, frase);
      return false;
    default:
      // Número sem unidade: só vale com a palavra certa logo antes (setpoint -18, diferencial 2).
      if (RE.diferencial.test(antes)) return por('diferencial', Math.abs(v), frase);
      if (/setpoint|set point|\bsp\b/.test(antes)) return por('setpoint', v, frase);
      return false;
  }
}
