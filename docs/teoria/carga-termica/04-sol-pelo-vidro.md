# Sol que atravessa o vidro da adega

**Estado:** aprovado pelo Júlio em 2027-01-01 e somado na carga como parcela sensível, em `src/core/adega/solVidro.ts`. Precisa da latitude (cidade ou GPS); sem ela o app não soma e avisa.

## Fórmula

Q_sol [kJ/dia] = 3,6 × A × FS × H

- A: área de vidro (m²); FS: fator solar do vidro (SHGC), fração da radiação que vira calor dentro; H: radiação na parede num dia limpo (Wh/m²·dia).
- H vem da soma, a cada 6 minutos, de direta + metade da difusa do céu + metade do refletido pelo chão (refletância 0,2), para parede vertical.
- Direta: τ_b = a₀ + a₁·e^(−k/cos θz), com A em km:
  a₀ = 0,95·[0,4237 − 0,00821(6 − A)²]; a₁ = 0,98·[0,5055 + 0,00595(6,5 − A)²]; k = 1,02·[0,2711 + 0,01858(2,5 − A)²].
- Difusa: τ_d = 0,271 − 0,294·τ_b.
- Dia: o de maior H entre os dias 21 de dezembro, janeiro, fevereiro e março (mesma estação do clima de projeto).
- No **teto de vidro**, H é a radiação horizontal.

## Fontes e o que falta

| Item | Fonte | Situação |
|---|---|---|
| τ_b e fatores do clima tropical | Hottel (1976), conforme a documentação da biblioteca [pysolorie](https://pysolorie.readthedocs.io/en/stable/reference/pysolorie.atmospheric_transmission.html) | Lido no resumo da busca, não no artigo |
| τ_d | Liu e Jordan (1960) | **A confirmar** na fonte; conhecido, mas não achado na busca |
| FS comum 0,81 e duplo claro 0,70 | [WBDG, Windows and Glazing](https://www.wbdg.org/resources/windows-and-glazing) | Lido no resumo da busca; outra fonte (Penn State) dá 0,86 e 0,76 no centro do vidro |
| FS dos demais | — | **Sem fonte.** Usa o teto: laminado como o comum; duplo com argônio, Low-E e triplo como o duplo claro. Low-E de controle solar deixa passar bem menos: use o valor do fabricante |

## Conferência feita (2027-01-01)

H calculado × Open-Meteo, dia mais limpo de 7 a 31/12/2026 em Belo Horizonte, Recife, Curitiba e Cuiabá, quatro faces: diferença de −13% a +9%. É comparação com dados de modelo de tempo, não com medição.

Limitações: não considera sombra de prédio, beiral, película nem cortina; é média do dia, e não o pico da tarde; com vidro em mais de uma face, soma o pior mês de cada uma (lado seguro); o teto de vidro não foi comparado.

## Decisão

Fórmula aprovada, e valor do vidro claro quando não houver o do fabricante (Júlio, 2027-01-01). Os itens "a confirmar" da tabela continuam abertos.
