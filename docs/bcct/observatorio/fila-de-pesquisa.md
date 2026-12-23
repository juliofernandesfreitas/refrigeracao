# Observatório · fila de pesquisa

> Gerado por `tools/bcct/observatorio.ts` (`npm run bcct:gerar`) a partir do registro científico (`bcct/`), do compilador e das tabelas dos documentos de governança. **Não editar à mão** (BCCT-10 §7.5). Data de referência: 2026-12-23.

Perguntas abertas ordenadas pelas regras do BCCT-11 §4.1. A ordem é uma sugestão calculada; quem fecha um ciclo e escolhe a próxima investigação é o Júlio (BCCT-11 §4.2).

Critérios, na ordem:

- 1. Precedência do Programa A em segurança: LAC-01, PQ-17 e achados S2 (e as PQ ligadas a eles) passam à frente.
- 2. Disciplinas prioritárias da segunda diretriz (30 marcadas no BCCT-09 §2).
- 3. Base do Programa A: a investigação que responde a uma PQ segue a onda da PQ.
- 4. Dependência: camada mais básica primeiro (BCCT-09 §12).
- 5. Uso no campo e 6. fontes acessíveis: não computáveis automaticamente; ficam para o Júlio decidir.
- Desempate: ciclo da revisão 2 (B1 a B5) e número.

## Programa A (30 perguntas do BCCT-07)

| Posição | PQ | Título | Segurança | Onda | Por quê |
|---|---|---|---|---|---|
| 1 | PQ-01 | Incerteza de medição e zona limítrofe | sim | 1 | segurança ou falha crítica (ACH-03) |
| 2 | PQ-02 | Misturas zeotrópicas: convenção de SA, SR, DTD e CTOA | sim | 1 | segurança ou falha crítica (ACH-04) |
| 3 | PQ-03 | Indicadores da matriz: evaporação absoluta × DTD | sim | 1 | segurança ou falha crítica (ACH-01) |
| 4 | PQ-05 | Método de diagnóstico, calibração e motor único | sim | 1 | segurança ou falha crítica (ACH-02) |
| 5 | PQ-17 | Segurança de fluidos inflamáveis e tóxicos | sim | 1 | segurança ou falha crítica (LAC-01) |
| 6 | PQ-06 | Modelos de compressor (AHRI 540 / EN 12900) e o catálogo | sim | 2 | segurança ou falha crítica (ACH-05) |
| 7 | PQ-07 | THR, derating ambiente, condensador e margem do compressor | sim | 2 | segurança ou falha crítica (ACH-06) |
| 8 | PQ-04 | Faixas por aplicação com fonte primária | não | 2 | onda 2 do BCCT-07 |
| 9 | PQ-08 | Corrente esperada do compressor | não | 2 | onda 2 do BCCT-07 |
| 10 | PQ-09 | SA alvo do capilar: tabela original e domínio | não | 2 | onda 2 do BCCT-07 |
| 11 | PQ-12 | Adegas: temperaturas, UR, pessoas, W/m³, vinho, acústica | não | 2 | onda 2 do BCCT-07 |
| 12 | PQ-13 | Envoltória: solo, vidro, λ envelhecido, pontes, portas | não | 2 | onda 2 do BCCT-07 |
| 13 | PQ-14 | Validação das tabelas de saturação e fluidos novos | não | 2 | onda 2 do BCCT-07 |
| 14 | PQ-10 | Propriedades de alimentos, congelamento e catálogo | não | 3 | onda 3 do BCCT-07 |
| 15 | PQ-11 | Respiração por temperatura e cargas internas sem fonte | não | 3 | onda 3 do BCCT-07 |
| 16 | PQ-15 | Equalização, expansão e estabilidade | não | 3 | onda 3 do BCCT-07 |
| 17 | PQ-16 | Vácuo, desidratação e estanqueidade | não | 3 | onda 3 do BCCT-07 |
| 18 | PQ-18 | Inverter, multi-split, VRF e VEE | não | 3 | onda 3 do BCCT-07 |
| 19 | PQ-20 | Carga térmica de climatização (NBR 16401) | não | 3 | onda 3 do BCCT-07 |
| 20 | PQ-22 | Elétrica quantitativa | não | 3 | onda 3 do BCCT-07 |
| 21 | PQ-28 | IA ancorada na BCCT: método e avaliação | não | 3 | onda 3 do BCCT-07 |
| 22 | PQ-29 | Falhas novas para a matriz | não | 3 | onda 3 do BCCT-07 |
| 23 | PQ-19 | CO₂ transcrítico e amônia | não | 4 | onda 4 do BCCT-07 |
| 24 | PQ-21 | Tubulação, perda de carga, óleo e química | não | 4 | onda 4 do BCCT-07 |
| 25 | PQ-23 | Modelos de trocadores de calor | não | 4 | onda 4 do BCCT-07 |
| 26 | PQ-24 | Geada e degelo | não | 4 | onda 4 do BCCT-07 |
| 27 | PQ-25 | Balanço de umidade | não | 4 | onda 4 do BCCT-07 |
| 28 | PQ-26 | Clima de projeto brasileiro | não | 4 | onda 4 do BCCT-07 |
| 29 | PQ-27 | Normas brasileiras e regulação de fluidos | não | 4 | onda 4 do BCCT-07 |
| 30 | PQ-30 | Ciclo com entalpias e indicadores de eficiência | não | 4 | onda 4 do BCCT-07 |

