/** Dúvidas frequentes da Central de ajuda (Ajustes). Para incluir uma, acrescente um item em DUVIDAS. */
import { comCaminho } from './caminhos';
import { DICAS, type Dica } from './dicas';

export interface Duvida {
  id: string;
  pergunta: string;
  resposta: string;
}

export const DUVIDAS: readonly Duvida[] = [
  { id: 'resultado-nao-aparece', pergunta: 'Por que o resultado do Diagnóstico não aparece?',
    resposta: 'O resultado só aparece com as quatro leituras do manifold preenchidas: baixa, alta e as duas pinças (sucção e líquido). Confira também se o fluido e o tipo de sistema estão certos em Equipamento e local.' },
  { id: 'trocar-fluido', pergunta: 'Como troco o fluido, o tipo de sistema ou a unidade de pressão?',
    resposta: 'Toque na linha de contexto no topo do Diagnóstico, ou abra Ajustes › Equipamento e local. A mudança vale para todas as telas.' },
  { id: 'fluido-manifold', pergunta: 'E se o manifold não tiver o gás do sistema?',
    resposta: 'Com o manifold conectado, toque no fluido do painel ao vivo e escolha o gás certo na lista. Ele fica como escolhido à mão e o app calcula a saturação, o SA e o SR com ele. Para voltar a seguir o aparelho, toque no fluido de novo e marque Do manifold.' },
  { id: 'altitude', pergunta: 'Como funciona a altitude?',
    resposta: 'O app pode buscar a altitude pelo GPS ao abrir, ou você digita em Equipamento e local. Ela corrige a pressão atmosférica nas contas, principalmente nas leituras em manômetro.' },
  { id: 'misturas', pergunta: 'O que uso em fluido misto: bolha ou orvalho?',
    resposta: 'Use orvalho para calcular o superaquecimento e bolha para o sub-resfriamento. Carregue sempre em fase líquida.' },
  { id: 'salvar', pergunta: 'Como guardo um atendimento e onde o encontro?',
    resposta: 'No fim do Resultado (ou na Estática), toque em Salvar atendimento. Ele fica em Serviço › Atendimentos, onde dá para reabrir, continuar ou enviar.' },
  { id: 'equipamento', pergunta: 'Para que serve cadastrar o aparelho?',
    resposta: 'Cada visita salva fica no histórico do aparelho. Na ficha dele você vê a tendência das leituras e compara duas visitas. Nova leitura já abre o Diagnóstico com o fluido dele.' },
  { id: 'faixas', pergunta: 'Posso mudar as faixas de referência?',
    resposta: 'Sim. Em Consulta › Faixas, cada tipo de sistema tem suas faixas editáveis, e o diagnóstico passa a usar o que você definir.' },
  { id: 'manifold-bluetooth', pergunta: 'O manifold digital não conecta. O que faço?',
    resposta: 'Use o app instalado no celular (APK), com o Bluetooth ligado e o instrumento ligado e próximo. Feche o aplicativo do fabricante do instrumento antes, porque só um app conecta por vez.' },
  { id: 'foto-errada', pergunta: 'A leitura da foto do manifold saiu errada.',
    resposta: 'Fotografe o visor de frente e sem reflexo. Se algum número vier errado, arraste os quatro cantos até as bordas do visor e o app lê de novo. Você também pode corrigir o valor na mão.' },
  { id: 'offline', pergunta: 'O app funciona sem internet?',
    resposta: 'Sim. Tabelas, cálculos, dicas e dados salvos ficam no celular. A internet só é usada para a previsão do tempo, atualizações e leitura de foto por IA.' },
  { id: 'backup', pergunta: 'Como guardo ou passo meus dados para outro celular?',
    resposta: 'Em Ajustes › Dados e exportação você gera uma cópia dos ajustes e atendimentos e importa em outro aparelho.' },
  { id: 'dicas', pergunta: 'Como faço as dicas pararem de aparecer, ou voltarem?',
    resposta: 'Em Ajustes › Ajuda e dicas, desligue a chave para parar as dicas automáticas, ou toque em Reexibir todas as dicas. O botão ? no topo de cada tela abre as dicas dela quando quiser.' },
  { id: 'problema', pergunta: 'Encontrei um erro ou tenho uma ideia.',
    resposta: 'Em Ajustes, toque em Relatar problema ou ideia. O app anexa sozinho a versão e a tela em que você estava, e funciona sem internet.' },
];

export interface PassoGuia { titulo: string; texto: string; onde: string }

