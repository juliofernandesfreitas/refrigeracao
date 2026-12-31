# 12 — Análise das Próximas Etapas (R-02, REV-07, Parte 3 e aparelho real)

**Data:** 2026-12-25
**Base analisada:** `316516d` (`feat/simulador-vulkan`)
**Pedido do proprietário:** análise e planejamento. **Nenhum código foi alterado e nada aqui está autorizado para execução.**

> **Atualização de 2026-12-25:** o proprietário autorizou a R-02, a Parte 3 (com condições) e a `REV-07`. R-02 e Parte 3 estão feitas (ADR-014, [`06`](./06-VALIDACAO-E-TESTES.md)); as instruções do Antigravity em vigor estão em [`14`](./14-INSTRUCOES-ANTIGRAVITY.md). O texto abaixo fica como registro da análise; a A-08 foi corrigida em seguida ([`08`](./08-HISTORICO-ALTERACOES.md)); seguem abertos A-09 e A-10.

Origem de cada afirmação: **[medido]** no computador (lavapipe, x86; não vale como número do aparelho) · **[lido]** no código · **[fonte]** documentação externa · **[hipótese]** falta medir.

---

## 1. Resumo

1. **R-02** se corrige com uma linha no `simulador.yml`. Há uma lacuna maior ao lado: o `apk.yml` publica sem instalar o NDK e o CMake do motor.
2. **`REV-07`** está parada porque nunca teve escopo, revisor nem critério de fechamento. A seção 4 define os três.
3. **Parte 3:** o prompt de [`11`](./11-REVISAO-INDEPENDENTE.md) §7 precisa mudar antes de ser usado. Ele põe a medição de GPU em todos os quadros e não trata três falhas encontradas agora (A-01, A-02 e A-03).
4. **Aparelho real:** um critério de aprovação da 02B é impossível de cumprir como está sendo medido (A-10).
5. **120 FPS:** plausível na cena 2D da PoC; **não comprovado**, sobretudo sustentado em QHD+ com brilho alto.

---

## 2. Achados

| ID | Achado | Origem | Gravidade | Tratar em |
|---|---|---|---|---|
| A-01 | Um único `VK_TIMEOUT` de 1 s na cerca encerra o motor de vez, como se a GPU tivesse sido perdida | [medido] | média | Parte 3 |
| A-02 | Com a GPU presa, fechar a superfície bloqueia a *thread* de interface: 6,0 s com espera simulada de 3 s, porque `waitIdle` roda duas vezes. O Android acusa ANR em 5 s | [medido] | **alta** | Parte 3 |
| A-03 | O cache de *pipeline* é regravado depois da perda da GPU e a cada fechamento, mesmo sem mudança | [medido]/[lido] | média | Parte 3 |
| A-04 | `failed_` é permanente: reabrir no mesmo motor falha. Um contexto novo no mesmo processo abre e desenha | [medido] | esperado (é o escopo da Parte 3) | Parte 3 |
| A-05 | FPS e p95 são calculados a cada quadro e lidos uma vez por segundo. Custo: 0,67 µs por quadro | [medido] | baixa | Parte 3 |
| A-06 | Com a PoC aberta, o `requestAnimationFrame` do Canvas continua acordando a cada quadro, sem desenhar | [lido] | média (energia) | Parte 3, com autorização para tocar o Canvas |
| A-07 | A sondagem de 1 Hz do `SimuladorSurfaceHost` continua com o app em segundo plano; a detecção do Vulkan roda mesmo com o Canvas 2D forçado | [lido] | baixa | Parte 3 |
| A-08 | O `apk.yml` não instala o NDK `28.2.13676358` nem o CMake `3.31.6`, e as imagens `ubuntu-24.04` e `ubuntu-26.04` do GitHub não os trazem. Dependeria do *download* automático do Gradle na hora de publicar | [lido]/[fonte] | média | antes da `main` |
| A-09 | O `simulador.yml` avisa, mas não impede um merge: a verificação não é obrigatória | [lido] | decisão do proprietário | antes da `main` |
| A-10 | "P95 de *frame time* ≤ 7,5 ms" é impossível com a medida atual. A PoC mede o **intervalo entre quadros** e usa FIFO; a 120 Hz esse intervalo fica em torno de 8,33 ms | [lido] | **alta** (critério) | antes de medir no aparelho |

---

## 3. R-02 — PR para a `main` sem validação

