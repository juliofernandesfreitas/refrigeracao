# Contratos entre as frentes · versão 0.3

Fase 1 da etapa R ([BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md) §5.5). Escritos pela frente R-A e corrigidos em 2026-12-25 depois da revisão da R-B sobre a 0.1 (commit `7d1c106`); a resposta a cada achado está em [`revisoes/F1-resposta-r-a.md`](revisoes/F1-resposta-r-a.md), junto com as seis brechas que a sessão integradora achou no commit `151d201`, também corrigidas, e com as sete lacunas (N1 a N7) da segunda revisão da R-B, sobre o `6d7729d`. **A 0.2 foi aceita pelo Júlio em 2026-12-25**, depois da checagem da R-B sobre o `981cdfb`. A **0.3**, da Fase 2, corrige os casos de borda A1 a A7 (RSV-0083 a RSV-0086): [`revisoes/F2-casos-de-borda-r-a.md`](revisoes/F2-casos-de-borda-r-a.md). **Está em vigor: foi conferida pela R-B** ([`revisoes/F2-conferencia-0.3-por-r-b.md`](revisoes/F2-conferencia-0.3-por-r-b.md)) **e aceita pelo Júlio em 2026-12-25.** Os casos V1 a V6 dessa conferência ficaram nas RSV-0088 e RSV-0089. Mudança só com versão nova, aceite das duas frentes e registro ([BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md) §5.5). Nenhum dado científico foi produzido: os exemplos são fictícios.

| Contrato | Esquema | Quem escreve o documento real |
|---|---|---|
| C1 · Caso | [`cv.schema.json`](../../../bcct/esquemas/cv.schema.json), sem mudança | R-B |
| C2 · Oráculo | [`oraculo`](../../../tools/bcct/bancada/contratos/oraculo.schema.json) | R-B |
| C3 · Tabela de sentidos | [`tabela-de-sentidos`](../../../tools/bcct/bancada/contratos/tabela-de-sentidos.schema.json) | R-B |
| C4 · Incerteza de entrada | [`incerteza-de-entrada`](../../../tools/bcct/bancada/contratos/incerteza-de-entrada.schema.json) | R-B |
| C5 · Executor | `tools/bcct/referencia/executores.ts`, sem mudança | R-A |
| C6 · Resultado | [`resultado`](../../../tools/bcct/bancada/contratos/resultado.schema.json) | R-A |
| C7 · Lacre do conjunto reservado (novo) | [`lacre`](../../../tools/bcct/bancada/contratos/lacre.schema.json) | Júlio ou integração |
| C8 · Máquina sem falha (**proposta, não aceita**) | [`maquina-sem-falha`](../../../tools/bcct/bancada/contratos/maquina-sem-falha.schema.json) | R-B |

As partes comuns estão em [`comum`](../../../tools/bcct/bancada/contratos/comum.schema.json), que reutiliza `bcct/esquemas/comum.schema.json` sem alterá-lo. Há um exemplo de cada contrato em [`tests/bcct/bancada/exemplos/`](../../../tests/bcct/bancada/exemplos/). As regras que o esquema não alcança estão em [`contratos.ts`](../../../tools/bcct/bancada/contratos.ts) e [`medidas.ts`](../../../tools/bcct/bancada/medidas.ts), com testes em [`contratos.test.ts`](../../../tests/bcct/bancada/contratos.test.ts), [`probes-r-b.test.ts`](../../../tests/bcct/bancada/probes-r-b.test.ts), [`brechas-integracao.test.ts`](../../../tests/bcct/bancada/brechas-integracao.test.ts), [`lacunas-n1-n7.test.ts`](../../../tests/bcct/bancada/lacunas-n1-n7.test.ts) e [`casos-de-borda-a1-a7.test.ts`](../../../tests/bcct/bancada/casos-de-borda-a1-a7.test.ts).

## O que cada contrato impede

