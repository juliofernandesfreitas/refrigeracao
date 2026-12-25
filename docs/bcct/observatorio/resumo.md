# Observatório de Conhecimento Científico e Técnico · resumo geral

> Gerado por `tools/bcct/observatorio.ts` (`npm run bcct:gerar`) a partir do registro científico (`bcct/`), do compilador e das tabelas dos documentos de governança. **Não editar à mão** (BCCT-10 §7.5). Data de referência: 2026-12-25.

O Observatório lê o registro e mostra; ele não produz conhecimento nem promove nenhuma entrada (BCCT-10 §7.1). Painel interativo: [`painel.html`](painel.html). Dados: [`observatorio.json`](observatorio.json).

## Regras de leitura

- Sem percentual: os valores são contagens, sempre com o universo escrito (BCCT-10 §7.5, regras 1 e 2).
- As famílias de indicadores nunca se somam: maturidade documental não é conhecimento validado (BCCT-10 §1.4, regra 4).
- Verificação não é validação: X1, V3 e casos de verificação que passam não sobem a VC (BCCT-10 §1.3).
- O que não dá para medir automaticamente aparece como não verificável ou não computável, nunca como zero.
- Gerado do registro e dos documentos: ninguém edita estes relatórios à mão (BCCT-10 §7.5, regra 4).
- Nenhuma disciplina recebe rótulo de fim: o mapa cresce sem teto (BCCT-09 §13).

## Os 21 indicadores (BCCT-10 §7.7)

As famílias não se somam. “No plano” é o valor contado à mão em 2026-12-09, antes do registro existir.

