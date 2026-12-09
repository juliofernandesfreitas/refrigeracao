# BCCT-03 · Mapa de lacunas científicas

**Base de Conhecimento Científico e Técnico (BCCT)** · 2026-12-09 · `main` em `93b4f69` · revisado em 2026-12-09

> Revisado pela [diretriz científica estratégica](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md). As 34 lacunas continuam sendo a fila do Programa A. As lacunas de cobertura das disciplinas que o app ainda não usa (Programa B) não viram `LAC` uma a uma: elas aparecem como âncoras sem entrada no [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md) e como níveis C2 e C3 no [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), onde cada lacuna desta lista também ganhou a sua disciplina. Histórico no fim.

Este documento lista **o que o app ainda não sabe**:

- teoria ausente;
- dado ausente;
- modelo simplificado demais;
- validação que não existe;
- falha de governança.

A lista inclui lacunas que **não afetam nenhuma função atual**, para que a BCCT cresça à frente do código, e não atrás dele.

Documentos relacionados:

- Achados (`ACH-nn`) que originam várias lacunas: [BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md).
- Perguntas de pesquisa (`PQ-nn`) que fecham cada lacuna: [BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md).
- Itens de conhecimento (`TER-001` etc.): [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md).

---

## 1. Como ler

| Campo | Valores |
|---|---|
| **Tipo** | **T** teoria ausente · **D** dado ausente ou não conferido · **M** modelo simplificado demais · **V** validação ausente · **G** governança |
| **Prioridade** | **P1 crítica** (segurança ou base de todo o resto) · **P2 alta** (muda resultados comuns ou trava uma etapa planejada) · **P3 média** (melhora a precisão ou amplia o escopo) · **P4 baixa** (completude) |
| **Afeta hoje?** | **Sim**: o app usa um substituto ou uma heurística no lugar · **Indireto**: o app não calcula, mas o técnico decide com base no que o app mostra · **Não**: a função não existe |

---

## 2. Resumo

| ID | Lacuna | Domínio | Tipo | Prior. | Afeta hoje? | PQ |
|---|---|---|---|---|---|---|
| LAC-01 | Segurança de fluidos inflamáveis e tóxicos (A2L, A3, B2L) | FLU | T, D | **P1** | Indireto | PQ-17 |
| LAC-02 | Validação de campo do diagnóstico (casos rotulados, acurácia, prioris) | DIA | V | **P1** | Sim | PQ-05 |
| LAC-03 | Incerteza de medição propagada até os índices | MET | M | P2 | Sim | PQ-01 |
| LAC-04 | Modelos de compressor (AHRI 540 / EN 12900): capacidade, potência, corrente, envelope | CMP/SEL | M, D | P2 | Sim | PQ-06, PQ-08 |
| LAC-05 | Misturas zeotrópicas: convenção, faixas e fracionamento | TER/CIC | T | P2 | Sim | PQ-02 |
| LAC-06 | Diagnóstico de inverter, multi-split, VRF e VEE | DIA | T | P2 | Sim | PQ-18 |
| LAC-07 | CO₂ transcrítico e particularidades do R-717 | TER/DIA | T, D | P3 | Não | PQ-19 |
| LAC-08 | Carga térmica de climatização (NBR 16401) | CTE | T | P2 | Não | PQ-20 |
| LAC-09 | Dimensionamento de tubulação e retorno de óleo | EQU | T | P3 | Não | PQ-21 |
| LAC-10 | Perda de carga por atrito e em acessórios (líquido e sucção) | EQU | M | P3 | Sim | PQ-21 |
| LAC-11 | Modelos de trocadores de calor (ε-NTU, serpentina molhada, geada) | EQU/SEL | M | P3 | Sim | PQ-23 |
| LAC-12 | Correções de medição (ΔP entre a tomada e o ponto de T, posição do sensor, SA da linha) | MET/CIC | M | P3 | Sim | PQ-01 |
| LAC-13 | Elétrica quantitativa (capacitor, isolamento, desequilíbrio, tensão) | ELE | T, D | P3 | Indireto | PQ-22 |
| LAC-14 | Seleção de expansão (VET por orifício e ΔP, capilar) e carga de fluido | EQU/SIM | T, D | P3 | Sim | PQ-15 |
| LAC-15 | Envoltória: λ envelhecido, pontes térmicas calculadas, piso e solo | CTE/ADG | M | P3 | Sim | PQ-13 |
| LAC-16 | Infiltração: eficácia real das proteções, pressão e ventilação | CTE | D | P4 | Sim | PQ-13 |
| LAC-17 | Propriedades de alimentos, modelo de congelamento e catálogo de produtos | CTE | M, D | P2 | Sim | PQ-10 |
| LAC-18 | Respiração por temperatura, transpiração e perda de massa | CTE | D | P3 | Sim | PQ-11 |
| LAC-19 | Formação de geada e energia do degelo | CTE | M | P3 | Sim | PQ-24 |
| LAC-20 | Balanço de umidade de câmaras e adegas | CTE/ADG | M | P3 | Sim | PQ-25 |
| LAC-21 | Clima de projeto das cidades brasileiras | PSI/CTE | D | P3 | Sim | PQ-26 |
| LAC-22 | Ciclo com entalpias: efeito refrigerante, vazão, COP, eficiência isentrópica | TER | M | P3 | Sim | PQ-30 |
| LAC-23 | Vácuo, desidratação e estanqueidade com critério normativo | VAC | T | P3 | Sim | PQ-16 |
| LAC-24 | Normas brasileiras de instalação, manutenção e qualidade do ar | Normas | T | P3 | Indireto | PQ-27 |
| LAC-25 | Regulação de fluidos (Kigali, PBH, recolhimento e destinação) | FLU | T | P4 | Indireto | PQ-27 |
| LAC-26 | Dinâmica e controle (estabilidade da VET, pressão de condensação, ciclagem) | DIA/CTL | T | P3 | Sim | PQ-15 |
| LAC-27 | Base de conhecimento para a IA (recuperação, citação, avaliação) | IA | M, V | P2 | Sim | PQ-28 |
| LAC-28 | Óleo e química do sistema (miscibilidade, acidez, umidade) | FLU | T | P4 | Indireto | PQ-21 |
| LAC-29 | Fluidos fora da tabela (R-438A, R-1270, R-600, R-466A, R-454A, R-516A…) | TER | D | P4 | Não | PQ-14 |
| LAC-30 | Faixas por aplicação com fonte primária (DTD, CTOA, ΔT do ar, SA por compressor) | DIA | D | P2 | Sim | PQ-04 |
| LAC-31 | Falhas que a matriz não tem | DIA | T | P3 | Sim | PQ-29 |
| LAC-32 | Acústica e vibração (adegas e condensadoras) | ADG | T | P4 | Não | PQ-12 |
| LAC-33 | Indicadores de eficiência (EER, IDRS, SEER, kW/TR) | CIC | T | P4 | Não | PQ-30 |
| LAC-34 | Rastreabilidade legível por máquina, fonte com página, revisão por pares | Governança | G | P2 | Sim | — (ver [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md)) |

