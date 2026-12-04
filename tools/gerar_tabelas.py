"""Gera as tabelas de saturação (bolha e orvalho) de cada fluido com o CoolProp.

Saída: src/data/saturacao.json com pressão absoluta em kPa para cada °C.
Uso: python3 tools/gerar_tabelas.py
"""
import json, math, sys, pathlib
import CoolProp
import CoolProp.CoolProp as CP

FLUIDOS = [
    # id, nome CoolProp, rótulo, classe, tipo
    ("R22", "R22", "R-22", "A1", "puro"),
    ("R410A", "R410A.mix", "R-410A", "A1", "mistura"),
    ("R32", "R32", "R-32", "A2L", "puro"),
    ("R454B", "R454B.mix", "R-454B", "A2L", "mistura"),
    ("R407C", "R407C.mix", "R-407C", "A1", "mistura"),
    ("R134a", "R134a", "R-134a", "A1", "puro"),
    ("R1234yf", "R1234yf", "R-1234yf", "A2L", "puro"),
    ("R1234ze", "R1234ze(E)", "R-1234ze(E)", "A2L", "puro"),
    ("R513A", "R513A.mix", "R-513A", "A1", "mistura"),
    ("R404A", "R404A.mix", "R-404A", "A1", "mistura"),
    ("R507A", "R507A.mix", "R-507A", "A1", "mistura"),
    ("R448A", "R448A.mix", "R-448A", "A1", "mistura"),
    ("R449A", "R449A.mix", "R-449A", "A1", "mistura"),
    ("R452A", "R452A.mix", "R-452A", "A1", "mistura"),
    ("R454C", "R454C.mix", "R-454C", "A2L", "mistura"),
    ("R455A", "R455A.mix", "R-455A", "A2L", "mistura"),
    ("R407A", "R407A.mix", "R-407A", "A1", "mistura"),
    ("R407F", "R407F.mix", "R-407F", "A1", "mistura"),
    ("R422D", "R422D.mix", "R-422D", "A1", "mistura"),
    ("R427A", "R427A.mix", "R-427A", "A1", "mistura"),
    # R-438A ficou de fora: o CoolProp não tem o par binário R-32/isopentano.
    ("R290", "n-Propane", "R-290 (propano)", "A3", "puro"),
    ("R600a", "IsoButane", "R-600a (isobutano)", "A3", "puro"),
    ("R12", "R12", "R-12", "A1", "puro"),
    ("R502", "R502.mix", "R-502", "A1", "mistura"),
    ("R717", "Ammonia", "R-717 (amônia)", "B2L", "puro"),
    ("R744", "CarbonDioxide", "R-744 (CO₂)", "A1", "puro"),
]

TMIN, TMAX = -50, 70


def psat(nome, t_c, q):
    return CP.PropsSI("P", "T", t_c + 273.15, "Q", q, "HEOS::" + nome) / 1000.0


def preencher_lacunas(valores, tcrit):
    """Preenche falhas de convergência interpolando ln(P) contra 1/T.

    Lacunas internas são interpoladas; no fim da tabela, extrapola no máximo 6 K
    e nunca acima do ponto crítico. Devolve a lista e os índices estimados.
    """
    pontos = [(i, v) for i, v in enumerate(valores) if v is not None]
    estimados = []
    if len(pontos) < 2:
        return valores, estimados
    inv = lambda i: 1.0 / (TMIN + i + 273.15)
    for i, v in enumerate(valores):
        if v is not None:
            continue
        antes = [p for p in pontos if p[0] < i]
        depois = [p for p in pontos if p[0] > i]
        if antes and depois:
            a, b = antes[-1], depois[0]
        elif len(antes) >= 2 and i - antes[-1][0] <= 6 and (tcrit is None or TMIN + i < tcrit - 0.5):
            a, b = antes[-4] if len(antes) >= 4 else antes[-2], antes[-1]
        else:
            continue
        x = (inv(i) - inv(a[0])) / (inv(b[0]) - inv(a[0]))
        valores[i] = round(math.exp(math.log(a[1]) + x * (math.log(b[1]) - math.log(a[1]))), 2)
        estimados.append(i)
    return valores, estimados


def gerar():
    saida = {"fonte": f"CoolProp {CoolProp.__version__}", "unidade": "kPa absoluto", "tmin": TMIN, "fluidos": []}
    for fid, nome, rotulo, classe, tipo in FLUIDOS:
        bolha, orvalho, erros = [], [], 0
        for t in range(TMIN, TMAX + 1):
            try:
                pb = psat(nome, t, 0)
                po = psat(nome, t, 1) if tipo == "mistura" else pb
                bolha.append(round(pb, 2)); orvalho.append(round(po, 2))
            except Exception:
                # acima do ponto crítico ou falha de convergência
                bolha.append(None); orvalho.append(None); erros += 1
        try:
            tc = CP.PropsSI("Tcrit", "HEOS::" + nome) - 273.15
        except Exception:
            tc = None
        if tipo == "puro" and tc is not None:
            # acima do ponto crítico não existe saturação: deixa vazio
            bolha = [None if TMIN + i >= tc else v for i, v in enumerate(bolha)]
            orvalho = [None if TMIN + i >= tc else v for i, v in enumerate(orvalho)]
        bolha, est_b = preencher_lacunas(bolha, tc)
        orvalho, est_o = preencher_lacunas(orvalho, tc)
        estimados = sorted(set(est_b) | set(est_o))
        saida["fluidos"].append({"id": fid, "rotulo": rotulo, "classe": classe, "tipo": tipo,
                                 "tcrit": round(tc, 2) if tc else None,
                                 "estimados": [TMIN + i for i in estimados],
                                 "bolha": bolha, "orvalho": orvalho})
        print(f"{rotulo:20s} falhas={erros} estimados={[TMIN + i for i in estimados]} tc={tc}", file=sys.stderr)
    return saida


if __name__ == "__main__":
    dados = gerar()
    destino = pathlib.Path(__file__).resolve().parent.parent / "src" / "data" / "saturacao.json"
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")))
    print("gravado", destino, file=sys.stderr)
