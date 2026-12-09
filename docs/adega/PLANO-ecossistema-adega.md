# Ecossistema de adegas: auditoria e plano de implementação

Situação: **proposta, aguardando aprovação do Júlio.** Nenhum código foi alterado. Data: 2026-12-09.

Referências do quadro "Sugestões do app": `adega-sintoma` (alta), `adega-kit`, `adega-estratificacao`, `adega-controladores`, `adega-umidade`, `adega-saude`. Relacionadas no mesmo quadro e aproveitadas no desenho: `adega-peltier`, `adega-instalacao`, `adega-garrafa-ref`, `adega-vibracao`, `adega-laudo-estabilidade`, `adega-ciclos`, `fotos-atend`, `relatorio-pdf`, `smxbfo3v71jml` (diagnóstico com próximos passos).

---

## 1. Auditoria

### 1.1 Como o app é feito hoje

- Preact + Vite + TypeScript, empacotado no APK Android com Capacitor e publicado também como app web (PWA com service worker: funciona sem internet).
- `src/core/` tem só regras e cálculos, sem tela, todos testados (`tests/`, Vitest: 70 arquivos, 838 testes passando na base de hoje).
- `src/ui/` tem as telas. Cinco abas fixas (Diagnóstico, Consulta, Aparelhos, Serviço, Ajustes), cada uma com fichas no topo (`src/ui/fichas.ts`).
- Dados no celular: `localStorage` com chaves `refrigeracao.*.vN` e leitores tolerantes (campo desconhecido é ignorado, campo novo entra opcional); IndexedDB para o que é grande (gravações, `src/ui/gravacoesBanco.ts`). A cópia de dados (`src/ui/backup.ts`) leva todas as chaves `refrigeracao.*` e junta listas por chave.
- Base teórica em `docs/teoria/` com a **regra de ouro**: nenhuma fórmula, faixa ou limite muda sem ficha com fonte e aprovação do Júlio. Controladores seguem o mesmo princípio: ficha `"a_conferir"` mostra aviso até ser conferida com o manual.

### 1.2 O que já existe e será reaproveitado (nada disso é recriado)

| Necessidade do pedido | Já existe | Como entra no ecossistema |
|---|---|---|
| Perfil Adega no diagnóstico | `src/core/perfis.ts` (`adega`: 12–14 °C, VET, DTD 8–11 K a confirmar) e alerta de DTD < 5 K em `diagnostico.ts` | Continua igual; o motor de adega lê o resultado da matriz quando há manifold |
| Diagnóstico por sintoma | `src/core/sintomas.ts` + `src/ui/Sintomas.tsx` (5 relatos gerais, causa ligada à falha da matriz, leituras que sobem para o topo) | Mesmo padrão; com o perfil Adega o cartão "Relato do cliente" mostra os 16 sintomas de adega |
| Confirmar e descartar hipóteses | `src/core/contestacao.ts` (descarta, enfraquece, reforça, confirma; aprovado em 2026-12-08) | Mesmo vocabulário vira os estados suspeita, provável, confirmada e descartada |
| Psicrometria | `src/core/cargaTermica/psicrometria.ts` (ASHRAE Fundamentals cap. 1, Hyland-Wexler; pressão pela altitude; validação de faixa) | Base da calculadora; só entram umidade absoluta e margens |
| Condensação no vidro estimada | `src/core/adega/vidros.ts` (T_s pelo U do vidro, folga de 2 K, P4) | Vira a "avaliação condicional" quando a temperatura do vidro não foi medida |
| Microclima alvo e SHR | `src/core/adega/microclima.ts` (F-007, analisada) | Faixas de temperatura e umidade da avaliação, com o status da F-007 |
| Zonas pelos vinhos | `src/core/adega/vinhos.ts` (`sugerirServico`) | Diferença entre zonas esperada (multizona) |
| Carga térmica de adega, garrafas, inércia | `src/core/adega/cargaAdega.ts`, `garrafas.ts` | Consulta opcional a partir do relatório |
| Controladores | 19 fichas JSON (18 Full Gauge, 1 Coel), schema, `validarControlador()`, Gerador de Parâmetros com aplicação `adega`, presets ligados ao equipamento (`src/ui/presets.ts`) | Base da biblioteca; registro de antes e depois usa os presets |
| Clientes, equipamentos, histórico | `src/ui/cadastro.ts`, `src/ui/atendimentos.ts`, `src/core/historico.ts`, `Historico.tsx`, `FichaEquipamento.tsx` | A visita de adega aponta para o atendimento e o equipamento |
| Estabilidade no tempo | `src/core/gravacao.ts` (datalog e temperatura da câmara anotada) | Estabilidade e ciclos do compressor a partir da gravação |
| Gráficos | SVG próprio em `GravacaoGraficos.tsx` (`passoBonito`, `marcasY`, `marcasTempo`) | Eixos dos gráficos novos |
| Componentes de tela | `CampoNumero` (com sugestão e origem), `Folha`, `Expansivel`, `SubAbas`, `Icone`, contorno da bandeira, temas claro, escuro AMOLED, clean e neon | Mesma identidade visual |
| Foto | `<input capture>` já usado no Diagnóstico e no cadastro; padrão de IndexedDB das gravações | Fotos da visita |
| Compartilhar | `navigator.share` (web) e `@capacitor/share` (texto) | Lista do kit e resumo do relatório em texto |
| Agenda do dia | `src/ui/agenda.ts`, `mais/Agenda.tsx` | Visita de adega na agenda abre "O que levar" |