| # | Família | Indicador | Universo | Valor calculado | No plano (2026-12-09) |
|---|---|---|---|---|---|
| I-01 | Mapa | Disciplinas por grau D | 58 disciplinas da taxonomia no registro (bcct/taxonomia/) | D3: 27 · D4: 31, de 58 disciplinas | 31 em D4, 27 em D3 |
| I-02 | Mapa | Subdisciplinas com código | Nós TX-nn.m da taxonomia no registro | 542 subdisciplinas com código TX-nn.m, em 58 disciplinas | 542 |
| I-03 | Mapa | Subdisciplinas em D5 ou mais | 542 subdisciplinas | 3 de 542 subdisciplinas (TX-07.5, TX-27.2, TX-46.2) | 3 (TX-07.5, TX-27.2, TX-46.2) |
| I-04 | Mapa | Lacunas da taxonomia: âncoras sem entrada | 486 âncoras de pesquisa em 165 nós | 456 de 486 âncoras estão em nós sem nenhuma entrada do registro; 30 estão em nós que têm entrada (o que não quer dizer que a âncora foi pesquisada) | Não computável (o registro não existe) |
| I-05 | Documental | Entradas por tipo e por estado E | 36 entradas de conhecimento do registro (fora fontes, taxonomia e oportunidades) | por tipo: CPT: 1 · EQ: 2 · MOD: 1 · PRP: 1 · GRZ: 20 · CST: 1 · RIN: 1 · CAU: 5 · CV: 4 · EXP: 0; por estado E: E0: 0 · E1: 3 · E2: 21 · E3: 12; de 36 entradas | 0 (o registro não existe) |
| I-06 | Documental | Equações com checagem dimensional aprovada | 2 entradas EQ | 2 de 2 equações, com 6 formas conferidas sem erro de dimensão | 0 |
| I-07 | Documental | Modelos com domínio de validade | 1 entrada MOD | 1 de 1 modelos com validade escrita; 0 com domínio estruturado (variáveis e intervalos); declarar o domínio não demonstra cobertura | 0 |
| I-08 | Documental | Fichas de teoria | docs/teoria/fichas/ | 3 fichas (F-001, F-002, F-007) | 3 (F-001, F-002, F-007) |
| I-09 | Documental | Itens do app por fundamentação F | 130 itens do inventário (BCCT-02) | F0: 3 · F1: 26 · F2: 25 · F3: 17 · F4: 51 · F5: 8, de 130 itens | F0: 3 · F1: 26 · F2: 25 · F3: 17 · F4: 51 · F5: 8 |
| I-10 | Documental | Referências verificadas no registro de fontes | 25 fontes registradas (bcct/fontes/) | acesso direto 21, transcrição 0, por citação 1, alvo (não consultada) 3; 21 com hash do original; 12 com avaliação nos sete critérios do BCCT-06 §4.4; de 25 fontes | Não computável (o registro de fontes não existe; nesta revisão nenhuma fonte nova foi aberta) |
| I-11 | Científico | Itens do app por nível de verificação V | 130 itens do inventário | V0: 14 · V1: 68 · V2: 34 · V3: 14 · V4: 0 · V5: 0, de 130 itens | V0: 14 · V1: 68 · V2: 34 · V3: 14 |
| I-12 | Científico | Itens do app com validação V4 ou V5 | 130 itens do inventário | 0 de 130 itens | 0 |
| I-13 | Científico | Itens do app por confiabilidade | 130 itens do inventário | A: 30 · B: 40 · C: 41 · D: 17 · E: 2, de 130 itens | A: 30 · B: 40 · C: 41 · D: 17 · E: 2 |
| I-14 | Científico | Entradas por nível VC e casos de validação por grau de independência | 36 entradas de conhecimento; 14 casos CV executados | entradas: VC0: 35 · VC1: 1 · VC2: 0 · VC3: 0; casos por independência: experimento: 1 · implementacao: 8 · modelo: 5; casos por classe de comparação: validacao-empirica: 1 · verificacao-computacional: 8 · verificacao-cruzada: 5; 14 de 14 casos passaram | 0 |
| I-15 | Governança | Itens do app com autorização AL e entradas com A1 | 130 itens em uso no app; 36 entradas do registro | itens: AL 130 de 130 (por definição, BCCT-12 §4.6: tudo o que o app usava antes da governança é legado); entradas: A0: 36 · A1: 0 · AL: 0 | AL: todos os que estão no app · A1: 0 (a porta ainda não existe) |
| I-16 | Pesquisa | Lacunas, achados e perguntas do Programa A | BCCT-01, BCCT-03 e BCCT-07 | 34 LAC (P1: 2 · P2: 9 · P3: 17 · P4: 6); 27 ACH (S2: 6 · S3: 16 · S4: 5); 30 PQ (onda 1: 5 · onda 2: 8 · onda 3: 9 · onda 4: 8); 2 delas citadas por entradas do registro | 34 LAC · 26 ACH · 30 PQ; nenhuma PQ registrada como respondida |
| I-17 | Pesquisa | Investigações do Programa B por situação | 104 investigações PB registradas (BCCT-11 §7) | 104 propostas, por ciclo: B1: 25 · B2: 26 · B3: 11 · B4: 15 · B5: 27; 4 citadas por entradas do registro | 104 propostas (64 da versão 1 e 40 novas: PB-065 a PB-104), em 5 ciclos; concluídas: 0 |
| I-18 | Pesquisa | Contradições abertas | BCCT-10 §6.1 e relações contradiz do registro | 7 na matriz (§6.1) e 0 relações contradiz no registro | 7 |
| I-19 | Aplicação | Oportunidades por estado | 18 OPO registradas (BCCT-10 §5.3); 1 com entrada no registro | registrada: 17 · analisada: 1 · priorizada: 0 · aprovada: 0 · implementada: 0 · descartada: 0, de 18 oportunidades; o estado do registro tem precedência sobre o da tabela | 18 registradas; 0 analisadas, priorizadas ou descartadas (BCCT-11, §15.3) |
| I-20 | Aplicação | Conhecimento sem aplicação prática | 33 entradas com E ≥ E2 | 33 de 33 entradas documentadas não têm uso no app (U0); cada uma é candidata a oportunidade, nunca obrigação | Não computável até o registro; hoje, lista manual na seção 5.2 |
| I-21 | Evolução | Diferença entre versões | 6 instantâneos do registro (J, K, K+, K+ final, L, R) | J → K: 27 criadas, 0 retiradas, 0 mudanças de estado; K → K+: 0 criadas, 0 retiradas, 1 mudanças de estado; K+ → K+ final: 0 criadas, 0 retiradas, 0 mudanças de estado; K+ final → L: 1 criadas, 0 retiradas, 0 mudanças de estado; L → R: 13 criadas, 0 retiradas, 0 mudanças de estado | Não computável; hoje, os históricos de cada documento |