- **Todos.** Versão nova sem apontar a anterior e o motivo; documento real sem nome próprio ou sem a versão no nome do arquivo; ferramenta de IA sem modelo declarado ou com modelo adivinhado (use “não exposto pelo ambiente”); documento real escrito por outra frente; fonte que não está em `bcct/fontes/`. **Em documento congelado ou superado,** também: local “a confirmar”, “pendente”, “TBD” ou “p. ?”; fonte sem acesso direto; fonte não vigente sem nota que diga por que serve. Documento proposto pode citar fonte ainda não aberta.
- **C2.** Saída igual ao script; arquivo alterado depois do hash; script que usa a implementação avaliada, ou CoolProp e REFPROP sem declarar; independência exagerada (CoolProp vai no máximo até “implementacao”; REFPROP, até “dados”); dado publicado sem a situação dos direitos; coluna, unidade, tolerância ou domínio que não batem com o arquivo de saída; tolerância relativa em coluna de zero arbitrário (°C).
- **C3.** Sentido sem fonte; linha repetida em vez de divergência declarada; magnitude com sinal contrário; “sem-mudanca” com variação que não é nula nem cabe numa tolerância declarada com fonte; tabela congelada sem busca de evidência contrária.
- **C4.** Conversão errada para incerteza-padrão, constante ou em função da leitura; Tipo A com graus de liberdade infinitos; fator k que passa do limite da distribuição; abrangência declarada que não combina com k; °C, °F ou porcentagem como unidade de incerteza; incerteza e leitura em escalas diferentes (Pa com kPa; K com °C vale); correlação esquecida entre leituras do mesmo instrumento ou da mesma referência de calibração; matriz de correlação impossível.
- **C6.** Caso simulado apresentado como validação; classe que não combina com a independência; oráculo inexistente, trocado ou não congelado; domínio avaliado que não cabe no do oráculo, nos eixos, nas categorias ou por entrar em região excluída; estimativa fora do próprio intervalo sem explicação; métrica com valor impossível para a família e a transformação declaradas; família que contradiz o nome; casos excluídos sem conta; valor ou intervalo que não sai da contagem; zero no lugar de “não medido”; Wilson em casos dependentes; índice heurístico tratado como probabilidade; resultado de conjunto reservado sem lacre aberto.
- **C7.** Lacre que pula estado ou volta atrás; abertura escrita por IA ou por frente que não seja `julio`; oráculos que não somam os casos do lacre; lacre com casos sem dizer quem os escreveu ou viu; caso, sal ou hash de oráculo dentro do documento.
- **C8.** Valor de partida sem fonte e página; “sem falha” sem fonte que o mostre; valor diferente do que a fonte escreve, depois de convertido; diferença de temperatura tratada como temperatura, e o contrário; condição que a tabela de sentidos não usa. Enquanto for proposta, recusa qualquer documento real (`contrato-nao-aceito`).

## Máquina sem falha (C8, proposta)

O gerador soma o efeito de uma falha aos valores da máquina sem ela. O C8 diz de onde saem esses valores (RSV-0092). **É proposta da R-A: faltam a conferência da R-B e o aceite do Júlio.** Nenhum valor real foi escrito.

- **Uma máquina, numa condição, por documento.** As condições são as da C3, sem severidade e sem falhas simultâneas. O esquema aponta para a C3, sem copiar as listas.
- **Prova de que não havia falha.** `sem_falha` diz como a fonte mostra isso (carga conferida, ensaio de referência), com página.
- **Ponto de operação obrigatório.** Temperaturas, umidade e vazões impostas no ensaio.
- **Valor como a fonte escreve, mais o convertido.** O validador refaz a conta e aceita diferença de até um décimo do que o último algarismo da fonte deixa ver. °C e % são lidos direto. °F, psi e Btu/h pedem o fator de conversão, com a fonte dele.
- **O que a fonte não traz fica fora.** O gerador deixa o indicador nulo, com o motivo. Não se completa com valor típico.
- **Obtenção e incerteza são declaradas:** medido, calculado de medidas, modelo ou especificação; incerteza como a fonte escreve, ou `null`.

O que o C8 não resolve:

- **A C3 não tem ponto de operação.** O gerador casa tabela e máquina pelas condições e pelo texto de `equipamento`. Se a mesma máquina foi ensaiada em dois pontos, a diferença precisa estar em `extras`, nos dois documentos. Proposta para a 0.4: levar o campo para a C3.
- `equipamento` precisa identificar a máquina ensaiada. Um texto genérico (“split de 1 TR”) juntaria máquinas diferentes, e o validador não percebe.
- A incerteza declarada não entra no ruído: o ruído é o do instrumento, do C4.
- O validador não sabe se o valor é normal para a máquina. Isso é revisão.

## Como as versões são guardadas