/** Um atendimento do começo ao fim, na ordem em que o técnico usa o app. */
export const PASSOS_GUIA: readonly PassoGuia[] = [
  { titulo: 'Defina o equipamento', onde: 'Diagnóstico › linha de contexto',
    texto: 'Escolha o fluido, o tipo de sistema, a unidade do manômetro e a altitude. Se o aparelho já está cadastrado, abra a ficha dele e toque em Nova leitura.' },
  { titulo: 'Anote o relato do cliente', onde: 'Diagnóstico › Leituras',
    texto: 'Escolha o sintoma, se houver. As leituras que mais ajudam sobem para o topo.' },
  { titulo: 'Meça e preencha', onde: 'Diagnóstico › Leituras',
    texto: 'Digite baixa, alta e as pinças de sucção e líquido, ou use o manifold ao vivo ou a foto do visor. Com sistema estável.' },
  { titulo: 'Leia o resultado', onde: 'Diagnóstico › Resultado',
    texto: 'Veja cada leitura contra a faixa do sistema e as causas prováveis, com o que conferir em cada uma.' },
  { titulo: 'Confira o casamento e a estática', onde: 'Diagnóstico › Equalizar e Estática',
    texto: 'Equalizar compara compressor, condensador, evaporador e expansão. Estática testa gases não condensáveis com o sistema parado.' },
  { titulo: 'Salve no histórico', onde: 'Resultado › Salvar atendimento',
    texto: 'Guarde o atendimento e ligue ao aparelho. Na próxima visita, o app compara com a anterior.' },
];

/** O que cada aba da barra de baixo faz. */
export const ABAS_GUIA: readonly { nome: string; texto: string }[] = [
  { nome: 'Diagnóstico', texto: 'Leituras, resultado, estática e equalização do sistema.' },
  { nome: 'Consulta', texto: 'Tabela P×T, linha de líquido, VET, faixas, vinhos, simulador do ciclo, fichas de compressores, parâmetros e ligação de controladores e carga térmica de adega com a escolha do evaporador, do compressor e do condensador. A câmara fria em 3D calcula a carga e mostra o equipamento no desenho.' },
  { nome: 'Aparelhos', texto: 'Manifold ao vivo, vacuômetro, foto do visor e captura Bluetooth.' },
  { nome: 'Serviço', texto: 'Agenda do dia, atendimentos salvos e ficha dos equipamentos.' },
  { nome: 'Ajustes', texto: 'Aparência, atualizações, dados, ajuda e relato de problemas.' },
];

/** O mesmo atendimento no tema Manifold (quatro abas). */
export const PASSOS_GUIA_MANIFOLD: readonly PassoGuia[] = [
  { titulo: 'Defina o equipamento', onde: 'Medir › linha do fluido',
    texto: 'Escolha o fluido, o tipo de sistema, a unidade e a altitude. Se o aparelho já está cadastrado, abra a ficha dele em Serviços e toque em Nova leitura.' },
  { titulo: 'Anote o relato do cliente', onde: 'Medir › Relato do cliente',
    texto: 'Escolha o sintoma, se houver. As leituras que mais ajudam sobem para o topo de Mais leituras.' },
  { titulo: 'Meça', onde: 'Medir › Pressões',
    texto: 'Conecte o manifold, leia por foto ou digite nas caixas. Baixa fica à esquerda, alta à direita, e embaixo o app mostra o SA e o SR.' },
  { titulo: 'Leia o resultado', onde: 'Medir › botão amarelo',
    texto: 'Com as quatro leituras, o botão amarelo mostra a causa mais provável. Toque nele para ver como confirmar.' },
  { titulo: 'Confira o casamento e a estática', onde: 'Ferramentas › Testes no sistema',
    texto: 'Equalizar compara compressor, condensador, evaporador e expansão. Pressão estática testa gases não condensáveis com o sistema parado.' },
  { titulo: 'Salve', onde: 'Resultado › Salvar atendimento',
    texto: 'Guarde o atendimento e ligue ao aparelho. Ele fica em Serviços › Histórico, e na próxima visita o app compara com a anterior.' },
];

export const ABAS_GUIA_MANIFOLD: readonly { nome: string; texto: string }[] = [
  { nome: 'Início', texto: 'Medição aberta, visitas de hoje, instrumentos e as ferramentas que você usou por último. A engrenagem abre os Ajustes.' },
  { nome: 'Medir', texto: 'Pressões, vácuo e elétrica, com leituras digitadas ou ao vivo, e o resultado.' },
  { nome: 'Ferramentas', texto: 'Doze ferramentas em quatro grupos. A busca também acha gás, compressor e controlador.' },
  { nome: 'Serviços', texto: 'Agenda, histórico de atendimentos e gravações, e a ficha dos equipamentos.' },
];

const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Palavras da busca precisam aparecer todas (sem acento e sem maiúsculas). Busca vazia devolve tudo. */
function combina(busca: string, ...textos: string[]): boolean {
  const palavras = normalizar(busca).split(/\s+/).filter(Boolean);
  const alvo = normalizar(textos.join(' '));
  return palavras.every((p) => alvo.includes(p));
}

export function buscarDuvidas(busca: string, manifold = false): Duvida[] {
  return DUVIDAS.map((d) => ({ ...d, resposta: comCaminho(d.resposta, manifold) })).filter((d) => combina(busca, d.pergunta, d.resposta));
}

export function buscarDicas(busca: string): Dica[] {
  return DICAS.filter((d) => combina(busca, d.titulo, d.texto));
}

export function buscarGuia(busca: string, manifold = false): PassoGuia[] {
  return (manifold ? PASSOS_GUIA_MANIFOLD : PASSOS_GUIA).filter((p) => combina(busca, p.titulo, p.texto, p.onde));
}
