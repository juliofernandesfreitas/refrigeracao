/**
 * Visita por voz: o Android escuta (reconhecimento de fala do Google, em português) e o texto falado vira os campos
 * de "Nova visita". Ex.: "cliente Padaria Central endereço Rua das Flores 120 serviço preventiva split amanhã às 14 horas".
 * O interpretador é puro (texto → dados) e nunca lança erro.
 */
import { diaDe } from './agenda';
import { limparTexto, type DadosLinkVisita } from './linkProfundo';

export type DadosDitado = DadosLinkVisita;

/** Minúsculas e sem acento, com o MESMO tamanho do texto original (para cortar os dois juntos). */
function dobrar(s: string): string {
  let r = '';
  for (const c of s) {
    const b = (c.normalize('NFD')[0] ?? c).toLowerCase();
    r += b.padEnd(c.length, ' ').slice(0, c.length);
  }
  return r;
}

const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const NUMEROS: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12,
};
const P = (n: number) => String(n).padStart(2, '0');

/** Dia AAAA-MM-DD de ano/mês/dia, ou '' se a data não existe. */
function montarDia(a: number, m: number, d: number): string {
  const t = new Date(a, m - 1, d);
  return t.getFullYear() === a && t.getMonth() === m - 1 && t.getDate() === d ? `${a}-${P(m)}-${P(d)}` : '';
}

function somar(hoje: Date, n: number): string {
  return diaDe(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + n));
}

/** Corta de `f` e de `o` o trecho achado pela expressão (que roda em `f`) e devolve os grupos. */
class Corte {
  constructor(public f: string, public o: string) {}
  tirar(re: RegExp): RegExpExecArray | null {
    const m = re.exec(this.f);
    if (!m) return null;
    const i = m.index, n = m[0].length;
    this.f = `${this.f.slice(0, i)} ${this.f.slice(i + n)}`;
    this.o = `${this.o.slice(0, i)} ${this.o.slice(i + n)}`;
    return m;
  }
}

function numero(x: string | undefined): number | null {
  if (!x) return null;
  if (/^\d+$/.test(x)) return Number(x);
  return NUMEROS[x] ?? null;
}

const NUM = '(\\d{1,2}|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze)';

/** Hora falada ("às 14 horas", "14h30", "2 e meia da tarde", "meio-dia") → HH:MM, ou ''. */
function extrairHora(c: Corte): string {
  let h: number | null = null, min = 0;
  let m: RegExpExecArray | null;
  if ((m = c.tirar(/\b(?:as |para as |pra as |pelas )?meio[- ]?dia\b/))) { h = 12; }
  else if ((m = c.tirar(new RegExp(`\\b${NUM}\\s*(?::|h|horas?)\\s*(\\d{2})?\\b(?:\\s*(?:min\\w*))?`)))) {
    h = numero(m[1]); min = m[2] ? Number(m[2]) : 0;
    if (!m[2]) { const e = c.tirar(/^\s*e\s+(meia|quinze|quarenta e cinco|vinte|dez|cinco)\b/); if (e) min = { meia: 30, quinze: 15, 'quarenta e cinco': 45, vinte: 20, dez: 10, cinco: 5 }[e[1]] ?? 0; }
  } else if ((m = c.tirar(new RegExp(`\\b(?:as|pelas|para as|pra as|por volta das|a partir das)\\s+${NUM}(?:\\s+e\\s+(meia|quinze|quarenta e cinco|(\\d{1,2})))?\\b`)))) {
    h = numero(m[1]);
    if (m[2]) min = m[2] === 'meia' ? 30 : m[2] === 'quinze' ? 15 : m[2] === 'quarenta e cinco' ? 45 : Number(m[2]);
  }
  if (h === null) return '';
  // "da tarde" / "da noite" empurram para depois do meio-dia; "da manhã" mantém.
  const per = c.tirar(/\s*(?:horas?\s+)?(?:da|de|pela)\s+(manha|tarde|noite|madrugada)\b/);
  if (per && (per[1] === 'tarde' || per[1] === 'noite') && h < 12) h += 12;
  return h > 23 || min > 59 ? '' : `${P(h)}:${P(min)}`;
}

