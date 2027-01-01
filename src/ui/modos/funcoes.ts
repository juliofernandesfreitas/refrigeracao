/**
 * Tema Modos: todas as funções do app, com o lugar delas em cada modo. Aqui não há tela nova: cada uma leva a uma que já existe.
 * O teste confere que nenhuma tela do app fica sem caminho.
 */
import type { Ferramenta, FichaMedir, FichaServicos, Lugar, Tela } from '../manifold/telas';

export interface AcoesModos {
  /** Abre uma tela por cima, com Voltar. */
  abrir: (t: Tela, arg?: string) => void;
  /** Vai para Medir ou Serviços, na ficha certa. */
  lugar: (l: Partial<Lugar>) => void;
  /** Resultado do diagnóstico; sem as quatro leituras, leva a Medir. */
  resultado: () => void;
  equipamento: () => void; fluido: () => void; salvar: () => void; relatar: () => void;
  /** Ficha de um aparelho cadastrado. */
  ficha: (id: string) => void;
  pausar: () => void;
}
type Ir = (a: AcoesModos) => void;
/** Módulos que têm lugar próprio para cada função: Bancada (a), Supervisório (c), Visita (d), Central (e), câmara 3D (h) e Foco (i). */
export type Letra = 'a' | 'c' | 'd' | 'e' | 'h' | 'i';
export interface Funcao { nome: string; tb: string; a: string; c: string; d: string; ir: Ir }
const F = (nome: string, tb: string, a: string, c: string, d: string, ir: Ir): Funcao => ({ nome, tb, a, c, d, ir });
const tela = (t: Tela | Ferramenta): Ir => (a) => a.abrir(t);
const medir = (m: FichaMedir): Ir => (a) => a.lugar({ aba: 'medir', medir: m });
const servicos = (s: FichaServicos): Ir => (a) => a.lugar({ aba: 'servicos', servicos: s });
const resultado: Ir = (a) => a.resultado();

