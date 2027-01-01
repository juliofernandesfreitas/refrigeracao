/**
 * Dicas de uso: repositório central (offline) e preferências guardadas no celular.
 * Para incluir uma dica, acrescente um item em DICAS com a tela de destino; nada mais precisa mudar.
 * Chave própria no armazenamento ("refrigeracao.dicas.v1"): entra na cópia de dados sem mexer em outras chaves.
 */
import { useEffect, useState } from 'preact/hooks';
import type { NomeIcone } from './comp/Icone';

/** Telas que têm dicas: "aba.ficha". */
export type TelaDica =
  | 'diag.leituras' | 'diag.resultado' | 'diag.estatica' | 'diag.equalizar'
  | 'consulta.pt' | 'consulta.linha' | 'consulta.vet' | 'consulta.faixas' | 'consulta.vinhos' | 'consulta.simulador' | 'consulta.compressores' | 'consulta.controladores' | 'consulta.carga' | 'consulta.camara' | 'consulta.adega3d' | 'consulta.projetos'
  | 'aparelhos.vivo' | 'aparelhos.vacuometro' | 'aparelhos.alicate' | 'aparelhos.gravacoes' | 'aparelhos.relogio' | 'aparelhos.transmissao' | 'aparelhos.foto' | 'aparelhos.bluetooth'
  | 'servico.agenda' | 'servico.atendimentos' | 'servico.equipamentos' | 'servico.ficha';

export interface Dica {
  /** Identificador único e estável (é o que fica guardado como "já dispensada"). */
  id: string;
  tela: TelaDica;
  icone: NomeIcone;
  titulo: string;
  /** Texto objetivo: até 3 linhas na tela. */
  texto: string;
}

