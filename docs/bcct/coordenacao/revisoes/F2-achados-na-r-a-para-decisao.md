# Os 14 achados da R-B no código da R-A · para decisão do Júlio

**De:** frente R-A (Claude Code). **Data:** 2026-12-31. **Origem:** entrega do Antigravity na fila F2-RB-2 (`1b680c4`, PR #175), itens 3, 4, 9 e 10. **Nada foi corrigido ainda.** Decisão no fim do documento.

Os 14 testes foram reproduzidos. As correções propostas foram ensaiadas numa cópia descartável, fora das branches. Nada aqui está no app nem muda R0.

## Conclusão

| Grupo | Achados | Recomendação |
|---|---|---|
| Defeito confirmado, com correção ensaiada | I3-3, I4-1, I4-2, I4-3, I9-1, C8-1 a C8-6 (11) | Corrigir |
| Não é defeito: o código segue a norma | I3-1, I3-2 (2) | Não mudar o cálculo; a R-B ajusta os testes |
| Defeito pequeno, que pede uma escolha | I3-4 (1) | Recusar a unidade no contrato, na 0.4 |

**Correção a uma afirmação anterior:** a sessão integradora disse ao Júlio que os 14 eram defeitos. Reproduzir o teste não bastava: faltava conferir a norma. São 12.

## Cálculo de incerteza (`tools/bcct/bancada/incerteza.ts`)

| Achado | Evidência | Correção proposta | Gravidade |
|---|---|---|---|
| **I3-1** · derivada calculada com passo igual a u | `x³` em x = 1, u = 1: dá 4; a derivada exata daria 3 | **Nenhuma no cálculo.** O JCGM 100, 5.1.3, nota 2 (p. 19), define a conta com esse passo. A diferença mostra que o modelo não é linear ali, e o aviso do I3-3 passa a dizer isso | Não é defeito |
| **I3-2** · recusa quando x − u sai do domínio do modelo | `√x` em x = 0,5, u = 0,6: erro “a incerteza alcança valores fora do domínio” | **Nenhuma.** É a mesma nota 2, e a recusa é proposital: responder esconderia que parte da faixa não tem resultado físico | Não é defeito |
| **I3-3** · não avisa quando a primeira ordem não basta | `x₁² + 0,001·x₂` em (0; 0): u = 0,001, sem aviso; a variância exata dá cerca de 1,41. No exemplo 9.3 do JCGM 101 (Tabela 6), dá 0,0539 mg, sem aviso, e a norma obtém 0,0754 mg por Monte Carlo | Somar os termos de segunda ordem, com os cruzados (JCGM 100, 5.1.2, nota, p. 19). Se mudarem u além da tolerância numérica (JCGM 101, 7.9.2), avisar, não dar intervalo e indicar Monte Carlo. A escolha de um algarismo significativo na tolerância é nossa | **Alta:** subestima a incerteza em silêncio |
| **I3-4** · erro cru com unidade desconhecida | Leitura em `rpm`, sem GRZ: “unidade desconhecida”, sem dizer qual entrada | O contrato C4 passa a recusar unidade que o validador não converte. Muda contrato em vigor: 0.4. O teste da R-B espera que `rpm` seja aceita, e teria de mudar | Baixa |

## Gerador de casos (`tools/bcct/bancada/banco.ts`)

| Achado | Evidência | Correção proposta | Gravidade |
|---|---|---|---|
| **I4-1** · sentido invertido | Pressão manométrica de −20 kPa que “aumenta 20 %”: o caso sai com −24 kPa | Recusar fração em pressão manométrica (zero arbitrário) e em qualquer valor de partida que não seja positivo, com o motivo | **Alta:** gera caso errado |
| **I4-2** · caso de falha sem nenhum efeito | O único efeito da falha não tem magnitude; sobra um indicador “sem mudança”; sai um caso igual ao sem falha. O motivo aparece no caso, mas não na lista de recusas | Recusar o grupo **só quando** havia efeito e nenhum pôde virar número. Falha medida sem efeito visível continua valendo | **Alta:** caso impossível de acertar |
| **I4-3** · grupo descartado por diferença de redação | Mesmo valor de condição, com `definicao` escrita de outro jeito: “sem-referencia” | Comparar o valor, não a definição. A solução completa é o ponto de operação na C3 (RSV-0093, 0.4) | Média: perde casos, mas avisa |

## Métricas (`tools/bcct/bancada/metricas.ts`)

| Achado | Evidência | Correção proposta | Gravidade |
|---|---|---|---|
| **I9-1** · falha repetida no vocabulário | `conhecidas = [F1, F1]`, k = 1: aceita, e o acerto fica garantido | Recusar vocabulário com repetição | Média |

## Contrato C8, ainda em proposta (`tools/bcct/bancada/contratos.ts`)

| Achado | Evidência | Correção proposta | Gravidade |
|---|---|---|---|
| **C8-1** · pressão absoluta negativa passa | −50 000 Pa em GRZ-0001 | Exigir valor maior que zero, como já se faz com a temperatura | Média |
| **C8-2** · umidade relativa de 150 % passa | 1,5 em GRZ-0022 | Exigir de 0 a 1 | Média |
| **C8-3** · unidade fora do SI passa sem conversão | `SCFM`, sem GRZ, em `valor` | Exigir unidade conhecida em `valor`; a original fica em `na_fonte` | Média |
| **C8-4** · conversão correta recusada | 80,0 °F = 299,82 K | Uma regra só para C8-4, C8-5 e C8-6: o erro tem de caber no arredondamento do número **escrito**, e ele não pode ser mais grosseiro que o da fonte; conversão exata sempre passa | Média |
| **C8-5** · erro de 47 K passa | `1e3` °C escrito como 1320 K | A mesma | **Alta** |
| **C8-6** · folga grande demais | 1000 bar escrito com 4999 Pa a mais | A mesma. A folga era proposital (um décimo do que a fonte deixa ver), mas aceita algarismos que não vêm da conta | Baixa |

## Ensaio das correções

- Sem alterar nada: os 14 testes falham.
- Com o protótipo: 11 passam. Continuam falhando I3-1 e I3-2 (não mudar) e I3-4 (decisão).
- Os 334 testes da bancada da R-A continuam passando.
- Um teste da R-B que hoje passa teria de mudar: o do exemplo 9.3 exige que **não** haja aviso, o que é justamente o I3-3.
- O protótipo não é a versão final: a correção de verdade precisa de testes da R-A escritos antes.

## Interfere nos cinco ajustes da tabela?

**Nenhum dos 14 impede ou muda o que foi pedido em T1 a T5.** A tabela v1 e a máquina sem falha foram passadas pelo gerador numa cópia, com o aceite do C8 simulado: antes e depois das correções saem os mesmos 13 casos, idênticos. Não houve execução contra o diagnóstico.

| Ajuste | Achado que encosta | Efeito |
|---|---|---|
| T1 (limite de ruído) | Nenhum | O que falta na 0.3 para dizer “medido, sem limite de ruído” não está entre os 14 |
| T2 (evidência contrária) | Nenhum | — |
| T3 (orifício fixo) | Nenhum | Essas linhas não têm magnitude nem máquina de referência: já ficam fora |
| T4 (severidades baixas) | **I4-2** | A forma sugerida pela R-B poderia descartar falha leve sem efeito visível. A proposta daqui preserva esses casos; foi testada |
| T5 (critério de limite) | Nenhum | O limite é calculado fora do código |
| Todos | **I4-3** | Cuidado prático: se a tabela v2 mudar uma palavra das `definicao` em `extras`, só o caso sem falha sobra dos 13. Até a correção, manter o texto igual ao do documento da máquina sem falha |

**Ordem:** os testes `it.fails` da R-B estão no PR #175. Corrigido o código, eles passam a acusar “falha esperada que não ocorreu”, e só a R-B os altera. Por isso a correção deve entrar **depois** do PR #175.

## Decisão do Júlio (2026-12-31)

- **Aprovada** a correção dos 11 confirmados, depois da integração do PR #175, em PR próprio.
- Os testes da R-B que mudam são ajustados pelo Claude Code, e não mais pela R-B do Antigravity. O Codex audita.
- Cartões: RSV-0094 a RSV-0097; o I3-4, na RSV-0098.

## Decisões pedidas

1. Corrigir os 11 confirmados, depois do PR #175.
2. Manter o cálculo em I3-1 e I3-2, e pedir à R-B que ajuste os dois testes.
3. Deixar o I3-4 para a versão 0.4 dos contratos.

## Erro no relato da R-B

O item 3 da revisão diz que `propagarGUM` dá u = 0,075 mg no exemplo 9.3 do JCGM 101. O teste da própria R-B e a Tabela 6 dão **0,0539 mg** (primeira ordem); 0,0750 mg é o resultado com termos de ordem superior. O teste está certo; o texto precisa de correção.
