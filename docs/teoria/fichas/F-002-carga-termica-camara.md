# F-002 · Carga térmica de câmara: produto, respiração, cargas internas, degelo e fechamento

- **Fonte:** base técnica "Bloco 5 de 6" enviada pelo Júlio (valores do ASHRAE Handbook Refrigeration, Ch. 19 e 24; NBR ISO/CIE 8995-1 para iluminação).
- **Enviado por:** Júlio, 2026-12-06
- **Situação:** Aplicada no código (só o domínio, ainda sem tela). Transmissão (Q_1) e infiltração (Q_2) entram como valores informados até os blocos delas virarem código.

## O que diz (resumo)

1. **Produto (Q_3):** sensível acima de t_f (c_1), latente (h_if) e sensível abaixo de t_f (c_2); potência pelo pull-down n: q = Q/(3.600·n), ou Q × 24/n por dia. CF de 0,67 (bovina) a 0,80 (carnes) para cargas quentes não uniformes. Siebel quando o produto não está tabelado: c_1 = 0,837 + 3,349·X_w, c_2 = 0,84 + 1,26·X_w, h_if = 334·X_w, t_f = −2 °C.
2. **Respiração:** q [kW] = m_est × R [mW/kg] / 10⁶ sobre todo o estoque; 1 mW/kg = 0,0864 kJ/(kg·dia). Zero em carnes, pescados, laticínios e congelados.
3. **Embalagens:** Σ m·c·ΔT (papelão 1,40–1,88; madeira 1,70–2,80, seca 1,34; plástico 1,60–1,68; vidro 0,84; aço 0,46 kJ/(kg·K)).
4. **Cargas internas (Q_4):** pessoas 272 − 6·t_i W (× 1,25 com entrada frequente); adegas por atividade (97, 117, 130–145 W); iluminação 2–6 (LED), 10–16, 20–32 W/m² (× 1,23 com reator); motores casos A, B e C; ventiladores 73,1 W/kW (preliminar); empilhadeiras 3–5 kW; anti-suor 50–100 / 100–300 W por porta.
5. **Degelo (Q_5):** implícito (não soma Q_5; divide por t_op 16–18 h) **ou** explícito (Q_5 = P × t_deg × N × f_retido, dividido pelas horas líquidas). Nunca os dois. Redução do evaporador: gás quente 3%, elétrico 5%, ar 8%, off-cycle 10%.
6. **Fechamento:** FS e t_op por perfil (resfriados, congelados, túneis, adegas com FS ≤ 10%).

## Comparação com o app antes

O app não calculava carga térmica (era a "Etapa 3, câmara fria e adega" em [pendencias.md](../pendencias.md)).

## Como ficou no código

`src/core/cargaTermica/` (produto, respiração, internas, degelo, fechamento, catálogo), catálogo em `src/data/produtos.json` com schema em `src/data/produtos.schema.json`. Regras em [regras-em-uso.md](../regras-em-uso.md), seção 11.

Travas contra dupla contagem:

| Trava | Regra |
|---|---|
| T1–T3 | Degelo implícito ou explícito: tipo único; ao ler dados, campo da outra abordagem é erro |
| T4 | Redução do evaporador só na seleção (`capacidadeMinimaEvaporador`), nunca em q_req |
| T5 | FS uma vez, no fechamento |
| T6 | CF só na parte sensível acima de t_f e só na potência (a energia não muda) |
| T7 | Casos do produto se excluem: sem congelar, congelando, já congelado |
| T8 | Respiração sobre o estoque, só em frutas, hortaliças e flores |
| T9 | Embalagem fora da massa do produto |
| T10 | Ventiladores estimados ou de catálogo, nunca os dois |
| T11 | Anti-suor em Q_4; resistência de degelo só em Q_5 |

Testes: `tests/carga-termica-produto.test.ts`, `-internas`, `-fechamento`, `-catalogo` (casos de teste: bovina 292.102 kJ / 6,762 kW; maçã 20.909 kJ/dia; ventilador estimado 19,014 kW).

## Pendências (P)

- **P1.** h_if do sorvete = 109 kJ/kg parece baixo (Siebel com ~60% de água daria ~200). Pode ser sorvete já parcialmente congelado. Fonte?
- **P2.** CF só na potência de dimensionamento, não na energia do dia (aplicado assim).
- **P3.** Redução do evaporador só na seleção (aplicado assim). Falta decidir se ela se soma ao t_op reduzido da abordagem implícita.
- **P4.** Respiração só tem valores a 0 °C. Acima de 2 °C o app avisa que fica subestimada; falta tabela por temperatura.
- **P5.** Fórmula 272 − 6·t só em câmaras; adega usa a tabela de atividade (aplicado assim).
- **P6.** Todos os valores do catálogo entram como "pendente" até serem conferidos contra a tabela ASHRAE original.

## Decisão do Júlio

2026-12-06: autorizou aplicar a especificação do Bloco 5 ("Pode fazer as alterações"). P2, P3 (parte da seleção) e P5 aplicados como propostos; P1, P4 e P6 seguem abertos. As perguntas para responder estão em [pendencias.md](../pendencias.md), itens 4 a 7.
