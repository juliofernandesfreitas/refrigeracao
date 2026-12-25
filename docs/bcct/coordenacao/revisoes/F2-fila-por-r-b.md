# Revisão e entregas da fila acumulada F2-RB-2 · Frente R-B

| Campo | Valor |
|---|---|
| Frente | R-B |
| Ferramenta | Antigravity |
| Modelo | não exposto pelo ambiente |
| Data | 2026-12-25 |
| Commit de base | `949817d2e9e3a12330119be3b44e29cba08ba1ac` (`bcct/r-integracao`) |
| Tarefa | [`docs/bcct/coordenacao/tarefas/F2-rb-2-fila-acumulada.md`](../tarefas/F2-rb-2-fila-acumulada.md) |

## Declaração de independência (itens 6 e 7)

Os itens 6 e 7 foram produzidos e registrados nos commits da frente R-B **sem leitura nem busca de texto** em nenhum dos arquivos vedados pela tarefa `F2-rb-2-fila-acumulada.md`:

- `src/` inteiro: **não consultado**;
- `tests/` fora de `tests/bcct/`: **não consultado** (apenas execução de `npm test`);
- `BCCT-01`, `BCCT-02`, `BCCT-04` e `BCCT-08`: **não consultados**;
- `docs/teoria/`: **não consultado**;
- `bcct/causais/` e `bcct/regras/`: **não consultados**;
- PQ-03 do `BCCT-07`: lidos apenas **Perguntas**, **Fontes a obter** e **Entrega** (via filtro automático que excluiu Contexto e Hipótese).

A mesma restrição foi mantida até o encerramento completo desta revisão: nenhum dos arquivos vedados acima foi aberto em toda a execução da tarefa `F2-RB-2`.

## Resumo dos 10 itens da fila