### Notas dos indicadores

- **I-01.** O grau D mede o desdobramento do mapa, não o conhecimento: o mapa cresce sem que nada tenha sido pesquisado.
- **I-04.** A âncora conta como coberta quando o nó dela (ou um descendente) é citado por alguma entrada. Isso é um limite superior: a entrada pode tratar de outra âncora do mesmo nó.
- **I-06.** Consistência dimensional não é prova física: uma fórmula pode ter as dimensões certas e estar errada.
- **I-10.** Acesso direto quer dizer que alguém abriu o documento; não quer dizer que cada valor citado foi conferido. A conferência de cada local está nas entradas.
- **I-11.** V1 a V3 são verificação (o código faz o que a fonte diz); só V4 e V5 validam.
- **I-14.** Um caso de verificação que passa não é validação. Só a classe “validação empírica” (grau experimento ou campo) sobe a VC, e a VC vale só no escopo demonstrado.
- **I-15.** AL não é aprovação retroativa. A1 só existe com ficha e decisão registrada do Júlio; o Observatório não promove ninguém.
- **I-16.** Os documentos não têm campo de situação para LAC, ACH e PQ: “respondida” ou “fechada” não é computável. Citação pelo registro não quer dizer que a pendência foi resolvida.
- **I-17.** O BCCT-11 não tem campo de situação por investigação: “concluída” não é computável e não é inferida da citação.
- **I-19.** Nenhuma oportunidade é implementada sem aprovação do Júlio (BCCT-11 §15.4).
- **I-20.** Conhecimento sem aplicação não é defeito: a diretriz pede conhecimento antes da funcionalidade.

## Alertas (BCCT-10 §7.4)

| ID | Alerta | Gravidade | Situação | Ocorrências | Como se confere |
|---|---|---|---|---|---|
| AL-01 | Item ou entrada usada por cálculo do app com confiabilidade D ou E | aviso | ocorrência de legado | TER-005 (D, AL); MET-004 (D, AL); MET-006 (D, AL); CIC-004 (D, AL); CIC-006 (D, AL); DIA-003 (D, AL); DIA-004 (D, AL); DIA-006 (D, AL); SIM-001 (D, AL); SIM-002 (D, AL); CTE-016 (D, AL); CTE-018 (D, AL); ADG-010 (D, AL); SEL-003 (D, AL); SEL-004 (E, AL); SEL-005 (D, AL); SEL-008 (E, AL); SEL-009 (D, AL); CMP-001 (D, AL) | itens do BCCT-02 com C = D ou E (19 de 130): aviso de legado, dívida conhecida; entrada nova em uso (U1) com natureza heurística, hipótese ou não validada seria erro (0) |
| AL-02 | Entrada A1 sem o mínimo da classe; funcionalidade usando entrada A0 | erro | sem ocorrência | — | diagnósticos de autorização do compilador (camada autorização) |
| AL-03 | Pontuação heurística exibida como probabilidade | erro | sem ocorrência | — | varredura textual de apoio em src/ e netlify/, linha a linha: pontuação multiplicada por 100 (também em largura de barra), linha que fala da pontuação e tem o sinal de porcentagem, e texto de nota, índice ou hipótese com número seguido do sinal de porcentagem. Exceção só por linha exata (EXCECOES_PONTUACAO_PERCENTUAL, hoje vazia): as três ocorrências de legado foram corrigidas no ACH-27 com aprovação do Júlio (2026-12-23). Probabilidade apresentada sem esses padrões textuais escapa da varredura; a verificação completa é a revisão humana da tela. |
| AL-04 | Relação causal sem evidência contrária | aviso | com ocorrência | CAU-0003: cau-sem-evidencia-contra; CAU-0004: cau-sem-evidencia-contra; CAU-0005: cau-sem-evidencia-contra | diagnóstico cau-sem-evidencia-contra do compilador |
| AL-05 | Regra de diagnóstico sem caso de validação | aviso | com ocorrência | RIN-0001 | entradas RIN sem caso CV que as verifique ou valide (1 RIN no registro) |
| AL-06 | Entrada cuja única fonte é uma resposta de IA | erro | sem ocorrência | — | fontes de cada entrada × tipo e autor da fonte; o esquema de fontes não tem tipo para resposta de IA, e revisão R2/R3 por IA é recusada pelo compilador |
| AL-07 | Fonte sem licença registrada | erro | sem ocorrência | — | campo licenca das 25 fontes. Trecho reproduzido além do permitido não é verificável automaticamente. |
| AL-08 | Norma citada cancelada ou substituída | aviso | sem ocorrência | — | campo situacao das fontes e diagnóstico fonte-substituida |
| AL-09 | Contradição aberta há mais de 90 dias | aviso | sem ocorrência | — | as contradições do §6.1 estão na matriz desde 2026-12-09 (primeira versão do BCCT-10); na data de referência (2026-12-25) são 16 dias, limite inferior da idade de cada uma |
| AL-10 | ID citado que não existe; ID duplicado | erro | sem ocorrência | — | diagnósticos estruturais do compilador |
| AL-11 | Comentário BCCT: no código apontando para entrada inexistente | erro | sem ocorrência | — | diagnósticos marcador-inexistente e teste-id-inexistente do compilador |
| AL-12 | Texto de relatório com percentual de disciplina ou rótulo de fim aplicado à ciência | erro | sem ocorrência | — | termosProibidos() em cada relatório gerado (os termos estão listados no BCCT-10 §7.4); com termo encontrado, o teste do Observatório falha e nada é aceito |

