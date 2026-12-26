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
