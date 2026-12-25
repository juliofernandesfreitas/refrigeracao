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
