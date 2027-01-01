/**
 * Tema Manifold: as quatro abas, as telas que abrem por cima delas e as ferramentas com a busca.
 * Aqui só há dados e regras (sem desenho), para dar para conferir em teste.
 */
import { useState } from 'preact/hooks';
import type { NomeIcone } from '../comp/Icone';
import type { TelaDica } from '../dicas';
import { SUBTELAS, type Subtela } from '../mais/Ajustes';
import { normalizar } from '../buscaFluido';

export type AbaManifold = 'inicio' | 'medir' | 'ferramentas' | 'servicos';
export type FichaMedir = 'pressoes' | 'vacuo' | 'eletrica';
export type FichaServicos = 'agenda' | 'historico' | 'equipamentos';

/** Onde o técnico está: a aba e a ficha aberta em Medir e em Serviços. */
export interface Lugar { aba: AbaManifold; medir: FichaMedir; servicos: FichaServicos }
export const LUGAR_INICIAL: Lugar = { aba: 'inicio', medir: 'pressoes', servicos: 'agenda' };

export const ABAS_MANIFOLD: readonly { id: AbaManifold; nome: string; icone: NomeIcone }[] = [
  { id: 'inicio', nome: 'Início', icone: 'casa' },
  { id: 'medir', nome: 'Medir', icone: 'medir' },
  { id: 'ferramentas', nome: 'Ferramentas', icone: 'ferramenta' },
  { id: 'servicos', nome: 'Serviços', icone: 'agenda' },
];
export const FICHAS_MEDIR: readonly { id: FichaMedir; nome: string }[] = [
  { id: 'pressoes', nome: 'Pressões' }, { id: 'vacuo', nome: 'Vácuo' }, { id: 'eletrica', nome: 'Elétrica' },
];
export const FICHAS_SERVICOS: readonly { id: FichaServicos; nome: string }[] = [
  { id: 'agenda', nome: 'Agenda' }, { id: 'historico', nome: 'Histórico' }, { id: 'equipamentos', nome: 'Equipamentos' },
];

export type Ferramenta =
  | 'pt' | 'fluido' | 'linha' | 'estatica' | 'equalizar' | 'vet' | 'compressores' | 'controladores' | 'simulador' | 'carga' | 'camara' | 'adega3d' | 'vinhos' | 'projetos';

export interface OpcaoFerramenta {
  id: Ferramenta;
  nome: string;
  icone: NomeIcone;
  /** Outras palavras que o técnico pode digitar para achar. */
  palavras: string;
  /** Usa fluido, unidade e altitude: mostra a linha do sistema no topo. */
  comSistema?: boolean;
}

export const GRUPOS_FERRAMENTAS: readonly { nome: string; itens: readonly OpcaoFerramenta[] }[] = [
  { nome: 'Fluido', itens: [
    { id: 'pt', nome: 'Pressão e temperatura', icone: 'tabela', palavras: 'pxt p×t pt régua tabela saturação conversão bolha orvalho evaporação condensação', comSistema: true },
    { id: 'fluido', nome: 'Ficha do fluido', icone: 'gota', palavras: 'gás refrigerante óleo gwp composição botija classe segurança glide' },
    { id: 'linha', nome: 'Linha de líquido', icone: 'subida', palavras: 'perda desnível subida coluna flash tubo', comSistema: true },
  ] },
  { nome: 'Testes no sistema', itens: [
    { id: 'estatica', nome: 'Pressão estática', icone: 'estatica', palavras: 'não condensáveis parado equalizado ar no sistema', comSistema: true },
    { id: 'equalizar', nome: 'Equalizar', icone: 'balanca', palavras: 'casamento capacidade componentes balanceamento', comSistema: true },
    { id: 'vet', nome: 'Válvula de expansão', icone: 'valvula', palavras: 'vet vee bulbo superaquecimento regulagem teste gelo', comSistema: true },
  ] },
  { nome: 'Catálogos e estudo', itens: [
    { id: 'compressores', nome: 'Compressores', icone: 'compressor', palavras: 'embraco tecumseh danfoss elgin copeland rla lra etiqueta modelo hp' },
    { id: 'controladores', nome: 'Controladores', icone: 'controlador', palavras: 'full gauge coel parâmetros diagrama bornes degelo termostato alarme ligação' },
    { id: 'simulador', nome: 'Simulador do ciclo', icone: 'ciclo', palavras: 'animação 3d compressor condensador evaporador', comSistema: true },
  ] },
  { nome: 'Projeto', itens: [
    { id: 'carga', nome: 'Carga térmica', icone: 'floco', palavras: 'adega câmara btu watts evaporador seleção' },
    { id: 'camara', nome: 'Câmara fria 3D', icone: 'planta', palavras: 'simulador carga térmica evaporadora condensadora motor hp ventiladores carne bebida porta' },
    { id: 'adega3d', nome: 'Adega 3D', icone: 'planta', palavras: 'simulador vinho garrafas carga térmica evaporadora serraff cave condensadora motor hp vidro' },
    { id: 'vinhos', nome: 'Vinhos da adega', icone: 'taca', palavras: 'temperatura de serviço tinto branco espumante' },
    { id: 'projetos', nome: 'Plantas e 3D', icone: 'planta', palavras: 'projeto pdf glb modelo obra visualizador' },
  ] },
];