export const FUNCOES: readonly Funcao[] = [
  F('Leituras digitadas', 'manual pressão temperatura', 'Pressões', 'Compressor', 'Medir', medir('pressoes')),
  F('Leitura por foto (IA)', 'câmera manifold', 'Pressões', 'Compressor', 'Medir', tela('foto')),
  F('Vacuômetro', 'vácuo mícrons desidratação', 'Vácuo', 'Linha de sucção', 'Medir', medir('vacuo')),
  F('Alicate amperímetro', 'corrente tensão elétrica', 'Elétrica', 'Compressor', 'Medir', medir('eletrica')),
  F('Gravações', 'datalog histórico curva', 'Pressões', 'Sistema', 'Medir', servicos('historico')),
  F('Gráfico', 'tendência curva tempo', 'Pressões', 'Sistema', 'Entender', tela('grafico')),
  F('Relógio', 'galaxy watch pulso', 'Ajustes', 'Sistema', 'Medir', tela('relogio')),
  F('Transmitir leituras', 'outro celular internet link acompanhar compartilhar', 'Ajustes', 'Sistema', 'Medir', tela('transmissao')),
  F('Captura Bluetooth', 'registro sinal aparelho', 'Ajustes', 'Sistema', 'Medir', tela('bluetooth')),
  F('Instrumentos', 'conectar bluetooth manifold vacuômetro alicate relógio', 'Ajustes', 'Sistema', 'Chegar', tela('instrumentos')),
  F('Resultado do diagnóstico', 'falha hipótese causa', 'Pressões', 'Sistema', 'Entender', resultado),
  F('Contestar e debater com a IA', 'opinião hipótese', 'Pressões', 'Sistema', 'Entender', resultado),
  F('Sintomas do cliente', 'relato queixa', 'Serviço', 'Sistema', 'Chegar', medir('pressoes')),
  F('Mais leituras', 'ajuda ponto sensor como medir temperatura ar corrente', 'Pressões', 'Sistema', 'Medir', tela('leituras')),
  F('Pressão estática', 'parado não condensáveis', 'Pressões', 'Condensador', 'Entender', tela('estatica')),
  F('Equalizar', 'balanceamento capacidade', 'Pressões', 'Sistema', 'Entender', tela('equalizar')),
  F('Pressão e temperatura', 'p×t régua tabela saturação', 'Consulta', 'Linha de sucção', 'Entender', tela('pt')),
  F('Ficha do fluido', 'gás óleo gwp glide segurança', 'Consulta', 'Linha de líquido', 'Chegar', tela('fluido')),
  F('Linha de líquido', 'perda desnível flash', 'Consulta', 'Linha de líquido', 'Entender', tela('linha')),
  F('Válvula de expansão', 'vet bulbo regulagem', 'Consulta', 'Válvula de expansão', 'Agir', tela('vet')),
  F('Faixas de referência', 'sa sr limites', 'Consulta', 'Válvula de expansão', 'Entender', tela('faixas')),
  F('Compressores', 'embraco tecumseh danfoss modelo', 'Consulta', 'Compressor', 'Agir', tela('compressores')),
  F('Controladores', 'full gauge parâmetros degelo diagrama', 'Consulta', 'Câmara', 'Agir', tela('controladores')),
  F('Carga térmica', 'watts btu câmara adega', 'Consulta', 'Câmara', 'Agir', tela('carga')),
  F('Câmara fria 3D', 'simulador carga térmica evaporadora condensadora motor hp', 'Consulta', 'Câmara', 'Agir', tela('camara')),
  F('Adega 3D', 'simulador vinho garrafas carga térmica evaporadora serraff cave motor hp vidro', 'Consulta', 'Adega', 'Agir', tela('adega3d')),
  F('Vinhos da adega', 'temperatura serviço', 'Consulta', 'Câmara', 'Chegar', tela('vinhos')),
  F('Projetos e 3D', 'planta pdf modelo', 'Consulta', 'Câmara', 'Chegar', tela('projetos')),
  F('Simulador do ciclo', 'vulkan canvas animação', 'Consulta', 'Sistema', 'Entender', tela('simulador')),
  F('Agenda', 'visita data hora', 'Serviço', 'Equipamentos', 'Chegar', servicos('agenda')),
  F('Atendimentos', 'histórico visitas', 'Serviço', 'Equipamentos', 'Registrar', servicos('historico')),
  F('Equipamentos', 'cadastro cliente aparelho ficha', 'Serviço', 'Equipamentos', 'Chegar', servicos('equipamentos')),
  F('Comparar visitas', 'antes depois', 'Serviço', 'Equipamentos', 'Registrar', servicos('equipamentos')),
  F('Salvar atendimento', 'registrar guardar', 'Serviço', 'Sistema', 'Registrar', (a) => a.salvar()),
  F('Sistema, unidade e altitude', 'configurar bar psi', 'Ajustes', 'Sistema', 'Chegar', (a) => a.equipamento()),
  F('Aparência', 'tema claro escuro barra', 'Ajustes', 'Equipamentos', 'Registrar', tela('aparencia')),
  F('Dados e exportação', 'backup csv', 'Ajustes', 'Equipamentos', 'Registrar', tela('dados')),
  F('Relatar problema', 'erro sugestão', 'Ajustes', 'Equipamentos', 'Registrar', (a) => a.relatar()),
  F('Ajuda', 'dúvida perguntas', 'Ajustes', 'Equipamentos', 'Registrar', tela('ajuda')),
  F('Atualizações e novidades', 'versão apk', 'Ajustes', 'Equipamentos', 'Registrar', tela('atualizacoes')),
  F('Sobre o app', 'versão licença', 'Ajustes', 'Equipamentos', 'Registrar', tela('sobre')),
  F('Todos os ajustes', 'configuração modo de teste gravar sozinho', 'Ajustes', 'Equipamentos', 'Registrar', tela('ajustes')),
];
const MESA: Record<string, string> = { Pressões: 'Medição', Vácuo: 'Medição', Elétrica: 'Medição', Consulta: 'Biblioteca', Serviço: 'Operação', Ajustes: 'Configuração' };
/** Foco: quatro assuntos simples, a partir do assunto da Bancada. */
const SIMPLES: Record<string, string> = { Pressões: 'Medir', Vácuo: 'Medir', Elétrica: 'Medir', Consulta: 'Consultar', Serviço: 'Atender', Ajustes: 'Ajustar' };
/** Câmara 3D: a peça, a unidade externa ou o local inteiro. */
const NO_3D: Record<string, string> = { Equipamentos: 'Local', Sistema: 'Unidade' };
export const lugarDa = (f: Funcao, p: Letra): string => (p === 'e' ? MESA[f.a] : p === 'i' ? SIMPLES[f.a] : p === 'h' ? NO_3D[f.c] ?? f.c : f[p]);
export const noLugar = (p: Letra, onde: string) => FUNCOES.filter((f) => lugarDa(f, p) === onde);
export const limpo = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** O que uma função pede ao app, em texto: serve para achar qual função corresponde à tela aberta. */
function destino(f: Funcao): string {
  let d = ''; const nada = (n: string) => () => { d = n; };
  f.ir({ abrir: (t) => { d = t; }, lugar: (l) => { d = `${l.aba}:${l.medir ?? l.servicos ?? ''}`; }, resultado: nada('resultado'), equipamento: nada('equipamento'), fluido: nada('fluido'), salvar: nada('salvar'), relatar: nada('relatar'), ficha: nada('ficha'), pausar: nada('pausar') });
  return d;
}
const IRMAS: Partial<Record<Tela, Tela>> = { gravacao: 'grafico', relatos: 'ajuda' };
/** A função que levou à tela aberta, para a navegação de cada modo marcar onde a pessoa está. */
export function funcaoAberta(t: Tela | null, l: Lugar): Funcao | undefined {
  if (t === 'equipamento' || (!t && l.aba === 'servicos')) { const nome = t || l.servicos === 'equipamentos' ? 'Equipamentos' : l.servicos === 'historico' ? 'Atendimentos' : 'Agenda'; return FUNCOES.find((f) => f.nome === nome); }
  const alvo = t ?? (l.aba === 'medir' ? `medir:${l.medir}` : l.aba === 'servicos' ? `servicos:${l.servicos}` : 'pt');
  return FUNCOES.find((f) => destino(f) === alvo) ?? (t && IRMAS[t] ? FUNCOES.find((f) => destino(f) === IRMAS[t]) : undefined);
}