- **Causa:** o `simulador.yml` só dispara para `feat/simulador-vulkan`; o `apk.yml` só roda em `push`, quando já publica.
- **Risco:** a primeira vez que o código chegasse à `main` seria também a primeira validação, com APK e atualização web publicados em seguida.
- **Correção:** acrescentar `main` em `on.pull_request.branches` do `simulador.yml`. Em `pull_request`, o GitHub usa o arquivo do *merge* do próprio PR, então a mudança em `feat/simulador-vulkan` já vale para o PR dela, sem criar nada na `main` antes.
- **Complementos (cada um precisa de autorização):**
  1. `apk.yml`: instalar NDK e CMake nas versões do projeto e rodar `tools/simulador/auditar-apk.sh` **antes** de publicar (A-08). Atenção ao aviso do próprio `apk.yml` sobre refazer o ramo `claude/publicar`.
  2. Tornar a validação obrigatória na `main` (A-09), nas configurações do repositório. Não usar filtro por pasta numa verificação obrigatória: o PR ficaria esperando para sempre.
- **Dependências:** nenhuma. Pode ser feita já.
- **Aceitação:** um PR em rascunho para a `main` dispara a validação completa; nenhum APK, Release ou atualização é publicado; os outros PRs não mudam.

---

## 4. `REV-07` — revisão independente externa

- **Causa da pendência:** espera o texto de uma revisão que nunca existiu. Sem escopo nem critério, nunca fecharia.
- **Risco:** JNI, *threads* e ciclo de vida só foram conferidos pela mesma ferramenta que os escreveu.
- **Definição proposta:**
  - **Revisor diferente do autor.** A Parte 2, a integração e as correções são do Claude Code: revisa o Antigravity, com modelo de outro fabricante. A Parte 1 veio do Antigravity: revisa outra ferramenta.
  - **Versão congelada:** `316516d`. Uma passada só. Depois da Parte 3, revisa-se apenas a diferença.
  - **Só leitura** do código; o único arquivo novo é `13-REV-07.md`.
  - **Independência:** o revisor não lê este documento antes de entregar.
- **Aceitação (fechamento):** cada achado reproduzido ou refutado com evidência; altos e médios corrigidos com teste; aceite do proprietário. Concordância entre IAs não é validação.
- **Dependências:** nenhuma. Corre em paralelo com a Parte 3.

### 4.1 Instrução para o Antigravity (copiar e colar)

```text
Faça a revisão independente REV-07 do simulador Vulkan do repositório
https://github.com/juliofernandesfreitas/refrigeracao

Use um modelo que não seja da família Claude, com o raciocínio mais alto.

  git fetch origin
  git checkout -b antigravity/rev-07 316516de74c337c33e80845c4227fa6a07115f2e

Revise exatamente esse commit. Leia antes: docs/simulador-vulkan/09-HANDOFF.md,
05-DECISOES-TECNICAS.md e 11-REVISAO-INDEPENDENTE.md. Não repita os achados
que o 11 já traz e não leia o 12 (branch feat/simulador-vulkan) antes de
entregar: ele traz a análise de outra IA.

Escopo: native/vk_engine/, native/shaders/, jni_entry.cpp, os arquivos Kotlin
em .../campo/simulador/, src/ui/simulador/native/ e o commit 338a587.
A Parte 1 (3075d01) foi feita no Antigravity: aponte o que vir nela, mas
marque como "autor = revisor".

Procure, nesta ordem:
1. Sincronização Vulkan: cercas, semáforos, imagens da swapchain, layouts,
   destruição com trabalho pendente.
2. Concorrência entre a interface, a thread de desenho e a JNI.
3. Ciclo de vida: rotação, segundo plano, superfície destruída, Activity
   recriada, bloqueio da thread de interface.
4. Erros do driver: o que acontece em cada VkResult de falha.
5. Custo por quadro que não produza imagem.

Cada achado: arquivo, linha, cenário de falha passo a passo, gravidade,
reproduzido ou só lido, correção proposta. Sem achado de estilo. Se não
encontrar nada num item, diga o que conferiu.

Entregue só docs/simulador-vulkan/13-REV-07.md, em português, com PR em
rascunho para feat/simulador-vulkan.

Proibido: alterar código ou outros documentos; merge; tocar na main; iniciar
a Parte 3; inventar medições; registrar segredos ou dados pessoais (o
repositório é público).
```

---

## 5. V0.1 Parte 3 — desenho recomendado

