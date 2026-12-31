# Revisão cruzada F1 · Contratos entre as frentes (v0.1)

| Campo | Valor |
|---|---|
| Tarefa | [`F1-revisao-dos-contratos.md`](../tarefas/F1-revisao-dos-contratos.md) |
| Frente revisora | R-B (Antigravity) |
| Ferramenta e modelo | Antigravity (agente remoto; identificador exato do modelo não exposto pelo ambiente — **a confirmar**) |
| Data | 2026-12-25 |
| PR revisado | PR #155 (`bcct/r-a-bancada`) |
| Commit exato revisado | `7d1c106750ba37b8024080cf53394c111736fdf1` |
| Base de integração consultada | PR #154 (`bcct/r-integracao`, commit `ca46128e8bd4c0830b941849eddc347516d5d698`; merge-base `5ca1d31bddb2a02f870cbc3be634ce776ada415d`) |
| Branch de revisão | `bcct/r-b-oraculos` (criada a partir de `7d1c106750ba37b8024080cf53394c111736fdf1`) |
| Parecer | **Requer ajustes antes da Fase 2** (equivalente a `recusar` a v0.1 como contrato congelado, nos termos da tarefa) |

> **Nota sobre validação:** esta revisão é uma conferência técnica e metodológica realizada por agente de IA. Concordância entre agentes de IA **não** é validação científica nem substitui revisão humana (BCCT-16 §4, §6.1 e §6.3).

---

## 1. Reexecução dos testes no commit revisado (`7d1c106`)

Comandos executados localmente após `git checkout --detach 7d1c106750ba37b8024080cf53394c111736fdf1` e `npm ci`:

| Comando | Resultado |
|---|---|
| `npm test` | **104 arquivos, 1476 testes passaram** (incluindo 29 em `tests/bcct/bancada/contratos.test.ts`) |
| `npx tsc --noEmit -p .` | **Passou sem erros** |
| `npm run bcct` | **15 arquivos, 368 testes passaram** |

