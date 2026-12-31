# Como estes dados foram extraídos

- `ensaios.json`: lido por programa do texto do NISTIR 7350, Apêndice D (duas colunas por página). Valores como texto, nas unidades impressas. Campo ausente quer dizer que a página não o traz ou que o programa não o leu: confira na página.
- `tabela-v1.json`: a versão 1 inteira, sem mudança de conteúdo. Todos os números são texto.
- `tabela-v1-resumo.csv`: separado por ponto e vírgula; `linha` é a posição em `linhas`, a partir de zero.

## Campo do ensaio e indicador da tabela

É a relação usada na v1. Com ela, as 192 magnitudes da v1 foram refeitas e conferem. Magnitude = ensaio com falha − ensaio sem falha da Condição #05 (p. 94), convertida.

| Indicador | Campo em `ensaios.json` | Conversão |
|---|---|---|
| temperatura-de-evaporacao | EVAPORATOR, Exit Sat. Temperature | diferença em °F ÷ 1,8 |
| temperatura-de-condensacao | CONDENSER, Inlet Sat. Temperature | ÷ 1,8 |
| superaquecimento-no-evaporador | EVAPORATOR, Exit Superheat | ÷ 1,8 |
| subresfriamento | CONDENSER, Exit Subcooling | ÷ 1,8 |
| diferenca-ar-evaporacao | RUNNING CONDITIONS, Indoor Dry-Bulb − EVAPORATOR, Exit Sat. | ÷ 1,8 |
| diferenca-condensacao-ar | CONDENSER, Inlet Sat. − RUNNING CONDITIONS, Outdoor Dry-Bulb | ÷ 1,8 |
| queda-de-temperatura-do-ar-no-evaporador | INDOOR UNIT, Evaporator Coil Temp Drop | ÷ 1,8 |
| aumento-de-temperatura-do-ar-no-condensador | OUTDOOR UNIT, Condensing Unit Temp Gain | ÷ 1,8 |
| temperatura-de-descarga | COMPRESSOR, Discharge Temperature | ÷ 1,8 |
| pressao-de-succao | COMPRESSOR, Suction Pressure | psi × 6894,757 |
| pressao-de-descarga | COMPRESSOR, Discharge Pressure | psi × 6894,757 |
| queda-de-pressao-na-linha-de-liquido | LIQUID LINE AND TXV, Liq-line Pressure Drop | psi × 6894,757 |
| potencia-do-compressor | COMPRESSOR, Comp Power Consumption | W |
| capacidade-frigorifica | OVERALL PERFORMANCE, Overall Capacity | Btu/h × 0,2930711 |
| vazao-massica | COMPRESSOR, Mass Flow Rate | lb/h × 1,259979 × 10⁻⁴ |
| cop-de-resfriamento | OVERALL PERFORMANCE, NET Cooling EER | Btu/(h·W) × 0,2930711 |

Fatores: NIST SP 811, Apêndice B, p. 61, 64, 66 e 67.