### 2.1 Contagens

Contagem feita por script sobre as 34 linhas da tabela acima. Lacunas com dois tipos contam nos dois.

| Dimensão | Contagem |
|---|---|
| Tipo | Teoria (T) 16 · Dado (D) 11 · Modelo (M) 11 · Validação (V) 2 · Governança (G) 1 |
| Prioridade | P1 2 · P2 9 · P3 17 · P4 6 |
| Afeta hoje? | Sim 23 · Indireto 5 · Não 6 |

Leitura: há só duas lacunas de validação, mas são as de maior peso. A LAC-02 sustenta todo o diagnóstico, e a LAC-27 sustenta tudo o que a IA diz. As lacunas de teoria são a maioria, mas quase todas ampliam o escopo em vez de corrigir o que já existe.

---

## 3. Lacunas em detalhe

### LAC-01 · Segurança de fluidos inflamáveis e tóxicos · P1 · T, D

- **Situação:** o app identifica a classe de segurança (A2L, A3, B2L, em TER-001/FLU-004) e diagnostica sistemas com R-290, R-600a, R-32, R-454B, R-1234yf e R-717. **Não tem conhecimento de segurança associado.** Faltam:
  - carga máxima por volume do ambiente;
  - limite inferior de inflamabilidade (LFL);
  - exigências de ventilação e detecção;
  - fontes de ignição na manutenção;
  - procedimentos de recolhimento, purga com N₂ e brasagem.
- **Por que importa:** o app sugere ações (completar carga, abrir o circuito, soldar) que, com fluido A3 ou A2L, exigem procedimentos específicos. Nenhum cálculo atual está errado, mas o app é usado justamente no momento da intervenção.
- **Referências a obter:**
  - IEC 60335-2-40 (ar-condicionado; edição 7, com A2L e A3) e IEC 60335-2-89 (refrigeração comercial);
  - ISO 5149-1 a -4 e EN 378;
  - ASHRAE 15 e 34;
  - ABNT NBR 16069 (segurança em sistemas frigoríficos) e as partes da NBR 16655 que tratam de fluidos;
  - os guias de manuseio de hidrocarbonetos do PBH (Programa Brasileiro de Eliminação dos HCFCs, MMA/GIZ).
