# Alicate CMS061, etapa 1: plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** ler e comandar o alicate OWON CMS061 pelo Bluetooth e levar a corrente AC ao Diagnóstico.

**Architecture:** decodificador puro (`cms061.ts`), conexão sem depender do plugin (`alicateAoVivo.ts`, padrão do testo 552)
e uma ficha única para todos os temas (`AlicateBluetooth.tsx`), com as cores vindas dos tokens.

**Tech Stack:** TypeScript, Preact, `@capacitor-community/bluetooth-le`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-24-alicate-cms061-design.md`

## Global Constraints

- Código próprio; do dmm-tools (GPL-3.0) só os fatos do protocolo.
- Textos em português de campo. Nenhuma dependência nova nem mudança no código nativo.
- Valor duvidoso (prefixo ou casas decimais não confirmados) aparece como "—", nunca como número.

## Review Focus

- Alicate sem condutor (0,00 A): não apaga nem zera a corrente do Diagnóstico (Task 1).
- Outro aparelho OWON que também anuncia "BDM": recusa com aviso claro (Task 2).
- Manifold procurando ao mesmo tempo: a procura do alicate não morre junto (Task 2).
- Mudança de faixa automática (mA para A): mínimo, média e máximo não misturam unidades (Task 1).
- Técnico digita a corrente com a chave ligada: o número digitado não é sobrescrito (Task 3).

### Task 1: Decodificador

**Files:** Create `src/bluetooth/cms061.ts`; Test `tests/cms061.test.ts`

**Interfaces, Produces:** `lerQuadros(p: Uint8Array): LeituraAlicate[]`, `montarQuadro(q): Uint8Array`, `TECLAS`, `comandoTecla(c)`,
`correnteParaDiagnostico(l): number | null`, `somarEstatistica(e, l): Estatistica`, `escalaDe(l): number | null`, `nomeDeAlicate(nome)`.

- [x] Testes com quadros reais publicados da mesma família: −1,0054 V DC com HOLD e AUTO; 0,078 A AC; 0,2893 A DC; 57,1 mV AC;
  OL; 50,003 Hz com 44,71 %. Mais OSC, NCV, byte 14 = FF, pedaço curto, corrente do Diagnóstico e estatística.
- [x] Ver falhar, implementar, ver passar, commit.

### Task 2: Conexão e alicate de mentira

**Files:** Create `src/bluetooth/alicateAoVivo.ts`; Modify `src/bluetooth/falso.ts`; Test `tests/alicate-ao-vivo.test.ts`

**Interfaces, Produces:** `class AlicateAoVivo { conectar(auto?); desconectar(); situacao(): SituacaoAlicate; tecla(codigo): Promise<boolean> }`

- [x] Testes: conecta pelo anúncio "BDM", lê o modelo, entrega leitura; modelo diferente de 61 é recusado e esquecido; tecla manda
  `[código, 01]` em FFF3; queda reconecta; Desconectar não reconecta; sem dados avisa; procura refeita a cada 5 s.
- [x] Ver falhar, implementar, ver passar, commit.

### Task 3: Telas e Diagnóstico

**Files:** Create `src/ui/AlicateBluetooth.tsx`, `src/ui/DescobrirTeclas.tsx`, `src/estilo/alicate.css`, `src/ui/new/img/alicate.webp`;
Modify `src/ui/fichas.ts`, `App.tsx`, `BarraInstrumentos.tsx`, `Diagnostico.tsx`, `dicas.ts`, `new/AoVivo.tsx`, `new/FichasAparelhos.tsx`,
`mais/Ajustes.tsx`, `novidades.ts`, `README.md`

- [x] Ficha "Alicate" (visual A), luz e conexão conjunta, chave da corrente, "Descobrir teclas" (07 a 14 em hexadecimal, sem 0D).
- [x] Conferir no navegador, com o alicate de mentira, nos temas claro e New e em tela estreita; testes e montagem completos; commit.