export const DICAS: readonly Dica[] = [
  // Diagnóstico
  { id: 'diag-leituras-ordem', tela: 'diag.leituras', icone: 'diagnostico', titulo: 'Comece pelo manifold',
    texto: 'Preencha baixa, alta e as duas pinças com o sistema estável. O resultado aparece sozinho assim que as quatro leituras estão completas.' },
  { id: 'diag-leituras-sintoma', tela: 'diag.leituras', icone: 'alerta', titulo: 'Use o relato do cliente',
    texto: 'Escolher o sintoma sobe as leituras que mais ajudam e marca no resultado as causas que combinam com o relato.' },
  { id: 'diag-resultado-causas', tela: 'diag.resultado', icone: 'ok', titulo: 'Confira as causas na ordem',
    texto: 'O app lista até três causas prováveis e o que conferir em cada uma. Comece pela primeira e meça de novo depois de cada ajuste.' },
  { id: 'diag-estatica-nc', tela: 'diag.estatica', icone: 'estatica', titulo: 'Teste de não condensáveis',
    texto: 'Com o sistema desligado por tempo suficiente para equalizar, informe a pressão e a temperatura ambiente. Diferença grande indica gás estranho.' },
  { id: 'diag-equalizar-casamento', tela: 'diag.equalizar', icone: 'circuito', titulo: 'Casamento dos componentes',
    texto: 'Usa as leituras do Diagnóstico e o ar de retorno e do condensador. As capacidades de catálogo são opcionais e deixam a análise mais completa.' },
  // Consulta
  { id: 'consulta-pt-conversao', tela: 'consulta.pt', icone: 'tabela', titulo: 'Pressão e temperatura',
    texto: 'Digite a pressão para ver a temperatura de saturação, ou o contrário. Nas misturas, use orvalho para superaquecimento e bolha para sub-resfriamento.' },
  { id: 'consulta-linha-liquido', tela: 'consulta.linha', icone: 'valvula', titulo: 'Linha de líquido',
    texto: 'Informe as leituras da linha para conferir se o líquido chega à expansão sem perda excessiva de pressão ou formação de vapor.' },
  { id: 'consulta-vet-bulbo', tela: 'consulta.vet', icone: 'valvula', titulo: 'Antes de condenar a válvula',
    texto: 'Faça o teste do bulbo em gelo e depois aquecido. Se a válvula responde no teste, revise posição, contato e isolamento do bulbo.' },
  { id: 'consulta-faixas-editar', tela: 'consulta.faixas', icone: 'ajustes', titulo: 'Faixas editáveis',
    texto: 'Cada tipo de sistema tem suas faixas de referência. Ajuste os valores à realidade do equipamento e o diagnóstico passa a usá-los.' },
  { id: 'consulta-vinhos-adega', tela: 'consulta.vinhos', icone: 'taca', titulo: 'Temperatura de serviço',
    texto: 'Veja a faixa de cada tipo de vinho e grave-a como temperatura da adega para o diagnóstico usar a faixa certa.' },
  { id: 'consulta-simulador-ciclo', tela: 'consulta.simulador', icone: 'circuito', titulo: 'Ciclo ao vivo',
    texto: 'O simulador mostra o ciclo com as suas leituras. Toque em um componente para ver o que ele faz e o que a leitura indica.' },
  { id: 'consulta-compressores-busca', tela: 'consulta.compressores', icone: 'lupa', titulo: 'Ficha do compressor',
    texto: 'Digite o modelo da etiqueta, inteiro ou só um pedaço, sem se preocupar com espaço ou hífen. Toque em Copiar para levar a ficha ao orçamento ou à conversa.' },
  { id: 'consulta-controladores-busca', tela: 'consulta.controladores', icone: 'circuito', titulo: 'Funções do controlador',
    texto: 'Busque a controladora pelo nome ou modelo. Em Parâmetros busque pelo código (F01, r.d) ou palavra (degelo). Em Diagrama estão os bornes e o limite de cada relé.' },
  { id: 'consulta-camara-3d', tela: 'consulta.camara', icone: 'planta', titulo: 'Monte a câmara e veja o equipamento',
    texto: 'Em Medidas, ponha o tamanho; em Carga, marque os produtos. O desenho já carrega a evaporadora e a condensadora. No modo Livre você escolhe tudo.' },
  { id: 'consulta-adega-3d', tela: 'consulta.adega3d', icone: 'planta', titulo: 'Dez adegas para medir e mostrar ao cliente',
    texto: 'Escolha o modelo, acerte as medidas e veja a evaporadora, a condensadora e o motor que a carga pede.' },
  { id: 'consulta-carga-adega', tela: 'consulta.carga', icone: 'taca', titulo: 'Carga térmica da adega',
    texto: 'Preencha medidas, paredes e o ar em volta. Em Resultado vem a carga com a conta de cada parcela; em Equipamentos, o evaporador, o compressor e o condensador.' },
  { id: 'consulta-projetos', tela: 'consulta.projetos', icone: 'prancheta', titulo: 'Projetos da obra',
    texto: 'Plantas em PDF e modelos 3D em GLB abrem no visualizador. Arquivo recebido em conversa ou e-mail: toque nele e escolha Abrir com › Visualizador de Projeto.' },
  // Aparelhos
  { id: 'aparelhos-vivo-conectar', tela: 'aparelhos.vivo', icone: 'bluetooth', titulo: 'Manifold ao vivo',
    texto: 'Ligue o manifold digital e toque em Conectar. O app mostra pressões, saturação, SA e SR a cada segundo, sem digitar.' },
  { id: 'aparelhos-vacuometro-tempo', tela: 'aparelhos.vacuometro', icone: 'estatica', titulo: 'Acompanhe o vácuo',
    texto: 'Veja a pressão de vácuo e a temperatura de evaporação da água. Feche a válvula e confira se o vácuo se mantém antes de liberar o gás.' },
  { id: 'aparelhos-alicate-corrente', tela: 'aparelhos.alicate', icone: 'bluetooth', titulo: 'Alicate amperímetro',
    texto: 'Abrace um só condutor do compressor. Em corrente AC, o valor entra sozinho no Diagnóstico. Trocou a função no alicate, a tela acompanha.' },
  { id: 'aparelhos-gravacoes-sozinho', tela: 'aparelhos.gravacoes', icone: 'historico', titulo: 'Gravação automática',
    texto: 'Conectou o manifold, o vacuômetro ou o alicate, o app já grava. Ao desconectar, a gravação fica aqui com o gráfico, para abrir, anotar o local e enviar.' },
  { id: 'aparelhos-relogio-pulso', tela: 'aparelhos.relogio', icone: 'bluetooth', titulo: 'Leituras no pulso',
    texto: 'Com o app aberto no Galaxy Watch, as pressões, o SA, o SR e o vácuo aparecem no relógio sozinhos. Atualize o relógio por aqui.' },
  { id: 'aparelhos-transmissao-link', tela: 'aparelhos.transmissao', icone: 'transmitir', titulo: 'Leituras em outro celular',
    texto: 'Escolha o tempo, toque em Transmitir e mande o link. Quem abrir acompanha pelo navegador, sem mudar nada. Encerre quando terminar.' },
  { id: 'aparelhos-foto-visor', tela: 'aparelhos.foto', icone: 'camera', titulo: 'Foto do manifold',
    texto: 'Fotografe o visor de frente, sem reflexo. Se algum número sair errado, arraste os cantos até as bordas do visor e o app lê de novo.' },
  { id: 'aparelhos-bluetooth-captura', tela: 'aparelhos.bluetooth', icone: 'bluetooth', titulo: 'Captura Bluetooth',
    texto: 'Ferramenta para registrar os pacotes de um instrumento novo. Use quando precisar enviar os dados para dar suporte a outro modelo.' },
  // Serviço
  { id: 'servico-agenda-rota', tela: 'servico.agenda', icone: 'agenda', titulo: 'Rota do dia',
    texto: 'Ponha as visitas na ordem da rota. Use Cheguei e Saí para registrar o tempo de cada cliente e conferir as horas depois.' },
  { id: 'servico-atendimentos-salvar', tela: 'servico.atendimentos', icone: 'prancheta', titulo: 'Atendimentos salvos',
    texto: 'Salve o atendimento no fim do Resultado. Aqui você reabre, continua de onde parou ou envia o resumo ao cliente.' },
  { id: 'servico-equipamentos-cadastro', tela: 'servico.equipamentos', icone: 'local', titulo: 'Cadastre os aparelhos',
    texto: 'Com o aparelho cadastrado, cada visita entra no histórico dele e o app compara as leituras com as visitas anteriores.' },
  { id: 'servico-ficha-historico', tela: 'servico.ficha', icone: 'historico', titulo: 'Histórico do aparelho',
    texto: 'Veja os dados de placa, a tendência das leituras e compare duas visitas. Nova leitura abre o Diagnóstico já com o fluido do aparelho.' },
];