export const FERRAMENTAS: readonly OpcaoFerramenta[] = GRUPOS_FERRAMENTAS.flatMap((g) => g.itens);
export const acharFerramenta = (id: string | null | undefined) => FERRAMENTAS.find((f) => f.id === id);

/** Ferramentas que combinam com o que foi digitado (todas as palavras, no nome ou nos apelidos). */
export function buscarFerramentas(texto: string): OpcaoFerramenta[] {
  const partes = texto.split(/\s+/).map(normalizar).filter(Boolean);
  if (partes.length === 0) return [];
  const nota = (f: OpcaoFerramenta) => (partes.every((p) => normalizar(f.nome).includes(p)) ? 0 : 1);
  return FERRAMENTAS
    .filter((f) => { const alvo = [f.nome, ...f.palavras.split(' ')].map(normalizar).join(' '); return partes.every((p) => alvo.includes(p)); })
    .sort((a, b) => nota(a) - nota(b));
}

/** Telas que abrem por cima de uma aba, com Voltar no topo (além das de Ajustes). */
export const TITULOS_TELAS = {
  ajustes: 'Ajustes',
  instrumentos: 'Instrumentos',
  faixas: 'Faixas de SA e SR',
  relogio: 'Relógio',
  transmissao: 'Transmitir leituras',
  foto: 'Leitura por foto (IA)',
  bluetooth: 'Captura do Bluetooth',
  resultado: 'Resultado',
  leituras: 'Mais leituras',
  grafico: 'Gráfico',
  gravacao: 'Gravando agora',
  equipamento: 'Ficha do equipamento',
} as const;

export type TelaManifold = keyof typeof TITULOS_TELAS | Ferramenta;
export type Tela = Subtela | TelaManifold;

export const ehSubtela = (t: Tela | null | undefined): t is Subtela => !!t && t in SUBTELAS;

export function tituloDaTela(t: Tela): string {
  if (ehSubtela(t)) return SUBTELAS[t];
  return acharFerramenta(t)?.nome ?? TITULOS_TELAS[t as keyof typeof TITULOS_TELAS];
}

/** Telas que fazem parte de Ajustes (para "tela anterior" do relato não ser o próprio Ajustes). */
export const ehDeAjustes = (t: Tela | null): boolean =>
  ehSubtela(t) || t === 'ajustes' || t === 'instrumentos' || t === 'faixas' || t === 'relogio' || t === 'transmissao' || t === 'foto' || t === 'bluetooth';