- **Entregável:** ficha com carga máxima por ambiente (fórmulas m_max = 2,5·LFL^(5/4)·h₀·A^(1/2) e equivalentes, a conferir nas normas), lista de procedimentos e avisos no diagnóstico conforme a classe do fluido.

### LAC-02 · Validação de campo do diagnóstico · P1 · V

- **Situação:** o motor de diagnóstico (DIA-007, DIA-008, DIA-011, SIM-001) só é testado com casos sintéticos escritos pelo projeto. O atendimento salva a falha prevista, mas **não a causa real**. Não há:
  - frequência de cada falha no campo (probabilidade a priori);
  - matriz de confusão;
  - acurácia nas 1ª e nas 3 primeiras posições;
  - curva de calibração da pontuação.
- **Por que importa:** todo ajuste de peso, faixa ou limiar é hoje um palpite. A matriz não distingue falhas raras de falhas comuns.
- **Referências a obter:**
  - literatura de detecção e diagnóstico de falhas (FDD) em HVAC&R: Rossi & Braun (1997), Breuker & Braun (1998), Li & Braun, Kim & Braun (NIST);
  - o projeto de pesquisa ASHRAE RP-1043 (falhas em chillers), como referência de método;
  - o protocolo de avaliação de FDD do NIST (Yuill & Braun, “Evaluating the performance of fault detection and diagnostics protocols applied to air-cooled unitary air-conditioning equipment”);
  - a norma ANSI/ASHRAE 207 (métodos de teste de FDD).
