# `bcct/` · registro científico da BCCT

Dados legíveis por máquina da Base de Conhecimento Científico e Técnico. A governança (diretriz, taxonomia, planos, arquitetura) fica em [`docs/bcct/`](../docs/bcct/README.md). Este registro é o que o validador lê e, a partir da etapa K, também o compilador ([BCCT-12](../docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §5).

Nada desta pasta entra no app. O validador roda só nos testes e no build.

## O que existe hoje (etapa J)

| Caminho | Conteúdo |
|---|---|
| `esquemas/comum.schema.json` | Definições comuns: padrões de ID (BCCT-12 §4.2), natureza (BCCT-06 §3.6), revisão, situação, estado do conhecimento e portas de autorização (BCCT-12 §4.6), histórico, relações, referência a fonte |
| `esquemas/relacoes.json` | Vocabulário fechado das 20 relações do BCCT-12 §4.3, com as inversas, as simétricas, as geradas pelo compilador e as restrições de origem e alvo |
| `esquemas/<tipo>.schema.json` | Um esquema por tipo: `cpt`, `eq`, `mod`, `prp`, `grz`, `cst`, `rin`, `cau`, `cv`, `exp`, `fun`, `opo`, `tx`, `fonte` |

**Ainda não há nenhuma entrada.** As primeiras entradas reais, com fontes verificáveis, são o piloto da etapa K. Para testar o validador há uma árvore **sintética** em [`tests/fixtures/bcct/registro-exemplo/`](../tests/fixtures/bcct/registro-exemplo/README.md), com uma entrada de cada tipo e IDs da faixa 9000. Ela não é conhecimento.

## Onde cada entrada vai (BCCT-12 §5.1)

```text
bcct/
  esquemas/                          ← esta etapa
  fontes/<CHAVE>.yaml                ← ASHRAE-R-2022.yaml (nome = chave)
  taxonomia/TX-nn.yaml               ← uma disciplina por arquivo, com os nós aninhados
  grandezas/GRZ-nnnn-*.yaml, CST-nnnn-*.yaml
  disciplinas/TX-nn/conceitos/       ← CPT
  disciplinas/TX-nn/equacoes/        ← EQ
  disciplinas/TX-nn/modelos/         ← MOD
  disciplinas/TX-nn/deducoes/        ← texto longo em Markdown (não é entrada)
  propriedades/                      ← PRP (metadados; os números são gerados)
  regras/<motor>/                    ← RIN, uma pasta por motor (diagnostico/ …)
  causais/                           ← CAU
  oportunidades/                     ← OPO
  validacao/casos/                   ← CV
  campo/                             ← EXP, curadas e anônimas
  funcionalidades/                   ← FUN
  itens/                             ← itens de aplicação: sem esquema até a etapa C do BCCT-05
```

O nome do arquivo começa pelo ID (`EQ-0001-clausius-clapeyron.yaml`). Fontes e taxonomia usam exatamente `<ID>.yaml`. Nas pastas `disciplinas/TX-nn/`, o `no_principal` da entrada é da mesma disciplina. Nas pastas `regras/<motor>/`, o campo `motor` é o nome da pasta.

`PB` (investigações) e `FB` (frentes) do Programa B não têm pasta: continuam nas tabelas do [BCCT-11](../docs/bcct/BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md).

## Como validar

```bash
npm run bcct
```

O comando roda os testes de `tests/bcct/`. Eles também rodam em `npm test`. O validador fica em [`tools/bcct/validador.ts`](../tools/bcct/validador.ts) e faz, arquivo por arquivo:

1. leitura do YAML 1.2, recusando chave repetida (datas continuam texto);
2. pasta e nome do arquivo segundo o §5.1;
3. esquema JSON do tipo (Ajv, draft 2020-12, modo estrito);
4. regras que o esquema não expressa bem:
   - relação fora da lista fechada, relação inversa ou gerada escrita à mão, origem e alvo de cada relação;
   - histórico com versões crescentes, a última igual a `versao`;
   - regra `RIN` formalizada (E3) que declara `deriva_de` uma `CAU`;
   - caso `CV` cujo propósito (verificação ou validação) bate com a relação (`verifica` ou `valida`);
   - código dos nós da taxonomia que estende o do pai em um nível.

Cada erro traz o arquivo, o ID, o ponteiro JSON do campo e uma mensagem em português.

## Regras principais dos esquemas

- **IDs** (BCCT-12 §4.2): largura mínima, não máxima (`EQ-0001`, `EQ-10000`), sem zero à esquerda além da largura. A chave de fonte é mnemônica (`GOSNEY-OLAMA-1975`) e não pode ter forma de ID.
- **Estado do conhecimento** (BCCT-12 §4.6), em eixos separados que não se somam:
  - escritos à mão:
    - conteúdo (E0 a E3);
    - validação científica (VC0 a VC3);
    - autorização (A0, A1, AL);
  - gerados pelo compilador e recusados no arquivo: execução e uso.
- **Portas de autorização:**
  - A1 exige revisão R2 ou R3, classe (S, C ou I) e decisão do Júlio (data, ficha, limites de aplicação).
  - Classe S exige E3, e também VC1 ou natureza consolidada.
  - Classe C exige E3, ficha, e VC1 ou mais; a alternativa é heurística de campo com limites de aplicação explícitos (P-07).
  - Natureza `nao-validado` ou `hipotese` implica VC0.
  - Situação “Aprovada” exige A1; “Validada” exige VC1 ou mais.
- **Legado com inconsistência conhecida** (AL): as pendências (`ACH`, `LAC`, `PQ`) ficam em `estado.pendencias`, e com pendência a validação fica em VC0. Lista ausente ou vazia quer dizer “nenhuma pendência registrada”, não “conferido”.
- **Acúmulo documental**: uma entrada pode chegar a E3 sem A1. A autorização para uso operacional não limita o registro do conhecimento.
- **Regras por tipo:**
  - **conceito** `CPT`: perfil de 28 aspectos em 10 facetas (BCCT-06 §11); o aspecto 27, fontes, é o campo comum `fontes`.
  - **equação** `EQ` e **modelo** `MOD`: em E3, formas, variáveis com grandeza e unidade, e domínio de validade.
  - **causa** `CAU`: `evidencias_contra` é obrigatório, mesmo vazio; sem mecanismo, a natureza não pode ser consolidada.
  - **caso de validação** `CV` com propósito de validação: exige independência experimental ou de campo.
  - **propriedade** `PRP` derivada do REFPROP: sem licença conferida, não pode apontar arquivo de dados (P-04).
  - **experiência de campo** `EXP`: não tem campos pessoais e exige consentimento.
  - **oportunidade** `OPO`: segue os estados do BCCT-11 §15.3 e exige os 11 campos a partir de “analisada”.

## O que fica para a etapa K

O validador vê um arquivo por vez. As checagens que precisam do registro inteiro são do compilador da etapa K, que vai usar este validador como primeira passada:

- ID repetido;
- ID citado que não existe;
- geração das relações inversas;
- checagem dimensional das equações;
- casos `CV` rodados contra o código;
- relações geradas (`implementado_em`, `testado_por`).

## Histórico de revisões

| Versão | Data | Mudança |
|---|---|---|
| 1 | 2026-12-09 | Etapa J: esquemas, vocabulário de relações, validador, testes e árvore sintética de exemplo. Relatório da etapa no [BCCT-14](../docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §2 |
