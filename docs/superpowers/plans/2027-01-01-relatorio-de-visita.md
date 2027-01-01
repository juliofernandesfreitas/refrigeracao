# Relatório técnico de visita (PDF) · plano de implementação

> **Para agentes:** use superpowers:executing-plans. Execução nativa (na própria sessão).

**Objetivo:** gerar, a partir de um atendimento salvo, um PDF com textos, medições e gráficos dos instrumentos, escolhendo o que entra, o modelo (A ou C) e a marca d'água (1, 2 ou 3).

**Arquitetura:** a montagem dos dados, das séries e das folhas SVG fica em `src/ui/relatorio/` e o vínculo das gravações em `src/core/relatorio/` (puros, testáveis). A tela só escolhe e chama `gerarPdfDePaginas` e `entregarArquivo` (`src/core/diagramas/exportar.ts`, já fazem várias folhas).

**Base:** [`projeto`](../specs/2027-01-01-relatorio-de-visita-design.md).

## Restrições

- Nenhuma fórmula, faixa ou limite da BCCT muda; o relatório usa o que a visita guardou.
- Campos novos em `Atendimento` e `Gravacao` são opcionais: dados antigos continuam abrindo e os testes atuais não mudam.
- Sem biblioteca nova.
- Português do Brasil. `npm test` e `npm run build` antes de dizer que está pronto. Sem publicar.

## Foco da revisão

- Visita sem nenhuma leitura digitada (só vácuo): o PDF sai, sem seção de medições vazia.
- Texto longo ou com `<`, `&`: quebra em linhas e folhas, sem estourar nem quebrar o SVG.
- Alicate ligado sobre a bancada (0 A): não cria gravação.
- Gravação apagada depois de ligada à visita: é ignorada.
- Gravação de horas (uma leitura por segundo): o desenho reduz pontos e mantém picos e cortes.

## Tarefas

### 1. Gravar o alicate

**Arquivos:** `src/core/gravacao.ts`, `src/bluetooth/cms061.ts`, `src/ui/gravacoes.ts`, `src/ui/Gravacoes.tsx`, `src/ui/GravacaoGraficos.tsx`, `src/ui/manifold/Historico.tsx`; teste `tests/gravacao-alicate.test.ts`.

**Produz:** `InstrumentoGravado` com `'alicate'`; `PontoCorrente = [number, number | null]`; `Gravacao.alicate?`; `Gravador.alicate(s: SituacaoInstrumento<{ corrente: number | null }>)`; `correnteParaGravacao(l: LeituraAlicate): number | null`; `LinhaDatalog.corrente?`; `gravacoesAgora(): Gravacao[]`.

- [x] Testes: começa só com corrente ≥ 0,1 A; com gravação aberta, 0 A é anotado; `leitura: null` não encerra a gravação; AC e DC valem, Segurar/Zerar/Máx-Mín/Pico não; `lerGravacao` lê e preserva; datalog e texto mostram a corrente.
- [x] Ver falhar, implementar, ver passar, commit.

### 2. Campos da visita, vínculo e temperatura

**Arquivos:** `src/ui/atendimentos.ts`, `src/core/relatorio/vinculo.ts`, `src/ui/temperaturas.ts`; teste `tests/relatorio-vinculo.test.ts`.

**Produz:** em `Atendimento`, `servicos?`, `pecas?`, `recomendacoes?`, `gravacoes?: string[]`, `temperaturas?: [number, number][]` (ms, °C), `relatorio?: { marcados: Record<string, boolean> }`; `gravacoesNaHora(gravacoes, quandoMs, ocupadas: ReadonlySet<string>): string[]` (janela: do início até 1 h depois do fim; em andamento sempre); `gravacoesSugeridas(a, atendimentos, gravacoes): string[]` (`a.gravacoes` se existir, senão a janela em `a.criado`); `anotarTemperatura(graus, agora?)`, `temperaturasPendentes(agora?)` (últimas 12 h) e `usarTemperaturas()`.

- [x] Testes: ida e volta pelo texto guardado; texto do WhatsApp leva os três campos; janela e gravação ocupada; pendentes somem depois de usadas.
- [x] Ver falhar, implementar, ver passar, commit.

### 3. Dados, séries e folhas

**Arquivos:** `src/ui/relatorio/dados.ts`, `series.ts`, `folhas.ts`; teste `tests/relatorio-folhas.test.ts`.

**Produz:** `ITENS` (id e nome das partes e gráficos), `marcado(id, sel)` (tudo, menos `obs`); `montarDados(a, extras): DadosVisita`; `montarSeries(gravacoes, temperaturas, unidade): Grafico[]` (um por grandeza e por dia; `mín · máx · final`; corte onde faltou leitura; mínimo e máximo de cada trecho); `paginasDoRelatorio(dados, graficos, { modelo: 'A' | 'C', marca: 1 | 2 | 3, logos }): string[]`.

- [x] Testes: pico sobrevive à redução; dois dias viram dois gráficos; observação fora por padrão; item desmarcado não aparece; texto escapado; muitos serviços viram mais folhas; marca em todas as folhas nas três opções; assinaturas na última folha de texto.
- [x] Ver falhar, implementar, ver passar, commit.

### 4. Telas

**Arquivos:** `src/ui/relatorio/FolhaRelatorio.tsx`, `src/ui/relatorio/TemperaturaInterna.tsx`, `src/ui/SalvarAtendimento.tsx`, `src/ui/mais/Atendimentos.tsx`, `src/ui/manifold/Historico.tsx`, `src/ui/manifold/Casca.tsx`, `src/ui/App.tsx`, `src/ui/Gravacoes.tsx`.

- [x] Folha de salvar com os três campos; salvar guarda gravações e temperaturas pendentes; dá para salvar só com gravação.
- [x] Anotar temperatura sem gravação (cartão de salvar, Gravações e Histórico).
- [x] Botão **Relatório em PDF** no atendimento; folha "O que vai no relatório" com modelo, marca, partes, gráficos e gravações; último modelo e marca em `refrigeracao.relatorio.v1`.
- [x] Conferir no Chromium, com dados fictícios: salvar, escolher, gerar o PDF e olhar as folhas. Commit.

### 5. Fechar

- [x] Entrada em `src/ui/novidades.ts` (próximo número de APK); atualizar o projeto; `npm test`; `npm run build`; commit e push no branch do PR.

## Situação

Feito e conferido com `npm test`, `npm run build` e no Chromium com dados fictícios. **Não conferido:** no celular, com o alicate, o manifold e o vacuômetro reais, e o compartilhamento do PDF pelo Android. Próximo passo: o Júlio conferir e autorizar a publicação.