## Compilador do registro

0 erros, 8 avisos e 1 informações no registro atual. Por código:

- `aviso:cau-sem-evidencia-contra`: 3
- `aviso:grandeza-classe-dimensional`: 2
- `aviso:incerteza-da-referencia-a-confirmar`: 1
- `aviso:rin-nao-discrimina`: 1
- `aviso:vc-nao-confirmada`: 1
- `info:vc-parcial`: 1

## Comparação com o aplicativo original

Dois universos diferentes, lado a lado e nunca somados: **130 itens do inventário do app original (BCCT-02), todos em uso com autorização AL** e **36 entradas de conhecimento do registro científico (bcct/)**. Os itens do app são o que ele já usava antes da governança; as entradas são o conhecimento formalizado desde a etapa K.

| Escala | App original (itens) | Registro (entradas) |
|---|---|---|
| Fundamentação F / conteúdo E | F0: 3 · F1: 26 · F2: 25 · F3: 17 · F4: 51 · F5: 8 | E0: 0 · E1: 3 · E2: 21 · E3: 12 |
| Verificação V / validação científica VC | V0: 14 · V1: 68 · V2: 34 · V3: 14 · V4: 0 · V5: 0 | VC0: 35 · VC1: 1 · VC2: 0 · VC3: 0 |
| Confiabilidade / natureza | A: 30 · B: 40 · C: 41 · D: 17 · E: 2 | consolidado: 27 · correlacao-empirica: 6 · modelo-aproximado: 3 |
| Autorização | AL: 130 | A0: 36 · A1: 0 · AL: 0 |
| Execução / uso | todos em uso | X0: 36 · X1: 0; U0: 36 · U1: 0 |
| Revisão | — | R0: 36 · R1: 0 · R2: 0 · R3: 0 |
| Disciplinas com nó principal | 19 de 58 | 8 de 58 |

F e E não são a mesma escala, nem V e VC: a tabela as põe na mesma linha só porque respondem a perguntas parecidas (de onde vem, se foi mostrado contra a realidade).

## Escala C por disciplina

C calculado: o mais alto entre os itens do app e as entradas do registro com nó principal na disciplina (BCCT-10 §1.5 e §1.6). C escrito: o da matriz do BCCT-10 §4, que inclui documentos fora do registro (C3 por documento equivalente não é computável aqui).