### 1.3 Lacunas encontradas

1. **Faltam fontes para parte do conteúdo pedido.** O repositório tem fonte para psicrometria (ASHRAE), microclima, vidros, SHR e garrafas (F-007, ainda "Analisada"), faixas e matriz de falhas (PDF [T]). Não tem fonte para: diagnóstico de pastilha Peltier (datasheets), classes climáticas SN/N/ST/T, adega doméstica a compressor (sistema selado, capilar, R-600a), critérios de uniformidade e gradiente vertical, vibração (só há "coxins e loops", qualitativo), códigos de erro de controladores de adega.
2. **Controladores:** nenhum Ageon ou Elitech; o Coel TLZ11 e 8 fichas Full Gauge estão "a conferir". Os sites da Ageon, Coel e Elitech não abrem a partir do ambiente de desenvolvimento (rede bloqueada); o da Full Gauge abre. Os manuais dessas marcas precisam vir de você, como foi com os Full Gauge.
3. **Sem PDF e sem compartilhar arquivo no APK.** O WebView do Android não tem `navigator.share`; hoje a cópia de dados no APK cai para "copiar texto". Atendimento ainda não guarda fotos.
4. **Adega doméstica não tem manifold.** O perfil `adega` é de adega climatizada com VET. Adegas de casa a compressor são, em geral, seladas (capilar, sem válvula de serviço, muitas com fluido inflamável). O diagnóstico de adega precisa funcionar só com temperaturas, umidade, tensão, corrente e resistência, e usar a matriz do manifold só quando houver tomadas de pressão.
5. **F-007 com pendências que afetam umidade e vidro:** P1 (DTD da adega), P4 (folga de 2 K no vidro), P6 (balanço de umidade).
6. **Identificação do técnico:** o app não guarda nome, empresa, contato nem registro do técnico; o relatório precisa.

### 1.4 Conflitos e dependências

