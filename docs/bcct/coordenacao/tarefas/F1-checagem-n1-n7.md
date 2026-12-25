# Tarefa F1-RB-3 · Checagem das lacunas N1 a N7

**Frente:** R-B (Antigravity) · **Commit a conferir:** `981cdfb`, em `bcct/r-a-bancada` ([PR #155](https://github.com/juliofernandesfreitas/refrigeracao/pull/155)) · **Não inclui** pesquisa, oráculos, dados reais nem Fase 2. A tarefa vale quando o Júlio a encaminhar.

A correção foi escrita pela sessão integradora do Claude Code, que também confere. **Esta checagem é a única feita por outra ferramenta:** procure erro, não confirmação.

## O que fazer

1. `git fetch origin`. Na branch `bcct/r-b-oraculos`, `git merge origin/bcct/r-a-bancada`, sem rebase nem `--force`. Confira que o commit incorporado é o `981cdfb`; se for outro, pare e avise o Júlio.
2. Leia `contratos.md` (“Como as versões são guardadas” e “Estimativa, intervalo e limites da métrica”) e `F1-resposta-r-a.md` (“Sete lacunas”), em `docs/bcct/coordenacao/`.
3. Rode `npm ci` e `npm test`. Os sete `it.fails` (N1 a N7) vão acusar erro: é esperado, porque as lacunas foram corrigidas.
4. Para cada uma, responda: resolvida, resolvida em parte ou não resolvida, com o motivo. Promova a `it` as resolvidas.
5. Ataque as regras novas, dos dois lados: documento errado que passa e documento correto que é recusado. Pontos prováveis: nomes de métrica; nome do arquivo com a versão; resultado superado cujo oráculo ganhou versão nova; unidades compostas na comparação de escala.
6. Atualize a situação de B2, B5, B6, B7 e B9, que ficaram “em parte”.

## Entrega

- `docs/bcct/coordenacao/revisoes/F1-checagem-n1-n7-por-r-b.md`: ferramenta e modelo (ou “não exposto pelo ambiente”), commit conferido, comandos e resultados, situação de cada lacuna, achados novos com reprodução, e parecer: aceitar, aceitar com ajustes ou recusar.
- Diga, em cada achado novo, se ele **impede** o aceite ou se pode virar ressalva no quadro.
- Push só em `bcct/r-b-oraculos`. A suíte termina verde: lacuna nova entra como `it.fails`, descrita na revisão.

## Limites

- Não altere `tools/bcct/`, `bcct/`, `src/` nem `tests/bcct/bancada/`.
- Nenhum valor, fonte, página ou resultado inventado. Concordância entre agentes de IA não é validação científica.