/** Dia falado ("amanhã", "dia 10", "10 de janeiro", "segunda", "08/12") → AAAA-MM-DD, ou ''. */
function extrairDia(c: Corte, hoje: Date): string {
  let m: RegExpExecArray | null;
  if (c.tirar(/\bdepois de amanha\b/)) return somar(hoje, 2);
  if (c.tirar(/\bamanha\b/)) return somar(hoje, 1);
  if (c.tirar(/\bhoje\b/)) return somar(hoje, 0);
  if ((m = c.tirar(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))) {
    let a = m[3] ? Number(m[3]) : hoje.getFullYear();
    if (a < 100) a += 2000;
    let d = montarDia(a, Number(m[2]), Number(m[1]));
    if (d && !m[3] && d < diaDe(hoje)) d = montarDia(a + 1, Number(m[2]), Number(m[1]));
    return d;
  }
  if ((m = c.tirar(new RegExp(`\\b(?:no )?dia\\s+(\\d{1,2})(?:\\s+de\\s+(${MESES.join('|')}))?\\b`)))) {
    const d = Number(m[1]);
    const hojeDia = diaDe(hoje);
    if (m[2]) {
      const mes = MESES.indexOf(m[2]) + 1;
      const r = montarDia(hoje.getFullYear(), mes, d);
      return r && r < hojeDia ? montarDia(hoje.getFullYear() + 1, mes, d) : r;
    }
    // Só o número do dia: este mês, ou o próximo se já passou.
    const r = montarDia(hoje.getFullYear(), hoje.getMonth() + 1, d);
    if (r && r >= hojeDia) return r;
    const prox = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1);
    return montarDia(prox.getFullYear(), prox.getMonth() + 1, d);
  }
  if ((m = c.tirar(new RegExp(`\\b(?:na |no |nesta |neste |proxima |proximo )?(${SEMANA.join('|')})(?:[- ]feira)?\\b`)))) {
    const alvo = SEMANA.indexOf(m[1]);
    const passo = ((alvo - hoje.getDay() + 7) % 7) || 7;
    return somar(hoje, passo);
  }
  return '';
}

const ROTULOS: [keyof DadosDitado, string][] = [
  ['cliente', 'cliente'], ['endereco', 'endereco'], ['servico', 'servico'], ['obs', 'observacoes?|observacao|obs'],
];

function aparar(x: string): string {
  let s = x;
  for (let i = 0; i < 6; i++) {
    const t = s.replace(/^[\s,.;:–-]+|[\s,.;:–-]+$/g, '')
      .replace(/^(?:é|e|do|da|de|no|na)\s+(?=\S)/i, '')
      .replace(/\s+(?:e|no|na|em|para|pra|de|do|da|as|às|a|o)$/i, '');
    if (t === s) break;
    s = t;
  }
  return limparTexto(s);
}

/**
 * Interpreta o que foi falado. Rótulos ("cliente…", "endereço…", "serviço…", "observação…") separam os campos;
 * dia e hora são achados em qualquer parte da frase. Sem rótulo, o começo da frase é o cliente.
 */
export function interpretarDitado(fala: string | null | undefined, hoje: Date = new Date()): DadosDitado {
  const vazio: DadosDitado = { cliente: '', endereco: '', servico: '', dia: '', hora: '', obs: '' };
  if (typeof fala !== 'string' || !fala.trim()) return vazio;
  try {
    const bruto = fala.normalize('NFC');
    const c = new Corte(dobrar(bruto), bruto);
    const hora = extrairHora(c);
    const dia = extrairDia(c, hoje);

    // "agendar nova visita para …" no começo não faz parte do nome.
    c.tirar(/^\s*(?:(?:agendar|marcar|criar|anotar|registrar|adicionar)\s+)?(?:(?:uma|a)\s+)?(?:nova\s+)?visita\s*(?:(?:para|pra|no|na|ao|do|da|de|com|em)\s+)?/);

    const achados: { campo: keyof DadosDitado; ini: number; fim: number }[] = [];
    for (const [campo, re] of ROTULOS) {
      const r = new RegExp(`\\b(?:${re})\\b`, 'g');
      let m: RegExpExecArray | null;
      while ((m = r.exec(c.f))) achados.push({ campo, ini: m.index, fim: m.index + m[0].length });
    }
    achados.sort((a, b) => a.ini - b.ini);

    const r = { ...vazio, dia, hora };
    const antes = aparar(c.o.slice(0, achados[0]?.ini ?? c.o.length));
    achados.forEach((a, i) => {
      const v = aparar(c.o.slice(a.fim, achados[i + 1]?.ini ?? c.o.length));
      if (v && !r[a.campo]) r[a.campo] = a.campo === 'obs' ? limparTexto(v, 2000) : v;
    });
    if (antes) {
      if (!r.cliente) r.cliente = antes;
      else r.obs = r.obs ? `${antes}. ${r.obs}` : antes;
    }
    return r;
  } catch {
    return vazio;
  }
}

