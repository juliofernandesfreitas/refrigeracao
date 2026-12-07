# Esquema do layout proposto (prévia, nada do app real foi alterado)

Esta pasta (`docs/previa-layout/`) é só material de consulta. Ela não entra no
`npm run build` (o Netlify publica apenas `dist/`) e nenhum arquivo de `src/` foi tocado.
A prévia visual está em `index.html` (abra no navegador).

## 1. Como o app é hoje (mapeado do código)

Navegação em `src/ui/App.tsx`, barra em `src/ui/barra.ts` + `comp/BarraAtalhos.tsx`,
menu em `src/ui/mais/Mais.tsx`.

```
BARRA DE BAIXO (padrão): Diagnóstico | P×T | Estática | Mais
  - até 4 atalhos escolhidos pelo usuário entre 7 telas (diag, pt, estatica, linha, vet, faixas, agenda)
  - a barra muda de tela para tela conforme a configuração (Mais › Aparência › Barra de atalhos)

TOPO das telas com contexto (Diagnóstico, P×T, Estática):
  título + 3 botões (ajustar cabeçalho, fixar, ficha do fluido) + grade de até 4 campos
  (Fluido, Sistema, Unidade, Altitude), cada um abrindo uma folha própria

MAIS (tela única, 17 subtelas por trás)
  Acesso rápido (2×2): Agenda · Atendimentos · Painel ao vivo · Simulador
  ▸ Manifold (recolhido):     Vacuômetro ao vivo · Captura Bluetooth · IA que lê a foto
  ▸ Consulta técnica (rec.):  SR na válvula · VET · Faixas · Vinhos
  ▸ Configurações (rec.):     Medição · Aparência › (Barra de atalhos)
  ▸ App (recolhido):          Atualizações · Histórico de versões · Dados e exportação · Sobre
```

### O que atrapalha hoje

1. **A barra de baixo muda** (cada pessoa monta a sua), então nenhum lugar é "o lugar" de uma função.
2. **A mesma função em dois caminhos**: Faixas, VET, Linha e Agenda podem estar na barra e também no Mais.
3. **Tudo que não é atalho cai num "Mais" com 4 grupos fechados**: a função só aparece depois de abrir o grupo certo (3 toques).
4. **Assuntos parecidos espalhados**: manifold ao vivo está em "Acesso rápido", vacuômetro e captura em "Manifold", IA da foto também em "Manifold"; Agenda e Atendimentos (rotina de serviço) misturados com Simulador.
5. **Topo carregado**: 3 botões de ícone + 4 campos de contexto, cada um com sua própria folha.

## 2. Proposta

### Barra de baixo fixa, 5 lugares, sempre igual

```
┌────────────┬────────────┬────────────┬────────────┬────────────┐
│     🩺     │     📚     │     📡     │     📋     │     ⋯      │
│Diagnóstico │  Consulta  │ Aparelhos  │  Serviço   │  Ajustes   │
└────────────┴────────────┴────────────┴────────────┴────────────┘
```

| Aba | Para que serve | Abre direto em | Outras visões (fichas no topo) |
|---|---|---|---|
| **Diagnóstico** | Fazer a medição e ver o resultado | Leituras | Estática |
| **Consulta** | Tabelas e ajuda técnica | P×T | Linha de líquido · VET · Faixas · Vinhos · Simulador |
| **Aparelhos** | Manifold, Vacuômetro e Foto (IA) | Ao vivo (painel) | Vacuômetro · Foto (IA) · Captura Bluetooth |
| **Serviço** | Rotina do dia | Agenda de hoje | Atendimentos salvos |
| **Ajustes** | Configurar e manter o app | lista única, sem grupos fechados | — |

Regras:
- Máximo **2 níveis**: aba › ficha. Sem grupos recolhíveis.
- Dentro de cada aba, as fichas ficam **todas visíveis** no topo (sem rolar de lado).
- O mesmo topo em todas as abas: título à esquerda, contexto/ação à direita.

### Topo simplificado

```
HOJE                                     PROPOSTO
┌──────────────────────────────┐         ┌──────────────────────────────┐
│ Diagnóstico   ⚙  📌  ⓘ      │         │ Diagnóstico              ⓘ  │
│ ┌────────┬────────┐          │         │ R410A · Split capilar ·      │
│ │Fluido  │Sistema │          │         │ psig · 760 m             ⌄  │  ← 1 toque abre "Equipamento e local"
│ ├────────┼────────┤          │         │ [ Leituras | Estática ]      │
│ │Unidade │Altitude│          │         └──────────────────────────────┘
│ └────────┴────────┘          │
└──────────────────────────────┘
```

Fixar/ajustar o cabeçalho vai para Ajustes › Aparência (ajuste raro não precisa ficar no topo).

### Onde cada função fica (e quantos toques)