## Programa B (104 investigações do BCCT-11 §7)

| Posição | PB | Disciplina | Investigação | Segurança | Prioritária | Onda da PQ | Camada | Ciclo |
|---|---|---|---|---|---|---|---|---|
| 1 | PB-004 | TX-02 | Inferência bayesiana para diagnóstico: verossimilhança, prioris, atualização sequencial (PQ-05) | sim | sim | 1 | 0 | B1 |
| 2 | PB-001 | TX-27 | Propagação de incerteza até SA, SR, DTD e CTOA: modelo, coeficientes de sensibilidade, correlação entre leituras (PQ-01) | sim | sim | 1 | 3 | B1 |
| 3 | PB-013 | TX-30 | Física das falhas: assinatura de cada falha nas grandezas medidas, a partir de estudos de falha implantada (PQ-03, PQ-29) | sim | sim | 1 | 4 | B1 |
| 4 | PB-011 | TX-45 | Lógica dos limites de carga de inflamáveis em ambientes ocupados (PQ-17) | sim | não | 1 | 5 | B1 |
| 5 | PB-008 | TX-11 | Equação de estado usada para cada um dos 26 fluidos do app, com a incerteza declarada pelos autores (PQ-14) | não | sim | 2 | 2 | B1 |
| 6 | PB-035 | TX-22 | Motor monofásico: circuito equivalente, capacitor, corrente com a condição de operação (PQ-08, PQ-22) | não | sim | 2 | 3 | B4 |
| 7 | PB-037 | TX-25 | Dinâmica e estabilidade da VET (PQ-15) | não | sim | 3 | 3 | B4 |
| 8 | PB-043 | TX-28 | Vacuômetros: princípio, erro por tipo de gás, calibração (PQ-16) | não | sim | 3 | 3 | B4 |
| 9 | PB-045 | TX-23 | Placas de ar-condicionado inverter: sensores, proteções e classes de defeito (PQ-18) | não | sim | 3 | 3 | B4 |
| 10 | PB-055 | TX-47 | Recuperação com citação e medida de fidelidade (PQ-28) | não | sim | 3 | 5 | B3 |
| 11 | PB-029 | TX-14 | Trocadores aletados: eficiência de aleta, lado do ar, ε-NTU seco e molhado (PQ-23) | não | sim | 4 | 2 | B2 |
| 12 | PB-031 | TX-15 | Formação e densificação de geada (PQ-24) | não | sim | 4 | 2 | B2 |
| 13 | PB-078 | TX-15 | Calor e massa simultâneos em serpentinas molhadas; potencial de entalpia e seus limites (PQ-23) | não | sim | 4 | 2 | B2 |
| 14 | PB-018 | TX-30 | Ciclo real de referência por entalpias, com perdas de carga e superaquecimento (PQ-30) | não | sim | 4 | 4 | B1 |
| 15 | PB-005 | TX-02 | Métricas de classificadores com intervalo de confiança; calibração de probabilidades | não | sim | — | 0 | B1 |
| 16 | PB-066 | TX-01 | Estrutura matemática da termodinâmica: formas diferenciais exatas, transformada de Legendre, funções homogêneas de Euler, convexidade e estabilidade (TX-01.1, TX-07.5) | não | sim | — | 0 | B1 |
| 17 | PB-067 | TX-02 | Inferência causal: modelos causais estruturais, intervenção, contrafactuais e identificabilidade, como base das relações CAU (TX-02.12, TX-46.12; ARQ-02) | não | sim | — | 0 | B1 |
| 18 | PB-081 | TX-03 | Verificação de código científico: soluções manufaturadas, ordem de convergência, reprodutibilidade em ponto flutuante (TX-03.10, TX-03.12; ARQ-09) | não | sim | — | 0 | B3 |
| 19 | PB-082 | TX-04 | Análise de sensibilidade global (Sobol, Morris) e quantificação de incerteza de modelos (TX-02.5) | não | sim | — | 0 | B3 |
| 20 | PB-083 | TX-04 | Sistemas complexos e engenharia de sistemas aplicados a instalações frigoríficas: requisitos, interfaces, comportamento emergente (TX-04.8, TX-04.9) | não | sim | — | 0 | B3 |
| 21 | PB-104 | TX-01 | Geometria da termodinâmica: métricas de Weinhold e Ruppeiner e o custo mínimo de processos em tempo finito (TX-09.3) | não | sim | — | 0 | B5 |
| 22 | PB-006 | TX-07 | Relações de Maxwell e Clausius-Clapeyron com dedução completa (piloto do formato de equação) | não | sim | — | 1 | B1 |
| 23 | PB-007 | TX-07 | Exergia do ciclo de compressão de vapor por componente | não | sim | — | 1 | B1 |
| 24 | PB-062 | TX-08 | Propriedades de transporte pela teoria cinética | não | sim | — | 1 | B2 |
| 25 | PB-073 | TX-08 | Simulação molecular (dinâmica molecular e Monte Carlo) para propriedades de fluidos novos e de misturas com óleo (TX-08.5) | não | sim | — | 1 | B2 |
| 26 | PB-074 | TX-09 | Minimização da geração de entropia em trocadores e no ciclo; compromisso entre ΔT e Δp (TX-09.2) | não | sim | — | 1 | B2 |
| 27 | PB-075 | TX-09 | Termodinâmica de tempo finito: limites de COP com trocadores finitos e críticas aos modelos endorreversíveis (TX-09.3) | não | sim | — | 1 | B2 |
| 28 | PB-009 | TX-11 | Modelos e parâmetros de mistura; incerteza para misturas com HFO (ACH-15) | não | sim | — | 2 | B1 |
| 29 | PB-072 | TX-11 | Equações de estado de nova geração para HFO e misturas: formulações multiparamétricas recentes, SAFT, lacunas de dados experimentais e incerteza (TX-11.3, TX-11.4, TX-11.13; ACH-15) | não | sim | — | 2 | B1 |
| 30 | PB-019 | TX-12 | Fator de atrito: Colebrook, Churchill, Haaland, Swamee-Jain; comparação e domínio | não | sim | — | 2 | B2 |
| 31 | PB-020 | TX-12 | Coeficientes de perda em acessórios | não | sim | — | 2 | B2 |
| 32 | PB-021 | TX-12 | Escoamento por portas: Gosney-Olama, Fritzsche-Lilienblum, Tamm e comparações (LAC-16) | não | sim | — | 2 | B2 |
| 33 | PB-022 | TX-13 | Padrões de escoamento bifásico em tubos | não | sim | — | 2 | B2 |
| 34 | PB-023 | TX-13 | Fração de vazio e inventário de fluido | não | sim | — | 2 | B2 |
| 35 | PB-024 | TX-13 | Queda de pressão bifásica | não | sim | — | 2 | B2 |
| 36 | PB-025 | TX-13 | Escoamento estrangulado em capilares e orifícios | não | sim | — | 2 | B2 |
| 37 | PB-026 | TX-14 | Convecção forçada interna | não | sim | — | 2 | B2 |
| 38 | PB-027 | TX-14 | Ebulição em escoamento | não | sim | — | 2 | B2 |
| 39 | PB-028 | TX-14 | Condensação em tubos | não | sim | — | 2 | B2 |
| 40 | PB-030 | TX-14 | Condução transiente e tempo de resfriamento de produtos | não | sim | — | 2 | B2 |
| 41 | PB-032 | TX-15 | Analogia de Chilton-Colburn e relação de Lewis | não | sim | — | 2 | B2 |
| 42 | PB-033 | TX-16 | Formulações de referência do ar úmido e da pressão de saturação | não | sim | — | 2 | B2 |
| 43 | PB-034 | TX-16 | Processos psicrométricos: SHR, fator de bypass, ponto de orvalho do aparelho | não | sim | — | 2 | B2 |
| 44 | PB-076 | TX-13 | Escoamento bifásico e transferência de calor em minicanais e microcanais (trocadores de microcanal) | não | sim | — | 2 | B2 |
| 45 | PB-077 | TX-14 | Ebulição e condensação de fluidos de baixo GWP (HFO, misturas zeotrópicas, R-290): domínio das correlações e bases de dados experimentais | não | sim | — | 2 | B2 |
| 46 | PB-079 | TX-16 | Ar úmido real: fatores de intensificação, coeficientes viriais e formulações de referência (TX-11.8, TX-16) | não | sim | — | 2 | B2 |
| 47 | PB-084 | TX-17 | Quando a CFD é necessária: verificação e validação de CFD em câmaras, expositores e cortinas de ar | não | sim | — | 2 | B3 |
| 48 | PB-002 | TX-27 | Incerteza típica dos instrumentos de campo por classe: manômetros, transdutores, pinças, termopares, vacuômetros | não | sim | — | 3 | B1 |
| 49 | PB-003 | TX-27 | Erros na medição de temperatura de tubo: contato, isolamento, condução, tempo de resposta | não | sim | — | 3 | B1 |
| 50 | PB-068 | TX-27 | Incerteza por Monte Carlo, incerteza de modelo e leituras correlacionadas: quando a primeira ordem do GUM não basta (TX-27.2; ARQ-04) | não | sim | — | 3 | B1 |
| 51 | PB-042 | TX-20 | Solubilidade e viscosidade de misturas de óleo e refrigerante | não | sim | — | 3 | B2 |
| 52 | PB-080 | TX-20 | Lubrificação de compressores com fluidos de baixo GWP: estabilidade química, desgaste e miscibilidade | não | sim | — | 3 | B2 |
| 53 | PB-036 | TX-22 | Desequilíbrio de tensão e redução de potência do motor | não | sim | — | 3 | B4 |
| 54 | PB-038 | TX-25 | Degelo sob demanda e detecção de geada | não | sim | — | 3 | B4 |
| 55 | PB-046 | TX-24 | Acionamento de compressores BLDC e PMSM e falhas do inversor | não | sim | — | 3 | B4 |
| 56 | PB-063 | TX-19 | Isolantes: condutividade envelhecida e normas de produto (LAC-15) | não | sim | — | 3 | B4 |
| 57 | PB-064 | TX-21 | Dispositivos de alívio de pressão e dimensionamento | não | sim | — | 3 | B4 |
| 58 | PB-089 | TX-19 | Materiais calóricos: termodinâmica da transição de fase, histerese e fadiga (TX-37.5) | não | sim | — | 3 | B4 |
| 59 | PB-090 | TX-21 | Fabricação e união de tubos e trocadores: brasagem, expansão mecânica, defeitos de fabricação e vazamentos (TX-21.10) | não | sim | — | 3 | B4 |
| 60 | PB-091 | TX-22 | Motores de ímãs permanentes em compressores: perdas, eficiência em carga parcial, desmagnetização | não | sim | — | 3 | B4 |
| 61 | PB-092 | TX-25 | Controle de capacidade e de superaquecimento com compressor de velocidade variável e válvula eletrônica: interação das malhas e estabilidade | não | sim | — | 3 | B4 |
| 62 | PB-093 | TX-26 | Instrumentos conectados: protocolos, sincronismo de tempo, qualidade e integridade dos dados de campo (TX-26.8) | não | sim | — | 3 | B4 |
| 63 | PB-094 | TX-28 | Estimação de estado e fusão de sensores para sensores virtuais: filtro de Kalman e variantes (TX-28.4) | não | sim | — | 3 | B4 |
| 64 | PB-010 | TX-31 | Classes de segurança: LFL, velocidade de queima, classe 2L, toxicidade; métodos de ensaio | não | sim | — | 4 | B1 |
| 65 | PB-014 | TX-30 | Falhas simultâneas e efeitos que se somam ou se cancelam | não | sim | — | 4 | B1 |
| 66 | PB-070 | TX-30 | Inventário de bases públicas de dados experimentais com falhas implantadas: equipamento, condições, instrumentos, incerteza e licença de uso (ARQ-06) | não | sim | — | 4 | B1 |
| 67 | PB-015 | TX-46 | Panorama dos métodos de FDD em HVAC&R | não | sim | — | 5 | B1 |
| 68 | PB-016 | TX-46 | Protocolos e métricas de avaliação de FDD de equipamentos unitários | não | sim | — | 5 | B1 |
| 69 | PB-017 | TX-46 | Residuais desacoplados e sensores virtuais | não | sim | — | 5 | B1 |
| 70 | PB-065 | TX-46 | Detecção de regime permanente antes do diagnóstico: detectores por média móvel e variância, janela, limiares e efeito nos falsos alarmes (TX-46.2; MET-005) | não | sim | — | 5 | B1 |
| 71 | PB-069 | TX-46 | Diagnóstico por consistência e falhas múltiplas: conflitos, diagnósticos mínimos, seleção da próxima medição pela entropia esperada (TX-46.13, TX-46.14; ARQ-05) | não | sim | — | 5 | B1 |
| 72 | PB-071 | TX-46 | Protocolo de coleta de casos de campo com causa confirmada: dados mínimos, instrumentos, confirmação da causa, anonimização e consentimento (ARQ-06; BCCT-08) | não | sim | — | 5 | B1 |
| 73 | PB-056 | TX-48 | Ontologias que o registro pode reaproveitar | não | sim | — | 5 | B3 |
| 74 | PB-057 | TX-50 | Integração numérica em tempo real e estabilidade | não | sim | — | 5 | B3 |
| 75 | PB-085 | TX-47 | Integração neuro-simbólica e verificação de afirmações de modelos de linguagem contra a base (TX-47.8; ARQ-08) | não | sim | — | 5 | B3 |
| 76 | PB-086 | TX-47 | Calibração de probabilidades de classificadores e incerteza em aprendizado de máquina (BCCT-12, §7.2.5) | não | sim | — | 5 | B3 |
| 77 | PB-087 | TX-48 | Proveniência e dados científicos FAIR para o registro (TX-48.3, TX-48.9; ARQ-09) | não | sim | — | 5 | B3 |
| 78 | PB-088 | TX-50 | Gêmeos digitais e modelos substitutos: domínio, identificabilidade e validação | não | sim | — | 5 | B3 |
| 79 | PB-058 | TX-40 | Vinho: temperatura, UR, luz e vibração (PQ-12). Não retoma a implementação das adegas | não | não | 2 | 4 | B5 |
| 80 | PB-039 | TX-39 | Propriedades de alimentos pela composição e fração de gelo (PQ-10) | não | não | 3 | 4 | B5 |
| 81 | PB-041 | TX-39 | Respiração em função da temperatura (PQ-11) | não | não | 3 | 4 | B5 |
| 82 | PB-050 | TX-35 | Métodos de carga térmica de climatização (PQ-20) | não | não | 3 | 4 | B5 |
| 83 | PB-044 | TX-43 | Dados climáticos de projeto para o Brasil (PQ-26) | não | não | 4 | 4 | B5 |
| 84 | PB-049 | TX-34 | Amônia e CO₂ transcrítico: arquiteturas e pressão ótima do resfriador de gás (PQ-19) | não | não | 4 | 4 | B5 |
| 85 | PB-054 | TX-49 | Registro das normas que a base cita, com edição e situação (vigente, cancelada, substituída) (PQ-27) | não | não | 4 | 5 | B5 |
| 86 | PB-102 | TX-58 | História dos métodos de diagnóstico e dos fluidos refrigerantes, com fontes primárias (TX-58.4, TX-58.7) | não | não | — | transversal | B5 |
| 87 | PB-097 | TX-53 | Legionella em torres e condensadores evaporativos: ecologia, fatores de crescimento e programas de controle (TX-53.2) | não | não | — | 1 | B5 |
| 88 | PB-098 | TX-54 | Estresse por frio no trabalho em câmaras: isolamento de vestimenta requerido e pausas de recuperação (TX-54.3) | não | não | — | 1 | B5 |
| 89 | PB-103 | TX-06 | Termodinâmica quântica e de sistemas pequenos: refrigeradores quânticos e limites fundamentais (TX-06.1, TX-09) | não | não | — | 1 | B5 |
| 90 | PB-060 | TX-18 | Ruído de condensadoras: potência sonora, propagação, limites (LAC-32) | não | não | — | 2 | B5 |
| 91 | PB-095 | TX-51 | Calor, ar e umidade em envoltórias de câmaras: condensação intersticial, limites do método de Glaser, simulação higrotérmica (TX-51.1, TX-51.2; LAC-15) | não | não | — | 2 | B5 |
| 92 | PB-040 | TX-39 | Tempo de congelamento | não | não | — | 4 | B5 |
| 93 | PB-047 | TX-32 | Refrigeração doméstica: circuitos, falhas típicas, ensaios | não | não | — | 4 | B5 |
| 94 | PB-048 | TX-33 | Expositores e cortinas de ar | não | não | — | 4 | B5 |
| 95 | PB-051 | TX-38 | Bombas de calor: desempenho sazonal e degelo | não | não | — | 4 | B5 |
| 96 | PB-052 | TX-42 | Indicadores de eficiência e conversões (LAC-33) | não | não | — | 4 | B5 |
| 97 | PB-059 | TX-41 | GWP por versão do IPCC e produtos de degradação (ACH-24) | não | não | — | 4 | B5 |
| 98 | PB-061 | TX-37 | Maturidade das tecnologias calóricas e termoelétricas | não | não | — | 4 | B5 |
| 99 | PB-096 | TX-52 | Circuitos secundários: curvas de bomba e do sistema, NPSH, baixo ΔT em água gelada, fluidos secundários (TX-52.1 a TX-52.4) | não | não | — | 4 | B5 |
| 100 | PB-100 | TX-56 | Carrocerias isotérmicas: coeficiente K, ensaio e envelhecimento; carga térmica na distribuição (TX-56.3, TX-56.4) | não | não | — | 4 | B5 |
| 101 | PB-101 | TX-57 | Tubos de calor e termossifões: limites de operação (capilar, sônico, de arrasto, de ebulição) (TX-57.2) | não | não | — | 4 | B5 |
| 102 | PB-012 | TX-45 | Toxicidade da amônia e asfixia pelo CO₂: limites de exposição e de concentração | não | não | — | 5 | B5 |
| 103 | PB-053 | TX-44 | Dados de falha de equipamentos e estratégias de manutenção | não | não | — | 5 | B5 |
| 104 | PB-099 | TX-55 | Vieses cognitivos no diagnóstico técnico e confiança calibrada na automação (TX-55.3, TX-55.6) | não | não | — | 5 | B5 |