/** Nome de cada tela e da aba a que pertence, para a Central de ajuda. */
export const ABAS_DICAS: { id: string; nome: string; telas: { tela: TelaDica; nome: string }[] }[] = [
  { id: 'diag', nome: 'Diagnóstico', telas: [
    { tela: 'diag.leituras', nome: 'Leituras' }, { tela: 'diag.resultado', nome: 'Resultado' },
    { tela: 'diag.estatica', nome: 'Estática' }, { tela: 'diag.equalizar', nome: 'Equalizar' } ] },
  { id: 'consulta', nome: 'Consulta', telas: [
    { tela: 'consulta.pt', nome: 'P×T' }, { tela: 'consulta.linha', nome: 'Linha' }, { tela: 'consulta.vet', nome: 'VET' },
    { tela: 'consulta.faixas', nome: 'Faixas' }, { tela: 'consulta.vinhos', nome: 'Vinhos' }, { tela: 'consulta.simulador', nome: 'Simulador' }, { tela: 'consulta.compressores', nome: 'Compressores' },
    { tela: 'consulta.controladores', nome: 'Controladores' }, { tela: 'consulta.carga', nome: 'Carga térmica' }, { tela: 'consulta.camara', nome: 'Câmara fria 3D' }, { tela: 'consulta.adega3d', nome: 'Adega 3D' }, { tela: 'consulta.projetos', nome: 'Projetos' } ] },
  { id: 'aparelhos', nome: 'Aparelhos', telas: [
    { tela: 'aparelhos.vivo', nome: 'Ao vivo' }, { tela: 'aparelhos.vacuometro', nome: 'Vacuômetro' }, { tela: 'aparelhos.alicate', nome: 'Alicate' },
    { tela: 'aparelhos.gravacoes', nome: 'Gravações' },
    { tela: 'aparelhos.relogio', nome: 'Relógio' }, { tela: 'aparelhos.transmissao', nome: 'Transmitir' }, { tela: 'aparelhos.foto', nome: 'Foto (IA)' }, { tela: 'aparelhos.bluetooth', nome: 'Captura Bluetooth' } ] },
  { id: 'servico', nome: 'Serviço', telas: [
    { tela: 'servico.agenda', nome: 'Agenda' }, { tela: 'servico.atendimentos', nome: 'Atendimentos' },
    { tela: 'servico.equipamentos', nome: 'Equipamentos' }, { tela: 'servico.ficha', nome: 'Ficha do equipamento' } ] },
];

