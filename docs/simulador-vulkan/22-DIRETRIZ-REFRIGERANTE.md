# 22 — Diretriz permanente: representação científica do refrigerante

**Registrada em 2026-12-25 por decisão do proprietário.** Vale para as próximas etapas do simulador e para todo equipamento novo.

> [!IMPORTANT]
> Esta diretriz orienta a geometria e a futura implementação dos motores científicos. **Não autoriza implementar CFD nem novos cálculos termodinâmicos.** Cada motor científico pede autorização própria, fonte e teste. A BCCT continua a fonte oficial e não muda sem aprovação.

## 1. O que deverá ser representado

| Fenômeno | O que a geometria precisa prever desde já |
|---|---|
| Estados líquido, vapor e bifásico | volumes de fluido com identificador próprio, separados do metal |
| Compressão | câmara de cada cilindro, volume morto, válvulas e câmaras do cabeçote |
| Condensação | circuitos, passes e superfícies de troca do condensador, lado do ar separado |
| Expansão | orifício, sede, agulha e mistura na saída do elemento de expansão |
| Evaporação | distribuidor, circuitos, superfície de troca, gelo e degelo |
| Perdas de pressão | trajetos contínuos por trecho, com comprimentos, seções, curvas e restrições identificados |
| Transferência de calor | paredes com os dois lados (fluido ou ar) identificados |
| Escoamento | ordem e sentido dos trechos; entradas e saídas de cada volume |
| Interação com o óleo | cárter, nível, pescador, canais, arraste e retorno |

## 2. Regras

1. **Nível de fidelidade sempre visível:** ilustrativo, cinemático, físico simplificado ou quantitativo validado. Cor, seta ou partícula sem cálculo é **ilustrativa** e precisa dizer isso.
2. **Nenhum número sem origem.** Sem fonte, escrever "a confirmar".
3. **Geometria e física separadas.** O motor científico lê volumes, trajetos e áreas; o desenho lê estados. Nenhum dos dois duplica o outro.
4. **Estado vem da BCCT**, em leitura, enquanto não houver motor novo aprovado. O que ela cobre deve ser conferido em [`docs/teoria/`](../teoria/README.md), não presumido.
5. **Dimensão estimada ou proposta não vira entrada de cálculo quantitativo** sem ser medida ou confirmada.

## 3. Situação no MTZ80-9VI (2026-12-25)

- Há trajetos de gás **desenhados como anotação** (`trajetos`, em [`modelagem/compressor/mtz80.py`](../../modelagem/compressor/mtz80.py)), sem identificador de trecho e sem escoamento.
- **Ainda não há** volumes de fluido (câmaras, carcaça em baixa pressão, silenciosos, tubo de descarga, cárter de óleo além da forma ilustrativa).
- **Próximo requisito de geometria**, para quando for autorizado: criar essas regiões como peças `fluido`, com identificador e tipo de pressão, derivadas dos mesmos sólidos.
