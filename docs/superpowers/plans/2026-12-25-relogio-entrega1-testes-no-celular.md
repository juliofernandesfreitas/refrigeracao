# Relógio, entrega 1: testes no celular — plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** os testes e alertas rodam no celular, nunca aprovam sem medição, e cada queda de sinal fica registrada.

**Architecture:** um motor puro em TypeScript (`TestesCampo`) recebe as leituras no celular e grava o estado. O pacote que já
vai ao relógio passa a levar esse estado; o relógio manda comandos por uma mensagem nova e só espelha. As páginas dos dez
temas continuam lendo `monitor.estanqueidade`, `vacuo` e `elevacao`, que viram espelho. O motor local do relógio fica só
para a demonstração.

**Tech Stack:** TypeScript, Preact, Vitest, Capacitor (Java), Kotlin, Compose, Data Layer. Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-12-25-relogio-longe-do-celular-design.md` (entrega 1 de 4)

> **Mudança de 25/12/2026, pedida pelo técnico:** sem teste de elevação. `NomeTeste` é `'estanqueidade' | 'vacuo'`, sem `elevLimite`
> nem `elevDuracaoMin`; o relógio fica com 11 páginas, contando a do Alicate.

## Global Constraints

- Falha de leitura: mais de **5 s** sem leitura nova. Espera no fim: até **2 min**. Falhas acima de **10 %** da duração: inconclusivo.
- Leitura real que comprove a reprovação vale sempre: reprovado. Queda entre celular e relógio não afeta o resultado.
- Estado gravado a cada mudança e a cada **10 s** de teste.
- Comando repetido (mesmo `id`) não age duas vezes. O relógio só mostra "rodando" depois da confirmação.
- Pressões em psi relativo, vácuo em mícron. Textos em português de campo. Temas e as 11 páginas atuais não mudam; entra só a página Alicate.
- Celular antigo (pacote sem `testes`): o relógio pede para atualizar o app e não roda o teste sozinho.

## Review Focus

- Comando atrasado (relógio volta ao sinal minutos depois): não inicia nem zera nada sozinho (Tarefa 2).
- Instrumento ligado, mas sem o valor do teste (`null`): conta como falha, não como leitura (Tarefa 1).
- App do celular reaberto depois do fim do teste: inconclusivo, sem ficar "rodando" para sempre (Tarefa 1).
- Mesmo alerta chegando em vários pacotes: vibra uma vez só, também depois de reabrir o relógio (Tarefa 4).
- Celular fechado de propósito, sem teste e sem instrumento: não vira "queda de sinal" no registro (Tarefa 5).

---

### Tarefa 1: Motor dos testes no celular

**Files:** Create `src/core/testesCampo.ts`; Test `tests/testes-campo.test.ts`

**Interfaces, Produces:**

```ts
export type NomeTeste = 'estanqueidade' | 'vacuo' | 'elevacao';
export type EstadoTeste = 'pronto' | 'rodando' | 'pausado' | 'aprovado' | 'reprovado' | 'inconclusivo';
export interface AjustesTestes {
  alertasAtivos: boolean; hpMax: number; lpMin: number; shMin: number; shMax: number; scMin: number; scMax: number;
  estanqLimite: number; estanqDuracaoMin: number; estanqLado: 'HP' | 'LP';
  vacuoMeta: number; vacuoRegressivo: boolean; vacuoDuracaoMin: number; elevLimite: number; elevDuracaoMin: number;
}
export interface SituacaoTeste {
  estado: EstadoTeste; inicio: number | null; decorridoMs: number; inicial: number | null; atual: number | null;
  semLeitura: boolean; falhas: number; falhaMs: number; maiorFalhaMs: number;
}
export interface EventoCampo { id: string; chave: string; nivel: 'Perigo' | 'Aviso' | 'Info' | 'Ok'; titulo: string; detalhe: string; momento: number; valor?: string; limite?: string }
export interface LeituraCampo { hp: number | null; lp: number | null; sh: number | null; sc: number | null; micron: number | null }
export type AcaoTeste = 'iniciar' | 'pausar' | 'retomar' | 'zerar';
export class TestesCampo {
  constructor(ajustes: AjustesTestes, guardado?: string | null);
  /** Só os instrumentos com leitura nova; campo ausente = nada chegou, null = chegou sem valor. */
  leitura(l: Partial<LeituraCampo>, agora: number): void;
  tique(agora: number): void;
  agir(teste: NomeTeste, acao: AcaoTeste, agora: number): { ok: boolean; motivo?: string };
  mudarAjustes(a: AjustesTestes): void;
  situacao(teste: NomeTeste, agora: number): SituacaoTeste;
  eventos(): EventoCampo[];      // os 10 mais novos, novo primeiro
  algumRodando(): boolean;
  guardar(): string;             // JSON; o construtor retoma dele
}
```

Padrões dos ajustes, textos e chaves dos eventos: iguais aos de `Ajustes.kt`, `Alertas.kt` e `Testes.kt`. Eventos novos:
`estanq.inconclusivo`, `vacuo.inconclusivo`, `elev.inconclusivo` (Aviso, "Teste inconclusivo", detalhe "Faltou leitura por N s").

- [ ] **Passo 1: testes que falham**, um `it` para cada linha:
  - Estanqueidade, limite 5, 1 min, leitura por segundo: 300 → 298 dá `aprovado`; 300 → 290 dá `reprovado` e um evento `estanq.queda`.
  - Iniciar sem leitura nos últimos 5 s: `{ ok: false }` e estado `pronto`.
  - Buraco de 5 s: `falhas === 0`. Buraco de 6 s em teste de 1 min: `falhas === 1`, `falhaMs === 6000`, `aprovado` (10 % exatos).
  - Buraco de 7 s em 1 min: `inconclusivo`, com `maiorFalhaMs === 7000`.
  - Sem leitura no fim, volta 60 s depois, teste de 30 min: julga com ela (`aprovado`). Não volta em 120 s: `inconclusivo`.
  - Última leitura real já passou do limite e o sinal não volta: `reprovado`, não `inconclusivo`.
  - `{ hp: null }` por 7 s em teste de 1 min: `inconclusivo`.
  - Pausa de 10 min no meio não conta como falha nem como tempo.
  - Vácuo regressivo: meta 500, 450 no fim dá `aprovado` ("Evacuação concluída", Ok); 900 dá `reprovado` (Aviso). Modo progressivo não termina sozinho.
  - Elevação, limite 500: 400 → 950 dá `reprovado` na hora; 400 → 600 até o fim dá `aprovado`.
  - `new TestesCampo(a, t.guardar())` no meio do teste continua `rodando`, e o tempo fechado entra em `falhaMs`; reaberto 1 h após o fim, o primeiro `tique` dá `inconclusivo`.
  - Alerta `hpMax`: 360, 365 com limite 350 gera um evento; 300 e 400 depois, o segundo, com outro `id`.
  - `guardado` corrompido: começa em `pronto`, sem lançar erro.
- [ ] **Passo 2:** `npx vitest run tests/testes-campo.test.ts`. Esperado: falha, módulo não existe.
- [ ] **Passo 3:** implementar. A falha é medida entre leituras seguidas do canal do teste e soma o buraco inteiro quando passa de 5 s.
- [ ] **Passo 4:** mesmo comando. Esperado: tudo passa.
- [ ] **Passo 5:** commit "Testes de campo: motor no celular, com resultado inconclusivo".

### Tarefa 2: Ligação com os instrumentos, comandos e pacote

**Files:** Create `src/relogio/testes.ts`; Modify `src/relogio/pacote.ts`, `src/relogio/ponte.ts`,
`android/app/src/main/java/app/refrigeracao/campo/RelogioPlugin.java`, `relogio/PROTOCOLO.md`; Test `tests/relogio-testes.test.ts`, `tests/relogio.test.ts`

**Interfaces, Consumes:** Tarefa 1. **Produces:**

```ts
export interface Comando { id: string; t: number; tipo: 'teste' | 'ajustes'; teste?: NomeTeste; acao?: AcaoTeste; ajustes?: AjustesTestes }
export interface EstadoTestesPacote {
  estanqueidade: SituacaoTeste; vacuo: SituacaoTeste; elevacao: SituacaoTeste;
  ajustes: AjustesTestes; eventos: EventoCampo[]; ultimoComando: { id: string; ok: boolean; motivo?: string } | null;
}
export class ControleTestes {
  constructor(guardar: (json: string) => void, guardado: string | null);
  manifold(s: SituacaoAoVivo, cfg: EscolhaFluido & { altitude: number }): void;
  vacuometro(s: SituacaoVacuometro): void;
  receber(json: string, agora: number): void;
  tique(agora: number): void;
  estado(agora: number): EstadoTestesPacote;
}
```

- `PacoteRelogio` ganha `testes?: EstadoTestesPacote`. A versão continua `v: 1`: relógio antigo ignora o campo.
- Caminho novo, relógio → celular: `/refrigeracao/comando`, JSON de `Comando`. O plugin registra um
  `MessageClient.OnMessageReceivedListener` em `load()`, remove em `handleOnDestroy()` e avisa a parte web com o evento `comando` (`{ json }`).
- Gravação em `localStorage`, chave `refrigeracao.testes.v1`.
- Teste rodando conta como instrumento ligado em `intervaloEnvio`.

- [ ] **Passo 1: testes que falham:**
  - Mesma situação repetida (mesmo `quando`) não vale como leitura nova.
  - Dois `receber` com o mesmo `id` de "iniciar": um início só, e `ultimoComando` igual nas duas vezes.
  - Comando com `t` mais de 6 s atrás (eram 15 s; mudou na revisão final, para ser menor que os 8 s do relógio): `ok: false`, motivo "Comando atrasado", e nada muda. Vale para iniciar e para zerar.
  - JSON inválido ou `teste` desconhecido: ignorado, sem lançar erro.
  - `guardar` é chamado a cada mudança de estado e, rodando, uma vez a cada 10 s, não a cada leitura.
  - Pacote com três testes e 10 eventos: menos de 8.000 caracteres.
  - `intervaloEnvio` com teste rodando e instrumento caído: 1000.
- [ ] **Passo 2:** `npx vitest run tests/relogio-testes.test.ts tests/relogio.test.ts`. Esperado: os novos falham.
- [ ] **Passo 3:** implementar TypeScript, Java e protocolo.
- [ ] **Passo 4:** `npm test && npm run build`. Esperado: tudo passa.
- [ ] **Passo 5:** commit "Relógio: comandos e estado dos testes no pacote".

### Tarefa 3: Relógio espelha o celular

**Files:** Modify em `relogio/app/src/main/java/app/refrigeracao/campo/relogio/`: `dados/Leituras.kt`, `dados/Celular.kt`,
`monitor/Testes.kt`, `monitor/Monitor.kt`, `monitor/Cronometro.kt`, `MainActivity.kt`, `temas/novos/Partes.kt`,
`temas/novos/PaginasTestes.kt`, `temas/original/PaginasOriginal.kt`, `temas/leitura/PaginasLeitura.kt`; Create `dados/Comandos.kt`;
Test `CelularTest.kt`, `MonitorTest.kt`

**Interfaces, Consumes:** formato de `testes` e `Comando` da Tarefa 2. **Produces:**

```kotlin
enum class EstadoTeste { Pronto, Rodando, Pausado, Aprovado, Reprovado, Inconclusivo }
enum class FonteTestes { Demonstracao, Celular, CelularAntigo }
fun interface EnviaComando { fun enviar(json: String) }
// Monitor
val fonte: FonteTestes
var envia: EnviaComando?
val aviso: String?   // "Confirmando…", "Sem confirmação: veja se começou", "Atualize o app do celular"
fun aplicar(t: TestesCelular, agora: Long)
```

- Com `fonte == Celular`, `alternar`/`zerar` mandam comando e `tique` não julga nada. Sem confirmação em **8 s**: "Sem confirmação: veja se começou".
- Entre pacotes o tempo anda no relógio a partir de `decorridoMs`. Sem sinal: "Sem sinal, teste segue no celular".
- Ajustes do relógio diferentes dos que vieram no pacote: manda o comando `ajustes` (cobre a primeira ligação e as mudanças).
- `Inconclusivo` aparece em âmbar, com "Faltou leitura", nas três famílias de páginas.

- [ ] **Passo 1: testes que falham** em `MonitorTest`:
  - Fonte celular, `alternar`: comando enviado, estado ainda `Pronto`; após `aplicar(rodando)`, `Rodando`.
  - Sem resposta por 8 s: `aviso` de "Sem confirmação: veja se começou", estado `Pronto`.
  - Fonte celular, tempo esgotado sem pacote: `tique` **não** aprova.
  - Pacote sem `testes`: `CelularAntigo`, `alternar` devolve `false` e nenhum comando sai.
  - `aplicar(inconclusivo)` vira `Inconclusivo`. Ajuste diferente do celular: um comando `ajustes`, sem repetir a cada pacote.
  - Em `CelularTest`: pacote com `testes` é lido inteiro; `testes` malformado não derruba as leituras.
  - Os testes atuais continuam passando com `fonte == Demonstracao`.
- [ ] **Passo 2:** em `relogio/`, `./gradlew testDebugUnitTest`. Esperado: os novos falham.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** mesmo comando. Esperado: passa, e as capturas dos dez temas saem iguais às de antes, fora o estado novo. Acrescentar uma captura de `Inconclusivo` por família (Original, Leitura Fácil, Samsung 01, Garmin 01) e olhar cada uma.
- [ ] **Passo 5:** commit "Relógio: testes espelhados do celular".

### Tarefa 4: Avisos com a tela apagada

**Files:** Create `relogio/.../monitor/Avisador.kt`; Modify `dados/OuvinteCelular.kt`, `MainActivity.kt`, `monitor/Monitor.kt`; Test `MonitorTest.kt`

**Interfaces, Consumes:** `EventoCampo.id` no pacote. **Produces:** `class Avisador(armazem: Armazem) { fun novos(eventos: List<Evento>, agora: Long): List<Evento> }`

- O serviço passa a registrar cada pacote no `Monitor` (na linha principal); a tela deixa de registrar. Assim o histórico e os alertas não dependem da tela.
- Evento novo vibra e vira notificação com o resultado; tocar abre o app. Os `id` já avisados ficam gravados (últimos 50).

- [ ] **Passo 1: testes que falham:** o mesmo evento em três pacotes sai uma vez; `Avisador` recriado com o mesmo `Armazem` não repete; evento com mais de 30 min entra na lista, mas não vibra; uma leitura não entra duas vezes no histórico.
- [ ] **Passo 2:** `./gradlew testDebugUnitTest`. Esperado: os novos falham.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** `./gradlew testDebugUnitTest assembleRelease`. Esperado: passa e monta.
- [ ] **Passo 5:** commit "Relógio: alertas e fim de teste com a tela apagada".

### Tarefa 5: Registro das quedas e tela no celular

**Files:** Create `src/relogio/quedas.ts`, `relogio/.../dados/Quedas.kt`; Modify `src/relogio/ponte.ts`, `src/ui/RelogioTela.tsx`,
`src/ui/novidades.ts`, `dados/OuvinteCelular.kt`, `relogio/PROTOCOLO.md`, `relogio/README.md`; Test `tests/quedas.test.ts`, `QuedasTest.kt`

**Interfaces, Produces:**

```ts
export interface Queda { id: string; trecho: 'instrumento-celular' | 'celular-relogio'; caminho: 'bluetooth' | 'internet'; aparelho?: 'manifold' | 'vacuometro' | 'alicate'; inicio: number; fim: number }
export function juntarQuedas(atuais: Queda[], novas: Queda[]): Queda[]; // sem repetir id, as 500 mais novas
export function resumoQuedas(q: Queda[], desde: number): { trecho: Queda['trecho']; vezes: number; totalMs: number; maiorMs: number }[];
export function quedasEmCsv(q: Queda[]): string;                        // separador ";", hora local
```

- O relógio anota a queda quando o sinal volta e manda em `/refrigeracao/quedas`; reenvia até o celular repetir os `id` no pacote.
- Só conta com instrumento ligado ou teste rodando na última notícia recebida.
- Em Aparelhos › Relógio: cartão "Testes" (estado de cada um) e cartão "Quedas de sinal" (últimas 24 h por trecho, botão Compartilhar).

- [ ] **Passo 1: testes que falham:** `juntarQuedas` com `id` repetido e com 501; resumo de duas quedas de 10 s e 30 s dá `vezes 2, totalMs 40000, maiorMs 30000`; CSV com cabeçalho e uma linha por queda; em `QuedasTest`, sem instrumento e sem teste não gera queda, e com teste rodando gera uma com a duração certa.
- [ ] **Passo 2:** `npx vitest run tests/quedas.test.ts` e `./gradlew testDebugUnitTest`. Esperado: os novos falham.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** `npm test && npm run build`, depois `./gradlew testDebugUnitTest assembleRelease`. Esperado: tudo passa. Abrir a tela do Relógio no navegador e conferir os cartões nos temas claro e New, em largura de celular.
- [ ] **Passo 5:** commit "Relógio: registro das quedas de sinal".

### Tarefa 6: Leitura do alicate no relógio

**Files:** Modify `src/relogio/pacote.ts`, `src/relogio/ponte.ts`, `src/ui/AlicateBluetooth.tsx` (exportar a escuta da situação),
`relogio/PROTOCOLO.md`, `relogio/README.md`, `dados/Leituras.kt`, `dados/Celular.kt`, `temas/Contexto.kt`, `temas/novos/PaginaNova.kt`,
`temas/original/PaginasOriginal.kt`, `temas/leitura/PaginasLeitura.kt`; Create `temas/novos/PaginaAlicate.kt`; Test `tests/relogio.test.ts`, `CelularTest.kt`, `CapturasTest.kt`

**Interfaces, Produces:** campo opcional do pacote e página `Pagina.Alicate`, logo depois de `Temperaturas`:

```ts
alicate?: { conectado: boolean; funcao?: string; texto?: string; valor?: number | null; unidade?: string; min?: string | null; max?: string | null;
  avisos?: ('HOLD' | 'REL' | 'BORNE' | 'BATERIA' | 'INRUSH')[] }