| Item | Assunto | Situação | Entregáveis / evidência principal |
|---:|---|---|---|
| 1 | Conferência da correção da parte 2 da F2-RB-1 (Wilson 1927 e Martinsons et al. 2013, commit `42b229c`) | **resolvido** | Ambos os PDFs reabertos nas páginas citadas; todas as correções da sessão integradora confirmadas (§ Item 1 abaixo). |
| 2 | Conferência de `GRZ-0016` a `GRZ-0024` (RSV-0080, commit `9f35645`, PR #162) | **resolvido** | Todas as 9 fichas e fontes primárias reabertas e conferidas, incluindo separação `GRZ-0023` × `GRZ-0024` (§ Item 2 abaixo). |
| 3 | Auditoria de `incerteza.ts` e `aleatorio.ts` (commit `487dcdc`, PR #162) | **resolvido** | Exemplos independentes (`JCGM 100` H.2 e `JCGM 101` §9.3) passam; 4 achados (`I3-1`–`I3-4`) em `tests/bcct/adversariais-r/incerteza.test.ts` (commit `be5f43b`). |
| 4 | Auditoria do gerador sintético `banco.ts` (commit `4d64fb5`, PR #164) | **resolvido** | Conferências positivas e 3 achados (`I4-1`–`I4-3`) em `tests/bcct/adversariais-r/banco.test.ts` (commit `4efe159`). |
| 5 | Atualização de `bcct/fontes/JCGM-101.yaml` de `alvo` para `direto` | **resolvido** | Ficha atualizada (v2) com PDF oficial do BIPM, SHA-256 confirmado e páginas conferidas (commit `65d8bee`). |
| 6 | Tabela de sentidos das falhas PQ-03 (contrato C3, `proposto`) | **resolvido** | `tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml` (211 linhas, 0 erros) + 3 novas fontes primárias (`NIST-SP-1087-2008`, `DU-DOMANSKI-PAYNE-2016`, `HU-YUILL-2021`) (commit `616f01b`). |
| 7 | Valores da máquina sem falha nas mesmas condições (formato C8 proposto) | **resolvido** | YAML completo em formato C8 entregue nesta revisão (validado com 0 erros além de `contrato-nao-aceito`) + `bcct/fontes/NIST-SP-811-2008.yaml` (commit `a29f496`). |
| 8 | Fonte com método para sortear juntos erros correlacionados não normais (RSV-0091) | **resolvido** | 3 fontes primárias abertas e registradas (`LAFARGE-POSSOLO-2020`, `CARIO-NELSON-1997`, `GHOSH-HENDERSON-2003`) + comparação com `JCGM-100-2008` §5.2.4/§F.1.2.3 (commit `fb90b7b`). |
| 9 | Auditoria de `metricas.ts` (commit `087fbfd`, PR #164) | **resolvido** | Contas conferidas à mão; 1 achado (`I9-1`) em `tests/bcct/adversariais-r/metricas.test.ts` (commit `cfc644e`); análise das escolhas de projeto (§ Item 9). |
| 10 | Auditoria do contrato C8 proposto (RSV-0092/0093, commit `a7c7701`, PR #171) | **resolvido** | 6 achados (`C8-1`–`C8-6`) em `tests/bcct/adversariais-r/c8-maquina-sem-falha.test.ts` (commit `61e463b`); parecer: **aceitar com ajustes na v0.4** e levar `ponto_de_operacao` para a C3 (§ Item 10). |

---

## Item 6 · Tabela de sentidos das falhas (PQ-03, contrato C3)

**Situação:** resolvido (em `proposto`, sem congelar; cobertura quantitativa inicial de uma unidade VET com todas as 7 falhas do NISTIR 7350 + contraste qualitativo FXO + lacunas explícitas em `sem-evidencia`).

- **Arquivo entregue:** [`tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml`](../../../../tools/bcct/oraculos/tabela-de-sentidos-pq03-v1.yaml) (211 linhas, `situacao: proposto`, `ficticio: false`, 0 erros em `validarArquivo`).
- **Fontes primárias abertas diretamente e registradas em `bcct/fontes/`:**
  - `NIST-IR-7350-2006` (já registrada; PDF reaberto e SHA-256 `3449ad5d…41a0` reconferido);
  - `NIST-SP-1087-2008` (nova; SHA-256 `7b44a409…1404`, Tabela 5.1 p. 40, Tabela 5.2 p. 41/69, Tabela 5.8 p. 58);
  - `DU-DOMANSKI-PAYNE-2016` (nova; SHA-256 `061d080e…b297`, §§4.1–4.2 pp. 11–15, Tabelas 1–4 pp. 23–25);
  - `HU-YUILL-2021` (nova; SHA-256 `8c879ea7…3679`, §§2–3 pp. 5–19, Tabelas 1–5).
- **Cobertura e critérios:**
  - **VET (quantitativo, Condição #05 do NISTIR 7350):** 7 falhas únicas (`subcarga-de-refrigerante` 20 % e 30 %, `sobrecarga-de-refrigerante` 20 % e 30 %, `baixa-vazao-ar-condensador` 35 % e 50 %, `baixa-vazao-ar-evaporador` 20,7 % e 30,8 %, `restricao-na-linha-de-liquido` 20,2 % e 31,9 %, `vazamento-interno-do-compressor` 27,2 %, `gases-nao-condensaveis` 20,0 %) × 16 indicadores medidos ou calculados de medidas (`GRZ-0001`, `0002`, `0013`, `0017`–`0021`), com magnitude absoluta em SI (`valor = com falha − sem falha` na Condição #05) e tolerâncias de `sem-mudanca` justificadas por fonte (`NIST-SP-1087-2008` Tab. 5.8(a) p. 58 para os 7 indicadores térmicos; `NIST-IR-7350-2006` Tab. 3.1 p. 11 para DTD/CTOA, capacidade, vazão mássica e COP).
  - **Corrente elétrica (`corrente-do-compressor`, `GRZ-0014`):** marcada como `sem-evidencia` nas 7 falhas, pois o NISTIR 7350 mede potência elétrica ativa (W), não corrente (A).
  - **Orifício fixo (`orificio-fixo`, qualitativo):** 11 linhas de `superaquecimento-no-evaporador` e `subresfriamento` de `DU-DOMANSKI-PAYNE-2016` e `HU-YUILL-2021` contrastando com a VET (por exemplo, $T_{sh} \downarrow$ na sobrecarga, baixa vazão no evaporador, condensador e vazamento de compressor em FXO, contra comportamento neutro na VET).
  - **Tubo capilar (`capilar`):** linha explícita `sem-evidencia` declarando ausência de fonte primária tabular aberta nesta rodada (sem extrapolação).
  - **Evidência contrária documentada:** zona A vs. zona B da VET (`NIST-SP-1087-2008` Tab. 5.2 p. 41); obstrução pela base vs. aleatória no condensador invertendo $\Delta T_{CA}$ (`NIST-SP-1087-2008` pp. 40–41); $T_{sc}$ neutro sob obstrução do condensador no Sistema II (VET) e Sistemas IV/V (FXO) (`DU-DOMANSKI-PAYNE-2016` pp. 12, 14–15); mitigação por reservatório de líquido em sobrecarga e não condensáveis (`NIST-IR-7350-2006` p. 51).
  - **Compatibilidade com o item 7 (RSV-0093):** os campos de `condicoes` (exceto `severidade` e `falhas_simultaneas`) e `extras` (temperaturas, umidade e vazões da Condição #05) são idênticos ao documento C8 abaixo.

---

## Item 7 · Valores da máquina sem falha (formato C8 proposto)

**Situação:** resolvido (entregue nesta revisão no formato do contrato C8 proposto, enquanto C8 permanece em `EM_PROPOSTA`; fonte de fatores de conversão `NIST-SP-811-2008` aberta diretamente e registrada em `bcct/fontes/NIST-SP-811-2008.yaml`).

- **Validação em `validarContrato`:** o documento YAML abaixo foi submetido diretamente a `validarContrato(raiz, doc, 'tools/bcct/oraculos/maquina-sem-falha-nistir7350-cond05-v1.yaml')` e retornou **unicamente** `[{"regra": "contrato-nao-aceito", "local": "/contrato"}]`, confirmando conformidade integral com o esquema, as unidades, as fontes e o recálculo automático de todas as 22 conversões (6 de ponto de operação + 16 indicadores).
- **Indicador ausente propositalmente:** `corrente-do-compressor` não consta em `indicadores`, pois o NISTIR 7350 não mede corrente elétrica (A); o gerador deve deixá-lo nulo sem completar com valor típico.

```yaml
# C8 · Máquina sem falha — NISTIR 7350 Condição #05 (proposta, item 7)
contrato: C8
versao_do_contrato: "0.3"
id: maquina-sem-falha-nistir7350-cond05
versao: 1
ficticio: false
situacao: proposto
data: 2026-12-25
autor:
  frente: R-B
  tipo: ia
  ferramenta: Antigravity
  modelo: não exposto pelo ambiente
condicoes:
  expansao: valvula-termostatica
  reservatorio_de_liquido: sem
  acumulador_de_succao: nao-informado
  modulacao_do_compressor: velocidade-fixa
  fluido: R-410A
  natureza_do_fluido: zeotropico
  convencao_de_saturacao: nao-informada
  meio_de_rejeicao: ar
  modo_de_operacao: resfriamento
  equipamento: Bomba de calor split residencial R-410A, 8,8 kW (2,5 ton), SEER 13, compressor scroll, VET, sem
    reservatório de líquido indicado (NISTIR 7350, §3.1, p. 8 e Fig. 3.8, p. 13)
  regime: permanente
  extras:
    condicao_ensaio:
      valor: "Condição #05 (NISTIR 7350, Tab. 3.3, p. 19; Tab. D.1, p. 94)"
      definicao: Identificação da condição psicrométrica de laboratório no programa de ensaios do NISTIR 7350.
    temperatura_ar_externo:
      valor: 27.8 °C nominal (82.0 °F; 81.76 °F medido no ensaio sem falha)
      definicao: Temperatura de bulbo seco do ar na entrada da unidade externa (condensador).
    temperatura_ar_interno:
      valor: 26.7 °C nominal (80.0 °F; 80.00 °F medido no ensaio sem falha)
      definicao: Temperatura de bulbo seco do ar na entrada da unidade interna (evaporador).
    umidade_relativa_interna:
      valor: 50 % nominal (0.512 medido no ensaio sem falha; ponto de orvalho 60.38 °F)
      definicao: Umidade relativa do ar na entrada do evaporador (serpentina úmida).
    vazao_ar_evaporador:
      valor: 1000 SCFM nominal (~28.3 m³/min; 1011.9 SCFM medido sem falha), ventilador interno de velocidade fixa
      definicao: Vazão volumétrica de ar no evaporador e modo de controle do ventilador interno.
    controle_vazao_ar_condensador:
      valor: ventilador externo de velocidade fixa, sem modulação de rotação
      definicao: Modo de controle da vazão de ar no condensador (obstrução imposta por bloqueio da área frontal).
sem_falha:
  descricao: "Unidade nova instalada em câmaras psicrométricas do NIST conforme ASHRAE 37 e ARI 210/240, carregada com
    4,65 kg de R-410A segundo o critério ótimo do fabricante, válvula de bypass fechada, serpentinas limpas e vazão
    nominal de ar; todos os ensaios sem falha repetidos duas vezes para verificar repetibilidade e precedendo cada série
    de ensaios com falha (desequilíbrio energético no evaporador de 4,30 % na Condição #05, dentro da concordância de 5
    % entre lados ar e refrigerante)."
  fontes:
    - ref: NIST-IR-7350-2006
      local: §3.1–§3.2, pp. 8 e 11; §3.3.1, p. 14; §3.3.5–§3.4, pp. 18–19; Tabela D.1, p. 94
ponto_de_operacao:
  - id: temperatura-do-ar-externo-entrada
    definicao: Temperatura de bulbo seco do ar na entrada da unidade externa (Outdoor Dry-Bulb Temperature).
    grz: GRZ-0002
    valor: "300.7944"
    unidade: K
    na_fonte:
      valor: "81.76"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "255.37222222222223"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 66 (T/K = (t/°F + 459.67)/1.8)
    obtencao: medido
    incerteza_declarada: ±0.4 °C (±0.8 °F) ao nível de confiança de 95 % (Dry-Bulb Temperature, Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
  - id: temperatura-do-ar-interno-entrada
    definicao: Temperatura de bulbo seco do ar na entrada da unidade interna (Indoor Dry-Bulb Temperature).
    grz: GRZ-0002
    valor: "299.8167"
    unidade: K
    na_fonte:
      valor: "80.00"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "255.37222222222223"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 66 (T/K = (t/°F + 459.67)/1.8)
    obtencao: medido
    incerteza_declarada: ±0.4 °C (±0.8 °F) ao nível de confiança de 95 % (Dry-Bulb Temperature, Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
  - id: temperatura-de-ponto-de-orvalho-interno
    definicao: Temperatura de ponto de orvalho do ar na entrada da unidade interna (Indoor Dew-Point Temperature).
    grz: GRZ-0002
    valor: "288.9167"
    unidade: K
    na_fonte:
      valor: "60.38"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "255.37222222222223"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 66 (T/K = (t/°F + 459.67)/1.8)
    obtencao: medido
    incerteza_declarada: ±0.4 °C (±0.8 °F) ao nível de confiança de 95 % (Dewpoint Temperature, Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
  - id: umidade-relativa-interna-entrada
    definicao: Umidade relativa do ar na entrada do evaporador (Inlet Relative Humidity).
    grz: GRZ-0022
    valor: "0.512"
    unidade: "1"
    na_fonte:
      valor: "0.512"
      unidade: "1"
    obtencao: calculado-de-medidas
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94"
  - id: pressao-barometrica
    definicao: Pressão atmosférica barométrica na câmara psicrométrica durante o ensaio (Barometric Pressure).
    grz: GRZ-0001
    valor: "103013.95"
    unidade: Pa
    na_fonte:
      valor: "30.42"
      unidade: inHg
      conversao:
        fator: "3386.389"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 66 (1 inHg convencional = 3.386 389 E+03 Pa)
    obtencao: medido
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94"
  - id: vazao-volumetrica-ar-evaporador
    definicao: Vazão volumétrica de ar padrão através da unidade interna (Air Flow Rate em SCFM).
    grz: null
    grz_justificativa: Vazão volumétrica ainda não tem GRZ no registro (contratos.md, seção Pendências de GRZ).
    valor: "0.477564"
    unidade: m^3/s
    na_fonte:
      valor: "1011.9"
      unidade: ft^3/min
      conversao:
        fator: "0.0004719474"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 69 (1 ft³/min = 4.719 474 E-04 m³/s)
    obtencao: calculado-de-medidas
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; §3.2 (câmara de bocais ASHRAE 51), pp. 11–12"
    nota: SCFM refere-se a pé cúbico padrão por minuto; a conversão por ft³/min corresponde à vazão volumétrica referida às
      condições-padrão adotadas no NISTIR 7350.
indicadores:
  - id: temperatura-de-evaporacao
    definicao: Temperatura de saturação do refrigerante na saída do evaporador (Exit Sat. Temperature, TER).
    grz: GRZ-0002
    valor: "283.5444"
    unidade: K
    na_fonte:
      valor: "50.71"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "255.37222222222223"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 66 (T/K = (t/°F + 459.67)/1.8)
    obtencao: calculado-de-medidas
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94"
  - id: temperatura-de-condensacao
    definicao: Temperatura de saturação do refrigerante na entrada do condensador (Inlet Sat. Temperature, TCR).
    grz: GRZ-0002
    valor: "312.5778"
    unidade: K
    na_fonte:
      valor: "102.97"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "255.37222222222223"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 66 (T/K = (t/°F + 459.67)/1.8)
    obtencao: calculado-de-medidas
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94"
  - id: superaquecimento-no-evaporador
    definicao: Superaquecimento do refrigerante na saída do evaporador (Exit Superheat, ΔTsh).
    grz: GRZ-0013
    valor: "8.3111"
    unidade: K
    na_fonte:
      valor: "14.96"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 67 (1 °F de intervalo = 5.555 556 E-01 K)
    obtencao: calculado-de-medidas
    incerteza_declarada: ±0.3 °C (±0.5 °F) para diferença de temperatura ao nível de confiança de 95 % (Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
  - id: subresfriamento
    definicao: Subresfriamento do refrigerante na saída do condensador (Exit Subcooling, ΔTsc).
    grz: GRZ-0013
    valor: "4.7500"
    unidade: K
    na_fonte:
      valor: "8.55"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 67 (1 °F de intervalo = 5.555 556 E-01 K)
    obtencao: calculado-de-medidas
    incerteza_declarada: ±0.3 °C (±0.5 °F) para diferença de temperatura ao nível de confiança de 95 % (Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
  - id: diferenca-ar-evaporacao
    definicao: Diferença entre a temperatura de bulbo seco do ar na entrada do evaporador e a temperatura de saturação na
      saída do evaporador (DTD = Tid,db − TER).
    grz: GRZ-0013
    valor: "16.2722"
    unidade: K
    na_fonte:
      valor: "29.29"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 67 (1 °F de intervalo = 5.555 556 E-01 K)
    obtencao: calculado-de-medidas
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94 (80.00 °F − 50.71 °F = 29.29 °F)"
    nota: Calculado diretamente pela diferença entre Inlet Dry-Bulb Temperature (80.00 °F) e Evaporator Exit Sat.
      Temperature (50.71 °F) na p. 94.
  - id: diferenca-condensacao-ar
    definicao: Diferença entre a temperatura de saturação na entrada do condensador e a temperatura de bulbo seco do ar na
      entrada do condensador (CTOA = TCR − Tod,db).
    grz: GRZ-0013
    valor: "11.7833"
    unidade: K
    na_fonte:
      valor: "21.21"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 67 (1 °F de intervalo = 5.555 556 E-01 K)
    obtencao: calculado-de-medidas
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94 (102.97 °F − 81.76 °F = 21.21 °F)"
    nota: Calculado diretamente pela diferença entre Condenser Inlet Sat. Temperature (102.97 °F) e Outdoor Inlet
      Temperature (81.76 °F) na p. 94.
  - id: queda-de-temperatura-do-ar-no-evaporador
    definicao: Queda de temperatura de bulbo seco do ar através da serpentina do evaporador (Evaporator Coil Temp Drop, ΔTEA).
    grz: GRZ-0013
    valor: "11.4167"
    unidade: K
    na_fonte:
      valor: "20.55"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 67 (1 °F de intervalo = 5.555 556 E-01 K)
    obtencao: medido
    incerteza_declarada: ±0.3 °C (±0.5 °F) ao nível de confiança de 95 % (Temperature Difference, Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
  - id: aumento-de-temperatura-do-ar-no-condensador
    definicao: Elevação de temperatura de bulbo seco do ar através da unidade condensadora (Condensing Unit Temp Gain, ΔTCA).
    grz: GRZ-0013
    valor: "9.5611"
    unidade: K
    na_fonte:
      valor: "17.21"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 67 (1 °F de intervalo = 5.555 556 E-01 K)
    obtencao: medido
    incerteza_declarada: ±0.3 °C (±0.5 °F) ao nível de confiança de 95 % (Temperature Difference, Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
  - id: temperatura-de-descarga
    definicao: Temperatura do refrigerante na descarga do compressor (Discharge Temperature).
    grz: GRZ-0002
    valor: "339.2167"
    unidade: K
    na_fonte:
      valor: "150.92"
      unidade: °F
      conversao:
        fator: "0.5555555555555556"
        deslocamento: "255.37222222222223"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 66 (T/K = (t/°F + 459.67)/1.8)
    obtencao: medido
    incerteza_declarada: ±0.3 °C (±0.5 °F) ao nível de confiança de 95 % (Individual Temperature, Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
  - id: pressao-de-succao
    definicao: Pressão absoluta do refrigerante na sucção do compressor (Suction Pressure).
    grz: GRZ-0001
    valor: "1077788.4"
    unidade: Pa
    na_fonte:
      valor: "156.32"
      unidade: psia
      conversao:
        fator: "6894.757"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 66 (1 psi = 6.894 757 E+03 Pa)
    obtencao: medido
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94"
  - id: pressao-de-descarga
    definicao: Pressão absoluta do refrigerante na descarga do compressor (Discharge Pressure).
    grz: GRZ-0001
    valor: "2385034.3"
    unidade: Pa
    na_fonte:
      valor: "345.92"
      unidade: psia
      conversao:
        fator: "6894.757"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 66 (1 psi = 6.894 757 E+03 Pa)
    obtencao: medido
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94"
  - id: queda-de-pressao-na-linha-de-liquido
    definicao: Diferença de pressão ao longo da linha de líquido entre a saída da unidade externa e a entrada da VET
      (Liq-line Pressure Drop).
    grz: GRZ-0017
    valor: "97491.9"
    unidade: Pa
    na_fonte:
      valor: "14.14"
      unidade: psid
      conversao:
        fator: "6894.757"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 66 (1 psi = 6.894 757 E+03 Pa)
    obtencao: calculado-de-medidas
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94"
  - id: potencia-do-compressor
    definicao: Potência elétrica ativa consumida pelo compressor (Comp Power Consumption, Wcomp).
    grz: GRZ-0018
    valor: "1757.7"
    unidade: W
    na_fonte:
      valor: "1757.7"
      unidade: W
    obtencao: medido
    incerteza_declarada: null
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94"
  - id: capacidade-frigorifica
    definicao: Capacidade frigorífica total medida pelo método de entalpia do ar (Overall Capacity).
    grz: GRZ-0019
    valor: "8925.246"
    unidade: W
    na_fonte:
      valor: "30454.2"
      unidade: Btu/h
      conversao:
        fator: "0.2930711"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 61 (1 Btu_IT/h = 2.930 711 E-01 W)
    obtencao: calculado-de-medidas
    incerteza_declarada: 4.0 % ao nível de confiança de 95 % (Total Cooling Capacity, Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
  - id: vazao-massica
    definicao: Vazão mássica de refrigerante medida por medidor Coriolis (Mass Flow Rate).
    grz: GRZ-0020
    valor: "0.0548822"
    unidade: kg/s
    na_fonte:
      valor: "435.58"
      unidade: lbm/h
      conversao:
        fator: "0.0001259979"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.8, p. 54 e Tabela B.9, p. 64 (1 lb/h = 1.259 979 E-04 kg/s)
    obtencao: medido
    incerteza_declarada: ±1.0 % ao nível de confiança de 95 % (Refrigerant Mass Flow Rate, Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
  - id: cop-de-resfriamento
    definicao: Coeficiente de desempenho líquido de resfriamento (NET Cooling EER convertido para adimensional).
    grz: GRZ-0021
    valor: "3.82458"
    unidade: "1"
    na_fonte:
      valor: "13.05"
      unidade: Btu/(h.W)
      conversao:
        fator: "0.2930711"
        deslocamento: "0"
        fonte:
          ref: NIST-SP-811-2008
          local: Apêndice B, Tabela B.9, p. 61 (1 Btu_IT/h = 2.930 711 E-01 W)
    obtencao: calculado-de-medidas
    incerteza_declarada: 5.5 % ao nível de confiança de 95 % (COP, Tabela 3.1, p. 11)
    fontes:
      - ref: NIST-IR-7350-2006
        local: "Tabela D.1, Condição #05 sem falha, p. 94; Tabela 3.1, p. 11"
    nota: "Fronteira líquida da unidade completa (capacidade líquida dividida pela potência elétrica total de 2334,6 W:
      compressor 1757,7 W + ventilador interno 417,19 W + ventilador externo 159,70 W)."
limitacoes:
  - "Valores medidos em uma única unidade split residencial R-410A com VET e compressor scroll de velocidade fixa (8,8
    kW / 2,5 ton) em câmaras psicrométricas na Condição #05; não representam referência universal para outros
    equipamentos."
  - Corrente elétrica do compressor (A) não foi medida no relatório e fica ausente (não preenchida com valor típico).
  - "Contrato C8 ainda em proposta (EM_PROPOSTA): entregue no relatório de revisão até aceite formal pelas frentes e
    pelo Júlio."
substitui: null
```

---

## Item 10 · Auditoria do contrato C8 proposto (RSV-0092 e RSV-0093, commit `a7c7701`, PR #171)

**Situação:** resolvido.

- **Arquivo de testes adversariais:** [`tests/bcct/adversariais-r/c8-maquina-sem-falha.test.ts`](../../../../tests/bcct/adversariais-r/c8-maquina-sem-falha.test.ts) (commit `61e463b`: 2 conferências positivas passando + 6 `it.fails` reproduzindo `C8-1` a `C8-6`).
- **O que funciona bem:** o bloqueio `contrato-nao-aceito` impede uso prematuro de C8 real; a verificação das fontes em `sem_falha`, `ponto_de_operacao`, `indicadores` e `na_fonte.conversao.fonte` recusa chaves inexistentes; a ligação C8 ↔ C3 em `banco.ts` confere coerência de `grz` e escala; o esquema separa claramente `ponto_de_operacao` e `indicadores` e exige justificativa quando `grz` é `null`.
- **Achados nos dois sentidos (inválido que passa / válido recusado):**
  1. **`C8-1` (inválido que passa):** `valor-impossivel` só verifica `GRZ-0002 > 0` (temperatura termodinâmica). Pressão absoluta negativa ou nula (`GRZ-0001 = -50000 Pa`) passa sem erro.
  2. **`C8-2` (inválido que passa):** umidade relativa fora de $[0, 1]$ (ex.: `GRZ-0022 = 1.5`, 150 %) passa sem erro (e vale igualmente checar limites físicos óbvios para grandezas não negativas quando aplicável, como `GRZ-0023 ≥ 0` e `GRZ-0024 ≥ 0`, tomando cuidado para não bloquear `GRZ-0016` manométrica negativa ou `GRZ-0013` / `GRZ-0017` com sinal).
  3. **`C8-3` (inválido que passa):** quando `grz: null` e `unidade` é uma unidade não-SI desconhecida por `unidades.ts` (ex.: `SCFM`, `psi`), `naUnidadeDoValor` (`contratos.ts`, linha 636) ignora `conversao-sem-fator` e aceita o valor sem conversão para SI.
  4. **`C8-4` (válido recusado):** a tolerância `0.1 * meioAlgarismo(valor_fonte) * passo` recusa arredondamentos legítimos mais finos que a resolução da fonte. Exemplo reproduzido: `80.0 °F` convertido e arredondado a `299.82 K` (erro de `0,00333 K`, 17× menor que a resolução de `0,1 °F = 0,0556 K`) é recusado porque o limite cai em `0,00278 K`. O mesmo ocorreu nos dados reais do item 7 (`30454.2 Btu/h` → `8925.25 W` foi recusado, exigindo `8925.246 W`). A tolerância deveria respeitar o maior entre o meio algarismo do valor impresso em SI (`meioAlgarismo(valor)`) e o erro de propagação do arredondamento da fonte (ou fixar explicitamente a convenção de casas extras em `contratos.md`).
  5. **`C8-5` (inválido que passa):** notação científica em `na_fonte.valor` como `1e3 °C` (`1273,15 K`) faz `meioAlgarismo('1e3') = 500`, aceitando `1320 K` (erro de `46,85 K`).
  6. **`C8-6` (inválido que passa):** inteiro exato com fator alto (`1000 bar` = `100000000 Pa`) tem `meioAlgarismo('1000') = 0,5`, que escalado por `1e5` tolera erro de até `5000 Pa` — assim `100004999 Pa` (erro de `4999 Pa`) passa sem aviso.
- **Parecer sobre o aceite do C8:** **aceitar com ajustes na versão 0.4** (ou aceitar a estrutura da C8 já na 0.3 para destravar o arquivo real do item 7 em `tools/bcct/oraculos/`, desde que `C8-1` a `C8-6` sejam abertos como ressalvas para correção junto com V1–V6 na v0.4). A arquitetura do contrato é sólida; os seis achados são regras de validação pontuais e fáceis de corrigir sem quebrar o formato do item 7.
- **Avaliação da RSV-0093 (levar `ponto_de_operacao` para a C3 na v0.4):** **fortemente recomendada.** Hoje a correspondência entre a tabela de sentidos (C3) e a máquina sem falha (C8) depende de igualdade textual literal de `condicoes.extras`, o que é frágil (como provado em `I4-3` no item 4, até uma diferença de redação em `extras.<k>.definicao` quebra o vínculo e descarta o grupo inteiro!). Levar `ponto_de_operacao` estruturado (por `id`, `grz`, `valor` em SI e `unidade`, podendo ser opcional em linhas estritamente qualitativas multifonte/sem magnitude e obrigatório quando `magnitude !== null`) permite casar C3 e C8 numericamente dentro de tolerância explícita de ponto de ensaio, eliminando acoplamento por prosa.

---

## Item 2 · Conferência de `GRZ-0016` a `GRZ-0024` (RSV-0080, commit `9f35645`, PR #162)

**Situação:** resolvido.

Todas as 9 fichas em `bcct/grandezas/` e todas as fontes primárias citadas nelas foram baixadas, abertas diretamente e conferidas página a página:

| GRZ | Grandeza | Unidade SI / dimensão | Fontes e páginas conferidas diretamente nos PDFs | Resultado |
|---|---|---|---|---|
| `GRZ-0016` | Pressão manométrica | `Pa` (`M L⁻¹ T⁻²`) | `BIPM-CCM-WGPV-2023` pp. 2–3 (setor E, manométrica negativa); `EURAMET-CG17-2022` §5.3.2.2 p. 7 ($p_{\text{abs}} = p_e + p_{\text{amb}}$); `OIML-R109-1993` §§2.1–2.3 p. 4 (conferido visualmente na imagem da p. 4); `BIPM-SI-2019` Tab. 4 p. 133 e Tab. 8 p. 140 | **Confirmada** |
| `GRZ-0017` | Diferença de pressão | `Pa` (`M L⁻¹ T⁻²`) | `BIPM-CCM-WGPV-2023` pp. 2–3 (setor F) e p. 9 (dependência com pressão de linha); `EURAMET-CG17-2022` §3 p. 2 e §5.3.2.3 p. 7; `BIPM-SI-2019` pp. 133 e 140 | **Confirmada** |
| `GRZ-0018` | Potência elétrica ativa | `W` (`M L² T⁻³`) | `MARTINSONS-ET-AL-2013` p. 291 e eq. (17) p. 295 ($P = \frac{1}{T}\int_T u(t)i(t)\,dt$); `OIML-D2-2007` p. 5 e §2.3.11 p. 7; `BIPM-SI-2019` Tab. 4 p. 133 | **Confirmada** |
| `GRZ-0019` | Capacidade frigorífica | `W` (`M L² T⁻³`) | `BROWN-DOMANSKI-2014` §2.1 p. 253 ($Q_{L,R}$); `NIST-NSRDS-49-2016` p. 6 e Apêndice D p. 34; `NIST-IR-7350-2006` Nomenclatura p. xi; `OIML-D2-2007` §2.3.11 p. 7; `BIPM-SI-2019` Tab. 4 p. 133 | **Confirmada** |
| `GRZ-0020` | Vazão mássica | `kg/s` (`M T⁻¹`) | `OIML-D2-2007` §2.3.13 p. 7; `NIST-IR-7350-2006` Nomenclatura p. xi e medidor Coriolis p. 11; `BIPM-SI-2019` Tab. 8 p. 140 | **Confirmada** |
| `GRZ-0021` | COP de resfriamento | `1` (adimensional) | `BROWN-DOMANSKI-2014` §2.1 p. 253 ($COP = Q_{L,R}/W_R$) e §2.2 p. 254 (fronteira); `NIST-NSRDS-49-2016` Apêndice D p. 34 ($COP_c$, $COP_{c,\text{sys}}$); `BIPM-SI-2019` §5.4.7 p. 146 | **Confirmada** (nota menor: a citação do `BIPM-SI-2019` §5.4.7 repete o exemplo genérico `g/kg`; para COP, a referência pertinente é a unidade `1` para razões de grandezas da mesma espécie) |
| `GRZ-0022` | Umidade relativa | `1` (adimensional) | `WMO-NO8-V1-2024` Anexo 4.A item (15) eq. (4.A.15) p. 194 e item (17) + nota de validade p. 195; `BIPM-SI-2019` §5.4.7 p. 146 | **Confirmada** |
| `GRZ-0023` | Umidade absoluta | `kg/m3` (`M L⁻³`) | `WMO-NO8-V1-2024` Anexo 4.A item (3) eq. (4.A.3) p. 193 ($d_v = m_v / V$, massa de vapor por volume de ar úmido) | **Confirmada** |
| `GRZ-0024` | Razão de mistura | `1` (adimensional, ex.: `g/kg`) | `WMO-NO8-V1-2024` Anexo 4.A item (1) eq. (4.A.1) p. 193 ($r = m_v / m_a$, massa de vapor por massa de ar seco) e item (2) p. 193 (umidade específica $q = m_v/(m_v+m_a)$, corretamente distinguida); `BIPM-SI-2019` §5.4.7 p. 146 | **Confirmada** (nota menor: opcionalmente citar `kg/kg` além de `g/kg` nas notas/unidades aceitas, caso usado em equações psicrométricas) |

**Separação `GRZ-0023` × `GRZ-0024`:** está correta tanto dimensionalmente (`M L⁻³` em `kg/m3` vs. adimensional `1` / `g/kg`) quanto conceitualmente (massa de vapor por volume de ar úmido na eq. 4.A.3 vs. massa de vapor por massa de ar seco na eq. 4.A.1, com distinção explícita frente à umidade específica $q$ na mesma p. 193 do WMO-No. 8). Nenhum erro bloqueante encontrado.

---

## Item 3 · Auditoria de propagação de incerteza e sorteio (`incerteza.ts` e `aleatorio.ts`, commit `487dcdc`, PR #162)

**Situação:** resolvido.

- **Arquivo de testes independentes e adversariais:** [`tests/bcct/adversariais-r/incerteza.test.ts`](../../../../tests/bcct/adversariais-r/incerteza.test.ts) (commit `be5f43b`: 5 conferências independentes passando + 4 `it.fails` reproduzindo `I3-1` a `I3-4`).
- **Exemplos publicados independentes (não usados nos testes da R-A):**
  1. **`JCGM 100:2008`, Anexo H.2** (Tabelas H.2, H.3 e H.5, pp. 86–89 — medição simultânea de resistência $R = (V/I)\cos\phi$, reatância $X = (V/I)\sin\phi$ e impedância $Z = V/I$ com matriz de correlação 3×3 $r(V,I)=-0,36$, $r(V,\phi)=0,86$, $r(I,\phi)=-0,65$): tanto `propagarGUM` quanto `propagarMonteCarlo` reproduzem $R = 127,732\,\Omega$ ($u_c = 0,071\,\Omega$ correlacionado vs. $0,195\,\Omega$ sem correlação), $X = 219,847\,\Omega$ ($u_c = 0,295\,\Omega$ vs. $0,201\,\Omega$) e $Z = 254,260\,\Omega$ ($u_c = 0,236\,\Omega$ vs. $0,199\,\Omega$).
  2. **`JCGM 101:2008`, §9.3** (Tabelas 5 e 6, pp. 39–41 — calibração de massa, modelo não linear $\delta m = (m_{R,c}+\delta m_{R,c})(1+(\rho_a-\rho_0)(1/\rho_W - 1/\rho_R)) - m_{\text{nom}}$ com entradas normais e retangulares): `propagarGUM` reproduz GUF1 ($y = 1,234\,\text{mg}$, $u_c = 0,075\,\text{mg}$, $I_{95} = [1,087;\,1,382]\,\text{mg}$) e `propagarMonteCarlo` (intervalo mais curto) reproduz MCM ($y = 1,234\,\text{mg}$, $u = 0,075\,\text{mg}$, $I_{95} = [1,088;\,1,381]\,\text{mg}$).
  3. **`aleatorio.ts`:** `sorteador` para `triangular` e `em-u` verificado contra média $0$, variância $1$ e suporte exato ($[-\sqrt{6}, \sqrt{6}]$ e $[-\sqrt{2}, \sqrt{2}]$).
  4. **Recusas válidas confirmadas:** `propagarMonteCarlo` recusa correlação em entradas não normais, matriz de correlação não definida positiva (`r = 0,99` em triângulo incompatível), `M` fora de faixa e distribuição `t-student` sem `gl > 2`; `doContrato` recusa `grz` divergente e converte corretamente unidades com deslocamento (`°C` → `K` sem deslocar `u`).
- **Achados adversariais (`I3-1` a `I3-4`):**
  1. **`I3-1` (viés de derivada numérica por passo $h = u$):** `propagarGUM` estima $\partial f/\partial x_i$ por diferença central com passo fixo $h = u(x_i)$. Em $f(x) = x^3$ com $x=1, u=1$, $(f(2)-f(0))/2 = 4,0$ em vez da derivada exata $3x^2 = 3,0$ (erro de 33 % no próprio GUM de primeira ordem!). Um passo proporcional à precisão numérica (como $\varepsilon^{1/3}\max(|x_i|, 1)$) elimina o viés para $f$ suave.
  2. **`I3-2` (quebra de domínio pelo passo $h = u$):** em $f(x) = \sqrt{x}$ suave em $x = 0,5$ com $u = 0,6$, o passo $h = u$ avalia $f(x - u) = f(-0,1) = \text{NaN}$ e faz `propagarGUM` lançar erro mesmo sendo $f$ analítica em $x = 0,5$.
  3. **`I3-3` (falso-zero e curvatura cegos a termos cruzados e misturas):** `falsoZero` só dispara quando a incerteza total `u === 0`. Em $f(x_1, x_2) = x_1^2 + 0,001\,x_2$ em $(0, 0)$ com $u_1 = u_2 = 1$, o GUM retorna $u_c = 0,001$ (subestimativa de ~1400× frente ao valor real $\sqrt{2}$!) com `avisos = []`. Além disso, a estimativa de `curvatura` é estritamente univariada ($f(x+e_i)-2f(x)+f(x-e_i)$), sendo cega a termos bilineares cruzados $x_1 x_2$: no próprio exemplo §9.3 do JCGM 101, onde o produto $(\rho_a-\rho_0)(1/\rho_W-1/\rho_R)$ domina a não linearidade, `curvatura` sai ~0 com `avisos = []` mesmo quando a não linearidade cruzada domina.
  4. **`I3-4` (exceção não tratada em `doContrato`/`daLeitura` para `grz: null`):** um contrato C4 válido com `grz: null` e unidade fora de `unidades.ts` (ex.: `rpm`) lança erro interno de `lerUnidade` sem mensagem estruturada de domínio/contrato.

---

## Item 4 · Auditoria do gerador do banco sintético (`banco.ts`, commit `4d64fb5`, PR #164)

**Situação:** resolvido.

- **Arquivo de testes adversariais:** [`tests/bcct/adversariais-r/banco.test.ts`](../../../../tests/bcct/adversariais-r/banco.test.ts) (commit `4efe159`: 2 conferências positivas passando + 3 `it.fails` reproduzindo `I4-1` a `I4-3`).
- **O que funciona bem:** reprodutibilidade exata com a mesma semente; rastreabilidade explícita de cada valor gerado até o `id` da linha na C3; exclusão declarada em `banco.fora` de falhas simultâneas (`falha-simultanea`); recusa explícita de ruído omisso e de divergência de `grz` ou escala entre C3 e C8.
- **Achados (`I4-1` a `I4-3` — número inventado/invertido ou descarte silencioso):**
  1. **`I4-1` (inversão de sentido em grandeza com zero arbitrário):** `magnitude` com `base: 'relativa-a-referencia'` calcula `ref * (1 + sinal * fração)` (ou `ref + sinal * ref * fração`). Em `GRZ-0016` (pressão manométrica, que assume valores negativos em vácuo), se a referência é `-20 kPa` e a tabela diz `aumenta` em `20 %`, `banco.ts` produz `-24 kPa` — **diminuindo** a pressão e invertendo o sentido da falha! O gerador precisa usar `|ref|` ou recusar `relativa-a-referencia` em escalas com zero arbitrário (`GRZ-0016`, `GRZ-0013`, `GRZ-0017`).
  2. **`I4-2` (descarte silencioso de linha de efeito + caso "com falha" idêntico ao sem-falha):** quando um grupo de falha tem uma linha de efeito real sem magnitude (ex.: `aumenta` com `magnitude: null`, descartada por `sem-magnitude`) e outra linha `sem-mudanca` (que legitimamente tem `magnitude: null`), `banco.ts` **não registra a linha descartada em `banco.fora`** e ainda emite um caso rotulado com a falha cujos indicadores estão todos iguais aos da máquina sem falha (apenas com ruído). Uma linha de efeito descartada precisa ficar visível e um caso de falha sem nenhum efeito numérico não deve ser emitido silenciosamente como caso válido daquela falha.
  3. **`I4-3` (descarte do grupo inteiro por prosa diferente em `extras.<k>.definicao`):** `chave(condicoes)` serializa tanto `valor` quanto `definicao` de cada chave de `extras`. Se C3 e C8 registram o mesmo `valor` de condição de ensaio mas diferem em uma palavra ou pontuação em `definicao`, `banco.ts` descarta o grupo inteiro como `sem-referencia`. Isso reforça diretamente a recomendação do item 10 (RSV-0093) de migrar `ponto_de_operacao` para campo estruturado na C3.
- **Observações adicionais (não bloqueantes, mas importantes para a Fase 3):**
  - `gerarBanco` não valida o objeto `ruido` contra o contrato C4 nem propaga eventual `ficticio: true` do ruído para o banco gerado (exige atenção do integrador/chamador para nunca misturar ruído fictício com C3/C8 reais).
  - O modelo de ruído só aceita `u` constante em SI por indicador, sem suporte direto a incerteza relativa à leitura (como `±1 %` na vazão mássica ou `±4 %` na capacidade frigorífica da Tabela 3.1 do NISTIR 7350) nem a ruído correlacionado entre sensores (RSV-0091).

---

## Item 9 · Auditoria das métricas (`metricas.ts`, commit `087fbfd`, PR #164)

**Situação:** resolvido.

- **Arquivo de conferência manual e ataque adversarial:** [`tests/bcct/adversariais-r/metricas.test.ts`](../../../../tests/bcct/adversariais-r/metricas.test.ts) (commit `cfc644e`: 3 testes de conferência à mão passando + 1 `it.fails` reproduzindo `I9-1`).
- **Conferência manual das contas:** refeitas à mão sobre um banco independente de 6 casos (4 de falhas conhecidas `F1`/`F2`, 1 de falha desconhecida `F_DESC` e 1 sem falha `SEM_FALHA`), cobrindo:
  - empate exato na fronteira top-$k$ contando contra (`decididos_por_empate` listando exatamente o caso empatado);
  - caso sem hipótese devolvida contando como erro no denominador (e não como exclusão);
  - falha desconhecida removida do denominador de acerto com contagem e lista explícitas em `excluidos`;
  - intervalo de Wilson 95 % (`wilson95`, com $z = 1,959963984540054$): recalculado de forma independente pela fórmula exata de Wilson (1927, p. 209), concordando com `metricas.ts` a menos de $10^{-12}$ tanto no acerto quanto no alarme falso;
  - desativação automática de Wilson quando há repetições da mesma tupla `(falha, severidade, maquina)`.
- **Achado adversarial (`I9-1`):** `acertoEntreOsPrimeiros` checa `k < conhecidas.length` sem desduplicar `conhecidas`. Passando `conhecidas = ['F1', 'F1']` com `k = 1`, o sistema aceita `k = 1` sobre um vocabulário efetivo de apenas 1 falha (onde qualquer resposta contendo `F1` acerta trivialmente 100 %). Basta checar `k < new Set(conhecidas).size` (ou recusar duplicatas em `conhecidas`).
- **Discussão das escolhas de projeto:**
  1. **Empate conta contra (+ lista `decididos_por_empate`):** **boa escolha**, anti-inflação. Impede que um avaliado que devolve escores empatados ganhe acerto artificial pela ordem do vetor. Expor `decididos_por_empate` dá diagnóstico claro sem esconder o custo do empate.
  2. **Falha desconhecida sai da conta, com quantidade à vista (`excluidos`):** **boa escolha, com ressalva de apresentação na Fase 3.** Separar "falha fora do vocabulário do avaliado" de "erro de classificação dentro do vocabulário" é justo e evita misturar escopo com acurácia. Contudo, um avaliado com vocabulário minúsculo (ex.: que só conhece 2 falhas) pode exibir acerto alto excluindo 5 de 7 falhas. Por isso, na apresentação dos resultados da Fase 3, o **acerto no subconjunto conhecido** deve aparecer sempre ao lado da **cobertura de falhas** (`avaliados / total_com_falha`) ou de um acerto global em que falhas não conhecidas contam no denominador.
  3. **Limitação de ranqueamento puro (`indice` negativo):** conforme documentado no teste 3 de `metricas.test.ts`, se o avaliado devolve a falha correta com índice heurístico negativo (ex.: `-1,0`, evidência contra a falha) como única hipótese ou maior entre negativas, `acertoEntreOsPrimeiros` conta como acerto top-1 porque só olha a ordenação. Na Fase 3, convém registrar se o avaliado realmente *sinalizou* a falha (acima do corte operacional ou com sinal positivo) além do ranqueamento puro.
  4. **Premissa de independência do intervalo de Wilson:** o guarda que bloqueia Wilson sob repetições de `(falha, severidade, maquina)` é correto e coerente com Wilson (1927, p. 212 — razão de Lexis $L = 1$). Ainda assim, mesmo com 1 caso por `(falha, severidade)` na **mesma máquina física de referência** (como a unidade única do NISTIR 7350), os erros do modelo não são estritamente i.i.d. entre severidades vizinhas (ex.: UC 20 % e UC 30 % na mesma máquina); o contrato C6 deve manter explícito que o intervalo de Wilson sobre banco sintético mede incerteza amostral condicional àquela máquina e tabela, não generalização a campo.

---

## Item 1 · Conferência da correção da parte 2 da F2-RB-1 (commit `42b229c`)

**Situação:** resolvido.

Ambos os artigos originais foram reabertos diretamente nas páginas citadas (`wilson_1927.pdf` renderizado em imagem nas pp. 209–212; `martinsons_2013.pdf` lido na p. 295) e comparados linha a linha com o commit `42b229c` (`docs/bcct/coordenacao/revisoes/F2-fontes-rsv0080-rsv0081-por-r-b.md` §2.3, §3 e §4, `bcct/fontes/WILSON-1927.yaml` e `bcct/fontes/MARTINSONS-ET-AL-2013.yaml`):

1. **Wilson (1927), *Probable Inference, the Law of Succession, and Statistical Inference*, JASA 22(158), pp. 209–212:**
   - **p. 209 (confirmado visualmente):** a equação quadrática $(p - p_0)^2 = t\,p(1 - p)$ com $t = \lambda^2/n$ produz exatamente $p = \dfrac{p_0 + t/2}{1 + t} \pm \dfrac{\sqrt{p_0 q_0 t + t^2/4}}{1 + t}$, idêntica à implementação de `wilson95` em `tools/bcct/bancada/metricas.ts` (com $\lambda = z_{0,975} \approx 1,959964$).
   - **p. 210 (confirmado visualmente):** o impresso original de fato publica $R = \dfrac{\sqrt{p_0 q_0/n + \lambda^2/(4n^2)}}{1 + \lambda^2/n}$ **sem o fator $\lambda$ multiplicando a raiz** (erro tipográfico do artigo original, ao passo que a p. 209 e a p. 211 com $S, F$ mantêm $\lambda$ corretamente). A correção feita pela sessão integradora em `42b229c` está **100 % exata**.
   - **p. 211 (confirmado visualmente):** traz a forma equivalente em sucessos $S$ e falhas $F$ ($n = S + F$) e também contém o erro de impressão secundário no termo $\lambda^2/(n+\lambda^2)n$ da linha de $p$.
   - **p. 212 (confirmado visualmente):** discute heterogeneidade via razão de Lexis $L > 1$ (exemplificando $L \approx 5 \Rightarrow \lambda = 10$ em vez de $2$) e de fato **não** trata de casos agrupados ou repetidos de uma mesma máquina.
   - **DOI:** confirmado ausente no PDF JSTOR (`a confirmar` em `WILSON-1927.yaml` está correto).
2. **Martinsons et al. (2013), *Influence of Current and Voltage Harmonic Distortion on the Power Measurement of LED Lamps and Luminaires*, CIE x038:2013, OP41, pp. 290–299:**
   - **p. 295 (confirmado diretamente no texto extraído):** eq. (17) define potência ativa $P = \frac{1}{T}\int_T u(t)i(t)\,dt$; eq. (20) define os valores eficazes sem componente CC ($u_{\text{rms}}$ e $i_{\text{rms}}$ subtraindo $u_{\text{DC}}$ e $i_{\text{DC}}$); eq. (21) define potência aparente $S = i_{\text{rms}}\,u_{\text{rms}}$; eq. (22) define o fator de potência $PF = P/S$. A correção em `MARTINSONS-ET-AL-2013.yaml` e na revisão da F2-RB-1 está **100 % exata**.

---

## Item 5 · Atualização de `bcct/fontes/JCGM-101.yaml`

**Situação:** resolvido (commit `65d8bee`).

- **Ações realizadas:**
  - PDF oficial baixado diretamente de `https://www.bipm.org/documents/20126/2071204/JCGM_101_2008_E.pdf` (90 páginas no PDF; 82 páginas numeradas).
  - SHA-256 recalculado e confirmado idêntico ao reportado pela R-A em `r-a.md`: `6d8548af875df112dfc5cf14eb974f5544341f4a31cbbdfc19fc5ed155d8fa20`.
  - Todas as seções e tabelas citadas pela R-A conferidas diretamente no PDF: `6.4.5.4` e `6.4.6.4` (p. 23), `6.4.8.4` (p. 24), `7.2.2` (p. 28), `7.6` (**pp. 29–30**: eq. 16 na p. 29 e eq. 17 na p. 30; `r-a.md` resumia como p. 30) e `7.7.2` (p. 30), Tabelas 2 a 4 (pp. 36–38), Tabelas 8 e 9 (pp. 45 e 48), e Anexo C (Tabelas C.2, C.3 e C.5, pp. 61–63). Acrescentada também a conferência de **§9.3 (Tabelas 5 e 6, pp. 39–41)**, usada nos testes independentes da R-B (item 3).
  - `bcct/fontes/JCGM-101.yaml` atualizada para `versao: 2`, `acesso: direto`, `nivel_F: F4`, licença fiel à p. 2 do PDF e avaliação completa nos 7 critérios do BCCT-06 §4.4. Validada em `tests/bcct/registro.test.ts` (10/10).

---

## Item 8 · Fontes e método para erros correlacionados não normais (RSV-0091)

**Situação:** resolvido (commit `fb90b7b`).

Para o caso típico da RSV-0091 — dois sensores do mesmo instrumento ou calibrados no mesmo padrão, cada um com limite de erro declarado (distribuição retangular) — há **dois caminhos complementares**, ambos apoiados em fontes primárias abertas diretamente e registradas em `bcct/fontes/`:

### Caminho A (preferencial quando a origem física da correlação é conhecida): componente comum explícita
- **Fonte já registrada e reaberta:** `JCGM-100-2008`, §5.2.4 (p. 22) e Anexo F, §F.1.2.3 (pp. 62–63).
- **Método:** modelar as leituras $X_1, X_2$ em função de grandezas independentes $Q_1, \dots, Q_L$: por exemplo, $X_1 = x_1 + \delta_0 + \delta_1$ e $X_2 = x_2 + \delta_0 + \delta_2$, em que $\delta_0$ é o erro sistemático comum do instrumento (retangular) e $\delta_1, \delta_2$ são os erros individuais independentes (resolução/repetibilidade).
- **Vantagem e limite:** não introduz suposição arbitrária de cópula e já roda no Monte Carlo independente atual do `incerteza.ts`. Porém exige conhecer a decomposição entre parcela comum e parcela individual (que nem sempre vem separada em fichas de catálogo) e gera marginais convoluídas (ex.: trapezoidais) em vez de puramente retangulares.

### Caminho B (quando a ficha só informa marginais retangulares/não normais e matriz de correlação $\Sigma_X$): cópula gaussiana / método NORTA
- **Três novas fontes primárias abertas diretamente e registradas em `bcct/fontes/`:**
  1. **`LAFARGE-POSSOLO-2020`** (*NIST Uncertainty Machine — User’s Manual*, v1.4, 26 nov. 2020; SHA-256 `bd0fd8b84e0d22e5d3e937833ccfa7e620642712eed10ae87e6e7eeccf49e869`): prática metrológica oficial do NIST usando **cópula gaussiana** (ou Student-$t$) para combinar marginais arbitrárias e matriz de correlação — item `(U-11)`, p. 12, e exemplo nas pp. 25–26. Ressalva fundamental na p. 12 (citando Nelsen 2006): há **infinitas distribuições conjuntas** compatíveis com as mesmas médias, desvios-padrão e correlações; portanto, a escolha da cópula é uma **suposição de modelagem** que precisa constar explicitamente no contrato/resultado.
  2. **`CARIO-NELSON-1997`** (*Modeling and Generating Random Vectors with Arbitrary Marginal Distributions and Correlation Matrix*, Northwestern University, 9 abr. 1997; SHA-256 `828a641193c7a33c4fcf3614178210efe1f3902135a694597eb91dab9acd0519`): define o algoritmo NORTA (pp. 4, 7–8) e fornece a **fórmula fechada exata para o par de marginais uniformes/retangulares** (seção 5, p. 8, citando Li e Hammond 1975 eq. 7):
     $$\rho_X(i,j) = \frac{6}{\pi}\arcsin\!\left(\frac{\rho_Z(i,j)}{2}\right) \iff \rho_Z(i,j) = 2\sin\!\left(\frac{\pi}{6}\rho_X(i,j)\right)$$
     Passos para a bancada (`incerteza.ts`): (1) mapear $\Sigma_X \mapsto \Sigma_Z$ (fórmula fechada acima para pares retangulares; busca 1D em $c_{ij}(\rho_Z) = \rho_X$ para triangulares/arco-seno); (2) fatorar $\Sigma_Z = M M^\top$ por Cholesky (já existente em `incerteza.ts`); (3) sortear $W \sim \mathcal{N}(0, I_k)$ e fazer $Z = MW$; (4) aplicar $X_i = F_{X_i}^{-1}[\Phi(Z_i)]$ (para retangular $[a_i, b_i]$, $X_i = a_i + (b_i - a_i)\Phi(Z_i)$).
  3. **`GHOSH-HENDERSON-2003`** (*Behavior of the NORTA Method for Correlated Random Vector Generation as the Dimension Increases*, *ACM TOMACS* 13(3), jul. 2003, pp. 1–19; SHA-256 `b51dec0d530070c66c0a5be9d1a9451b2de2d613cf67de5f9278328b52640620`): documenta duas condições de guarda obrigatórias que a bancada não pode ocultar: (a) pares de marginais assimétricas/distintas têm faixa atingível estritamente menor que $[-1, 1]$ (ex.: exponencial–uniforme limitado a $\pm\sqrt{3}/2$, p. 4); (b) em dimensão $k \ge 3$, a matriz $\Sigma_Z$ montada par a par pode não ser semidefinida positiva mesmo quando $\Sigma_X$ é viável ("NORTA defective", pp. 7–9). A implementação deve **recusar explicitamente** qualquer entrada cuja $\Sigma_Z$ falhe na fatoração de Cholesky, sem projetar nem corrigir a matriz em silêncio.
- **Recomendação para decisão do Júlio (RSV-0091):** priorizar o Caminho A (componente comum explícita em C4) sempre que o erro sistemático compartilhado for separável; habilitar o Caminho B (cópula gaussiana / NORTA com a fórmula fechada para retangulares e a guarda de `GHOSH-HENDERSON-2003`) como método explícito e rotulado quando só houver marginais + $\Sigma_X$.

---

## Comandos executados e resultados

- **Verificações de conformidade de fronteira (BCCT-16 §5.3 e §5.4):**
  - `git diff --name-only 949817d -- src/ tools/bcct/bancada/ bcct/esquemas/ bcct/grandezas/ bcct/taxonomia/ docs/bcct/observatorio/ docs/bcct/ressalvas/ docs/bcct/coordenacao/ESTADO.md CLAUDE.md package.json tests/bcct/bancada/` → **vazio** (apenas 14 arquivos exclusivos da R-B foram criados/alterados: 8 em `bcct/fontes/`, 1 em `tools/bcct/oraculos/`, 4 em `tests/bcct/adversariais-r/` e 1 em `docs/bcct/coordenacao/revisoes/`).
  - `npm run bcct:gerar` **não foi executado** (obrigação exclusiva do integrador, BCCT-16 §5.4).
- **Resultados das execuções finais (após todos os commits dos 10 itens):**
  - `npx tsc --noEmit -p .` → **passou (código 0)**.
  - `npm run build` → **passou (código 0; `✓ built in 7.42s`)**.
  - `npx vitest run tests/bcct/registro.test.ts` → **1 arquivo passou, 10/10 testes passaram** (todas as 32 fontes em `bcct/fontes/` válidas).
  - `npx vitest run tests/bcct/adversariais-r/` → **5 arquivos passaram** (`contratos.test.ts`, `c8-maquina-sem-falha.test.ts`, `incerteza.test.ts`, `banco.test.ts`, `metricas.test.ts`), com **21 falhas esperadas (`it.fails`)**: 7 pré-existentes (`V1`–`V6` em `contratos.test.ts`) + 14 novas da R-B (`C8-1`–`C8-6`, `I3-1`–`I3-4`, `I4-1`–`I4-3`, `I9-1`).
  - `npm test` (execução limpa isolada, 95,75 s) → **118 arquivos passaram, 2 falharam (120 arquivos); 1817 testes passaram, 21 falhas esperadas (`it.fails`), 2 falhas previstas da integração (1840 testes)**. As únicas 2 falhas são as previstas pelo protocolo BCCT-16 §5.4 por a frente não regenerar artefatos da integração:
    1. `tests/bcct/compilador.test.ts` (`compila sem erro, com as entradas reais esperadas por tipo`): contagem fixa `fonte: 25` vs. `32` recebidas (7 fontes primárias novas abertas pela R-B);
    2. `tests/bcct/observatorio.test.ts` (`cada relatório no repositório é igual ao que o gerador produz hoje`): `resumo.md` difere por passar de 25 para 32 fontes e de 120 para 127 entradas (o integrador regenera com `npm run bcct:gerar`).
