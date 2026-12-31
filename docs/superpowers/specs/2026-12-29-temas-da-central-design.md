# Temas com o visual da Central do PC

Pedido do Júlio (29/12/2026): redesenhar o app usando a Central do PC como exemplo. Viu a prévia com três opções e pediu **as três**.

## O que é

Três temas em Ajustes › Aparência, com a mesma organização em abas do tema Manifold. Muda a tela inicial e o desenho; nenhuma fórmula, faixa, leitura Bluetooth ou dado guardado muda.

| Opção da prévia | id (fixo) | Nome | Tela inicial | Medir | Barra |
|---|---|---|---|---|---|
| A | `hud-ciclo` | Circuito | Desenho do ciclo | Em caixas | Fixa |
| B | `hud-arco` | Telemetria | SA e SR em mostrador e tendência | Mostradores em arco | Flutuante colorida |
| C | `hud-painel` | Cabine | Pressões grandes, instrumentos e atalhos | Mostradores em arco | Flutuante colorida |

O Júlio aprovou os nomes e autorizou publicar em 29/12/2026. Para trocar um nome: campo `nome` em `src/ui/tema.ts` e o texto da novidade. O id não muda, porque fica guardado no celular.

O Júlio viu a primeira versão do ciclo, com fotos das peças, e pediu o desenho igual ao da prévia. Os três temas seguem a imagem da prévia.

## Caminhos considerados

- **Temas novos sobre a casca do Manifold (escolhido):** aproveita todas as telas e o botão Voltar; dá para comparar no celular e voltar atrás.
- Trocar o visual do Manifold: menos código, mas tiraria do ar um tema em uso.
- Casca nova para cada tema: triplicaria a manutenção.

## Regras visuais

- As da Central: CyberHUD colorido, nunca rosa nem roxo. Letras Rajdhani (títulos) e JetBrains Mono (números); textos longos seguem em Atkinson Hyperlegible.
- Azul é a baixa e vermelho é a alta. Estado sempre com a palavra, nunca só a cor.
- Nascem no escuro; a versão clara é guardada à parte da do Manifold.
- Sem blur, por causa dos 120 Hz.
- Ajustes: uma cor apagada por assunto, no título e no fundo de todos os itens (o título um passo mais escuro), e as letras do título e do nome do item em cor diferente da do fundo (amarelo vivo no verde, pedido do Júlio, ciano neon no ocre, verde fluorescente no azul, também pedido dele, turquesa neon no marrom; as mesmas cores nos três temas, no claro e no escuro); o texto de apoio fica neutro, pedido do Júlio em 29/12/2026 porque os itens demoravam a ser achados. Fundos sem cor saturada (só as letras são neon), e longe do azul da baixa e do vermelho da alta.
- Desenho e movimento do ciclo são ilustrativos; o movimento só aparece com o manifold lendo.

## Onde está

`src/ui/tema.ts` (`hudDoTema`, `usaCasca`), `src/ui/hud/`, `src/estilo/central.css` e os pontos com `hud` em `src/ui/manifold/Casca.tsx` e `Medir.tsx`.

## Situação

- Verificado: testes, montagem e telas no Chromium em 412 e 330 px, com e sem os instrumentos de mentira, no claro e no escuro.
- **Não verificado:** no celular, no APK, com os instrumentos de verdade e a 120 Hz.
- Próximo passo: o Júlio testa no celular (APK 0.1.209) e decide se algum vira o padrão.