- **Uma versão, um arquivo.** O documento real tem um nome e termina em `-v<versão>.yaml` (`oraculo-x-v1.yaml`, `reservado-v3.yaml`). O validador recusa outro nome (`versao-fora-do-nome`). A saída e o script de uma versão nova do C2 também vão em arquivos novos.
- **Arquivo citado por hash não muda**, nem para marcar `superado`. Quem mostra que um C2 ou C7 foi superado é a versão seguinte, em `substitui`.
- **Resultado superado passa pelas mesmas conferências.** Ele cita a versão do oráculo e do lacre que usou, e ela continua guardada: versão nova não quebra resultado antigo. Gravar por cima da antiga quebra, e o validador acusa.
- **`superado` é o congelado que foi substituído.** Não tem domínio, fonte nem direitos pendentes. Proposta abandonada continua `proposto`.
- **Uma exceção:** se a fonte deixou de ser vigente depois do congelamento, o resultado superado continua válido, e também o que ele cita, em qualquer nível (por exemplo, o oráculo da calibração). O que não foi superado passa a ser recusado e pede versão nova do oráculo.

## Classes de resultado (C6)

| Classe | Independência admitida |
|---|---|
| `verificacao-matematica` | matematica |
| `verificacao-computacional` | implementacao |
| `comparacao-entre-modelos` | dados, modelo |
| `validacao-experimental` | experimento, só com casos observados |
| `validacao-em-campo` | campo, só com casos observados |
| `regressao` | nenhuma: compara com uma versão de referência, sem oráculo |

As classes seguem o [BCCT-12](../BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) §7.9. A abrangência é `pontual` ou `regional`. `abrangente` não se declara: é conclusão da análise de cobertura do compilador.

## Domínio avaliado × domínio do oráculo

- Os dois declaram **os mesmos eixos e as mesmas categorias** (fluido, composição etc.). O que um lado cala é recusado, porque calar não prova que cabe. A exceção é o que o resultado registra em `dominio_pendencias`, que já impede congelar.
- Cada valor de categoria do resultado precisa estar no oráculo.
- O domínio avaliado não pode tocar uma região excluída do oráculo, nem num ponto. Para usar o resto do eixo, o resultado declara os trechos válidos ou exclui a mesma região.
- A comparação é exata, com bordas abertas e fechadas, e usa a contenção de `tools/bcct/dominios.ts`.

## Estimativa, intervalo e limites da métrica

- **Wilson** sempre contém a proporção amostral, e a conta é refeita. Nos outros métodos, a estimativa pode sair do intervalo: por exemplo, no percentil do bootstrap com viés ou numa estimativa ponderada por estrato. O contrato aceita isso só com `estimativa_fora_justificativa`. O teste traz um caso com ECE em que a exclusão é demonstrada por conta exata.
- **Limites**, no valor e no intervalo, saem de dois campos que o resultado declara, e não do nome:

| `familia_da_metrica` | `nenhuma` | `diferenca` (a − b) | `razao` (a ÷ b) | `reducao-relativa` (1 − a ÷ b) | `logaritmo` |
|---|---|---|---|---|---|
| `brier`, `ece` | 0 a 1 | −1 a 1 | a partir de 0 | até 1 | sem limite |
| `brier-multiclasse` (soma sobre as classes) | 0 a 2 | −2 a 2 | a partir de 0 | até 1 | sem limite |
| `log-loss`, `rmse`, `mse`, `mae` | a partir de 0 | sem limite | a partir de 0 | até 1 | sem limite |
| `outra` (viés, acerto) | sem limite | sem limite | sem limite | sem limite | sem limite |

- O nome continua livre, mas não pode contradizer a família: `rmse-pressao` declarado como `outra` é recusado. Média entre casos ou falhas é `nenhuma`. *Skill score* é `reducao-relativa`.

## Conjunto reservado e C7

- O C7 traz só o formato. **Nenhum lacre real foi criado.** Um lacre começa `vazio`, com quantidade zero e hash nulo; depois passa a `lacrado` e a `aberto`, uma versão para cada estado.
- Os casos e o sal ficam com o Júlio, fora do repositório. Nem o C7 nem o C6 têm campo para eles.
- Ao lacrar, o C7 declara em `oraculos` a identidade, o grau de independência e a quantidade de casos de cada oráculo, sem caminho nem hash. Cada caso tem um oráculo, e a soma é a quantidade do lacre. **O identificador é público e não deve descrever o caso.**
- O C6 só cita oráculo que está no lacre, com o mesmo grau, e não conta mais casos do que os citados têm. Assim, o grau é declarado antes de haver resultado. Vale também para oráculo que tenha manifesto público. Regressão não cita oráculo, e o limite dela é a quantidade do lacre.
- O lacre aberto só pode ter autor humano da frente `julio`. A integração pode gravar o vazio e o lacrado.
- O resultado sobre conjunto reservado cita o lacre aberto, e o oráculo vai **sem caminho e sem hash**. O arquivo reservado não precisa ser público, e um hash sem sal deixaria adivinhar o conteúdo.
- Quem viu os casos não pode ser autor das regras avaliadas (BCCT-16 §5.2).