- **Entregável:** desenho do banco de casos (ver [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), seção 5); campo “causa real” no atendimento (E1 do PR #33); métricas e metas.

### LAC-03 · Incerteza de medição · P2 · M

- **Situação:** classificação nítida, sem incerteza (DIA-003). As faixas de SA e SR têm 2 a 5 K de largura, e a incerteza combinada é de ±1,2 a ±2 K (ACH-03).
- **Por que importa:** a classificação perto dos limites é ruído, e a ordem das falhas muda entre medições da mesma máquina.
- **Referências a obter:**
  - JCGM 100 (GUM) e JCGM 101 (Monte Carlo);
  - EN 837-1 (classes de manômetros);
  - especificações dos instrumentos usados (Testo 550/557/552, Elitech, HULTER);
  - ASHRAE Standard 41.1 (medição de temperatura) e 41.3 (de pressão);
  - literatura sobre o erro de sensor de contato em tubo (efeito do isolamento e da pasta térmica).
- **Entregável:** incerteza por índice (SA, SR, CTOA, DTD) em função do instrumento, da escala e do fluido; regra de zona limítrofe.

### LAC-04 · Modelos de compressor · P2 · M, D

- **Situação:** o catálogo tem uma capacidade por modelo, na condição de classificação, sem conferência (CMP-001). A seleção não corrige para o ponto (ACH-05), e a corrente é comparada com a RLA (ACH-11).
- **Por que importa:** seleção, equalização (EQU-001 usa uma fração de Carnot) e diagnóstico elétrico (corrente esperada) dependem do comportamento do compressor fora do ponto nominal.
- **Referências a obter:**
  - AHRI 540 (polinômio de 10 coeficientes para capacidade, potência, corrente e vazão mássica);
  - EN 12900 (condições e apresentação; ponto de orvalho × ponto médio);
  - edições recentes do AHRI 540, que tratam de compressores de rotação variável (a confirmar);
  - softwares e dados dos fabricantes: Copeland Select, Danfoss Coolselector2, Bitzer Software, Embraco/Nidec Toolbox, Tecumseh;
  - UL 984 / UL 60335-2-34 para RLA e MCC.
- **Entregável:** formato de dado com 10 coeficientes × 3 grandezas por modelo, envelope de operação e a convenção usada (orvalho ou ponto médio, SA ou gás de retorno, SR); conferência dos 42 modelos.

### LAC-05 · Misturas zeotrópicas · P2 · T

- **Situação:** convenção mista (TER-005). DTD pelo orvalho e CTOA pela média (ACH-04). Não há aviso de fracionamento depois de vazamento (F4 do PR #33).
- **Por que importa:** R-407C, R-448A, R-449A, R-452A, R-454C e R-455A têm glide de 3 a 13 K. As faixas, todas de fluidos sem glide, não valem diretamente.
- **Referências a obter:**
  - ASHRAE Refrigeration, capítulo de misturas, e ASHRAE Fundamentals, Cap. 29 (Refrigerants);
  - boletins da Chemours, Honeywell e Arkema (*Opteon™/Solstice® Service Guide*) sobre medição de SA e SR com glide;
  - EN 12900 e AHRI 540, sobre a convenção de orvalho e ponto médio;
  - estudos do NIST sobre fracionamento de misturas em vazamento (grupo de Didion; referência exata a localizar).
- **Entregável:** ficha de convenção única, faixas ajustadas pelo glide e teste V-09 por fluido.

### LAC-06 · Inverter, multi-split, VRF e VEE · P2 · T

- **Situação:** o perfil `ac_inverter` só alarga a faixa de SA total (5–30 K). Não há:
  - leitura de frequência do compressor;
  - modo de teste;
  - abertura da VEE em passos;
  - lógica de óleo;
  - parâmetros por fabricante.

  As propostas G1, G5 e G9 do PR #33 tratam de parte disso.
- **Por que importa:** é o tipo de equipamento que mais cresce no Brasil. Em rotação variável, as faixas fixas e a corrente relativa à placa perdem sentido.
- **Referências a obter:**
  - manuais de serviço (Daikin, LG, Samsung, Midea/Carrier, Gree, Fujitsu) com o modo de teste e as tabelas de pressão por frequência;
  - AHRI 1230 (VRF);
  - literatura de FDD para inverter.
- **Entregável:** ficha de diagnóstico em rotação fixa forçada (modo teste) e lista de sinais que não valem em rotação variável.

### LAC-07 · CO₂ transcrítico e R-717 · P3 · T, D

- **Situação:** R-744 tabelado só até 30 °C (TER-008). Não há:
  - pressão ótima do resfriador de gás (gas cooler);
  - approach do gas cooler;
  - sistemas booster;
  - ejetores;
  - modelo do R-717 além da saturação (carga pequena, óleo imiscível, toxicidade B2L).
- **Por que importa:** o CO₂ transcrítico está se tornando padrão em supermercados; a amônia, em frigoríficos. É uma pendência antiga.
- **Referências a obter:**
  - Kauf (1999) e Liao et al. (2000) para a pressão ótima;
  - ASHRAE Refrigeration, capítulos de CO₂ e de amônia;
  - IIAR 2 e IIAR 9;
  - guias da Danfoss e da Bitzer para CO₂;
  - norma ABNT específica para amônia, se houver (a verificar).
- **Entregável:** ficha de faixas e do diagnóstico básico; extensão da tabela para a região supercrítica com propriedades (CoolProp).

### LAC-08 · Carga térmica de climatização (NBR 16401) · P2 · T

- **Situação:** está no plano (“Etapa 2”), sem teoria no repositório.
- **Por que importa:** é a dúvida mais comum do técnico de ar-condicionado (dimensionar o split) e o maior uso potencial do app.
- **Referências a obter:**
  - ABNT NBR 16401-1, -2 e -3;
  - ASHRAE Fundamentals, Cap. 18 (RTS e CLTD/CLF) e Cap. 14 (clima);
  - Manual Carrier (Hap/E20);
  - ACCA Manual J (residencial dos EUA, como comparação);
  - dados climáticos do ASHRAE para as cidades brasileiras (PR #37).
- **Entregável:** ficha de método simplificado (por ambiente, com insolação pela orientação) e casos de teste contra software de referência (HAP, EnergyPlus).

### LAC-09 · Tubulação e retorno de óleo · P3 · T

- **Situação:** não há dimensionamento de linhas. A pendência “equalização: o que o Júlio entende por equalizar” inclui essa dúvida.
- **Por que importa:** erro de tubulação (velocidade baixa na subida da sucção, perda de carga alta) é causa comum de falha e de baixo rendimento em câmaras e splits com linha longa.
- **Referências a obter:**
  - ASHRAE Refrigeration, Cap. 1 (*Halocarbon Refrigeration Systems*: tubulação, tabelas de capacidade por diâmetro com ΔT equivalente) e Cap. 2 (amônia, para comparação);
  - manuais de tubulação da Danfoss, da Copeland e da Heatcraft;
  - limites de comprimento e desnível dos fabricantes de split.
- **Entregável:** ficha de dimensionamento com velocidade mínima para arrastar o óleo e perda de carga convertida em K de saturação.

### LAC-10 · Perda de carga por atrito e em acessórios · P3 · M

- **Situação:** a linha de líquido (EQU-006) calcula só a coluna hidrostática. O atrito e os acessórios (filtro, solenoide, visor) entram como “perda extra” digitada. Na sucção, a perda de pressão entre o evaporador e o compressor não é considerada no SA do evaporador (CIC-002).
- **Referências a obter:**
  - ASHRAE Fundamentals, Cap. 3 (Darcy-Weisbach, Colebrook);
  - catálogos com ΔP de filtros secadores e solenoides (Danfoss DML/DCL, EVR; Sporlan);
  - ASHRAE Refrigeration, Cap. 1.
- **Entregável:** atrito por comprimento equivalente e a queda dos acessórios em K.

### LAC-11 · Modelos de trocadores de calor · P3 · M

- **Situação:** equalização e seleção supõem capacidade linear com o DT (EQU-002, SEL-007). Não há efeito da serpentina molhada (SHR), da vazão de ar nem da geada no UA.
- **Referências a obter:**
  - Incropera, *Fundamentals of Heat and Mass Transfer* (ε-NTU);
  - ASHRAE Fundamentals, Cap. 4 (transferência de calor); ASHRAE HVAC Systems and Equipment, capítulo *Air-Cooling and Dehumidifying Coils* (serpentina molhada: Threlkeld, método da entalpia); ASHRAE Refrigeration, Cap. 14 (*Forced-Circulation Air Coolers*);
  - Braun, Klein & Mitchell (1989) para serpentinas molhadas;
  - AHRI 410 (serpentinas de ar).
- **Entregável:** modelo simplificado com UA de catálogo + ε-NTU + fator de serpentina molhada, para equalização e seleção.

### LAC-12 · Correções de medição · P3 · M

- **Situação:**
  - o SR usa a pressão de alta medida numa tomada que pode estar longe do ponto onde a temperatura do líquido é lida;
  - o SA total não separa o SA da linha (F5 do PR #33);
  - não se confere se o regime está estável (F2 do PR #33);
  - a pressão atmosférica não pode vir de barômetro (F3 do PR #33).
- **Referências a obter:**
  - Bloco 1 (F-002 metrologia, PR #33);
  - ASHRAE 41.1 e 41.3;
  - guias de serviço de fabricantes sobre onde medir.
- **Entregável:** regras de correção e de confirmação de regime.

### LAC-13 · Elétrica quantitativa · P3 · T, D

- **Situação:** ELE-001 e ELE-002 são só qualitativos. Faltam:
  - tolerância dos capacitores (por exemplo ±5% e ±10%, a confirmar na IEC 60252-1);
  - resistência de isolamento mínima (valores típicos de 1 a 2 MΩ, a confirmar na IEC 60335-1 e nos fabricantes);
  - desequilíbrio de tensão trifásica e a redução de potência (NEMA MG 1: 1% de desequilíbrio aquece de 6 a 10%, a confirmar);
  - faixa de tensão admissível (±10% da nominal; ABNT NBR 5410 e PRODIST para o fornecimento);
  - relação entre a resistência dos enrolamentos e o modelo.
- **Entregável:** ficha de elétrica com limites numéricos e procedimentos seguros (NR-10).

### LAC-14 · Seleção de expansão e carga de fluido · P3 · T, D

- **Situação:**
  - a F-001 P8 (seleção de orifício) está parada por falta de tabela conferida;
  - capilar não é dimensionado;
  - carga de fluido só por SA e SR;
  - não há cálculo de carga por massa: linha adicional por metro, inventário do sistema.
- **Referências a obter:**
  - catálogos Danfoss (TE2, TE5, T2; orifícios 0X a 06; condição nominal +5/+32 °C);
  - Sporlan (Bulletin 10-9, 10-10);
  - ASHRAE Refrigeration, Cap. 11 (dispositivos de expansão: gráficos de capilar);
  - manuais dos fabricantes de split (carga adicional em g/m).
- **Entregável:** ficha de seleção de VET por capacidade e ΔP, estabilidade (mínimo de 70–100%) e carga adicional por linha.

### LAC-15 · Envoltória avançada · P3 · M

- **Situação:**
  - λ de isolantes com valor inicial (CTE-002), quando o projeto deveria usar o λ **envelhecido**: PIR e PUR perdem isolamento com a difusão dos gases;
  - pontes térmicas por fator fixo de 1,15;
  - piso e solo por heurística (ACH-13);
  - U de vidro com Rse externo em situação interna.
- **Referências a obter:**
  - EN 14509 (painéis sanduíche) e EN 13165 (PU), para o λ envelhecido;
  - ISO 10211 e ISO 14683 (pontes térmicas);
  - ISO 13370 (transferência pelo solo);
  - ISO 6946;
  - EN 673 e ISO 10077 (vidros e caixilhos);
  - ABNT NBR 15220-2.
- **Entregável:** λ de projeto por isolante com envelhecimento; método do piso; U interno de vidro.

### LAC-16 · Infiltração avançada · P4 · D

- **Situação:** os fatores das proteções de porta (CTE-010) são valores médios. A tabela de trocas de ar (CTE-006) é de dados antigos. Não há infiltração por diferença de pressão, ventilação nem alívio de pressão.
- **Referências a obter:** ASHRAE Refrigeration, Cap. 24 (e referências: Downing & Meffert, Hendrix et al.); estudos de eficácia de cortinas de PVC e de ar (Foster et al., FRPERC, Universidade de Bristol).
- **Entregável:** faixas de eficácia com fonte; aviso quando o método das trocas sai do domínio.

### LAC-17 · Propriedades de alimentos e congelamento · P2 · M, D

- **Situação:**
  - catálogo todo “pendente” (CTE-016);
  - Siebel sem fração não congelada (CTE-011);
  - sorvete com h_if suspeito (ACH-14);
  - não há tempo de congelamento, só energia e potência média.
- **Referências a obter:**
  - ASHRAE Refrigeration, Cap. 19 (tabelas de composição e propriedades; modelos de Choi-Okos, Chen, Schwartzberg) e Cap. 20 (tempo de resfriamento e congelamento: Plank, Pham, Cleland);
  - IIR, *Recommendations for the Processing and Handling of Frozen Foods*;
  - Goff & Hartel, *Ice Cream*;
  - USDA FoodData Central (composição).
- **Entregável:** catálogo conferido, modelo de entalpia pela composição e tempo de congelamento para túnel.

### LAC-18 · Respiração e perda de massa · P3 · D

- **Situação:** só há dados a 0 °C (CTE-015), usando R_max. Não há transpiração (perda de massa e carga latente do produto) nem etileno.
- **Referências a obter:**
  - ASHRAE Refrigeration, Cap. 19 (tabela de respiração por temperatura) e Cap. 21 (*Commodity Storage Requirements*: armazenagem de frutas e hortaliças);
  - USDA Agriculture Handbook 66 (*The Commercial Storage of Fruits, Vegetables, and Florist and Nursery Stocks*);
  - Becker & Fricke (coeficientes de transpiração).
- **Entregável:** tabela por temperatura (0 a 20 °C), transpiração e aviso de mistura de produtos incompatíveis.

### LAC-19 · Geada e degelo · P3 · M

- **Situação:** degelo por energia e tempo informados (CTE-022), com redução fixa de capacidade (CTE-023). Não há:
  - taxa de formação de geada pela infiltração e pelo produto;
  - frequência ótima de degelo;
  - eficiência do degelo (fração que vai para a câmara).
- **Referências a obter:**
  - ASHRAE Refrigeration, Cap. 14 (*Forced-circulation air coolers*: degelo) e Cap. 24;
  - literatura sobre crescimento de geada (Hayashi; Sami & Duong; Niederer);
  - eficiência do degelo elétrico (Niederer, 1976: cerca de 15–20% do calor útil; a confirmar).
- **Entregável:** geada pelo balanço de umidade (LAC-20), número sugerido de degelos e f_retido com fonte.

### LAC-20 · Balanço de umidade · P3 · M

- **Situação:** a UR resultante em câmara e adega não é calculada. A F-007 P6 pergunta se o app deve avisar quando o evaporador retira mais água do que entra.
- **Referências a obter:**
  - ASHRAE Refrigeration, Cap. 24;
  - ASHRAE Fundamentals, Cap. 1 (processos);
  - Kuehn, Ramsey & Threlkeld, *Thermal Environmental Engineering*.
- **Entregável:** UR de equilíbrio pela SHR do evaporador e pelas fontes de umidade, com aviso de umidificação ou desumidificação.

### LAC-21 · Clima de projeto brasileiro · P3 · D

- **Situação:** o PR #37 traz o clima do ASHRAE 2009; a `main` só tem as cidades das fixtures. O ar externo de projeto é digitado.
- **Referências a obter:**
  - ASHRAE Handbook Fundamentals 2021, Cap. 14, e a base de estações (versão mais recente);
  - INMET (normais climatológicas e estações automáticas);
  - ABNT NBR 16401-1, Anexo A.
- **Entregável:** tabela de TBS e TBU coincidente por cidade (0,4%, 1% e 2%) com a versão do conjunto de dados.

### LAC-22 · Ciclo com entalpias · P3 · M

- **Situação:**
  - o app só tem saturação e densidade do líquido;
  - COP por uma fração de Carnot (EQU-001);
  - não calcula efeito refrigerante, vazão mássica, potência isentrópica nem temperatura de descarga esperada;
  - a proposta F9 do PR #33 lembra que o COP “precisa de tabela de entalpia”.
- **Referências a obter:**
  - CoolProp (h, s, ρ em vapor superaquecido);
  - ASHRAE Fundamentals, Cap. 2 (ciclos) e Cap. 30 (tabelas);
  - NIST REFPROP para conferência.
- **Entregável:** tabelas compactas de h e s (ou um ajuste) por fluido; cálculo do ciclo de referência e da descarga isentrópica para comparar com a medida.

### LAC-23 · Vácuo, desidratação e estanqueidade · P3 · T

- **Situação:** meta de 500 µ e decaimento sem critério na `main` (ACH-25); os critérios do PR #52 não têm fonte.
- **Referências a obter:**
  - ABNT NBR 16655 (instalação de split; a parte exata sobre vácuo e estanqueidade a confirmar);
  - ISO 5149-2 e EN 378-2 (ensaio de estanqueidade e pressões de teste);
  - boletins de aplicação da Copeland/Emerson sobre evacuação (número a localizar), da Danfoss e da Bitzer;
  - instruções dos fabricantes de split (Daikin, LG, Samsung, Midea);
  - ASHRAE Refrigeration, Cap. 8 (*Equipment and System Dehydrating, Charging, and Testing*).
- **Entregável:** ficha com meta, tempo, critério de decaimento, pressão de teste de N₂ por fluido ou por norma e correção pela temperatura.

### LAC-24 · Normas brasileiras de instalação, manutenção e qualidade do ar · P3 · T

- **Situação:** `fontes.md` cita NBR 16655, NBR 16069, NBR 15220-2, ANVISA, RIISPOA e RTCBMRS. A pendência 18 (F-007 P11) pede conferir os anos. Não há conteúdo de:
  - NBR 13971 (manutenção programada);
  - PMOC: Lei 13.589/2018 e Portaria GM/MS 3.523/1998;
  - ANVISA RE 9/2003 (qualidade do ar interior);
  - NBR 16401-3.
- **Entregável:** ficha de normas com ano, item e o que exigem do técnico (o PMOC é uma obrigação legal comum no dia a dia).

### LAC-25 · Regulação de fluidos · P4 · T

- **Situação:** o GWP aparece sem a versão (ACH-24). Não há conteúdo sobre:
  - o cronograma de Kigali no Brasil (decreto de promulgação da Emenda, número a confirmar);
  - a eliminação dos HCFCs (PBH);
  - recolhimento e destinação: resoluções do CONAMA e regras do IBAMA, como o Cadastro Técnico Federal;
  - certificação do técnico.
- **Entregável:** ficha informativa, sem cálculo.

### LAC-26 · Dinâmica e controle · P3 · T

- **Situação:** o hunting tem um limiar só (SIM-002, ACH-19). Não há:
  - teoria de estabilidade da VET (linha de superaquecimento mínimo estável, MSS);
  - controle de pressão de condensação no inverno (*flooded head*, ventilador por pressão);
  - ciclagem mínima (partidas por hora por tipo de compressor);
  - interação entre controlador e degelo.
- **Referências a obter:**
  - Huelle (1972; MSS);
  - documentos técnicos da Danfoss sobre MSS e VEE;
  - ASHRAE Refrigeration, Cap. 11 (*Refrigerant Control Devices*) e Cap. 1 (*Halocarbon Refrigeration Systems*);
  - limites de partidas dos fabricantes de compressor.
- **Entregável:** ficha de estabilidade e de partidas/h, ligada ao gerador de parâmetros (CTL-003).

### LAC-27 · Base de conhecimento para a IA · P2 · M, V

- **Situação:** a IA não recebe a BCCT nem cita fontes; não há avaliação das respostas (ACH-20).
- **Entregável:** índice de trechos por ID, instrução de citação obrigatória, conjunto de 50 a 100 perguntas de teste com respostas de referência e critério de aprovação. Ver o [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md), seção 7.

### LAC-28 · Óleo e química do sistema · P4 · T

- **Situação:** só há notas de óleo por fluido (FLU-005). A F-003 (PR #33) traz o POE. Faltam:
  - miscibilidade e viscosidade;
  - higroscopia do POE e do PAG;
  - teste de acidez;
  - filtro antiácido depois de queima de compressor;
  - troca de óleo em retrofit.
- **Referências a obter:**
  - ASHRAE Refrigeration, Cap. 12 (*Lubricants in Refrigerant Systems*), Cap. 6 (*Refrigerant System Chemistry*) e Cap. 7 (*Control of Moisture and Other Contaminants*);
  - boletins da Copeland e da Danfoss sobre *burnout cleanup*.

### LAC-29 · Fluidos fora da tabela · P4 · D

- **Situação:** 26 fluidos.
- **Faltam:**
  - R-438A (pendência antiga; excluído do gerador);
  - R-1270 (propileno);
  - R-600 (butano);
  - R-466A;
  - R-454A;
  - R-516A;
  - R-1233zd(E) (chillers);
  - R-514A;
  - R-450A.
- **Ficam por histórico:** R-12 e R-502.
- **Entregável:** lista priorizada pelo mercado brasileiro e tabelas conferidas.

### LAC-30 · Faixas por aplicação com fonte primária · P2 · D

- **Situação:** as faixas de DIA-001 vêm de [T], [J] e práticas dos EUA (ACH-09). Faltam fonte primária e intervalo de confiança para:
  - DTD por classe de UR;
  - CTOA por eficiência do equipamento (SEER/IDRS);
  - ΔT do ar pela umidade do retorno;
  - SA por tipo de compressor (scroll, alternativo, parafuso);
  - SR por tipo de condensador (com e sem reservatório).
- **Referências a obter:**
  - ACCA Technician’s Guide e ACCA Standard 4/5 (QM/QI);
  - Carrier e Trane Service Facts;
  - Emerson/Copeland, *Refrigeration Manual*;
  - Heatcraft, *Engineering Manual*;
  - ASHRAE Refrigeration, Cap. 14 e 15.

### LAC-31 · Falhas que a matriz não tem · P3 · T

- **Falhas a avaliar** (incluem E10 do PR #33):
  - válvula reversora passando;
  - umidade que congela na expansão;
  - óleo acumulado no evaporador;
  - válvula de retenção da bomba de calor;
  - ventilador do evaporador lento (capacitor fraco);
  - sensor do inverter fora de faixa;
  - pressostato mal ajustado;
  - compressor com válvula de descarga quebrada (diferente de “ineficiente”);
  - linha de sucção ou de líquido estrangulada fora do filtro;
  - evaporador com distribuição ruim (distribuidor entupido).
- **Entregável:** padrão de indicadores e teste de confirmação por falha, com fonte.

### LAC-32 · Acústica e vibração · P4 · T

- **Situação:** a especificação do Bloco 6 tem uma seção de acústica para adegas. Nada foi implementado.
- **Referências a obter:** ABNT NBR 10152 (níveis de ruído); dados de potência sonora das unidades (EN 12102).

### LAC-33 · Indicadores de eficiência · P4 · T

- **Situação:** a proposta F9 do PR #33 deixa para depois EER, IDRS, SEER, kW/TR e as conversões BTU/h, kcal/h e TR.
- **Referências a obter:** a portaria do Inmetro que regula os condicionadores de ar e o IDRS (nº 269/2021, a confirmar); ISO 16358; AHRI 210/240.

### LAC-34 · Governança e rastreabilidade · P2 · G

- **Situação:** a rastreabilidade é por comentário no código e por citação de ficha. Não há:
  - registro legível por máquina (ID ↔ código ↔ teste ↔ fonte);
  - página e edição nas fontes;
  - revisão por pares registrada;
  - teste automático que impeça um número novo no código sem ID na BCCT.
- **Entregável:** [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md) e [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md).

---

## 4. Cruzamento com as pendências que já existem

| Pendência ([`pendencias.md`](../teoria/pendencias.md)) | Lacuna / achado |
|---|---|
| 1 · DTD da adega 8–11 K | LAC-30, ACH-09 |
| 2 · SA alvo ± 3 K | ACH-12, PQ-09 |
| 3 · Corrente 60% / 100% | LAC-04, ACH-11 |
| 4 · Calor latente do sorvete | LAC-17, ACH-14 |
| 5 · Redução do evaporador × t_op | LAC-19 |
| 6 · Respiração acima de 0 °C | LAC-18 |
| 7 · Catálogo de produtos | LAC-17 |
| 8 · DTD da adega (F-007 P1) | LAC-30, ACH-08 |
| 9 · DTD de congelados (F-007 P2) | LAC-30, ACH-09 |
| 10 · Fatores THR (F-007 P3) | ACH-06 |
| 11 · Margem do vidro | LAC-15 |
| 12 · Vidro aquecido | LAC-15 |
| 13 · Balanço de umidade | LAC-20 |
| 14 · Perfil adega de serviço | ACH-08 |
| 15 e 16 · Margem do compressor | ACH-18 |
| 17 · Faixas W/m³ | PQ-12 |
| 18 · Normas e anos | LAC-24 |
| 19 · Temperatura de serviço do vinho | PQ-12 |
| “Falta teoria”: NBR 16401 | LAC-08 |
| “Falta teoria”: equalização | LAC-09, LAC-11, LAC-14 |
| “Falta teoria”: R-438A e CO₂ transcrítico | LAC-29, LAC-07 |

---

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Versão da auditoria inicial |
| 1.1 | 2026-12-09 | Revisão pela diretriz científica estratégica ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md)): “Projeto 3 PhDs” retirado do cabeçalho; nota sobre onde ficam as lacunas do Programa B. Nenhuma lacuna foi alterada |
