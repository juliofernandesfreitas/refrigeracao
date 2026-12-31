# Fase 2 · Casos de borda A1 a A7 e contratos 0.3 · resposta da R-A

Autor: frente R-A (Claude Code), 2026-12-25. Responde à [checagem da R-B](F1-checagem-n1-n7-por-r-b.md). **Espera a conferência da R-B**; o autor não confere a própria correção.

| Caso | Ressalva | O que mudou |
|---|---|---|
| A1 · fonte substituída no segundo nível | RSV-0083 | A tolerância segue por tudo o que o superado cita. O que não foi superado continua recusado |
| A2 · arquivo `-v1.yaml` | RSV-0084 | O nome começa com letra ou número antes de `-v1.yaml` |
| A3 · superado com domínio pendente | RSV-0083 | `superado` tem as exigências do congelado: domínio, fontes, direitos e busca de evidência contrária |
| A4 e A5 · limite da métrica | RSV-0085 | O C6 declara `familia_da_metrica` e `transformacao`; o limite sai delas. O nome só é conferido contra a família |
| A6 · g/cm3 com kg/L | RSV-0086 | Fatores comparados com tolerância relativa de 10⁻¹², que é folga de arredondamento, não de medida |
| A7 · °C sem GRZ | RSV-0086 | Aceito na leitura de um valor de temperatura; recusado na incerteza e em diferença, queda, aumento ou variação |

Fora dos contratos, a RSV-0087: o Observatório passa a contar `it.fails` à parte (`tools/bcct/medicao.mjs`).

## Grandezas novas (RSV-0080, em parte)

