# Fluidos do app: lista, fontes e como incluir outro

Os valores saem do CoolProp 8.1.0. Cada fluido novo foi comparado com uma segunda tabela publicada (pressões em alguns pontos ou o ponto de ebulição a 1 atm, bolha e orvalho separados). Os pontos usados estão em `tools/fluidos_conferencia.py`.

- Diferença até 1,25 K: entra.
- De 1,25 a 2,3 K, ou sem segunda tabela, ou com duas tabelas que se contradizem: entra com aviso na P×T e na ficha.
- Acima de 2,3 K: fica de fora.

Os 26 fluidos que já estavam no app não mudaram de valor.

## O que é estimado

- O CoolProp não tem o parâmetro de alguns pares de componentes. Esses pares foram ajustados às tabelas publicadas (`PARES` em `tools/fluidos_lista.py`). Nas misturas usadas no ajuste, a segunda fonte não é uma prova independente.
- R-12B1, R-13B1, R-30, R-160, R-611, R-630 e R-631 só têm pressão de vapor (biblioteca `chemicals`). Sem densidade: a conta de SR na válvula avisa que não dá para fazer.
- Óleo, aplicação e "substitui" na ficha são referência geral, sem fonte por fluido.

## Lista

**Mais usados (já estavam no app) (26):** R-22, R-410A, R-32, R-454B, R-407C, R-134a, R-1234yf, R-1234ze(E), R-513A, R-404A, R-507A, R-448A, R-449A, R-452A, R-454C, R-455A, R-407A, R-407F, R-422D, R-427A, R-290 (propano), R-600a (isobutano), R-12, R-502, R-717 (amônia), R-744 (CO₂).

**Antigos (CFC, HCFC e históricos) (46):** R-11, R-13, R-12B1, R-13B1, R-21, R-113, R-114, R-115, R-123, R-124, R-141b, R-142b, R-30 (cloreto de metileno), R-40 (cloreto de metila), R-160 (cloreto de etila), R-610 (éter etílico), R-611 (formiato de metila), R-630 (metilamina), R-631 (etilamina), R-764 (dióxido de enxofre), R-400 (50/50), R-400 (60/40), R-401A, R-401B, R-401C, R-402A, R-402B, R-403B *, R-406A, R-408A, R-409A, R-409B, R-411A, R-411B, R-412A *, R-414A *, R-414B, R-415A, R-415B *, R-416A, R-418A *, R-420A *, R-500, R-501, R-503, R-509A.

**HFC e retrofits (53):** R-125, R-143a, R-152a, R-161 *, R-218, R-227ea, R-236ea, R-236fa, R-245ca, R-245fa, R-C318, R-365mfc *, R-407B, R-407D, R-407E, R-407G, R-407H, R-407I, R-410B, R-413A *, R-417A, R-417B, R-417C, R-419A *, R-419B, R-421A *, R-421B *, R-422A, R-422B *, R-422C, R-422E, R-423A, R-424A *, R-425A *, R-426A *, R-427C, R-428A, R-429A *, R-430A *, R-431A *, R-434A *, R-435A, R-437A, R-438A, R-439A, R-440A, R-442A, R-453A, R-458A, R-461A, R-462A, R-467A, R-512A.

**Novos de baixo GWP (HFO) (69):** R-1233zd(E), R-1224yd(Z), R-1336mzz(E), R-1336mzz(Z), R-1234ze(Z) *, R-1243zf *, R-1123 *, R-1132(E), R-1130(E), R-13I1, R-444A, R-444B, R-446A, R-447A, R-447B, R-448B, R-449B, R-449C, R-450A, R-451A, R-451B *, R-452B, R-452C, R-454A, R-454D, R-455B, R-455C, R-456A, R-457A, R-457B, R-457C, R-457D, R-459A, R-459B, R-460A, R-460B, R-460C *, R-463A *, R-464A *, R-465A, R-466A, R-468A, R-468B *, R-468C, R-471A, R-475A, R-475B *, R-476A, R-481A, R-482A, R-486A, R-488A *, R-491A, R-494A *, R-494B, R-495A, R-497A, R-498A, R-4101A, R-4102A, R-4103A, R-4104A, R-4105A, R-4106A, R-513B, R-514A, R-515A, R-515B, R-516A.

**Naturais (29):** R-1270 (propileno), R-600 (butano), R-601 (pentano), R-601a (isopentano), R-C270 (ciclopropano) *, R-E170 (éter dimetílico), R-718 (água), R-432A *, R-433A, R-433B, R-433C, R-433D, R-436A, R-436B, R-436C, R-441A, R-443A, R-477A, R-477B, R-483A, R-484A, R-490A, R-493A, R-493B, R-493C, R-499A, R-510A, R-511A, R-723.