## Decisões de projeto

1. **Os contratos ficam fora de `bcct/`.** São documentos de trabalho da bancada, não entradas do registro. O validador, o compilador e os esquemas do registro não mudaram.
2. **A R-B não faz a correspondência com as falhas do app.** Os nomes da C3 são neutros, para a tabela não ser guiada pelo motor. A R-A faz a correspondência na Fase 2.
3. **As listas são abertas onde a ciência é aberta** (BCCT-16 §9, versão 1.4, na branch de integração). Indicadores são declarados no próprio documento; condições não previstas entram em `extras`, com definição; frente nova entra em `DONOS`, por decisão registrada.
4. **Falta de GRZ não é preenchida com invenção.** O que não tem GRZ vai em `dominio_pendencias`. O documento pode ser proposto assim, mas não congelado.
5. **Unidade sem GRZ exige justificativa.** Com GRZ, a unidade precisa ser da grandeza: `F` e `C` são farad e coulomb e nunca valem para pressão ou temperatura.

## Indicadores usuais da C3

A lista orienta os nomes e não limita. Os da PQ-03 na versão 0.1: `temperatura-de-evaporacao`, `temperatura-de-condensacao`, `superaquecimento-na-succao`, `superaquecimento-no-evaporador`, `subresfriamento`, `diferenca-ar-evaporacao`, `diferenca-condensacao-ar`, `queda-de-temperatura-do-ar-no-evaporador`, `aumento-de-temperatura-do-ar-no-condensador`, `temperatura-de-descarga` e `corrente-do-compressor`. Acrescentados pela revisão da R-B: potência elétrica do compressor, pressões absolutas de sucção e de descarga, capacidade frigorífica, COP, vazão mássica, queda de pressão na linha de líquido, umidade e temperatura de bulbo úmido.

## Pendências de GRZ

O registro tem hoje GRZ-0001 a 0005 e GRZ-0010 a 0024. O eixo de um domínio exige GRZ. A Fase 2 criou:

| GRZ | Grandeza | Com o que não se confunde |
|---|---|---|
| 0013 | Diferença de temperatura (superaquecimento, subresfriamento, ΔT do ar) | Temperatura (GRZ-0002) |
| 0014 e 0015 | Corrente e tensão | — |
| 0016 e 0017 | Pressão manométrica; diferença de pressão | Pressão absoluta (GRZ-0001) e uma com a outra |
| 0018 e 0019 | Potência elétrica ativa; capacidade frigorífica | Uma com a outra: as duas em W |
| 0020 | Vazão mássica | Vazão volumétrica, ainda sem GRZ |
| 0021 | COP de resfriamento | COP de aquecimento, ainda sem GRZ |
| 0022 | Umidade relativa, como fração | Umidade relativa ao gelo, ainda sem GRZ |
| 0023 e 0024 | Umidade absoluta (vapor por volume); razão de mistura (vapor por massa de ar seco) | Uma com a outra: na prática, as duas são chamadas de umidade absoluta |

A GRZ dá a grandeza. Os dois pontos de uma diferença, a fronteira do COP e o lado em que a capacidade foi medida são do documento. O que ainda não tem GRZ continua podendo ser proposto, não congelado.

A pressão absoluta (GRZ-0001) não serve para leitura de manômetro.

## Fundamentos conferidos

JCGM 100:2008, aberto em 2026-12-25 pelo endereço registrado em `bcct/fontes/JCGM-100-2008.yaml`; o arquivo é o mesmo do registro (SHA-256 igual). Páginas impressas:

| Ponto | Local |
|---|---|
| Tipo A informa os graus de liberdade | 4.2.6, p. 11 |
| Incerteza expandida ÷ k | 4.3.3 e 4.3.4, p. 12 |
| Retangular: a/√3 | 4.3.7, eq. (7), p. 13 |
| Soma linear de parte da leitura e parte da faixa | 4.3.7, exemplo 2, p. 13 |
| Triangular: a/√6 | 4.3.9, eq. (9b), p. 14 |
| Correlação por mesmo instrumento, padrão ou referência | 5.2.4, p. 22 |
| k = 2 dá aproximadamente 95 % | 6.3.3, p. 24 |
| Retangular: 95 % com k = 1,65; 100 % com k = √3 | G.1.3, nota, p. 70 |
| Welch–Satterthwaite, usada em [`incerteza.ts`](../../../tools/bcct/bancada/incerteza.ts) | G.4.1 e G.4.2, eq. (G.2b), pp. 73–74 |
| Em U (arco-seno): a/√2 | H.1.3.4, p. 82 |