export function ouvirSituacaoAlicate(f: (s: SituacaoAlicate) => void): () => void; // AlicateBluetooth.tsx
```

- `texto` sai de `textoDoVisor` e `funcao` de `NOME_POSICAO`; o relógio não converte unidade. `min` e `max` saem de
  `somarEstatistica`, que recomeça quando a função muda.
- O alicate lê cerca de 5 vezes por segundo: o envio continua a cada 1 s, com a última leitura.
- Desenho da página: aprovado pelo técnico em 2026-12-25, em `docs/relogio-alicate.md`.

- [ ] **Passo 1: testes que falham:** 12,34 A AC chega com texto, unidade e função; sobrecarga manda "OL", nunca número; HOLD vai em `avisos`;
  leitura com mais de 5 s manda só `conectado: true`; trocar de corrente para tensão zera mínimo e máximo; cinco leituras em 1 s geram um envio;
  alicate ligado sozinho conta como instrumento em `temInstrumento`; em `CelularTest`, pacote com e sem `alicate`.
- [ ] **Passo 2:** `npx vitest run tests/relogio.test.ts` e `./gradlew testDebugUnitTest`. Esperado: os novos falham.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** `npm test && npm run build` e `./gradlew testDebugUnitTest assembleRelease`. Esperado: passa. Olhar a captura da página nova nos dez temas, em 40 mm, 44 mm e texto Máximo.
- [ ] **Passo 5:** commit "Relógio: leitura do alicate amperímetro".

### Tarefa 7: Conferência no aparelho (com o técnico)

- [ ] Montar os dois APKs e instalar, primeiro o do celular.
- [ ] Antes de mesclar: acertar o número da versão em `src/ui/novidades.ts` (o 0.1.170 foi gasto numa montagem de teste).
- [ ] Teste de estanqueidade curto com a tela do relógio apagada até o fim: vibra e mostra o resultado.
- [ ] Relógio em modo avião no meio do teste e volta: o teste não parou.
- [ ] Instrumento desligado no fim, celular com a tela apagada: dá inconclusivo em cerca de 2 min. Se demorar, o temporizador do
  WebView está sendo adiado, e a contagem precisa ir para o `InstrumentosService`.
- [ ] Alicate ligado: comparar o valor e a função do relógio com o visor do aparelho, inclusive em HOLD.
- [ ] Um dia de uso normal e exportar as quedas: mostra em qual trecho o sinal cai.

Roteiro para fazer isso, inclusive com uma IA no computador do técnico: `docs/relogio-teste-no-aparelho.md`.

## Revisão final e decisões

Corrigido na revisão: MÁX/MÍN do alicate sem aviso no relógio; leitura velha pela internet parecendo de agora; alarme mudo depois de
reabrir o app do celular; alarme repetindo com a leitura tremendo no limite; teste começando depois de o relógio desistir; queda falsa ao
trocar o lado no meio do teste; aviso errado com o vácuo acima da faixa.

Adiado para a entrega 2: o pacote ficou perto de 2,4 kB com os testes. `eventos` e `ajustes` podem ir só quando mudam.

Decisões tomadas durante a construção:

- O cronômetro do vácuo pode começar sem leitura: não dá resultado.
- Sem sinal no fim, com a queda já além do limite: reprovado. Vácuo com leitura velha acima da meta: inconclusivo.
- `testes` só vai no pacote se o APK do celular souber receber comandos. Com o app antigo, os alertas seguem no relógio.
- App do relógio na frente só vibra; fora dele, notificação. A demonstração nunca notifica com o app fechado.
- Vão de mais de 2 h não conta como queda de sinal. Instrumento desligado à mão e religado antes disso conta.
- O selo DEMO aparece na página do alicate em todos os temas, e nela a moldura dos temas Garmin some.
- Relógio com a hora mais de 15 s adiantada em relação ao celular não mostra leitura: os dois acertam a hora sozinhos.
- O "Modo de teste" do celular chega ao relógio sem selo, e cinco temas não mostram o resultado do vácuo na página (ele vem no aviso).