**Ultrabaixa temperatura (17):** R-14, R-23, R-41, R-116, R-170 (etano), R-1150 (etileno), R-50 (metano) *, R-744A (óxido nitroso), R-469A, R-472A, R-472B, R-473A, R-487A, R-487B, R-496A, R-508A, R-508B.

\* com aviso no app.

## Fora do app

| Fluido | Motivo |
|---|---|
| R-403A | as tabelas publicadas discordam em mais de 3 K |
| R-405A | as tabelas publicadas discordam em cerca de 3 K |
| R-445A | o cálculo e o ponto de bolha publicado discordam em 9 K |
| R-470A | o cálculo e o ponto de bolha publicado discordam em 4 K |
| R-470B | o cálculo e o ponto de bolha publicado discordam em 6 K |
| R-474A | o cálculo e o ponto de bolha publicado discordam em 3 K |
| R-474B | o cálculo e o ponto de bolha publicado discordam em 4 K |
| R-478A | o cálculo e o ponto de bolha publicado discordam em 2 K |
| R-479A | o cálculo e o ponto de bolha publicado discordam em 4 K |
| R-479B | mesmo problema do R-479A |
| R-480A | o cálculo e o ponto de bolha publicado discordam em 10 K |
| R-489A | o cálculo e o ponto de bolha publicado discordam em 5 K |
| R-1132a | o cálculo e o ponto de ebulição publicado discordam em 3 K |
| R-504 | a tabela publicada discorda em 4 K do cálculo e não fecha com o próprio ponto de ebulição |
| R-505, R-506 | têm R-31, sem dado no CoolProp nem na biblioteca de pressão de vapor |
| Hidrogênio, hélio, neônio, nitrogênio, oxigênio, argônio | criogenia, fora do uso de refrigeração do app |

## Fontes

- UNEP/ASHRAE, folheto de novas designações: [outubro de 2026](https://www.ashrae.org/file%20library/professional%20development/ashrae-unep/unep---ashrae-factsheet--english.pdf) e [maio de 2025](https://revistadofrio.com.br/wp-content/uploads/2025/05/UNEP-ASHRAE.pdf) (composição, classe, ebulição).
- [BITZER A-540](https://bitzer.de/shared_media/html/a-540/en-GB/369747979369749515.html) (composição e substituições).
- [CERN, tabela P×T](https://detector-cooling.web.cern.ch/data/Refr.ptchart2.pdf); [Honeywell Genetron](https://www.rsd.net/fx/pdf/suite/honeywell_genetron/Genetron_All_Products_PT_Chart.pdf); [DuPont ISCEON](https://www.meiersupply.com/customer/docs/skudocs/Document_Links/Vendors/Chemours/R-417A/Press-Temp/k18311_ISCEON_pressure_temp_guide_eng.pdf); [Arkema R-408A](https://www.Arkema.com/files/live/sites/shared_arkema/files/downloads/fluorochemicals/forane-408a-thermodynamic-properties-english.pdf).
- [Hudson R-402A](https://www.hudsontech.com/pdfs/pt-charts/R-402A-Pressure-Temperature-Chart.pdf) e outras da mesma página; [Gasco R-424A](https://gasco-france.com/upload/documents/7/56-r424a-(rs44)-ft.pdf); fichas da Gas Servei (R-426A, [R-428A](https://gas-servei.com/wp-content/uploads/2024/06/Technical-data-sheet-R-428A-RS52-Gas-Servei-1-1.pdf), R-434A, R-453A).
- Wikipédia, List of refrigerants: só onde não havia tabela de fabricante (marcado como `Wikipedia` nos pontos).
- GWP de 100 anos: IPCC AR4, o mesmo dos fluidos antigos do app. ODP: Protocolo de Montreal.

## Como incluir outro fluido

1. `tools/fluidos_lista.py`: composição, classe e apelidos.
2. `tools/fluidos_conferencia.py`: pontos de uma segunda tabela publicada.
3. `tools/fluidos_campo.py`: textos da ficha.
4. Rodar, nesta ordem, `gerar_tabelas.py`, `gerar_info_fluidos.py` e `gerar_densidade.py` (precisa de `CoolProp==8.1.0` e `chemicals`). O gerador para se a diferença passar de 2,3 K.
5. `npm test`.