**Wilson (1927)**, fonte primária do intervalo, aberta em 2026-12-25 (`bcct/fontes/WILSON-1927.yaml`). A função `wilson95` segue a solução da p. 209. A semi-largura `R` da p. 210 está impressa sem o fator λ e não deve ser usada.

## Limites conhecidos

- A conferência do script do oráculo é textual. Montar o caminho em pedaços a contorna; a revisão cruzada lê o script.
- O hash mostra que o arquivo não mudou em relação ao documento. Trocar os dois juntos só aparece no histórico do Git.
- O validador vê um documento por vez: que a versão 2 parte mesmo da versão 1, inclusive no lacre, só o histórico do Git mostra.
- O autor é declarado, não provado. O validador recusa a combinação errada, não a declaração falsa.
- Unidade de grandeza sem GRZ só é conferida contra °C, °F, porcentagem e temperatura em `F` ou `C`. A leitura de temperatura em °C é aceita quando o nome tem “temperatura” e não indica diferença, queda, aumento ou variação.
- O grau dos oráculos lacrados é declarado, não provado: ninguém vê o oráculo antes da abertura. Provar depende de conferir o arquivo ao abrir.
- O domínio de um oráculo reservado não é comparado com o do resultado, porque não é público.
- Domínio avaliado inteiro em `dominio_pendencias` não é comparado; o documento não pode ser congelado.
- O validador não confere a categoria declarada no C2 contra as colunas de rótulo do arquivo de saída.
- Família e transformação são declaradas. O validador confere a família contra o nome; a transformação errada, ou `outra` numa métrica conhecida de nome diferente, só a revisão vê.
- O validador não avisa que um resultado novo cita uma versão antiga do oráculo quando já há outra.
- `acesso_aos_casos` é declarado: o validador exige ao menos um nome, não que a lista esteja completa.
- C4 soma as partes linearmente e não aceita distribuição assimétrica nem trapezoidal.
- Referência de calibração igual só é percebida quando o texto é igual.
- Bootstrap e intervalo estratificado têm a forma conferida, não os números: refazê-los exige os casos, que são da Fase 2.
- Documento que passa aqui está bem formado, não cientificamente certo.

## Histórico

| Versão | Data | Mudança |
|---|---|---|
| 0.1 | 2026-12-25 | Primeira proposta: C2, C3, C4 e C6 (`7d1c106`) |
| 0.2 | 2026-12-25 | Resposta aos 11 achados da R-B: C7 novo; domínio estruturado, autoria, histórico de versão e situação das fontes em todos; seis classes de resultado; incerteza em função da leitura; vínculo do resultado com oráculo congelado e lacre. Documento 0.1 não é aceito pela 0.2 |
| 0.2, corrigida | 2026-12-25 | Seis brechas achadas pela sessão integradora no `151d201`. Continua 0.2 porque a proposta ainda não foi aceita e não há documento real; o C7 ganhou o campo `oraculos`, e o intervalo do C6, `estimativa_fora_justificativa` |
| 0.2, segunda correção | 2026-12-25 | Sete lacunas da segunda revisão da R-B (N1 a N7), sobre o `6d7729d`: guarda das versões, resultado superado, nome das métricas, acesso ao lacre, tolerância em °C, escala da leitura e limite do lacre na regressão. Nenhum campo novo |
| 0.2, aceita | 2026-12-25 | Aceite do Júlio, com quatro decisões ([BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md) §8). Nenhuma regra mudou |
| 0.3 | 2026-12-25 | Casos de borda A1 a A7 da R-B. O C6 ganha `familia_da_metrica` e `transformacao`; antes, o limite era deduzido do nome. `superado` passa a ter as exigências do congelado. Os outros contratos só mudam o número. Documento 0.2 não é aceito pela 0.3, e não existe nenhum real |
| 0.3, aceita | 2026-12-25 | Aceite do Júlio ([BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md) §8). Nenhuma regra mudou. Wilson (1927) sai de “a confirmar” |
| 0.3, sem mudança | 2026-12-25 | GRZ-0016 a 0024 criadas; a seção “Pendências de GRZ” foi reescrita. Nenhuma regra mudou |
| 0.3, com o C8 em proposta | 2026-12-25 | Contrato novo, da máquina sem falha (RSV-0092). C2 a C7 não mudaram. O C8 só vale para documento real depois da conferência da R-B e do aceite do Júlio: sai de `EM_PROPOSTA`, em `contratos.ts` |
