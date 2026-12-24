"""Gera a densidade do líquido saturado (ponto de bolha) de cada fluido com o CoolProp.

Saída: src/data/densidade-liquido.json com kg/m³ para cada °C (de cada fluido, começando no mesmo tmin de saturacao.json).
Os fluidos sem equação de densidade (SO_PRESSAO) ficam de fora: rode gerar_tabelas.py antes.
Usada para calcular a perda de pressão (e de SR) numa subida da linha de líquido.
Uso: python3 tools/gerar_densidade.py
"""
import json, sys, pathlib
import CoolProp
import CoolProp.CoolProp as CP
from gerar_tabelas import FLUIDOS, SO_PRESSAO, TMIN, TMAX, estado, registrar_pares


def densidade(nome, t_c):
    return CP.PropsSI("Dmass", "T", t_c + 273.15, "Q", 0, "HEOS::" + nome)


def preencher(valores):
    """Preenche lacunas internas por interpolação linear (densidade varia suave com a temperatura)."""
    pontos = [(i, v) for i, v in enumerate(valores) if v is not None]
    for i, v in enumerate(valores):
        if v is not None:
            continue
        antes = [p for p in pontos if p[0] < i]
        depois = [p for p in pontos if p[0] > i]
        if antes and depois:
            (ia, va), (ib, vb) = antes[-1], depois[0]
            valores[i] = round(va + (vb - va) * (i - ia) / (ib - ia), 1)
    return valores


def novos():
    registrar_pares()
    tabelas = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src/data/saturacao.json").read_text())
    for f in tabelas["fluidos"]:
        if f["grupo"] == "comum" or f["id"] in SO_PRESSAO:
            continue
        st, vals = estado(f["id"]), []
        for i, p in enumerate(f["bolha"]):
            try:
                st.update(CP.QT_INPUTS, 0, f["tmin"] + i + 273.15)
                # Pressão diferente da tabela = solução falsa do cálculo de equilíbrio: descarta.
                vals.append(round(st.rhomass()) if abs(st.p() / 1000 / p - 1) < 0.01 else None)
            except Exception:
                vals.append(None)
        # Densidade só cai com a temperatura.
        for i in range(1, len(vals)):
            if vals[i] is not None and vals[i - 1] is not None and vals[i] > vals[i - 1]:
                vals[i] = None
        yield f["id"], preencher(vals)


def gerar():
    saida = {"fonte": f"CoolProp {CoolProp.__version__}", "unidade": "kg/m³ (líquido saturado)", "tmin": TMIN, "fluidos": {}}
    for fid, nome, _rotulo, _classe, tipo in FLUIDOS:
        try:
            tc = CP.PropsSI("Tcrit", "HEOS::" + nome) - 273.15
        except Exception:
            tc = None
        vals = []
        for t in range(TMIN, TMAX + 1):
            if tipo == "puro" and tc is not None and t >= tc:
                vals.append(None); continue
            try:
                vals.append(round(densidade(nome, t), 1))
            except Exception:
                vals.append(None)
        saida["fluidos"][fid] = preencher(vals)
        print(f"{fid:10s} falhas={sum(v is None for v in vals)}", file=sys.stderr)
    for fid, vals in novos():
        saida["fluidos"][fid] = vals
        print(f"{fid:10s} falhas={sum(v is None for v in vals)}", file=sys.stderr)
    return saida


if __name__ == "__main__":
    dados = gerar()
    destino = pathlib.Path(__file__).resolve().parent.parent / "src" / "data" / "densidade-liquido.json"
    destino.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")))
    print("gravado", destino, file=sys.stderr)
