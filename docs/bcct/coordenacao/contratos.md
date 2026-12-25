# Contratos entre as frentes · versão 0.1 (proposta)

Fase 1 da etapa R ([BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md) §5.5). Escritos pela frente R-A em 2026-12-25; **esperam a revisão da R-B e o aceite do Júlio**. Nenhum dado científico foi produzido: os exemplos são fictícios.

| Contrato | Esquema | Quem preenche |
|---|---|---|
| C1 · Caso | [`cv.schema.json`](../../../bcct/esquemas/cv.schema.json), sem mudança | R-B |
| C2 · Oráculo | [`oraculo`](../../../tools/bcct/bancada/contratos/oraculo.schema.json) | R-B |
| C3 · Tabela de sentidos | [`tabela-de-sentidos`](../../../tools/bcct/bancada/contratos/tabela-de-sentidos.schema.json) | R-B |
| C4 · Incerteza de entrada | [`incerteza-de-entrada`](../../../tools/bcct/bancada/contratos/incerteza-de-entrada.schema.json) | R-B |
| C5 · Executor | `tools/bcct/referencia/executores.ts`, sem mudança | R-A |
| C6 · Resultado | [`resultado`](../../../tools/bcct/bancada/contratos/resultado.schema.json) | R-A |

Um exemplo de cada em [`tests/bcct/bancada/exemplos/`](../../../tests/bcct/bancada/exemplos/). As regras que o esquema não alcança estão em [`contratos.ts`](../../../tools/bcct/bancada/contratos.ts), com teste para cada uma.

## O que cada contrato impede

- **C2.** Oráculo alterado depois do hash; script que usa a implementação avaliada; cálculo declarado como experimento; CoolProp declarado como dado independente (a tabela do app sai dele); versão nova sem motivo.
- **C3.** Sentido sem fonte; linha repetida em vez de divergência declarada; magnitude com sinal contrário; tabela congelada sem busca de evidência contrária; fonte que não está em `bcct/fontes/`. “Sem mudança” exige fonte que mediu e não viu efeito; “sem evidência” é outra coisa.
- **C4.** Incerteza expandida usada como padrão; limite sem a divisão da distribuição; temperatura em °C ou porcentagem; correlação esquecida entre leituras do mesmo instrumento; matriz de correlação impossível.
- **C6.** Verificação apresentada como validação; casos excluídos sem conta; valor ou intervalo que não sai da contagem; zero no lugar de “não medido”.

## Decisões de projeto

1. **Os contratos ficam fora de `bcct/`.** São documentos de trabalho da bancada, não entradas do registro. O validador, o compilador e os esquemas do registro não mudaram.
2. **A R-B não faz a correspondência com as falhas do app.** Os nomes da C3 são neutros, para a tabela não ser guiada pelo motor. A R-A faz a correspondência na Fase 2.
3. **O intervalo diz o que significa.** Em caso simulado, ele descreve só a variação do sorteio, não o acerto em campo. Por isso a C6 separa `sorteio-simulado` de `casos-observados`.

## Limites conhecidos

- A conferência do script do oráculo é textual. Montar o caminho em pedaços a contorna; a revisão cruzada lê o script.
- O hash mostra que o arquivo não mudou em relação ao documento. Trocar os dois juntos só aparece no histórico do Git.
- Correlação só é cobrada quando o texto do instrumento é igual. Instrumentos diferentes com a mesma referência de calibração também podem ter correlação.
- Wilson supõe casos independentes. Casos gerados em grade, com várias repetições por condição, não são: o intervalo pode sair estreito demais. **A tratar na Fase 2.**
- C4 não aceita distribuição assimétrica nem t de Student.
- Documento que passa aqui está bem formado, não cientificamente certo.