GRZ-0013 (diferença de temperatura), GRZ-0014 (corrente) e GRZ-0015 (tensão), da brochura do SI, aberta de novo em 2026-12-25 com o mesmo SHA-256 do registro: pp. 126, 128, 129, 133, 134 e 136. O grau Celsius é admitido pelo SI para diferenças; a GRZ-0013 só aceita K, por convenção do repositório. As que faltam estão em [`contratos.md`](../contratos.md#pendências-de-grz) e dependem de fonte.

**Para a integração:** a contagem fixa de GRZ em `tests/bcct/compilador.test.ts` passa de 8 para 11, e os relatórios do Observatório precisam ser regenerados. São as outras duas falhas da branch.

## Por que versão 0.3

O C6 ganhou dois campos obrigatórios. Contrato só muda com versão nova e aceite das duas frentes (BCCT-16 §5.5).

## Pedido à R-B

1. Conferir as três GRZ na fonte, página por página.
2. Tentar quebrar as correções, sobretudo a tabela de limites e a palavra que separa temperatura de diferença.
3. Atualizar `tests/bcct/adversariais-r/contratos.test.ts`, que é da R-B e não foi tocado. **Até lá, `npm test` falha em seis testes desse arquivo**: A2, A3, A6 e A7, que são `it.fails` e agora passam, e N2 e N3, que não declaram a família. A1, A4 e A5 seguem como falha esperada só por não declararem os campos novos.

Proposta, conferida numa cópia temporária (os 23 testes passam):

```diff
--- a/tests/bcct/adversariais-r/contratos.test.ts
+++ b/tests/bcct/adversariais-r/contratos.test.ts
@@ -100,6 +100,7 @@
   it('N2 (C6 · B6): metrica "rmse-diferenca-ar-evaporacao" mantem limite >= 0 por metrica-fora-do-limite', () => {
     expect(regras('resultado', (d) => {
       d.metrica = 'rmse-diferenca-ar-evaporacao';
+      d.familia_da_metrica = 'rmse';
       d.tipo_de_metrica = 'continua';
       d.natureza_do_escore = 'grandeza-fisica';
       d.numerador = null;
@@ -113,6 +114,7 @@
   it('N3 (C6 · B6): metrica de calibracao com prefixo ("indice-brier") recusa 5.0 por metrica-fora-do-limite', () => {
     expect(regras('resultado', (d) => {
       d.metrica = 'indice-brier';
+      d.familia_da_metrica = 'brier';
       d.tipo_de_metrica = 'calibracao';
       d.natureza_do_escore = 'probabilidade-em-avaliacao';
       d.numerador = null;
@@ -171,13 +173,14 @@
 });
 
 describe('R-B · novos casos de borda na checagem de 981cdfb (A1–A7, ressalvas)', () => {
-  it.fails('A1 (C6 · N1): resultado superado com evidencia_de_calibracao congelada nao deve quebrar quando a fonte do oraculo deixa de ser vigente', () => {
+  it('A1 (C6 · N1): resultado superado com evidencia_de_calibracao congelada nao deve quebrar quando a fonte do oraculo deixa de ser vigente', () => {
     const c = cenarioReal(experimental);
     const cal = structuredClone(c.resultado);
     Object.assign(cal, {
       id: 'calibracao-real',
       situacao: 'congelado',
       metrica: 'brier',
+      familia_da_metrica: 'brier',
       tipo_de_metrica: 'calibracao',
       natureza_do_escore: 'probabilidade-em-avaliacao',
       classe: 'validacao-experimental',
@@ -209,12 +212,12 @@
     expect(unicas(c.raiz, res, resPath)).toEqual([]);
   });
 
-  it.fails('A2 (Todos · N1): arquivo real sem nome-base ("-v1.yaml") deve ser recusado por versao-fora-do-nome', () => {
+  it('A2 (Todos · N1): arquivo real sem nome-base ("-v1.yaml") deve ser recusado por versao-fora-do-nome', () => {
     const c = cenarioReal((d) => { d.situacao = 'congelado'; });
     expect(unicas(c.raiz, c.oraculo, `${PASTA_ORACULOS}/-v1.yaml`)).toEqual(['versao-fora-do-nome']);
   });
 
-  it.fails('A3 (C6 · N1): resultado "superado" nao deve aceitar dominio_avaliado nulo com dominio_pendencias', () => {
+  it('A3 (C6 · N1): resultado "superado" nao deve aceitar dominio_avaliado nulo com dominio_pendencias', () => {
     const c = cenarioReal((d) => { d.situacao = 'congelado'; });
     expect(c.validar((d) => {
       d.situacao = 'superado';
@@ -223,10 +226,12 @@
     })).toContain('dominio-pendente');
   });
 
-  it.fails('A4 (C6 · N2/N3): metricas derivadas com complemento ("brier-reducao-por-falha", "rmse-reducao-relativa") nao devem ser bloqueadas em valores negativos', () => {
+  it('A4 (C6 · N2/N3): metricas derivadas com complemento ("brier-reducao-por-falha", "rmse-reducao-relativa") nao devem ser bloqueadas em valores negativos', () => {
     expect(regras('resultado', (d) => {
       Object.assign(d, {
         metrica: 'brier-reducao-por-falha',
+        familia_da_metrica: 'brier',
+        transformacao: 'diferenca',
         tipo_de_metrica: 'calibracao',
         natureza_do_escore: 'probabilidade-em-avaliacao',
         numerador: null,
@@ -236,10 +241,12 @@
     })).toEqual([]);
   });
 
-  it.fails('A5 (C6 · N2/N3): metrica nao negativa cuja grandeza termina em palavra de conta ("rmse-razao") nao deve aceitar valor negativo', () => {
+  it('A5 (C6 · N2/N3): metrica nao negativa cuja grandeza termina em palavra de conta ("rmse-razao") nao deve aceitar valor negativo', () => {
     expect(regras('resultado', (d) => {
       Object.assign(d, {
         metrica: 'rmse-razao',
+        familia_da_metrica: 'rmse',
+        transformacao: 'razao',
         tipo_de_metrica: 'continua',
         natureza_do_escore: 'grandeza-fisica',
         numerador: null,
@@ -251,7 +258,7 @@
     })).toEqual(['metrica-fora-do-limite']);
   });
 
-  it.fails('A6 (C4 · N6): unidades compostas equivalentes ("g/cm3" e "kg/L") devem ser aceitas como mesma escala apesar de erro de ponto flutuante', () => {
+  it('A6 (C4 · N6): unidades compostas equivalentes ("g/cm3" e "kg/L") devem ser aceitas como mesma escala apesar de erro de ponto flutuante', () => {
     expect(regras('incerteza-de-entrada', (d) => {
       const e = d.entradas[3];
       e.grandeza = 'massa especifica de teste';
@@ -260,7 +267,7 @@
     })).toEqual([]);
   });
 
-  it.fails('A7 (C4 · N6): entrada sem GRZ (ex.: temperatura de bulbo umido) deve aceitar unidade K com unidade_da_leitura °C', () => {
+  it('A7 (C4 · N6): entrada sem GRZ (ex.: temperatura de bulbo umido) deve aceitar unidade K com unidade_da_leitura °C', () => {
     expect(regras('incerteza-de-entrada', (d) => {
       const e = d.entradas[3];
       e.grandeza = 'temperatura de bulbo umido';
```