*Nota de sincronização com `bcct/r-integracao` (PR #154):* o PR #155 foi criado antes dos commits `00e641e` (BCCT-16 §9 — expansão científica sem limites artificiais) e `ca46128` (`ESTADO.md` — sessão integradora única). Não há conflito textual com `bcct/r-integracao`, mas há conflitos conceituais com o §9 do BCCT-16 (achado B11).

---

## 2. Conferência de fundamentos nas fontes primárias

- **`JCGM-100-2008` (`bcct/fontes/JCGM-100-2008.yaml`):** o registro existente no repositório documenta acesso direto apenas a:
  - 4.3.7, distribuição retangular, eqs. (6) e (7), p. 13;
  - 5.1.2, eq. (10), p. 19;
  - 5.1.3, eqs. (11a) e (11b), p. 19;
  - 5.2.2, eq. (13), p. 21.
- **Pendentes de conferência direta na fonte primária (marcados como “a confirmar”, sem inferir seções ou páginas):**
  - **JCGM 100:2008:** distribuição **triangular**, distribuição **em U** (arcoseno) e fórmula de **Welch–Satterthwaite** (graus de liberdade efetivos) — **a confirmar na fonte primária**;
  - **Wilson (1927):** referência primária, equação original e domínio de validade do intervalo de Wilson — **a confirmar na fonte primária**.

---

## 3. Pontos aprovados

1. **Isolamento dos exemplos fictícios:** `ficticio-fora-dos-exemplos` em `tools/bcct/bancada/contratos.ts` bloqueia `ficticio: true` fora de `tests/bcct/bancada/exemplos/` e exige `ficticio: true` dentro dela.
2. **Desacoplamento nominal em C3:** IDs neutros de falhas em `tabela-de-sentidos.schema.json`, deixando a correspondência com o motor do app para a Frente R-A na Fase 2.
3. **Separação entre `sem-mudanca` e `sem-evidencia` em C3:** exigir fonte para `sem-mudanca` e obrigar busca de evidência contrária em tabelas congeladas.
4. **Integridade criptográfica básica em C2:** checagem de SHA-256 de `script` e `saida`, pasta permitida e versionamento encadeado (`substitui`) com motivo.
5. **Matriz de correlação em C4:** verificação de semidefinidez positiva (`semidefinidaPositiva`) com pivoteamento diagonal e reconversão automática de `declarado` → `incerteza_padrao`.
6. **Transparência de contagens em C6:** `denominador + excluidos = total_de_casos`, proibição de `0` quando `denominador = 0` (`valor: null`), e bloqueio de `classe: validacao` sem grau `experimento`/`campo` e sem `casos-observados`.
7. **Disciplina de escopo da Fase 1:** nenhuma alteração em `src/`, `bcct/`, validador ou compilador principal.

---

## 4. Testes adversariais reproduzidos (P1 a P8)

Os casos abaixo foram executados diretamente contra `validarContrato` em `tools/bcct/bancada/contratos.ts` e versionados em [`tests/bcct/adversariais-r/contratos.test.ts`](../../../../tests/bcct/adversariais-r/contratos.test.ts) usando `it.fails` (cada asserção descreve o comportamento **correto** esperado; a falha atual comprova a lacuna na v0.1).

| Probe | Contrato | Achado | Entrada adversarial | Resultado obtido na v0.1 | Esperado na v0.2 |
|---|---|---|---|---|---|
| P1 | C2 | B1 | `d.saida = { ...d.script }` | `[]` (aceito) | Recusar `script.arquivo === saida.arquivo` |
| P2 | C2 | B10 | `situacao: 'congelado'`, `fontes[0].local: 'a-confirmar'` | `[]` (aceito) | Recusar com `fonte-a-confirmar` |
| P3 | C3 | B8 | `sentido: 'sem-mudanca'`, `magnitude.valor: '50.0'` | `[]` (aceito) | Recusar magnitude incompatível com `sem-mudanca` |
| P4 | C4 | B7 | `avaliacao: 'A'`, `graus_de_liberdade: 'infinito'` | `[]` (aceito) | Recusar Tipo A com graus de liberdade infinitos |
| P5 | C4 | B7 | `declarado: { tipo: 'expandida', valor: '10', k: '2' }`, `distribuicao: 'retangular'` | `[]` (aceito) | Recusar ou exigir consistência entre `k`, abrangência e distribuição |
| P6a | C4 | B7 / B11 | `unidade: 'F'` (farad, unidade SI legítima) | `unidade-da-incerteza` (recusado) | Aceitar `F` (e `C` coulomb) quando compatível com `grz` |
| P6b | C4 | B7 | `unidade: 'degC'` | `[]` (aceito) | Recusar com `unidade-da-incerteza` |
| P7 | C6 | B4 | `classe: 'verificacao'`, `independencia: 'experimento'`, `amostragem: 'sorteio-simulado'`, `semente: 42` | `[]` (aceito) | Recusar `experimento`/`campo` com `sorteio-simulado` |
| P8 | C6 | B9 | `conjunto: 'reservado'` sem lacre válido | `[]` (aceito) | Recusar `reservado` sem referência a lacre válido e aberto |

---

## 5. Achados (gravidade, reprodução e proposta)

### Foco 1 · Independência real entre R-A e R-B

- **[B1 · Bloqueante] C2 aceita `saida` igual ao próprio `script`.**
  - *Reprodução:* probe P1 (`contratos.ts`, função `oraculo`; note-se que `tests/bcct/bancada/contratos.test.ts:84` faz `d.script = d.saida`).
  - *Proposta:* proibir `script.arquivo === saida.arquivo`.
- **[B2 · Bloqueante] Ausência de vínculo verificável entre C6 (`versoes.oraculos`) e manifestos C2 congelados.**
  - *Reprodução:* `resultado()` em `contratos.ts` não verifica se cada entrada em `versoes.oraculos[]` existe, está `congelado`, nem define se `sha256` refere-se ao manifesto C2 ou ao arquivo `saida`.
  - *Proposta:* separar `sha256_manifesto` e `sha256_saida` em C6 e validar contra manifestos C2 congelados e não fictícios.
- **[B3 · Bloqueante] `CoolProp` não detectado no script C2 e autoria/modelo não enforçados.**
  - *Reprodução:* `coolprop-nao-e-independente` (`contratos.ts:163`) olha apenas `dependencias[]`. Nenhum contrato verifica `autor.frente` nem exige `autor.modelo`, requerido pelo BCCT-16 §4 (“cada entrega declara a ferramenta e o modelo”).
  - *Proposta:* inspecionar também o texto do script para `CoolProp`/`REFPROP`, adicionar `autor.modelo` (obrigatório quando ferramenta de IA) e validar papéis por fase.

### Foco 2 · Distinção epistemológica entre verificação, comparação entre modelos e validação

- **[B4 · Bloqueante] C6 colapsa 5 classes em 2 e aceita `experimento` com `sorteio-simulado`.**
  - *Reprodução:* probe P7. Em `resultado.schema.json`, `classe` tem apenas `["verificacao", "validacao"]`, perdendo a distinção do BCCT-12 §7.9 entre verificação matemática, verificação computacional, comparação entre modelos, validação experimental, validação em campo e regressão (modo sombra). Em C2 (`contratos.ts:160–162`), `origem: "solucao-analitica"` também aceita independências não matemáticas.
  - *Proposta:* substituir `classe` binária por `verificacao-matematica`, `verificacao-computacional`, `comparacao-entre-modelos`, `validacao-experimental`, `validacao-em-campo` e `regressao`, com mapeamento rígido para `independencia` e `amostragem`, bloqueando `experimento`/`campo` com `sorteio-simulado`.

### Foco 3 · Domínios contínuos, tolerâncias, incertezas, bordas e heurísticas

- **[B5 · Bloqueante] Regressão de domínios estruturados em C2 e ausência em C6.**
  - *Reprodução:* em C1 (`cv.schema.json`), domínios contínuos usam eixos estruturados, limites abertos/fechados e `cobertura.espacamento_maximo`. Em C2, `dominio` é texto livre (`"x de 1 a 3"`), sem fronteiras/singularidades nem esquema/incerteza da saída. Em C6, não há campo de domínio avaliado nem abrangência (`pontual` / `regional` / `abrangente`).
  - *Proposta:* alinhar C2 e C6 a `comum.schema.json#/$defs/dominio`, com esquema mínimo de saída/tolerância em C2 e `dominio_avaliado`/`abrangencia` em C6.
- **[B6 · Bloqueante] C6 obriga proporção binária + Wilson 95% e não cobre métricas contínuas, calibração nem guarda contra heurística como probabilidade.**
  - *Reprodução:* `resultado.schema.json` restringe `valor` a `[0, 1]` e `intervalo.metodo` a `"wilson"` com `nivel: 0.95`. Não representa erro contínuo (RMSE, erro máx., viés, $E_n$), calibração (Brier, ECE — BCCT-08 §5.4, RSV-0046), nem separa `heuristica-nao-calibrada` de `probabilidade-calibrada`.
  - *Proposta:* adicionar `tipo_de_metrica` (`proporcao` | `continua` | `calibracao`), `natureza_do_escore` (`heuristica-nao-calibrada` | `probabilidade-calibrada` | `grandeza-fisica`), `amostragem: "grade-deterministica"` e suporte a `intervalo.metodo` além de Wilson (`bootstrap-conglomerado`, `estratificado`, `nao-aplicavel` com justificativa).
- **[B7 · Bloqueante] Lacunas metrológicas e bugs objetivos em C4.**
  - *Reprodução:* probes P4, P5, P6a e P6b. Além disso, a incerteza é escalar fixa, sem suportar modelos ao longo de domínio contínuo (`a + b|x|`, fração de fundo de escala).
  - *Proposta:* suportar modelos `constante` / `relativa` / `combinada` em domínio contínuo; bloquear Tipo A com `graus_de_liberdade: "infinito"`; validar coerência entre `declarado.tipo`, `k` e `distribuicao`; incluir `t-student` e `em-u`; corrigir regex de unidades (`contratos.ts:197`) vinculando à identidade `grz`; e permitir `referencia_de_calibracao` para cobrar correlação entre instrumentos que partilham padrão.
- **[B8 · Importante] Lacunas de consistência em C3.**
  - *Reprodução:* probe P3 (`sem-mudanca` com magnitude `50.0 K`). `magnitude` não aceita faixa (`min`/`max`). C3, C4 e C6 não possuem `substitui` encadeado.
  - *Proposta:* impedir magnitude não nula (ou fora de tolerância declarada) em `sem-mudanca`, aceitar `magnitude` como ponto ou faixa, e adicionar `substitui` em C3, C4 e C6.

### Foco 4 · Conjunto reservado e rastreabilidade de fontes

- **[B9 · Bloqueante] Ausência de contrato para o lacre do conjunto reservado (BCCT-16 §5.2, RSV-0067).**
  - *Reprodução:* probe P8. C2 exige `saida.arquivo` dentro do repositório público (`tools/bcct/oraculos/`), incompatível com a guarda externa sob responsabilidade do Júlio.
  - *Proposta:* criar contrato **C7 · Lacre do Conjunto Reservado** (ID, data, quantidade, SHA-256 salgado, situação `vazio`/`lacrado`/`aberto`, autorização de abertura e restrição de autoria) e exigir vínculo obrigatório em C6 quando `conjunto === "reservado"`.
- **[B10 · Importante] Rastreabilidade de fontes primárias incompleta.**
  - *Reprodução:* probe P2 (`a-confirmar` com hífen passa em `congelado`). `contratos.ts:126` apenas testa `existsSync`, sem conferir se a fonte está `vigente` nem se `acesso === "direto"`.
  - *Proposta:* ampliar regex para `a[\s-]confirmar`, `pendente`, `tbd`, `\?` em congelado; conferir situação `vigente` e `acesso` no YAML de `bcct/fontes/`; registrar conformidade de licença/direitos autorais para `dado-publicado` em C2.

### Foco 5 · Compatibilidade com a expansão científica permanente (BCCT-16 §9)

- **[B11 · Bloqueante] Travas artificiais de escopo na v0.1 contrariam o BCCT-16 §9.**
  - *Reprodução:* `indicador` (11 valores) e `condicoes` (6 chaves fixas, `additionalProperties: false`) em C3 são fechados; regex de `unidade` em C4 bloqueia `F` e `C`; `distribuicao` exclui `t-student` e `em-u`; `valor`/`intervalo` em C6 bloqueiam métricas contínuas/calibração; `autor.frente` está restrito a `["R-A", "R-B"]`.
  - *Proposta:* tornar `indicador` extensível (`nomeCurto` + `grz` opcional + `unidade`), ampliar `condicoes` com `extras` documentado e ampliar `autor.frente` para futuras frentes e revisão humana.

---

## 6. Respostas diretas às perguntas da tarefa F1-RB

1. **A lista de indicadores da C3 basta para a PQ-03?**
   **Não.** Faltam indicadores usuais na própria literatura de falhas implantadas da PQ-03 (por exemplo, potência elétrica do compressor, pressões absolutas de sucção/descarga — críticas em fluidos zeotrópicos com *glide* —, capacidade frigorífica, COP/EER, vazão mássica, queda de pressão na linha de líquido e umidade/bulbo úmido), além de não permitir expansão para novas disciplinas (BCCT-16 §9).
2. **As condições da C3 separam os casos que a literatura separa?**
   **Não suficientemente.** Faltam condições que alteram ou invertem sentidos de falha: modulação do compressor (velocidade fixa vs *inverter*), acumulador de sucção, natureza do fluido (puro/azeotrópico vs zeotrópico e convenção bolha/orvalho), meio de rejeição (ar/água), modo de operação (resfriamento/aquecimento) e presença de falhas simultâneas.
3. **O intervalo para casos simulados em grade deve usar outro método?**
   **Sim.** Casos gerados em grade determinística com repetições por condição não satisfazem a premissa de independência do intervalo de Wilson (como o próprio `contratos.md` reconhece). Para grades/ensaios agrupados, o contrato C6 precisa suportar `amostragem: "grade-deterministica"` e métodos como `bootstrap-conglomerado` / `estratificado` ou `nao-aplicavel` (com justificativa explícita), reservando Wilson apenas para amostras independentes — além de conferir a referência primária de Wilson (1927) (**a confirmar na fonte primária**).

---

## 7. Veredito

**Parecer: Requer ajustes antes da Fase 2** (recusa da v0.1 como contrato congelado).

Os contratos v0.1 têm boa base conceitual e testes claros para o que implementaram, mas os achados **B1–B7, B9 e B11** são bloqueantes para iniciar a Fase 2. Nenhum arquivo de `tools/bcct/`, `bcct/esquemas/`, `src/` ou testes existentes foi alterado nesta revisão.
