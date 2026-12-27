# Relatório: atualização do app e simulador que não abre

- **Data:** 2026-12-26.
- **Pedido do proprietário:** saber por que toda atualização exigiu instalar um APK por cima e por que o simulador em Vulkan não abre.
- **Relatos dele:** 0.1.198, "o simulador nem abre"; 0.1.199, "não funcionou". O texto do erro não foi recebido.

## 1. Atualização: causas confirmadas no código

1. **A atualização automática só troca as telas.** O atualizador baixa um pacote web. O motor Vulkan, os shaders e as imagens das peças ficam dentro do APK, e nada no app baixa ou instala APK.
2. **Todas as entregas do simulador mexeram no motor.** Do 0.1.186 ao 0.1.199 saíram 12 APKs do app no mesmo dia. Nenhum mecanismo existente os instalaria sozinho.
3. **O aviso ficou desatualizado.** `APK_COM_DESENHO_ATUAL` (`src/atualizacao/regras.ts`) é ajustado à mão e ficou em 196 nos APKs 0.1.197, 0.1.198 e 0.1.199. Com o 196 ou mais novo, o app dizia "em dia". Falha do Claude Code nas três publicações.
4. **Falha de comunicação.** O limite do item 1 era conhecido desde o 0.1.193, e a instalação pelo próprio app foi só oferecida, sem ser tratada como prioridade.

## 2. Simulador: causa ainda desconhecida

O 0.1.199 foi publicado para tratar duas suspeitas (memória e limite de 6 s), sem a causa confirmada. O relato mostra que não bastou.

| Verificação, no computador | Resultado |
|---|---|
| 224 combinações de cenário, compressor, tamanho e peças | Todas montadas e aceitas pelo leitor de cena do motor |
| Limites dos menus e da barra de peças no Android | Dentro do limite nas 224 |
| Motor completo desenhando a cena | Testes passam, com placa de vídeo simulada |
| Biblioteca, imagens e assinatura do 0.1.199 | Conferidas no arquivo publicado |
| Abertura em celular real | **Nunca verificada por nós** |

Isso torna improvável um erro na cena. Restam as partes que só existem no aparelho, sem prova para nenhuma:

- o driver de vídeo recusar ou demorar demais para preparar o programa de desenho (`scene.frag.spv`: 529 kB no 0.1.193, 638 kB no 0.1.198);
- falha na camada Android (telas, botões, superfície);
- falta de memória fora da cota já tratada.

Também não se sabe qual foi o último APK em que ele abriu. O último com confirmação do proprietário sobre o simulador é o 0.1.191.

## 3. Por que se repetiu

- Os testes rodam no computador, sem o driver do celular nem o Android completo.
- O app mostra só um código curto quando falha e não guarda o que aconteceu.
- Foram publicadas peças novas em sequência, sem esperar o teste em aparelho da anterior.

## 4. Proposta (depende de autorização)

1. **Diagnóstico guardado:** o app registra cada etapa da abertura e, se fechar sozinho, o motivo dado pelo Android. Um botão copia o texto.
2. **Teste em Android simulado** antes de publicar. Cobre a camada Android, não o driver do S25 Ultra.
3. **Atualização pelo próprio app:** baixar o APK e instalar. Pelas regras do Android 12 em diante, um app pode atualizar a si mesmo sem nova confirmação, depois de liberado uma vez. A confirmar no S25 Ultra. O primeiro APK com isso ainda se instala à mão.
4. **Aviso sem número manual:** comparar o APK instalado com o mais novo publicado.
5. **Nenhuma peça nova** até o simulador abrir no aparelho.

## 5. O que foi feito (2026-12-26, autorizado: "Começar os dois")

Na branch `feat/simulador-vulkan`, **sem publicar**. APK previsto: 0.1.200 (conferir o número antes de publicar).