| Disciplina | D | Itens do app | Entradas (nó principal) | C calculado | C escrito no BCCT-10 §4 | Por quê |
|---|---|---|---|---|---|---|
| [TX-01](disciplinas/TX-01.md) Matemática pura e aplicada | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-02](disciplinas/TX-02.md) Probabilidade e estatística | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-03](disciplinas/TX-03.md) Métodos numéricos e computação científica | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-04](disciplinas/TX-04.md) Modelagem matemática e teoria de sistemas | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-05](disciplinas/TX-05.md) Física clássica | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-06](disciplinas/TX-06.md) Física moderna e da matéria condensada | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-07](disciplinas/TX-07.md) Termodinâmica clássica | D4 | 4 | 6 | C5 | C5 | 4 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-08](disciplinas/TX-08.md) Termodinâmica estatística e teoria cinética | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-09](disciplinas/TX-09.md) Termodinâmica do não equilíbrio e da irreversibilidade | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-10](disciplinas/TX-10.md) Química física | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-11](disciplinas/TX-11.md) Propriedades termofísicas e equações de estado | D4 | 7 | 3 | C6 | C6 | TER-001, TER-002, TER-006 verificados contra referência independente (V3 ou mais) |
| [TX-12](disciplinas/TX-12.md) Mecânica dos fluidos | D4 | 5 | 1 | C6 | C6 | EQU-006, CTE-009 verificados contra referência independente (V3 ou mais) |
| [TX-13](disciplinas/TX-13.md) Escoamento multifásico | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-14](disciplinas/TX-14.md) Transferência de calor | D4 | 7 | 0 | C5 | C5 | 7 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-15](disciplinas/TX-15.md) Transferência de massa | D4 | 1 | 0 | C5 | C5 | 1 item do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-16](disciplinas/TX-16.md) Psicrometria e ar úmido | D4 | 8 | 3 | C6 | C6 | PSI-001, PSI-002, PSI-003, PSI-004, PSI-005, PSI-006 verificados contra referência independente (V3 ou mais) |
| [TX-17](disciplinas/TX-17.md) Dinâmica dos fluidos computacional | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-18](disciplinas/TX-18.md) Acústica e vibrações | D3 | 0 | 0 | C2 | C3 | desdobrada até D3 na taxonomia |
| [TX-19](disciplinas/TX-19.md) Ciência dos materiais | D4 | 1 | 0 | C5 | C5 | 1 item do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-20](disciplinas/TX-20.md) Tribologia e lubrificação | D4 | 1 | 0 | C5 | C5 | 1 item do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-21](disciplinas/TX-21.md) Engenharia mecânica | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-22](disciplinas/TX-22.md) Engenharia elétrica | D4 | 3 | 3 | C5 | C5 | 3 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-23](disciplinas/TX-23.md) Eletrônica analógica e digital | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-24](disciplinas/TX-24.md) Eletrônica de potência | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-25](disciplinas/TX-25.md) Teoria de controle | D4 | 3 | 0 | C5 | C5 | 3 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-26](disciplinas/TX-26.md) Automação industrial e sistemas conectados | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-27](disciplinas/TX-27.md) Metrologia | D4 | 8 | 12 | C6 | C6 | MET-001, MET-002, MET-008 verificados contra referência independente (V3 ou mais) |
| [TX-28](disciplinas/TX-28.md) Instrumentação e sensores | D4 | 0 | 0 | C2 | C2 | desdobrada até D4 na taxonomia |
| [TX-29](disciplinas/TX-29.md) Engenharia térmica e de energia | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-30](disciplinas/TX-30.md) Engenharia frigorífica: ciclos, componentes e sistemas | D4 | 50 | 7 | C5 | C5 | 50 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-31](disciplinas/TX-31.md) Fluidos refrigerantes | D4 | 2 | 0 | C5 | C5 | 2 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-32](disciplinas/TX-32.md) Refrigeração doméstica | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-33](disciplinas/TX-33.md) Refrigeração comercial | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-34](disciplinas/TX-34.md) Refrigeração industrial | D3 | 0 | 0 | C2 | C3 | desdobrada até D3 na taxonomia |
| [TX-35](disciplinas/TX-35.md) Climatização e AVAC | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-36](disciplinas/TX-36.md) Criogenia | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-37](disciplinas/TX-37.md) Tecnologias emergentes e alternativas de refrigeração | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-38](disciplinas/TX-38.md) Bombas de calor e recuperação de calor | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-39](disciplinas/TX-39.md) Ciência de alimentos e conservação pelo frio | D4 | 3 | 0 | C5 | C5 | 3 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-40](disciplinas/TX-40.md) Conservação de outros bens perecíveis | D3 | 4 | 0 | C5 | C5 | 4 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-41](disciplinas/TX-41.md) Engenharia ambiental e clima | D3 | 2 | 0 | C5 | C5 | 2 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-42](disciplinas/TX-42.md) Eficiência energética e gestão de energia | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-43](disciplinas/TX-43.md) Meteorologia e climatologia aplicadas | D3 | 2 | 0 | C5 | C5 | 2 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-44](disciplinas/TX-44.md) Engenharia de confiabilidade e manutenção | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-45](disciplinas/TX-45.md) Engenharia de segurança | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-46](disciplinas/TX-46.md) Detecção e diagnóstico de falhas | D4 | 15 | 1 | C5 | C5 | 15 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-47](disciplinas/TX-47.md) Inteligência artificial aplicada à engenharia | D4 | 4 | 0 | C5 | C5 | 4 itens do app em uso (AL); executável sem entrada formalizada é dívida (BCCT-10 §1.6, regra 2) |
| [TX-48](disciplinas/TX-48.md) Engenharia do conhecimento e informação científica | D4 | 0 | 0 | C2 | C3 | desdobrada até D4 na taxonomia |
| [TX-49](disciplinas/TX-49.md) Normalização, regulação e legislação técnica | D3 | 0 | 0 | C2 | C3 | desdobrada até D3 na taxonomia |
| [TX-50](disciplinas/TX-50.md) Simulação computacional de sistemas | D4 | 0 | 0 | C2 | C3 | desdobrada até D4 na taxonomia |
| [TX-51](disciplinas/TX-51.md) Física das edificações e construção frigorífica | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-52](disciplinas/TX-52.md) Hidráulica e sistemas de fluido secundário | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-53](disciplinas/TX-53.md) Microbiologia aplicada | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-54](disciplinas/TX-54.md) Fisiologia térmica humana | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-55](disciplinas/TX-55.md) Fatores humanos e ergonomia | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-56](disciplinas/TX-56.md) Refrigeração para transporte | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-57](disciplinas/TX-57.md) Gerenciamento térmico de sistemas | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |
| [TX-58](disciplinas/TX-58.md) História da ciência e da tecnologia do frio | D3 | 0 | 0 | C2 | C2 | desdobrada até D3 na taxonomia |

