# Relatório técnico de visita (PDF) · projeto

Situação: **aprovado pelo Júlio** em 2027-01-01, com os modelos A e C e marca d'água nos dois, podendo escolher entre três marcas. Implementado na branch `claude/nice-gates-oidqh3`, ainda não publicado; conferido só no navegador, com dados fictícios (falta conferir no celular e com o alicate real).

## Para que serve

O técnico entrega ao cliente um PDF com o que foi encontrado, medido e feito na visita. "Visita" aqui é o atendimento salvo no app (não é o compromisso da Agenda).

Pedido do Júlio: relatório técnico das visitas, com leituras de manifold, vacuômetro, alicate amperímetro e evolução da temperatura interna (anotada à mão), podendo escolher o que vai e o que não vai.

## Objetivos

- Gerar o PDF no celular, sem internet, e compartilhar ou salvar.
- Juntar sozinho as gravações dos instrumentos à visita.
- Deixar o técnico escolher o que entra no relatório.
- Mostrar a evolução ao longo do tempo, não só o último valor.

## Fora desta versão

Fotos; assinatura na tela; cadastro de dados da empresa ou do técnico (CNPJ etc.); envio automático por e-mail; sensor de temperatura novo; os avisos de "possíveis problemas" das gravações (são dica para o técnico, não texto para o cliente); relógio.

## Caminhos considerados

| Caminho | A favor | Contra |
|---|---|---|
| **Juntar sozinho pelo horário** (escolhido pelo Júlio) | Nada novo para lembrar; o app já grava sozinho e o histórico já usa essa regra | Visita salva mais de 1 h depois da medição exige acrescentar à mão |
| Botão "Iniciar visita" | Agrupa sem erro | Esquecendo de tocar, as leituras ficam soltas |
| Escolher as gravações na hora de gerar | Controle total | Mais toques em toda visita |

## Como funciona

### Salvar a visita

- A folha de salvar ganha três campos opcionais: **Serviços executados**, **Peças trocadas** e **Recomendações**. Eles entram também no texto do WhatsApp e na cópia de dados.
- Ao salvar, a visita guarda **quais** gravações são dela: a que está em andamento e as encerradas há até 1 h (regra de `src/ui/manifold/historico.ts`). Uma gravação já ligada a outra visita não entra sozinha. Salvar de novo mantém as que já estavam e acrescenta as novas. Assim, editar a visita no dia seguinte não perde os gráficos.
- Precisa dar para salvar uma visita só com gravação (ex.: só vácuo), sem nenhuma leitura digitada.
- Visita salva antes desta mudança: as gravações são sugeridas pelo mesmo horário na hora de gerar.

### Alicate amperímetro

- Hoje as leituras dele ficam só na memória (até 1 h). Passam a entrar na gravação, uma por segundo, e o alicate sozinho também inicia uma gravação.
- Só corrente (A). Não grava em outra função, em Segurar, em OL, nem enquanto o app troca de função.
- A corrente aparece também em Gravações e na planilha exportada.

### Temperatura interna

- Anotação à mão a qualquer momento, mesmo sem instrumento ligado.
- Com gravação em andamento, a anotação entra nela, como hoje. Sem gravação, fica na visita em andamento. O relatório junta as duas pela hora.

### Escolher o que vai

No atendimento salvo, o botão **Relatório em PDF** abre a lista "O que vai no relatório", com uma caixa de marcar em cada item:

- **Partes:** cliente e aparelho; relato do cliente; medições; diagnóstico; conferido em campo; serviços executados; peças trocadas; recomendações; observação; assinaturas.
- **Gráficos:** vácuo; pressões do manifold; temperaturas das pinças; corrente; temperatura interna.
- **Gravações:** cada uma com data, hora, duração e instrumentos. Dá para tirar uma ligada sozinha e acrescentar outra.

Começa marcado tudo o que tem dado, menos a **observação**, que costuma ser anotação do próprio técnico. Item sem dado não aparece. A escolha fica guardada na visita.

### O PDF

- A4, com quantas páginas precisar, logo da JF Refrigera.
- Dois modelos, escolhidos na tela "O que vai no relatório" (fica guardado o último usado):
  - **A:** faixas azul e laranja do logo, medições em blocos.
  - **C:** ficha técnica em tabelas.
- Marca d'água em todas as páginas, nos dois modelos, clara o bastante para não atrapalhar a leitura dos textos e gráficos. Três opções, escolhidas na mesma tela do modelo (fica guardada a última usada); no primeiro uso, a 1:
  1. Símbolo grande no centro.
  2. Logo completo no centro.
  3. Logo repetido em diagonal.
- No topo: data e, havendo gravação, o horário da primeira à última leitura incluída.
- Página 1 em diante: textos, medições e diagnóstico, com os valores que a visita guardou (o relatório não recalcula nada). O "vácuo atingido" não é digitado: é o último valor lido pelo vacuômetro nas gravações incluídas.
- Depois os gráficos, um por grandeza (e por dia, se a visita passar de um), com mínimo, máximo e final no título, no horário do relógio, com corte onde faltou leitura. Ao reduzir os pontos, o menor e o maior de cada trecho ficam, para o pico não sumir.
- Vácuo em escala logarítmica, como na tela de Gravações. Pressões na unidade da visita.
- Leituras recebidas de outro celular são identificadas.
- Assinaturas: linhas em branco para "Técnico" e "Cliente".

## Restrições e limites

- Nenhuma fórmula, faixa ou limite da BCCT muda.
- Formato antigo dos atendimentos e gravações continua abrindo; os campos novos são opcionais.
- As gravações ficam só no celular e não entram na cópia de dados. Apagada a gravação, o relatório sai sem aquele gráfico. O PDF gerado é o registro.
- O PDF usa o gerador de várias folhas que já existe (`src/core/diagramas/exportar.ts`).
- Entra em `src/ui/novidades.ts`; `npm test` e `npm run build` antes de dizer que está pronto.
- Uma publicação só, no fim, e apenas com autorização do Júlio.

## Decisões minhas, para conferir

- A observação começa desmarcada.
- Do alicate, só a corrente é gravada.
- Os avisos de "possíveis problemas" não vão para o cliente.
- Uma gravação entra sozinha em uma visita só; em outra, é acrescentada à mão.
- Os três campos novos também vão no texto do WhatsApp.
- A marca 1 é a do primeiro uso.

## Fica com quem implementar

Aparência da lista de seleção, quebra de páginas, desenho dos gráficos e onde fica o botão de anotar temperatura fora da gravação.

## Onde o PDF fica (0.1.235)

No APK, em Documentos › Relatórios (`@capacitor/filesystem`), sem abrir o compartilhamento, a pedido do Júlio; vale também para o relatório da carga térmica. No navegador, compartilha ou baixa. **Não conferido no celular.**