/** Título de cada aba no topo. Início mostra a data. */
export function tituloDaAba(aba: AbaManifold, hoje: Date): string {
  if (aba !== 'inicio') return ABAS_MANIFOLD.find((a) => a.id === aba)!.nome;
  const dia = hoje.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '');
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${hoje.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}`;
}

const DICA_DA_TELA: Partial<Record<Tela, TelaDica>> = {
  resultado: 'diag.resultado', estatica: 'diag.estatica', equalizar: 'diag.equalizar', pt: 'consulta.pt', linha: 'consulta.linha', vet: 'consulta.vet',
  faixas: 'consulta.faixas', vinhos: 'consulta.vinhos', simulador: 'consulta.simulador', compressores: 'consulta.compressores', controladores: 'consulta.controladores',
  carga: 'consulta.carga', camara: 'consulta.camara', adega3d: 'consulta.adega3d', projetos: 'consulta.projetos', instrumentos: 'aparelhos.vivo', gravacao: 'aparelhos.gravacoes', relogio: 'aparelhos.relogio', transmissao: 'aparelhos.transmissao',
  foto: 'aparelhos.foto', bluetooth: 'aparelhos.bluetooth', equipamento: 'servico.ficha',
};

/** Dica de uso do ponto em que o técnico está; null quando a tela não tem dica. */
export function dicaDoLugar(l: Lugar, tela: Tela | null): TelaDica | null {
  if (tela) return DICA_DA_TELA[tela] ?? null;
  if (l.aba === 'medir') return l.medir === 'pressoes' ? 'diag.leituras' : l.medir === 'vacuo' ? 'aparelhos.vacuometro' : 'aparelhos.alicate';
  if (l.aba === 'servicos') return l.servicos === 'agenda' ? 'servico.agenda' : l.servicos === 'historico' ? 'servico.atendimentos' : 'servico.equipamentos';
  return null;
}

/** As dicas de sempre, reunidas pelas quatro abas (para a Central de ajuda). */
export const DICAS_POR_ABA_MANIFOLD: { id: string; nome: string; telas: { tela: TelaDica; nome: string }[] }[] = [
  { id: 'medir', nome: 'Medir', telas: [
    { tela: 'diag.leituras', nome: 'Pressões' }, { tela: 'aparelhos.vacuometro', nome: 'Vácuo' }, { tela: 'aparelhos.alicate', nome: 'Elétrica' },
    { tela: 'diag.resultado', nome: 'Resultado' } ] },
  { id: 'ferramentas', nome: 'Ferramentas', telas: FERRAMENTAS.flatMap((f) => { const tela = DICA_DA_TELA[f.id]; return tela ? [{ tela, nome: f.nome }] : []; }) },
  { id: 'servicos', nome: 'Serviços', telas: [
    { tela: 'servico.agenda', nome: 'Agenda' }, { tela: 'servico.atendimentos', nome: 'Histórico' }, { tela: 'aparelhos.gravacoes', nome: 'Gravação' },
    { tela: 'servico.equipamentos', nome: 'Equipamentos' }, { tela: 'servico.ficha', nome: 'Ficha do equipamento' } ] },
  { id: 'ajustes', nome: 'Ajustes', telas: [
    { tela: 'aparelhos.vivo', nome: 'Instrumentos' }, { tela: 'consulta.faixas', nome: 'Faixas' }, { tela: 'aparelhos.relogio', nome: 'Relógio' }, { tela: 'aparelhos.transmissao', nome: 'Transmitir leituras' },
    { tela: 'aparelhos.foto', nome: 'Leitura por foto' }, { tela: 'aparelhos.bluetooth', nome: 'Captura do Bluetooth' } ] },
];

/* ---------- Usadas por último ---------- */
export const CHAVE_FERRAMENTAS = 'refrigeracao.ferramentas.v1';
/** Antes de o técnico usar alguma, o Início mostra estas. */
const PRIMEIRAS: readonly Ferramenta[] = ['pt', 'controladores', 'compressores'];

export function lerUsadas(guardado: string | null): Ferramenta[] {
  try {
    const x = JSON.parse(guardado ?? '[]') as unknown;
    const ids = Array.isArray(x) ? x.filter((i): i is Ferramenta => typeof i === 'string' && !!acharFerramenta(i)) : [];
    return [...new Set([...ids, ...PRIMEIRAS])].slice(0, 3);
  } catch { return [...PRIMEIRAS]; }
}

export const registrarUso = (lista: readonly Ferramenta[], id: Ferramenta): Ferramenta[] => [id, ...lista.filter((x) => x !== id)].slice(0, 3);

export function useUsadas(): [Ferramenta[], (id: Ferramenta) => void] {
  const [l, setL] = useState<Ferramenta[]>(() => { try { return lerUsadas(localStorage.getItem(CHAVE_FERRAMENTAS)); } catch { return lerUsadas(null); } });
  return [l, (id) => setL((x) => {
    const n = registrarUso(x, id);
    try { localStorage.setItem(CHAVE_FERRAMENTAS, JSON.stringify(n)); } catch { /* sem armazenamento: vale só até fechar */ }
    return n;
  })];
}
