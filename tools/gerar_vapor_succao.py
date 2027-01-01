"""Propriedades para corrigir a capacidade do compressor pelo ponto de trabalho.

Saída: src/data/capacidade-ponto.json. Para cada fluido do catálogo de compressores, de 1 em 1 °C:
densidade (kg/m³) e entalpia (kJ/kg) do vapor saturado na evaporação (orvalho) e entalpia do líquido saturado (bolha).
Uso: python3 tools/gerar_vapor_succao.py   (pip install CoolProp==8.1.0)
"""
import json, pathlib
import CoolProp
import CoolProp.CoolProp as CP

FLUIDOS = {"R-134a": "R134a", "R-404A": "R404A.mix", "R-22": "R22", "R-410A": "R410A.mix", "R-290": "n-Propane", "R-600a": "IsoButane"}
EVAP, LIQ = range(-40, 21), range(0, 61)


def curva(f, o, q, faixa, casas, div=1):
    """Pontos em que o CoolProp não converge (misturas) são interpolados entre os vizinhos."""
    v = []
    for t in faixa:
        try: v.append(CP.PropsSI(o, "T", t + 273.15, "Q", q, f) / div)
        except ValueError: v.append(None)
    bons = [i for i, x in enumerate(v) if x is not None]
    assert bons[0] == 0 and bons[-1] == len(v) - 1 and max(b - a for a, b in zip(bons, bons[1:])) <= 4, f
    for a, b in zip(bons, bons[1:]):
        for i in range(a + 1, b): v[i] = v[a] + (v[b] - v[a]) * (i - a) / (b - a)
    if len(bons) < len(v): print(f, o, "interpolados:", len(v) - len(bons))
    return [round(x, casas) for x in v]


saida = {"fonte": f"CoolProp {CoolProp.__version__}", "evapMin": EVAP[0], "liqMin": LIQ[0], "fluidos": {}}
for nome, cp in FLUIDOS.items():
    f = "HEOS::" + cp
    saida["fluidos"][nome] = {"rhoV": curva(f, "D", 1, EVAP, 3), "hV": curva(f, "H", 1, EVAP, 2, 1000), "hL": curva(f, "H", 0, LIQ, 2, 1000)}
pathlib.Path(__file__).parent.parent.joinpath("src/data/capacidade-ponto.json").write_text(json.dumps(saida, separators=(",", ":")) + "\n")
