/**
 * Onde fica cada coisa muda no tema Manifold (quatro abas). Os textos do app são escritos com os caminhos dos outros temas;
 * aqui eles viram os do Manifold na hora de mostrar.
 */
const TROCAS: readonly [string, string][] = [
  ['Aparelhos › Alicate', 'Medir › Elétrica'],
  ['Aparelhos › Gravações', 'Serviços › Histórico'],
  ['Serviço › Atendimentos', 'Serviços › Histórico'],
  ['Serviço › Equipamentos', 'Serviços › Equipamentos'],
  ['Consulta › Faixas', 'Ajustes › Faixas de SA e SR'],
  ['Mais › Faixas de referência', 'Ajustes › Faixas de SA e SR'],
  ['Mais › Equipamento e local', 'Ajustes › Equipamento e local'],
  ['Mais › Equipamento padrão', 'Ajustes › Equipamento e local'],
  ['Mais › Configurações', 'Ajustes › Leitura por foto (IA)'],
  ['Toque na linha de contexto no topo do Diagnóstico', 'Toque na linha do fluido no alto de Medir'],
  ['No fim do Resultado (ou na Estática)', 'No Resultado (ou em Pressão estática)'],
  ['toque no fluido do painel ao vivo', 'toque na linha do fluido no alto de Medir'],
  ['Em Ajustes › Ajuda e dicas, desligue a chave para parar as dicas automáticas, ou toque em Reexibir todas as dicas. O botão ? no topo de cada tela abre as dicas dela quando quiser.',
    'Neste tema elas só aparecem quando você toca no ? no alto da tela.'],
  ['abre o Diagnóstico', 'abre Medir'],
  ['Salvar no histórico', 'Salvar atendimento'],
  ['No fim do Resultado do Diagnóstico, ou na tela Estática,', 'No Resultado, ou em Pressão estática,'],
  ['fim do Resultado do Diagnóstico', 'Resultado'],
  ['é tirada no Diagnóstico, em "Ler do manifold digital"', 'é tirada em Medir, em "Ler por foto"'],
  ['na tela do Diagnóstico', 'em Medir'],
  ['Abre o Diagnóstico', 'Abre Medir'],
  ['Volta as leituras para o Diagnóstico e a Estática', 'Volta as leituras para Medir e Pressão estática'],
  ['as mesmas do Diagnóstico', 'as mesmas de Medir'],
  ['digite no Diagnóstico', 'digite em Medir'],
  ['leitura no Diagnóstico', 'leitura em Medir'],
  ['Em Ajustes, toque', 'Em Ajustes (a engrenagem do Início), toque'],
  ['as leituras do Diagnóstico e da Estática', 'as leituras de Medir e da Pressão estática'],
  ['leituras do Diagnóstico', 'leituras de Medir'],
  ['para o topo do Diagnóstico', 'para o topo de Mais leituras'],
  ['sozinho no Diagnóstico', 'sozinho em Medir'],
  ['sozinhos do Diagnóstico', 'sozinhos de Medir'],
  ['sozinhas no Diagnóstico', 'sozinhas em Medir'],
  ['Confirme no Diagnóstico', 'Confirme em Medir'],
  ['Confira as leituras no Diagnóstico', 'Confira as leituras em Medir'],
  ['a visita fica só em Atendimentos', 'a visita fica só no Histórico'],
  ['O Diagnóstico tem leituras', 'Medir tem leituras'],
  ['Ver o Diagnóstico', 'Ver as leituras'],
];

export const noManifold = (): boolean => typeof document !== 'undefined' && /^(manifold|modos)$/.test(document.documentElement.dataset.visual ?? '');

/** O texto com os caminhos do tema em uso. */
export function comCaminho(texto: string, manifold = noManifold()): string {
  if (!manifold) return texto;
  const t = TROCAS.reduce((x, [de, para]) => x.replaceAll(de, para), texto);
  // Nos temas da Central, Ajustes é uma aba.
  return typeof document !== 'undefined' && document.documentElement.dataset.hud ? t.replaceAll('Ajustes (a engrenagem do Início)', 'Ajustes') : t;
}