Divergências entre o C calculado e o escrito: 5 de 58 disciplinas (TX-18 C2 × C3, TX-34 C2 × C3, TX-48 C2 × C3, TX-49 C2 × C3, TX-50 C2 × C3).
C3 escrito com C2 calculado: o BCCT-10 conta texto fora do registro (especificações, fichas, documentos de bloco) como “documento equivalente”; o Observatório só enxerga o registro. A divergência fica até essas fontes virarem entradas.

## Linha do tempo

| Instantâneo | Data | Commit | Entradas (todas) | Erros | Avisos | Arestas | Casos CV (passaram) | Evidências | npm test | Testes BCCT | Adversariais |
|---|---|---|---|---|---|---|---|---|---|---|---|
| J | 2026-12-09 | `0a85d93` | 0 | — | — | — | — (—) | — | 903 | 65 | 0 |
| K | 2026-12-10 | `5ab7803` | 40 | 0 | 5 | 179 | 14 (14) | — | 950 | 112 | 0 |
| K+ | 2026-12-10 | `be76973` | 40 | 0 | 6 | 182 | 14 (14) | 24 | 1018 | 180 | 68 |
| K+ final | 2026-12-13 | `1530c7c` | 40 | 0 | 8 | 187 | 14 (14) | 22 | 1063 | 225 | 112 |
| L | 2026-12-17 | `dc8cc5e` | 98 | 0 | 8 | 189 | 14 (14) | 22 | 1136 | 298 | 132 |
| R | 2026-12-25 | árvore de trabalho na geração | 120 | 0 | 8 | 247 | 14 (14) | 22 | 1733 | 625 | 132 |

Na última medição, 7 dos 1733 testes são falhas esperadas (`it.fails`): lacunas conhecidas, que não contam como aprovadas.

Testes medidos num contêiner de nuvem: as durações não descrevem o desempenho no celular. Procedência de cada linha em [`historico.json`](historico.json) e em [`diferencas.md`](diferencas.md).

## Outros relatórios

- [Páginas por disciplina](disciplinas/) (58)
- [Diferenças entre versões](diferencas.md)
- [Fila de pesquisa](fila-de-pesquisa.md)
- [Painel interativo](painel.html)

