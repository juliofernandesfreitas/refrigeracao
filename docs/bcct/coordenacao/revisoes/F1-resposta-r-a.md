# Resposta da R-A à revisão F1 · contratos 0.1 → 0.2

| Campo | Valor |
|---|---|
| Revisão respondida | `docs/bcct/coordenacao/revisoes/F1-contratos-por-r-b.md`, na branch `bcct/r-b-oraculos` ([PR #156](https://github.com/juliofernandesfreitas/refrigeracao/pull/156)), sobre o commit `7d1c106` |
| Frente e ferramenta | R-A, Claude Code |
| Modelo | Não gravado neste arquivo: a configuração desta sessão não permite registrar o identificador do modelo no repositório |
| Data | 2026-12-25 |
| Contratos | [`contratos.md`](../contratos.md), versão 0.2 (proposta) |

**Resultado: 11 achados, 5 aceitos e 6 aceitos com ajuste; nenhum recusado.** Isto não é validação científica: é conferência entre agentes de IA. A 0.2 espera nova conferência da R-B e o aceite do Júlio.

## Reprodução antes de corrigir

O arquivo de probes da R-B rodou contra a 0.1 com `it.fails` trocado por `it`, numa cópia temporária: **os 9 testes falharam**, como a revisão dizia. As lacunas são reais.

## Os 11 achados

Testes: [`probes-r-b.test.ts`](../../../../tests/bcct/bancada/probes-r-b.test.ts) (P1 a P8) e [`contratos.test.ts`](../../../../tests/bcct/bancada/contratos.test.ts) (demais). Cada um exige a regra específica; recusa por `esquema` não conta como prova.

| Achado | Situação | O que mudou e por quê | Regra e teste |
|---|---|---|---|
| **B1** Saída igual ao script | Aceito | Recusa o mesmo caminho e também uma cópia com outro nome (mesmo hash) | `saida-igual-ao-script`; P1 |
| **B2** Resultado sem vínculo com o oráculo | Aceito | C6 cita o manifesto C2 e dois hashes, do manifesto e da saída. O validador abre o manifesto e confere identidade, versão, congelamento, independência e domínio | `oraculo-sem-vinculo`, `oraculo-nao-congelado`, `independencia-do-oraculo`, `dominio-fora-do-oraculo`; “vínculo com o oráculo”. **Completado depois** (brechas 1 e 3) |
| **B3** CoolProp no script; autoria e modelo | Aceito com ajuste | O script também é lido. **Ajustes:** REFPROP não é igual a CoolProp: vai até “dados” (BCCT-12 §7.9), porque a tabela do app não sai dele. O modelo aceita “não exposto pelo ambiente” e recusa palpite. A autoria por frente vale só para documento real | `dependencia-nao-declarada`, `biblioteca-limita-a-independencia`, `modelo-nao-declarado`, `modelo-adivinhado`, `autoria-fora-da-frente`; “CoolProp e REFPROP”, “autor”, “autoria por frente” |
| **B4** Duas classes e experimento simulado | Aceito | Seis classes, cada uma com a independência que admite. Experimento e campo só com casos observados. Solução analítica é só independência matemática | `classe-incoerente`, `empirico-com-simulado`, `regressao-nao-e-oraculo`, `independencia-incoerente`; P7, “a classe e o grau” |
| **B5** Domínio em texto livre | Aceito com ajuste | C2, C4 e C6 usam o domínio estruturado do registro, e a saída do C2 é conferida ponto a ponto. **Ajustes:** C6 declara só `pontual` ou `regional`, porque “abrangente” é conclusão do compilador. Sem GRZ, a variável vira pendência, e o documento não congela | `dominio-*`, `saida-fora-do-dominio`, `entrada-sem-eixo`, `abrangencia-sem-base`; “domínio”, “entrada fora do domínio” |
| **B6** Só proporção com Wilson | Aceito com ajuste | Proporção, métrica contínua e calibração; Wilson só em casos independentes. **Ajustes:** entram `probabilidade-em-avaliacao`, sem a qual a calibração exigiria uma probabilidade já calibrada, e a declaração de dependência entre casos, com os grupos. “Calibrada” exige um C6 de calibração congelado, com casos observados | `heuristica-nao-e-probabilidade`, `calibracao-sem-evidencia`, `metrica-de-calibracao`, `dependencia-entre-casos`, `intervalo-supoe-independencia`; “índice heurístico”, “grade”, “métrica contínua” |
| **B7** Metrologia em C4 | Aceito com ajuste | Modelos constante, relativo e combinado; t de Student e em U; Tipo A com graus finitos; correlação por referência de calibração. **Ajustes** em P5 e P6a, explicados abaixo | `graus-de-liberdade`, `k-incoerente`, `abrangencia-incoerente`, `unidade-da-incerteza`, `modelo-incoerente`, `correlacao-nao-declarada`; P4, P5, P6 |
| **B8** Lacunas em C3 | Aceito | “sem-mudanca” aceita magnitude nula, zero ou variação dentro de tolerância declarada com fonte. Magnitude em ponto ou faixa. `substitui` em todos os contratos | `sem-mudanca-incoerente`, `magnitude-invalida`, `versao-sem-historico`; P3 |
| **B9** Lacre do conjunto reservado | Aceito | C7 novo, só com o formato. Nenhum lacre real criado. O oráculo reservado vai sem caminho e sem hash: não precisa ser público | `lacre-ausente`, `lacre-nao-aberto`, `hash-reservado-exposto`, `autor-viu-o-reservado`, `transicao-do-lacre`, `ia-nao-autoriza-abertura`; P8, “vazio, lacrado e aberto”. **Completado depois** (brechas 2 e 6) |
| **B10** Rastreabilidade de fontes | Aceito com ajuste | Marcadores de pendência, acesso direto, situação da fonte e direitos do dado publicado. **Ajustes:** “?” só conta no lugar de número ou referência, não em título. Acesso não direto só bloqueia documento congelado. Fonte não vigente é aceita com nota, porque a edição mais nova não é automaticamente a melhor (CLAUDE.md, diretriz 5) | `fonte-a-confirmar`, `fonte-sem-acesso-direto`, `fonte-nao-vigente`, `direitos-ausentes`; P2, “fonte não vigente” |
| **B11** Travas de escopo | Aceito com ajuste | Indicadores declarados no próprio documento, condições extras com definição, frentes futuras, sem lista fechada de unidades. **Ajuste:** aberto não é solto: “outra” exige descrição, grandeza sem GRZ exige justificativa, e frente nova entra por decisão registrada | `condicao-sem-descricao`, `indicador-inexistente`, `grandeza-sem-identidade`; “a lista de indicadores é aberta”, P6a |

## Onde a R-A diverge dos probes

**P6a · farad e coulomb.** O probe põe `F` na entrada 2, que é **pressão**, e espera que seja aceito. Farad não é unidade de pressão: a recusa ali está certa e continua. O defeito da 0.1 era outro: proibir a letra em qualquer grandeza. A 0.2 aceita `F` e `C` em grandeza compatível ou com `grz` nulo e justificativa, e recusa em pressão ou temperatura. **Pedido à R-B:** trocar o caso do P6a por uma entrada de capacitância com `grz` nulo e justificativa; hoje o `it.fails` dele esconde uma recusa correta.

**P5 · retangular com k.** O caso do probe (k = 2) é impossível e agora é recusado. Mas incerteza expandida com distribuição retangular não é proibida em si. O JCGM 100 (G.1.3, nota, p. 70) dá, para a retangular, 95 % com k = 1,65 e 100 % com k = √3. A regra recusa só k acima do limite da distribuição: √3 na retangular, √6 na triangular e √2 em U. Se a fonte declara a abrangência, ela é recalculada.

## Fontes que a revisão deixou “a confirmar”

O JCGM 100:2008 foi aberto em 2026-12-25 pelo endereço registrado, e o arquivo é o mesmo do registro (SHA-256 igual).

| Ponto | Local |
|---|---|
| Triangular, a/√6 | 4.3.9, eq. (9b), p. 14 |
| Em U (arco-seno), a/√2 | H.1.3.4, p. 82 |
| Welch–Satterthwaite | G.4.1 e G.4.2, eq. (G.2b), pp. 73–74 |
| **Wilson (1927)** | **Continua a confirmar**; não foi aberto |

**Pedido à R-B**, dona de `bcct/fontes/`: conferir esses locais e acrescentá-los à `acesso_nota` de `JCGM-100-2008.yaml`, e registrar Wilson (1927) quando abrir a fonte.

## Respostas às três perguntas da tarefa

1. **Indicadores:** concordo que a lista não bastava. Agora é aberta, e os nomes sugeridos estão em `contratos.md`.
2. **Condições:** concordo. Entraram modulação do compressor, acumulador, natureza do fluido, convenção de saturação, meio de rejeição, modo de operação e falhas simultâneas, além de `extras`.
3. **Intervalo em grade:** concordo. Grade é sempre tratada como dependente, e Wilson é recusado nela.

## Efeito nos testes da R-B

Contra a 0.2, **8 dos 9 `it.fails` deixam de falhar** (P1 a P5, P6b, P7 e P8), e o Vitest os acusa. Isso é o esperado: a R-B deve promovê-los a `it` ou usar a versão adaptada daqui. O P6a continua como falha esperada, pelo motivo acima. Até lá, **juntar as branches dos PRs #155 e #156 deixa a suíte vermelha** nesses 8 testes. Alguns são recusados também pelo formato novo; por isso os probes foram adaptados aqui com a regra específica.

## Achados próprios, corrigidos nesta versão

- A célula da saída do C2 era convertida pela unidade do eixo, e não pela da coluna.
- Unidade ilegível numa coluna derrubava o validador em vez de ser recusada.
- Eixo do C6 com nome que o oráculo não tem escapava da comparação de domínio.

Os três surgiram durante a escrita da 0.2 e têm teste. O primeiro e o último mostram onde vale a R-B atacar: a passagem de unidades e nomes entre documentos.

## Seis brechas achadas pela sessão integradora no `151d201`

As seis foram reproduzidas antes de corrigir: todas passavam sem nenhuma recusa. Cada uma tem teste com a regra específica e o caso legítimo ao lado, em [`brechas-integracao.test.ts`](../../../../tests/bcct/bancada/brechas-integracao.test.ts).

| # | Brecha | Correção | Regra |
|---|---|---|---|
| 1 | Categorias do domínio não eram comparadas | Cada categoria do resultado precisa caber no oráculo, inclusive em domínio só de categorias. **Além do pedido:** categoria ou eixo que só um dos lados declara também é recusado, porque omitir `fluido` era outro caminho para a mesma brecha | `dominio-fora-do-oraculo` |
| 2 | Reservado com campos nulos aceitava validação experimental | O C7 declara, por oráculo, identidade, grau e quantidade de casos, sem caso nem hash. O C6 confere os três | `independencia-do-oraculo`, `oraculo-fora-do-lacre`, `contagem`, `oraculos-do-lacre` |
| 3 | Domínio avaliado entrava em região excluída do oráculo | Comparação exata, com bordas e com as exclusões do próprio resultado. Conferida contra força bruta em 1000 pares de domínios sorteados | `dominio-fora-do-oraculo` |
| 4 | Estimativa fora do próprio intervalo | **Não é proibida, precisa ser explicada.** Em Wilson nunca acontece. No percentil do bootstrap com viés, acontece: com 10 faixas de 10 casos e ECE = 0, a chance de o ECE reamostrado voltar a zero é (252/1024)¹⁰, muito menor que 2,5 %, e o limite inferior fica acima da estimativa | `estimativa-fora-do-intervalo` |
| 5 | Brier acima de 1 e RMSE negativo | Limites só para `brier`, `ece`, `rmse`, `mse`, `mae` e `log-loss`, no valor e no intervalo. Log-loss acima de 1, viés negativo, skill score e Brier multiclasse continuam aceitos | `metrica-fora-do-limite` |
| 6 | Pessoa da frente `integracao` abria o lacre | O lacre aberto exige autor humano da frente `julio`. A integração continua podendo gravar o vazio e o lacrado | `abertura-so-do-julio` |

**Limites que ficam.** O grau no lacre é declarado, não provado; a prova depende de conferir o oráculo na abertura. O domínio de oráculo reservado não é comparado, porque não é público. A categoria declarada no C2 não é conferida contra as colunas de rótulo da saída.

## Sete lacunas da segunda revisão da R-B, sobre o `6d7729d`

Revisão respondida: `F1-contratos-v0.2-por-r-b.md`, commit `6df1f75` do PR #156, parecer “aceitar com ajustes”. **As sete foram aceitas: seis com a solução proposta ou equivalente, e a N1 com ajuste.** A correção foi escrita na sessão integradora, a pedido do Júlio; por isso, a conferência independente dela é a da R-B.

Os sete `it.fails` da R-B, trocados por `it` numa cópia temporária, passam com a correção. Testes próprios, com o caso legítimo ao lado, em [`lacunas-n1-n7.test.ts`](../../../../tests/bcct/bancada/lacunas-n1-n7.test.ts).

| # | Lacuna | Correção | Regra |
|---|---|---|---|
| N1 | Resultado superado pulava lacre e vínculo | As conferências valem sempre. **Ajuste:** não foi preciso dispensar o congelamento do oráculo. Cada versão é um arquivo que não muda mais, e a superação aparece na versão seguinte. Só a fonte que deixou de ser vigente é tolerada no superado | `lacre-ausente`, `lacre-nao-aberto`, `autor-viu-o-reservado`, `hash-diferente`, `versao-fora-do-nome` |
| N2 | `rmse-diferenca-ar-evaporacao` perdia o limite | A palavra só indica conta colada antes da métrica ou no fim do nome; no meio, é a grandeza | `metrica-fora-do-limite` |
| N3 | `indice-brier` escapava do limite | A métrica é reconhecida em qualquer posição. Com isso, `razao`, `soma` e `log` entraram na lista de contas, para não recusar `razao-brier` acima de 1 | `metrica-fora-do-limite` |
| N4 | Lacre com casos e sem ninguém no acesso | Ao menos um nome em lacre fechado ou aberto | `acesso-nao-declarado` |
| N5 | Tolerância relativa em °C | Recusada em unidade com deslocamento; em K continua aceita | `tolerancia-invalida` |
| N6 | Incerteza em Pa com leitura em kPa | As duas unidades precisam de mesma dimensão e mesmo fator. K com °C passa. Vale também sem GRZ (mA com A) e no modelo só relativo | `unidade-da-incerteza` |
| N7 | Regressão passava da quantidade do lacre | O limite é o dos oráculos citados ou, sem oráculo, o do lacre | `contagem` |

**Pedido à R-B:** promover N1 a N7 a `it`. Até lá, juntar os PRs #155 e #156 deixa a suíte vermelha nesses sete. A ressalva da R-B sobre oráculo válido para qualquer fluido fica para a decisão 4 do Júlio.

## Para a sessão integradora

A R-A não editou estes arquivos.

**`ESTADO.md`**
- Frente R-A: contratos C2, C3, C4, C6 e **C7** na versão **0.2**, no commit do topo do PR #155.
- Frente R-B: revisão entregue (PR #156). Próxima tarefa a autorizar: conferir a 0.2, atualizar os `it.fails` e o P6a.
- “Agora”: a 0.2 espera a R-B e depois o aceite do Júlio; a Fase 2 continua fechada.
- Histórico: revisão da R-B (11 achados) e resposta da R-A.

**`BCCT-16`**
- §5.1: “C1–C6” passa a “C1–C7”.
- §5.2: citar o C7 como formato do lacre, com os estados vazio, lacrado e aberto, os graus dos oráculos declarados no lacre e o resultado reservado sem caminho nem hash do oráculo.
- §5.3: `tools/bcct/bancada/resultados/` (R-A) e `tools/bcct/bancada/lacres/` (Júlio ou integração). As pastas ainda não existem.
- §5.5: acrescentar o C7; atualizar C2 (vínculo, domínio, tolerância), C4 (modelo em função da leitura) e C6 (seis classes, tipo de métrica, lacre).
- §7, Fase 1: “C2, C3, C4 e C6” passa a incluir o C7.
- Histórico de revisões: linha nova.

**Ressalvas a propor no quadro**
- Faltam GRZ para diferença de temperatura, pressão manométrica, corrente, potência, vazão mássica, capacidade e outras (lista em `contratos.md`). Bloqueia congelar documentos com esses eixos na Fase 3.
- Wilson (1927) sem fonte primária aberta.
- Autoria, transição do lacre e grau dos oráculos lacrados são declarados; a prova está só no histórico do Git.

## Decisões do Júlio no aceite

Nenhuma impediu a entrega. São escolhas da 0.2 que o aceite confirma ou muda:

1. Documento com domínio sem GRZ pode ser proposto, mas não congelado.
2. O C7 vazio ou lacrado pode ser gravado pelo Júlio ou pela integração; o aberto, só pela frente `julio` (agora regra).
3. Fonte não vigente é aceita em documento congelado se a nota disser por que serve.
4. Resultado e oráculo declaram os mesmos eixos e as mesmas categorias. Um oráculo que vale para qualquer fluido precisa, então, listar os fluidos quando o resultado declarar o seu.