/** Algum campo foi entendido? */
export function entendeuAlgo(d: DadosDitado): boolean {
  return Object.values(d).some((v) => v !== '');
}

// ── Ponte com o microfone ──

interface PonteDitado {
  ouvir(o?: object): Promise<{ texto: string; naoOuviu?: boolean }>;
  parar(): Promise<void>;
  cancelar(): Promise<void>;
  addListener(evento: 'parcial', f: (e: { texto: string }) => void): Promise<{ remove: () => Promise<void> }>;
}

export type ResultadoOuvir = { texto: string } | { erro: string };

const MSG_GENERICA = 'Não consegui ouvir. Tente de novo.';

/** Frase de erro para a pessoa, a partir do código que o Android devolve. */
export function erroDeVoz(e: unknown): string {
  const x = e as { code?: string; message?: string } | null;
  switch (x?.code) {
    case 'permissao': return 'Sem permissão do microfone. Vá em Configurações › Apps › Refrigeração › Permissões e permita o Microfone.';
    case 'rede': return 'Sem internet para reconhecer a voz. Conecte e tente de novo.';
    case 'indisponivel': return 'Este celular não tem reconhecimento de voz. Instale ou ative o app Google.';
    case 'UNIMPLEMENTED': return 'Precisa instalar a versão nova do app (APK) para ditar.';
    default: return x?.message && /not implemented|unimplemented|not available/i.test(x.message)
      ? 'Precisa instalar a versão nova do app (APK) para ditar.' : MSG_GENERICA;
  }
}

let ponteAtiva: PonteDitado | null = null;

/** Termina de ouvir já (o que foi dito até aqui vira o resultado). */
export function pararDeOuvir() {
  void ponteAtiva?.parar().catch(() => undefined);
  parouNavegador?.();
}

let parouNavegador: (() => void) | null = null;

/**
 * Escuta uma frase. No Android usa o reconhecedor de fala direto (com o texto aparecendo enquanto fala);
 * no navegador, o reconhecimento do próprio navegador. `aoParcial` recebe o que já foi entendido.
 */
export async function ouvir(aoParcial?: (texto: string) => void): Promise<ResultadoOuvir> {
  let nativo = false;
  try {
    const { Capacitor, registerPlugin } = await import('@capacitor/core');
    nativo = Capacitor.isNativePlatform();
    if (nativo) {
      if (!Capacitor.isPluginAvailable('Ditado')) return { erro: 'Precisa instalar a versão nova do app (APK) para ditar.' };
      const p = registerPlugin<PonteDitado>('Ditado');
      ponteAtiva = p;
      const ouvinte = await p.addListener('parcial', (e) => aoParcial?.(e.texto)).catch(() => null);
      try {
        const r = await p.ouvir();
        if (r?.naoOuviu) return { erro: 'Não ouvi nada. Toque, espere o aviso e fale logo em seguida.' };
        return { texto: (r?.texto ?? '').trim() };
      } finally {
        void ouvinte?.remove();
        ponteAtiva = null;
      }
    }
  } catch (e) {
    return { erro: erroDeVoz(e) };
  }
  const W = window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any };
  const Rec = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  if (nativo || !Rec) return { erro: 'Este navegador não tem reconhecimento de voz.' };
  return new Promise((resolve) => {
    const rec = new Rec();
    let ultimo = '';
    rec.lang = 'pt-BR';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      ultimo = Array.from(e.results as ArrayLike<any>).map((r) => String(r?.[0]?.transcript ?? '')).join(' ').trim();
      aoParcial?.(ultimo);
    };
    rec.onerror = () => { parouNavegador = null; resolve({ erro: MSG_GENERICA }); };
    rec.onend = () => { parouNavegador = null; resolve({ texto: ultimo }); };
    parouNavegador = () => { try { rec.stop(); } catch { /* já parou */ } };
    try { rec.start(); } catch { parouNavegador = null; resolve({ erro: MSG_GENERICA }); }
  });
}