/** Qual conjunto de dicas vale para o ponto da navegação em que o técnico está (Ajustes não tem dicas). */
export function telaDaDica(p: { aba: string; ficha: string; resultado: boolean; equipamento: boolean }): TelaDica | null {
  if (p.aba === 'ajustes') return null;
  if (p.aba === 'diag' && p.resultado) return 'diag.resultado';
  if (p.aba === 'servico' && p.equipamento) return 'servico.ficha';
  const id = `${p.aba}.${p.ficha}`;
  return DICAS.some((d) => d.tela === id) ? (id as TelaDica) : null;
}

/** Dicas de uma tela, na ordem do repositório. */
export function dicasDaTela(tela: TelaDica): Dica[] {
  return DICAS.filter((d) => d.tela === tela);
}

/** Dicas da tela que ainda não foram dispensadas. */
export function pendentesDaTela(tela: TelaDica, dispensadas: readonly string[]): Dica[] {
  return dicasDaTela(tela).filter((d) => !dispensadas.includes(d.id));
}

export interface EstadoDicas {
  /** Exibição automática de dicas (padrão: ligada). */
  dicasAtivas: boolean;
  /** IDs das dicas que o usuário já dispensou. */
  dispensadas: string[];
}

export const CHAVE_DICAS = 'refrigeracao.dicas.v1';
export const ESTADO_PADRAO: EstadoDicas = { dicasAtivas: true, dispensadas: [] };

/** Lê o texto guardado; qualquer coisa fora do formato volta ao padrão (dicas ligadas, nenhuma dispensada). */
export function lerEstadoDicas(guardado: string | null): EstadoDicas {
  if (!guardado) return ESTADO_PADRAO;
  try {
    const x = JSON.parse(guardado) as unknown;
    if (typeof x !== 'object' || x === null || Array.isArray(x)) return ESTADO_PADRAO;
    const o = x as Record<string, unknown>;
    const ids = Array.isArray(o.dispensadas) ? o.dispensadas.filter((i): i is string => typeof i === 'string') : [];
    return { dicasAtivas: o.dicasAtivas !== false, dispensadas: [...new Set(ids)] };
  } catch {
    return ESTADO_PADRAO;
  }
}

export function dispensar(e: EstadoDicas, ids: readonly string[]): EstadoDicas {
  return { ...e, dispensadas: [...new Set([...e.dispensadas, ...ids])] };
}

export function reexibirTodas(e: EstadoDicas): EstadoDicas {
  return { ...e, dispensadas: [] };
}

// Estado compartilhado: a tela, o "?" e Ajustes enxergam a mesma coisa sem passar props.
let estado: EstadoDicas | null = null;
const ouvintes = new Set<(e: EstadoDicas) => void>();

function atual(): EstadoDicas {
  if (!estado) {
    try { estado = lerEstadoDicas(localStorage.getItem(CHAVE_DICAS)); } catch { estado = ESTADO_PADRAO; }
  }
  return estado;
}

function mudar(f: (e: EstadoDicas) => EstadoDicas): void {
  estado = f(atual());
  try { localStorage.setItem(CHAVE_DICAS, JSON.stringify(estado)); } catch { /* sem armazenamento: vale só até fechar o app */ }
  ouvintes.forEach((o) => o(estado!));
}

export interface UsoDicas extends EstadoDicas {
  definirAtivas: (v: boolean) => void;
  dispensar: (ids: readonly string[]) => void;
  reexibirTodas: () => void;
}

export function useDicas(): UsoDicas {
  const [e, setE] = useState<EstadoDicas>(atual);
  useEffect(() => {
    ouvintes.add(setE);
    setE(atual());
    return () => { ouvintes.delete(setE); };
  }, []);
  return {
    ...e,
    definirAtivas: (v) => mudar((x) => ({ ...x, dicasAtivas: v })),
    dispensar: (ids) => mudar((x) => dispensar(x, ids)),
    reexibirTodas: () => mudar(reexibirTodas),
  };
}