**Diagnóstico da abertura**
- `DiarioAbertura.kt` e o motor (`onStep` em `engine.hpp`) gravam cada passo antes de começar. Se o app cair, a última linha diz onde foi.
- O texto traz aparelho, driver, memória, as duas últimas aberturas, o motivo de fechamento dado pelo Android e, em queda nativa, o sinal e a pilha da thread que caiu (`RastroNativo.kt`).
- Fica no aparelho e só sai se a pessoa copiar: Consulta › Simulador › "Copiar diagnóstico".
- **Isto não corrige a abertura.** Serve para descobrir a causa.

**Atualização pelo próprio app**
- `InstaladorApk.kt` monta o endereço a partir do número, baixa, confere SHA-256, pacote e versão, e entrega ao instalador. A assinatura quem confere é o Android.
- A falta de APK sai da impressão das pastas `android/` e `native/`, gravada em `versao.json` (site e APK). Acabou o número ajustado à mão. Publicação só de telas ou documentos não pede APK.
- Permissões novas: `REQUEST_INSTALL_PACKAGES` e `UPDATE_PACKAGES_WITHOUT_USER_ACTION`.
- A lista de publicações passou de 30 para 100 itens: as do relógio dividem a mesma lista e empurrariam as do app para fora.

**Verificado em Android 14 simulado** (sem aceleração, placa de vídeo por software, numa cópia de teste com tela própria, porque o navegador interno do emulador caía)

| Teste | Resultado |
|---|---|
| Abrir o simulador com a cena real | Abriu e desenhou o circuito |
| Atualizar do 199 de teste para o 200 de teste | Baixou, conferiu e instalou sem confirmação |
| Erro do app e queda nativa provocada | Os dois ficaram no diagnóstico, com o passo |
| Leitura da pilha de uma queda real | Certa, lendo o arquivo à parte |

**Não verificado:** S25 Ultra e driver Adreno; a tela de liberar a instalação; o plugin dentro do app completo; o download pelo endereço real do GitHub; a pilha da queda entregue pelo Android ao app (no emulador não veio).

**Corrigido pela CI:** o lint achou `canRequestPackageInstalls`, que não existe antes do Android 8. No Android 7 o botão de instalar não funcionaria. Agora, nesses aparelhos, quem avisa é o próprio instalador (não testado em aparelho).

**Publicado:** 0.1.200 em 2026-12-26 ("Pode publicar o 0.1.200 quando a CI passar"). APK conferido: número, assinatura igual à do 0.1.199 e SHA-256.

**Próximo passo:** ele instalar à mão pela última vez, tentar abrir o simulador e mandar o diagnóstico.

## 6. Causa da abertura e correção (2026-12-27)

**Diagnóstico do S25 Ultra** (APK 0.1.200, Android 17, Adreno 830, driver 512.800.64), nas duas tentativas: imagens enviadas sem erro, 3,6 GB livres, e `vkCreateGraphicsPipelines` devolveu `-13` (`VK_ERROR_UNKNOWN`) depois de cerca de 0,8 s. Não foi memória nem tempo: o 0.1.199 corrigia a suspeita errada.

**Causa:** o driver recusa montar o `scene.frag`. Todas as peças estavam num programa só, que cresceu a cada entrega: 529 kB no 0.1.194 (o último com abertura confirmada pelo proprietário), 594 kB no 0.1.197 (tanque de líquido; abertura não confirmada) e 638 kB no 0.1.198 (solenoide; não abre). O limite exato do driver não é publicado; que seja o tamanho ou a complexidade é **inferência** (a falha começou com esse aumento), a confirmar no aparelho.

**Correção:** o `scene.frag` é compilado uma vez por família de forma, em 7 programas; o maior tem 228 kB. Vão emendados no mesmo arquivo; o motor separa (`splitModules`), monta um por um e troca de programa conforme a forma, na mesma ordem de desenho. A montagem falha se um programa passar de 300 kB (`native/cmake/JoinShaders.cmake`). O diário diz qual dos 7 falhou, se algum falhar.

**Verificado:** 71 vistas (normal, hunting e filtro obstruído) sem um pixel de diferença entre o motor antigo e o novo, com placa por software; testes nativos com as Validation Layers; APK de publicação montado para as quatro arquiteturas.
**Não verificado:** o S25 Ultra, que é o que decide; desempenho.