| Função | Hoje | Proposto | Toques hoje → proposto |
|---|---|---|---|
| Diagnóstico | barra | Diagnóstico › Leituras | 1 → 1 |
| Estática | barra (padrão) | Diagnóstico › Estática | 1 → 2 |
| Tabela P×T | barra (padrão) | Consulta (abre nela) | 1 → 1 |
| SR na válvula (Linha) | Mais › Consulta técnica | Consulta › Linha | 3 → 2 |
| VET | Mais › Consulta técnica | Consulta › VET | 3 → 2 |
| Faixas de referência | Mais › Consulta técnica | Consulta › Faixas | 3 → 2 |
| Temperatura dos vinhos | Mais › Consulta técnica | Consulta › Vinhos | 3 → 2 |
| Simulador | Mais › Acesso rápido | Consulta › Simulador | 2 → 2 |
| Painel ao vivo | Mais › Acesso rápido | Aparelhos (abre nele) | 2 → 1 |
| Vacuômetro ao vivo | Mais › Manifold | Aparelhos › Vacuômetro | 3 → 2 |
| IA que lê a foto | Mais › Manifold | Aparelhos › Foto (IA) | 3 → 2 |
| Captura Bluetooth | Mais › Manifold | Aparelhos › Captura | 3 → 2 |
| Agenda do dia | Mais › Acesso rápido | Serviço (abre nela) | 2 → 1 |
| Atendimentos salvos | Mais › Acesso rápido | Serviço › Atendimentos | 2 → 2 |
| Medição / equipamento padrão | Mais › Configurações | Ajustes | 3 → 2 |
| Aparência (tema, contorno, cabeçalho) | Mais › Configurações | Ajustes | 3 → 2 |
| Estilo da barra de baixo | Mais › Config. › Aparência › Barra | Ajustes › Aparência | 4 → 3 |
| Atualizações · Versões · Dados · Sobre | Mais › App | Ajustes | 3 → 2 |

Perda assumida: **Estática** deixa de ser 1 toque. Em troca, fica junto do Diagnóstico, com o mesmo topo de contexto.

## 2b. Ajustes desta rodada (telas afetadas)

1. **Diagnóstico › card do lado de baixa**: título "Lado de baixa" → **"Baixa pressão"**, com um ponto "?" que abre uma folha curta sobre a **linha de sucção**. *Já aplicado no app real.*
2. **Aba "Manifold" → "Aparelhos"**, na barra de baixo e no cabeçalho da aba. *Só na prévia* (o app real ainda não tem a barra de 5 abas).

```
DIAGNÓSTICO › LEITURAS (card alterado)             FOLHA ao tocar no "?"
┌──────────────────────────────────┐              ┌──────────────────────────────────┐
│ ▌ Baixa pressão (?)              │   toque      │ ──                               │
│ ┌──────────────┬───────────────┐ │  ───────▶    │ Linha de sucção      [Entendi]   │
│ │ Pressão      │ Temp. sucção  │ │              │ Baixa pressão é o lado da linha  │
│ │ — psig       │ — °C          │ │              │ de sucção: a tubulação mais      │
│ └──────────────┴───────────────┘ │              │ grossa, que volta p/ o compressor│
└──────────────────────────────────┘              │ É aí que se lê a pressão e a     │
(o card "Lado de alta" não mudou)                 │ Temp. sucção (~15 cm do compres.)│
                                                  └──────────────────────────────────┘

BARRA DE BAIXO + CABEÇALHO DA ABA (prévia)
┌────────────┬────────────┬────────────┬────────────┬────────────┐
│Diagnóstico │  Consulta  │ Aparelhos  │  Serviço   │  Ajustes   │
└────────────┴────────────┴────────────┴────────────┴────────────┘
Aparelhos ─ cabeçalho: "Aparelhos"   ● Manifold  ○ Vacuômetro
          ─ fichas:    [ Ao vivo ] [ Vacuômetro ] [ Foto (IA) ] [ Captura Bluetooth ]
```

## 3. Decisões que dependem de você

1. **Barra fixa em vez de personalizável?** Some "Escolher atalhos"; o estilo visual (Flutuante, Lâmpada, Bolha…) continua.
2. **"Mais" vira "Ajustes"** (só terá configuração e manutenção do app).
3. **Estática dentro do Diagnóstico** (ficha ao lado de Leituras) ou aba própria?
4. **Contexto em 1 linha** no topo (em vez de 4 campos), tocando abre "Equipamento e local".
5. Nomes: Consulta / Aparelhos / Serviço servem, ou prefere outros? ("Manifold" já foi trocado por "Aparelhos".)

## 4. Fora do escopo desta etapa

Nenhuma rota, estado, componente ou teste do app foi alterado. Só depois da sua aprovação
a mudança seria feita em `App.tsx`, `barra.ts`, `mais/Mais.tsx` e nos testes de navegação
(`tests/barra.test.ts`, `tests/mais-grupos.test.ts`, `tests/cabecalho.test.ts`).
