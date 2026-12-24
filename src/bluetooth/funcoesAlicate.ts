/**
 * Blocos de função do CMS061, na ordem em que a tecla Função (Select) passa por eles, tirada do registro do Bluetooth do
 * aparelho. O alicate não tem comando para ir direto a uma função: o app aperta Função e confere a leitura a cada passo.
 */
import type { LeituraAlicate } from './cms061';

export type PosicaoFuncao = 'adc' | 'aac' | 'vdc' | 'vac' | 'mvdc' | 'mvac' | 'ohm' | 'continuidade' | 'diodo' | 'cap' | 'hz' | 'ncv';

export const NOME_POSICAO: Record<PosicaoFuncao, string> = {
  adc: 'A DC', aac: 'A AC', vdc: 'V DC', vac: 'V AC', mvdc: 'mV DC', mvac: 'mV AC',
  ohm: 'Resistência', continuidade: 'Continuidade', diodo: 'Diodo', cap: 'Capacitância', hz: 'Frequência', ncv: 'NCV',
};

const BLOCOS: readonly (readonly PosicaoFuncao[])[] = [
  ['adc', 'aac'],
  ['vdc', 'vac', 'mvdc', 'mvac'],
  ['ohm', 'continuidade', 'diodo'],
  ['cap', 'hz', 'ncv'],
];

/** Onde o alicate está; null no osciloscópio e em função desconhecida. */
export function posicaoDe(l: LeituraAlicate): PosicaoFuncao | null {
  if (l.osciloscopio) return null;
  const f = l.funcao;
  if (f === 'vdc' || f === 'vac') return l.unidade.startsWith('m') ? `m${f}` : f;
  if (f === 'duty') return 'hz';
  return f === 'osciloscopio' || f === 'outra' ? null : f;
}

/** Tecla do alicate que abre cada bloco, na mesma ordem de BLOCOS. O app não tem comando para elas: só indica qual apertar. */
export const TECLAS_F = [
  { tecla: 'F1', funcoes: 'Corrente DC e AC' },
  { tecla: 'F2', funcoes: 'Tensão em V e mV, DC e AC' },
  { tecla: 'F3', funcoes: 'Resistência, Continuidade e Diodo' },
  { tecla: 'F4', funcoes: 'Capacitância, Frequência e NCV' },
] as const;
export const teclaFDe = (p: PosicaoFuncao) => TECLAS_F[BLOCOS.findIndex((b) => b.includes(p))].tecla;

export const blocoDe = (p: PosicaoFuncao): readonly PosicaoFuncao[] => BLOCOS.find((b) => b.includes(p))!;

export function proximaFuncao(p: PosicaoFuncao): PosicaoFuncao {
  const b = blocoDe(p);
  return b[(b.indexOf(p) + 1) % b.length];
}

/** Acima disso (V) nas pontas, o app não passa pelos mV. */
const TENSAO_NAS_PONTAS_V = 1;

/** Tensão nas pontas e o caminho até `alvo` passa por mV: o técnico tira as pontas antes. */
export function precisaTirarPontas(l: LeituraAlicate, alvo: PosicaoFuncao): boolean {
  const p = posicaoDe(l);
  if ((p !== 'vdc' && p !== 'vac') || (l.valor !== null && Math.abs(l.valor) <= TENSAO_NAS_PONTAS_V)) return false;
  for (let q: PosicaoFuncao = p; q !== alvo;) { q = proximaFuncao(q); if (q === 'mvdc' || q === 'mvac') return true; }
  return false;
}

/** Quanto espera a leitura mudar depois de cada toque (ms): o alicate leva até uns 500. */
export const ESPERA_FUNCAO_MS = 2000;
const OLHAR_MS = 100;

export type FimDaTroca = 'chegou' | 'nao-mudou' | 'nao-recebeu' | 'pontas' | 'caiu' | 'manual';

export interface MaosNoAlicate {
  ler: () => LeituraAlicate | null;
  apertar: () => Promise<boolean>;
  esperar: (ms: number) => Promise<void>;
}

/** Aperta Função até chegar em `alvo`, sempre dentro do bloco. Para no primeiro toque sem resposta. */
export async function irParaFuncao(alvo: PosicaoFuncao, o: MaosNoAlicate): Promise<FimDaTroca> {
  for (let toques = 0; ; toques++) {
    const l = o.ler();
    if (!l) return 'caiu';
    const p = posicaoDe(l);
    if (p === alvo) return 'chegou';
    // Saiu do bloco (mexeram no alicate) ou deu a volta inteira sem achar.
    if (!p || !blocoDe(p).includes(alvo) || toques >= blocoDe(p).length) return 'nao-mudou';
    if (precisaTirarPontas(l, alvo)) return 'pontas';
    if (!(await o.apertar())) return 'nao-recebeu';
    for (let t = 0; ; t += OLHAR_MS) {
      const n = o.ler();
      if (!n) return 'caiu';
      if (posicaoDe(n) !== p) break;
      if (t >= ESPERA_FUNCAO_MS) return 'nao-mudou';
      await o.esperar(OLHAR_MS);
    }
  }
}

/** Funções em que o alicate escolhe a escala sozinho; mV AC, continuidade, diodo e NCV têm uma só. */
const COM_AUTO: readonly PosicaoFuncao[] = ['adc', 'aac', 'vdc', 'vac', 'mvdc', 'ohm', 'cap', 'hz'];
export const temAutomatico = (l: LeituraAlicate) => { const p = posicaoDe(l); return p !== null && COM_AUTO.includes(p); };

/**
 * Volta para a escala automática. Não há comando para isso (o toque demorado em Range não faz nada pelo Bluetooth), mas o
 * alicate volta para AUTO ao trocar de função: o app dá a volta no bloco até a mesma função e confere se o AUTO acendeu.
 */
export async function voltarAoAutomatico(o: MaosNoAlicate): Promise<FimDaTroca> {
  const l = o.ler();
  if (!l) return 'caiu';
  if (l.auto) return 'chegou';
  const p = posicaoDe(l);
  if (!p || !temAutomatico(l)) return 'manual';
  // Confere a volta inteira antes do primeiro toque, para não parar no meio, em outra função.
  const b = blocoDe(p);
  if (precisaTirarPontas(l, b[(b.indexOf(p) + b.length - 1) % b.length])) return 'pontas';
  for (const alvo of [proximaFuncao(p), p]) {
    const fim = await irParaFuncao(alvo, o);
    if (fim !== 'chegou') return fim;
  }
  for (let t = 0; ; t += OLHAR_MS) {
    const n = o.ler();
    if (!n) return 'caiu';
    if (n.auto) return 'chegou';
    if (t >= ESPERA_FUNCAO_MS) return 'manual';
    await o.esperar(OLHAR_MS);
  }
}