| Ponto | Risco | Como tratar |
|---|---|---|
| PR #52 (vácuo e estanqueidade) mexe em `App.tsx`, `Diagnostico.tsx`, `atendimentos.ts`, `SalvarAtendimento.tsx`, `novidades.ts` e `AndroidManifest.xml` | Conflito de mesclagem | Mesclar o #52 antes da Etapa 3, ou eu acompanho e resolvo; mudanças minhas nesses arquivos ficam pequenas (campos opcionais e um ponto de entrada) |
| PRs #33 e #37 reservam as fichas F-003 a F-006 e mexem em `fontes.md` e `pendencias.md` | Numeração e conflito de docs | Fichas novas começam em F-008 |
| `Atendimento.sintoma` só aceita ids conhecidos | Sintoma de adega seria descartado ao ler | Acrescentar os ids de adega ao leitor, sem mudar o formato |
| Matriz atual mostra "pontuação %" (quanto o padrão combina) | Pode ser lida como probabilidade | Não mexo no que existe; o módulo de adega não mostra porcentagem. Fica como observação para você decidir depois |
| `APK_MINIMO = 25` | Plugin nativo novo obriga instalar APK novo | Só se a decisão D1 (PDF) pedir; juntar com a próxima troca de APK (o #52 também mexe no manifesto) |

---

## 2. Arquitetura proposta

### 2.1 Módulos

```
src/core/adega/
  conhecimento/            Etapa 2: base de conhecimento (só dados tipados + textos, com fonte e status)
    fontes.ts              códigos das referências (espelho de docs/teoria/fontes.md)
    tipos.ts               TipoAdega, Zona, Instrumento, Peca, Referencia, StatusInfo
    tecnologias.ts         termoelétrica, compressão selada, climatizador/split, ambiente construído; uma ou várias zonas
    fenomenos.ts           carga térmica, equalização, estratificação, circulação, psicrometria, isolamento, vedação, degelo
    componentes.ts         sensores NTC, controladores, ventiladores, compressores, fluidos (liga com fluidos-info.json e compressores.json)
    instrumentos.ts        o que cada medição pede e onde medir
    falhas.ts              causas elétricas, eletrônicas, mecânicas, frigoríficas, de instalação e de uso
    seguranca.ts           alertas reutilizáveis (parte energizada, capacitor, fluido inflamável, solda, altura...)
  sintomas.ts              Etapa 3: os 16 sintomas
  regras.ts                Etapa 3: medição → efeito na causa (dados + função pura)
  motor.ts                 Etapa 3: estados das causas e próximo passo
  medicoes.ts              Etapa 3: modelo e validação das medições da visita
  estratificacao.ts        Etapa 4
  umidade.ts               Etapa 4 (usa cargaTermica/psicrometria.ts; nada duplicado)
  kit.ts                   Etapa 5
  controladores.ts         Etapa 5 (consulta de adega sobre core/controladores)
  saude.ts                 Etapa 6
  visita.ts                Etapas 3 a 7: a visita de adega, que todas as ferramentas leem e escrevem
src/ui/adega/              telas; src/estilo/adega.css
docs/teoria/fichas/F-008…  fichas de adega com fonte, conferência e decisão
tests/adega-*.test.ts
```

Fórmulas e constantes ficam uma vez só: psicrometria continua em `cargaTermica/psicrometria.ts`, vidro em `adega/vidros.ts`, microclima em `adega/microclima.ts`. Os módulos novos importam, não copiam.

### 2.2 Modelo de dados (chaves novas; nenhuma chave antiga muda de formato)

- **Equipamento:** bloco opcional `adega` em `Equipamento` (`src/ui/cadastro.ts`): tipo de adega, zonas (nome, faixa), prateleiras (altura em cm, zona), classe climática da etiqueta, instalação (livre, embutida), controlador (id do catálogo), tensão, fluido e componentes conhecidos (ventilador, pastilha, fonte). Digitado uma vez, volta em toda visita.
- **Visita de adega** (`refrigeracao.adega.visitas.v1`): equipamento, atendimento, sintomas, checklist do kit, medições (por prateleira, insuflamento, retorno, ambiente, umidade, vidro, evaporador, elétrica, Peltier, ventiladores; cada série com hora e condição de funcionamento; série "antes" e "depois"), controlador (valores antes e depois), estados das causas e conferências, achados, recomendações e prioridades, ids das fotos.
- **Fotos:** IndexedDB (`refrigeracao-fotos`), reduzidas no celular; a visita guarda só os ids.
- **Técnico** (`refrigeracao.tecnico.v1`): nome, empresa, telefone, registro profissional (opcional), logo (opcional). Em Ajustes.
- **Cópia de dados:** `restaurarBackup` ganha a mesclagem da lista de visitas (como já faz com atendimentos).

### 2.3 Navegação e fluxo

- Diagnóstico ganha a ficha **Adega** (Leituras · Estática · Equalizar · Adega). É o centro da visita, com passos em botões grandes:
  1. Relato e equipamento · 2. O que levar · 3. Medições (Temperatura por altura · Umidade e orvalho · Elétrica, ventiladores e Peltier) · 4. Controlador · 5. Diagnóstico · 6. Saúde da adega e relatório.
- Entradas que já existem levam para lá: cartão "Relato do cliente" (perfil Adega), ficha do equipamento de adega, visita da agenda com equipamento de adega, Consulta › Controladores (filtro "adega").
- Cada passo lê o que os outros já preencheram (equipamento, sintomas, medições) e mostra a origem do valor, como o `CampoNumero` já faz com "sugestão e origem".
- Antes da primeira tela, mando uma **prévia estática** (como a de `docs/previa-layout/`) para você aprovar o desenho.

### 2.4 Como "não inventar" vira processo

- Todo item da base tem `fontes: CodigoFonte[]` e `status: 'conferido' | 'a_conferir' | 'pratica_de_campo'`. Fonte entra em `docs/teoria/fontes.md` com código curto.
- Conteúdo `a_conferir` aparece no app com o mesmo aviso que os controladores já usam. Número sem fonte não vira limite: o app mostra o valor medido e não julga.
- Procedimento de campo sem fonte publicada (ordem de investigação, onde encostar o termômetro) entra como `pratica_de_campo`, escrito na ficha para você aprovar ou corrigir.
- Fichas novas: F-008 Peltier, F-009 adega a compressão e classe climática, F-010 umidade e condensação (ASHRAE + F-007), F-011 índice Saúde da Adega (metodologia própria do app), F-012 controladores de adega (manuais).

### 2.5 Estados do diagnóstico (sem porcentagem)

| Estado | Quando |
|---|---|
| Suspeita | Causa que o sintoma levanta, ainda sem medição |
| Hipótese provável | Pelo menos uma medição ou conferência a favor e nenhuma contra |
| Falha confirmada | Teste de confirmação positivo (medição decisiva ou conferência marcada pelo técnico) |
| Descartada | Medição ou conferência contra |

Regras são dados: `{ causa, quando(medições) → sim | não | sem dado, efeito, porquê, fonte }`. Sem dado não muda nada (nada é penalizado por falta de medição). Confirmar e descartar a mesma causa ao mesmo tempo gera aviso de conflito, como na contestação. O próximo passo sugerido é a medição mais barata ainda não feita da causa mais forte.

---

## 3. Etapas

Cada etapa: código em `src/core` com testes primeiro, depois a tela; entrada em `novidades.ts`, seção em `docs/teoria/regras-em-uso.md`, PR em rascunho. Ao fim de cada etapa mostro os testes rodados e o resultado.

### Etapa 2 — Base de conhecimento

- **Novos:** `src/core/adega/conhecimento/*`, fichas F-008 a F-012 (conteúdo e fontes), `tests/adega-conhecimento.test.ts`.
- **Alterados:** `docs/teoria/fontes.md`, `pendencias.md`, `README.md` (índice de fichas).
- **Testes:** todo item tem fonte ou status; código de fonte existe em `fontes.ts`; ids únicos; referências cruzadas (causa → instrumento → peça) apontam para itens existentes.
- **Aceite:** cobre os 20 assuntos do pedido; nenhum número sem fonte; você aprovou as fichas (ou o que ficar `a_conferir` está marcado).
- **Preciso de você:** manuais dos controladores Ageon, Elitech e Coel que você encontra em adegas; manuais ou datasheets de adegas e pastilhas que você atende; respostas da F-007 P1, P4 e P6.

### Etapa 3 — Motor de diagnóstico por sintoma

- **Novos:** `src/core/adega/sintomas.ts`, `regras.ts`, `motor.ts`, `medicoes.ts`, `visita.ts`; `src/ui/adega/` (centro da adega, sintoma, árvore, medições elétricas e Peltier); `tests/adega-motor.test.ts`, `tests/adega-regras.test.ts`, `tests/adega-visita.test.ts`.
- **Alterados:** `src/ui/fichas.ts` (ficha Adega), `src/ui/App.tsx` (rota), `src/ui/Sintomas.tsx` (lista de adega quando o perfil é Adega), `src/ui/atendimentos.ts` (aceitar ids de adega), `src/ui/cadastro.ts` + `FormEquipamento.tsx` (bloco `adega`), `src/ui/backup.ts` (mesclar visitas).
- **Cada um dos 16 sintomas traz:** causas, ordem de investigação, instrumentos, o que medir, onde medir, como interpretar, testes de confirmação, soluções, alertas de segurança, referências; cada causa diz a que tipos de adega se aplica.
- **Testes:** cada regra com caso a favor, contra e sem dado; árvore muda a recomendação quando entra medição; nenhuma saída com porcentagem; sintomas de compressor somem em adega Peltier e vice-versa; ida e volta da visita no armazenamento; leitor antigo continua lendo atendimentos antigos.
- **Aceite:** os 16 sintomas no perfil Adega; os quatro estados aparecem e mudam com as medições; o diagnóstico de manifold continua igual (todos os testes antigos passam).

### Etapa 4 — Temperatura por altura, umidade e ponto de orvalho

- **Novos:** `src/core/adega/estratificacao.ts`, `umidade.ts`; telas do mapa (desenho da adega com cores, gráfico temperatura × altura, antes e depois) e da calculadora; `tests/adega-estratificacao.test.ts`, `tests/adega-umidade.test.ts`.
- **Estratificação:** prateleiras, alturas e zonas configuráveis; temperatura por prateleira, insuflamento, retorno, ambiente, hora e condição de funcionamento; média, máxima, mínima, amplitude, gradiente vertical (regressão linear em K/m), topo − base; comparação por zona (diferença entre zonas de uma multizona não é defeito). Sinais de circulação, obstrução, ventilação, sensor e carga viram evidência no motor da Etapa 3.
- **Umidade:** pressão de saturação, pressão de vapor, orvalho interno e externo, umidade absoluta, razão de umidade, entalpia, margem de cada superfície (vidro por dentro e por fora, evaporador) até o orvalho. Sem temperatura do vidro medida, só a avaliação condicional (`vidros.ts`), dita como estimativa.
- **Testes:** valores contra a tabela ASHRAE (pressão de saturação, orvalho, razão de umidade em pontos conhecidos), unidades, limites de aplicação (erro claro fora da faixa), entradas incoerentes (UR acima de 100%, vidro externo mais frio que o interno, insuflamento mais quente que o retorno com o compressor ligado) viram aviso; gradiente com 2 ou mais alturas; uma prateleira só não gera gradiente.
- **Aceite:** números conferidos com a referência dentro da tolerância declarada no teste; resultados entram na visita e no motor.

### Etapa 5 — O que levar e biblioteca de controladores

- **Novos:** `src/core/adega/kit.ts`, `controladores.ts`; telas do checklist e da biblioteca; fichas JSON novas (só com manual); `tests/adega-kit.test.ts`.
- **Alterados:** `assets/controladores/controlador.schema.json`, `src/core/controladores/tipos.ts` e `catalogo.ts` (campos opcionais: versão e firmware, sequências por botão, códigos de erro, consequência da alteração com origem), `Controladores.tsx` (filtro adega), `presets.ts` (antes e depois), `mais/Agenda.tsx` (atalho).
- **Kit:** pelo tipo de adega, fabricante, modelo, sintomas, causas ainda abertas e histórico (peças trocadas antes); classes essencial, recomendado e condicional. Peça específica só é recomendada se a compatibilidade elétrica (tensão), dimensional (medida) e frigorífica (fluido da etiqueta) puder ser conferida com o cadastro; senão o item vem genérico com "confira na etiqueta". Checklist marcável, salvo na visita e compartilhado em texto.
- **Controladores:** marca, modelo e versão; para cada parâmetro função, unidade, faixa, padrão e consequência; programação por botões; códigos de erro; configuração original e recomendada (Gerador de Parâmetros, aplicação adega); registro de antes e depois. Só manual da versão exata; sem manual, a ficha fica `a_conferir`.
- **Testes:** compatibilidade recusa peça de tensão ou fluido errado; nada específico sem dado; schema e `validarControlador()` nas fichas novas; antes e depois na visita.

### Etapa 6 — Relatório Saúde da Adega

- **Novos:** `src/core/adega/saude.ts`, `docs/adega/indice-saude.md` (pesos e critérios), tela do relatório, geração de PDF, `tests/adega-saude.test.ts`, `tests/adega-pdf.test.ts`.
- **Índice:** 12 critérios do pedido, nota de 0 a 100 por critério e geral; pesos documentados (proposta na seção 5, D4); critério sem medição não pesa e não penaliza; completude mostrada; sem os critérios essenciais a nota sai como "parcial, não definitiva". Texto fixo: "índice técnico próprio do app, não é certificação".
- **Relatório:** cliente, equipamento, técnico, nota e notas por critério, indicadores visuais, gráficos (mapa e perfil), fotos, medições, problemas, recomendações com prioridade, comparação com a visita anterior e histórico.
- **Testes:** pesos somam 100; critério ausente não muda a nota dos outros; casos de nota definitiva e parcial; PDF gerado tem as seções e abre (teste de estrutura do arquivo).

### Etapa 7 — Integração completa

- Fluxo de ponta a ponta no centro da adega; nenhum dado digitado duas vezes; agenda, ficha do equipamento, atendimentos e histórico ligados; comparação entre visitas no relatório; gravação do manifold alimenta estabilidade e ciclos.
- **Testes de integração:** sintoma → kit → medições → mapa → orvalho → controlador → relatório com um caso completo de cada tipo de adega (Peltier, compressão selada, climatizada com manifold).

### Etapa 8 — Testes, revisão técnica, desempenho e correções

- Toda a suíte (antigos + novos) passando; `npm run build` sem erro.
- **Sem internet:** abrir o app montado no Chromium, cortar a rede, percorrer a visita inteira, recarregar e conferir que nada se perdeu; conferir que o service worker guarda os pedaços novos.
- **Desempenho:** tamanho do pacote principal antes e depois (o PDF fica num pedaço carregado só ao exportar); animações só com `transform` e `opacity`; respeito a "reduzir movimento".
- **Tela:** capturas no tamanho do Galaxy S25 Ultra, claro e escuro, letras grandes; alvos de toque de pelo menos 48 px.
- Revisão técnica com você, fichas atualizadas, `regras-em-uso.md` completo.

---

## 4. Riscos

| Risco | Efeito | Mitigação |
|---|---|---|
| Conteúdo técnico sem fonte | Partes da base ficam `a_conferir` ou fora | Fichas com fonte; você aprova; aviso no app |
| Manuais de Ageon, Elitech e Coel indisponíveis | Biblioteca dessas marcas atrasa | Você manda os manuais; até lá, só Full Gauge conferido |
| PDF e compartilhamento no APK pedem plugin nativo | APK novo nos dois celulares | Juntar com a troca de APK do #52; web funciona sem isso |
| Fotos ocupam espaço | `localStorage` estoura | IndexedDB, fotos reduzidas |
| Escopo grande | Etapas longas | Uma etapa por vez, cada uma com PR e testes próprios |
| Conflito com o PR #52 | Retrabalho de mesclagem | Mesclar o #52 antes da Etapa 3 |
| Adega doméstica sem tomadas de pressão | Matriz do manifold não se aplica | Regras por temperatura e elétrica; matriz só com manifold |

---

## 5. Decisões que preciso de você

**D1. PDF e compartilhamento** (recomendo A)
- **A.** Biblioteca de PDF carregada só ao exportar (pdf-lib, MIT, roda sem internet) + plugin nativo pequeno para salvar e compartilhar arquivo. Um toque e o PDF vai para o WhatsApp. Exige APK novo uma vez; de quebra, a cópia de dados passa a sair como arquivo no APK.
- **B.** Impressão do Android ("Salvar como PDF"): o PDF sai igual à tela, sem biblioteca, mas são 3 ou 4 toques até o WhatsApp. Também exige APK novo.
- **C.** Sem APK novo: relatório compartilhado em texto e PDF só na versão web.

**D2. Conteúdo técnico** (recomendo o processo da seção 2.4): eu levanto as fontes e escrevo as fichas F-008 a F-012; você aprova; o que não tiver fonte fica marcado no app como "a conferir" ou "prática de campo".

**D3. Onde fica no app** (recomendo): ficha Adega no Diagnóstico como centro da visita, com as entradas da seção 2.3, e prévia estática do desenho antes da primeira tela.

**D4. Pesos do índice Saúde da Adega** (proposta para você ajustar; critérios essenciais marcados com *)

| Critério | Peso |
|---|---|
| Temperatura* | 15 |
| Estabilidade térmica* | 15 |
| Uniformidade térmica | 10 |
| Umidade* | 10 |
| Vedação* | 10 |
| Condições elétricas* | 10 |
| Vibração | 5 |
| Ventilação | 5 |
| Limpeza do condensador | 5 |
| Estado do evaporador | 5 |
| Isolamento térmico | 5 |
| Funcionamento geral | 5 |

Nota definitiva só com todos os essenciais medidos e completude de pelo menos 70% dos pesos (proposta). Critérios de inspeção (vedação pelo papel, condensador, evaporador) em três níveis: bom, regular, ruim.

---

## 6. Fora deste pedido (ficam no quadro)

`adega-pre-atendimento` (WhatsApp antes da visita), `adega-contrato` (preventiva), `adega-catalogo`, `adega-vibracao` com acelerômetro (aqui a vibração entra como inspeção) e `adega-laudo-estabilidade` de 24 a 48 h (aqui entra a estabilidade da gravação que o app já faz). O desenho deixa espaço para eles sem refazer nada.