Princípio pedido pelo proprietário: **diagnóstico e recuperação não consomem recursos na operação normal.**

### 5.1 Tempo de GPU

| Alternativa | Custo na operação normal | Avaliação |
|---|---|---|
| Medir todos os quadros (prompt do `11`) | 2 *timestamps*, 1 *reset* e 1 leitura por quadro | rejeitada |
| **Medir só com o diagnóstico ligado, por amostragem** | **um teste de condição por quadro; nenhum objeto criado** | **recomendada** |
| Só ferramentas externas (Perfetto, AGI) | nenhum | complementar: exige PC e não serve ao ADPF |

- Desligado por padrão. Ligado, mede 1 quadro a cada N.
- Dois *timestamps* **fora** do *render pass*. Em GPUs de blocos as fontes divergem sobre medir dentro dele: a [Qualcomm](https://docs.qualcomm.com/nav/home/mobile_best_practices.html?product=1601111740035277) trata do caso, e o [RenderDoc](https://github.com/baldurk/renderdoc/issues/2659) considera esses valores sem sentido.
- A leitura usa a cerca que o motor já espera, sem `WAIT` e sem parada nova.
- Conferir `timestampValidBits` e `timestampPeriod`. Sem suporte, o campo é omitido, nunca zero.
- FPS e p95 passam a ser calculados só quando alguém pede (A-05).
- O tempo de GPU depende da frequência do momento: um valor alto pode ser só economia de energia. Registrar junto a frequência ou a carga (Perfetto).
- O custo com o diagnóstico ligado na Adreno é **[hipótese]**: medir com e sem, no aparelho.

### 5.2 Perda da GPU e volta ao Canvas 2D

**Na operação normal o custo é zero:** o motor só confere resultados que o Vulkan já devolve. Nada de *thread* de vigia, sonda ou cópia de estado.

| Situação | Comportamento proposto |
|---|---|
| Espera estourada, sem perda | Esperar em fatias curtas e conferir pedidos de fechar entre elas; falha só depois de um limite total (corrige A-01) |
| `VK_ERROR_DEVICE_LOST`, 1ª vez | Destruir tudo em ordem, criar contexto novo e continuar da mesma câmera e do mesmo tempo de animação |
| 2ª perda na mesma sessão, ou falha ao recriar | Fechar a PoC, emitir `fallbackActivated` e retomar o Canvas 2D |
| Outros erros (memória, superfície) | Motivo próprio. Hoje qualquer erro de envio é relatado como `device_lost` |
| Fechar durante a recuperação | O pedido de fechar vence e nada é recriado |
| Interface esperando a GPU | Uma só espera e com limite, para nunca chegar ao ANR (corrige A-02) |

- Não gravar o cache de *pipeline* depois de uma perda; na operação normal, gravar só se mudou (A-03).
- O contador de perdas vale por processo, para não reabrir em laço.
- O motor **avisa** a interface quando falha, em vez de ser consultado uma vez por segundo. A leitura de 1 Hz fica só para a tela de diagnóstico e para em segundo plano (A-07).
- O laço do Canvas para enquanto a PoC o cobre e volta no fechamento (A-06). O Canvas continua montado, então a volta é imediata e não perde o estado.
- `simulateDeviceLost` só existe na compilação de depuração; a auditoria do APK passa a reprovar um *release* que o contenha.

**Limites:** a especificação garante que as esperas terminam em tempo finito após a perda, mas o aparelho físico também pode ficar perdido ([Khronos](https://docs.vulkan.org/spec/latest/chapters/devsandqueues.html)). A recuperação funcionou no computador; na Adreno é **[hipótese]**. Limitar a espera ao destruir a superfície exige provar que nada mais a usa depois: é o ponto mais delicado da Parte 3.

### 5.3 Aceitação da Parte 3 (tudo no computador)

1. Teste que falha antes e passa depois para perda em cada ponto: envio, aquisição, apresentação, cerca, durante a recuperação e com fechamento no meio.
2. Espera estourada uma vez **não** encerra o motor.
3. Com a GPU presa por simulação, a interface não fica bloqueada além do limite definido (proposta: 2 s).
4. Diagnóstico desligado: **zero** comandos de consulta gravados e nenhum `VkQueryPool` criado, provado por contagem de chamadas.
5. Zero mensagens das *Validation Layers*; ASan/UBSan limpos; ThreadSanitizer sem avisos no código do projeto.
6. `simulateDeviceLost` ausente do *release*.
7. CI verde e uma única auto-revisão.

### 5.4 Fora da Parte 3

3D, Vulkan Compute, SwappyVk, ADPF, motores científicos, BCCT, BLE, Wear OS, `apk.yml` e merges. Continuam no escopo do projeto, em partes seguintes.

---

## 6. Validação no aparelho real

Continua **adiada pelo proprietário e não aprovada** (ADR-012). Esta seção só a prepara.

### 6.1 Critério a corrigir (A-10)

[`03`](./03-PLANO-IMPLEMENTACAO.md) §3.2 pede média ≥ 118 FPS **e** P95 de *frame time* ≤ 7,5 ms. Com sincronização vertical a 120 Hz, um quadro perfeito dura 8,33 ms na tela. Medindo o intervalo, uma PoC perfeita seria reprovada. Proposta, sem afrouxar a meta:

| Medida | O que mostra | Critério |
|---|---|---|
| Trabalho de GPU por quadro | folga da GPU | P95 ≤ 7,5 ms e P99 ≤ 8,33 ms |
| Trabalho de CPU por quadro | folga da CPU | P95 ≤ 7,5 ms e P99 ≤ 8,33 ms |
| Intervalo entre quadros apresentados | fluidez | média ≥ 118 FPS, com quadros perdidos contados à parte (Perfetto *FrameTimeline*) |

### 6.2 Causas de medição errada a evitar

- **Medir em *debug*:** sem otimização e com camadas de validação. Medir só em *release*; usar *debug* apenas para `simulateDeviceLost`.
- **Não conferir a tela:** o aparelho pode estar em FHD+ ou abaixo de 120 Hz. Registrar resolução e taxa reais.
- **Cabo USB no ensaio térmico:** carrega e aquece. Usar ADB por Wi-Fi.
- **Pacote `.teste` com o relógio:** o relógio usa o identificador do app oficial, então o `.teste` não valida Wear OS. Isso exige o app oficial.
- **Atualização automática:** desligar no app de teste, senão um pacote web da `main` esconde a PoC.

### 6.3 Sessões

| Sessão | Precisa de | Conteúdo | Aceitação |
|---|---|---|---|
| **A — Funciona?** | só o celular | abrir e fechar 20×, 10 rotações, 5 bloqueios, zoom, voltar | 0 fechamentos inesperados e 0 travamentos; imagem na posição certa |
| **B — Desempenho** | PC com ADB | base do Canvas (02A) e PoC (02B), com e sem diagnóstico | critérios de 6.1; diferença do diagnóstico registrada |
| **C — Calor e campo** | celular, manifold; relógio no app oficial | 15 min em brilho alto, com Bluetooth | sem perda de leituras; curva de temperatura e de FPS registrada |

A sessão A pode vir antes da B e já elimina o maior risco: nada nativo rodou num celular até hoje. **Dependência:** entregar um APK `.teste` sem publicar Release. O `simulador.yml` já o monta; falta disponibilizá-lo como arquivo temporário da execução (precisa de autorização, porque o repositório é público).

---

## 7. 120 FPS no Galaxy S25 Ultra

- **Tela cheia em QHD+ a 120 Hz** escreve cerca de 2,2 GB/s de cor sem compressão (3120 × 1440 × 4 bytes × 120). É conta, não medição.
- **3D com MSAA 4×:** cor e profundidade ocupariam cerca de 144 MB por quadro, contra 12 MB de memória interna da GPU. A imagem é processada em cerca de 12 blocos ou mais, e gravar MSAA ou profundidade na memória principal inviabilizaria a meta. A regra de anexos transitórios de [`02`](./02-ARQUITETURA-VULKAN.md) é obrigatória, não um ajuste fino.
- **Sustentado:** em campo, com sol e brilho máximo, a margem térmica é menor e a queda de frequência é provável **[hipótese]**. O caminho é ter folga, não operar no limite.
- **Política proposta:** 120 FPS como meta sempre que houver movimento; 0 FPS em pausa (já existe); redução gradual pelo ADPF antes que o sistema corte a frequência. A ciência não muda com a taxa de quadros.

### Oportunidades, por retorno esperado

| # | Oportunidade | Ganho | Quando |
|---|---|---|---|
| 1 | SwappyVk e `Surface.setFrameRate` | ritmo estável e menos atraso de toque (FIFO enche a fila) | parte seguinte da V0.1 |
| 2 | Criar dispositivo e *pipelines* fora da *thread* de interface | abrir sem travar: 150 ms na 1ª vez no computador **[medido]** | parte seguinte da V0.1 |
| 3 | ADPF (`APerformanceHint` e térmica) | menos energia para o mesmo ritmo | parte seguinte da V0.1 |
| 4 | Parar o laço do Canvas sob a PoC | elimina até 120 despertares por segundo | Parte 3 |
| 5 | Guardar o resultado da detecção por versão do *driver*, com marca de queda | abre mais rápido; um *driver* que derruba o app não derruba duas vezes | parte seguinte da V0.1 |
| 6 | Precisão de 16 bits nos *shaders*, onde a imagem não mudar | menos energia na GPU | V0.2, com comparação de pixels |
| 7 | Anexos transitórios para MSAA e profundidade | condição para o 3D a 120 FPS | 3D mínimo |

---

## 8. Plano e paralelismo

```text
Frente A (Claude Code)     R-02 ──► Parte 3 ──► correções da REV-07 ──► próxima parte da V0.1
Frente B (Antigravity)     REV-07 em 316516d ──► kit de medição 02B ──► revisão só da diferença
Proprietário                          sessão A no celular (quando quiser)
```

| Frente | Arquivos exclusivos | Conflito |
|---|---|---|
| A — Parte 3 | `engine.*`, `context.*`, `tube_renderer.*`, `jni_entry.cpp`, Kotlin do simulador, testes nativos | não dividir entre agentes |
| B — `REV-07` | `docs/simulador-vulkan/13-REV-07.md` | nenhum |
| B — Kit de medição 02B | `tools/medir-simulador/` (script do Windows e consultas do Perfetto) | nenhum |

- **Por que não dividir a Parte 3:** recuperação, medição e ciclo de vida mexem nas mesmas funções. Dois agentes ali criariam conflito e risco, não velocidade.
- **Uma passada de correções:** os achados da `REV-07` entram depois da Parte 3, julgados um a um, sem novo ciclo de auditoria.
- **Podem ser antecipados com autorização:** preparação do SwappyVk, geometria e câmera da cena 3D mínima, atlas de texto MSDF. São arquivos novos, sem conflito com a Parte 3.
- O Antigravity também tem tarefa na BCCT; a ordem é decisão do proprietário.

---

## 9. Prompt revisado da Parte 3 (substitui o de `11` §7, se aprovado)

```text
Inicie a V0.1 Parte 3 do simulador Vulkan (juliofernandesfreitas/refrigeracao).

Leia só: docs/simulador-vulkan/09-HANDOFF.md, 12-ANALISE-PROXIMAS-ETAPAS.md
(seções 2 e 5) e os itens 1 e 14 de 03-PLANO-IMPLEMENTACAO.md §3.1.
Se a CI de feat/simulador-vulkan não estiver verde, pare e avise.

Autorizo, e só isto:
1. Perda da GPU conforme a seção 5.2: uma recuperação e, na segunda perda,
   volta ao Canvas 2D; correção de A-01, A-02 e A-03.
2. Tempo de GPU conforme a seção 5.1: desligado por padrão e por amostragem.
3. simulateDeviceLost só em depuração, com a auditoria do APK conferindo.
4. Parar o laço do Canvas enquanto a PoC o cobre, sem mudar o que ele desenha.

Aceitação: seção 5.3. Fora do escopo: seção 5.4.
Atualize 04, 06, 08, 09 e 10. Não declare metas de desempenho.
```

---

## 10. Decisões do proprietário

1. Autorizar a R-02 (uma linha no `simulador.yml`).
2. Autorizar a Parte 3 com o desenho da seção 5.
3. Autorizar a `REV-07` no Antigravity e aceitar o critério de fechamento da seção 4.
4. Aceitar a correção do critério da 02B (seção 6.1).
5. Antes da `main`: `apk.yml` (A-08) e verificação obrigatória (A-09).
6. Quando fazer a sessão A e se o APK `.teste` pode ficar disponível como arquivo temporário.

---

## 11. O que não foi verificado

- Nada foi executado em aparelho ou emulador, e o comportamento do *driver* Adreno é desconhecido.
- Os tempos **[medido]** vêm de uma sonda descartável em CPU x86; servem para provar comportamento, não desempenho.
- O laço do Canvas (A-06) foi visto por leitura; o consumo não foi medido.
- O *download* automático do NDK no `apk.yml` não foi testado.
