"""Gera a ficha de cada fluido (fórmula, massa molar, ponto crítico, ebulição, GWP, ODP, composição).

Propriedades físicas: CoolProp (mesma versão das tabelas P×T).
GWP de 100 anos: valores do CoolProp (IPCC AR4); misturas = média ponderada pela massa.
Óleo, família e aplicação: referência geral, para conferir com o fabricante.

Os fluidos de fluidos_lista.py usam os textos de fluidos_campo.py; rode gerar_tabelas.py antes.

Saída: src/data/fluidos-info.json
Uso: python3 tools/gerar_info_fluidos.py
"""
import json, pathlib, re, sys
import CoolProp
import CoolProp.CoolProp as CP

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from gerar_tabelas import FLUIDOS, SO_PRESSAO, estado, registrar_pares  # noqa: E402
import fluidos_campo as FC  # noqa: E402
import fluidos_lista as FL  # noqa: E402

# Nome químico dos componentes puros (IUPAC, em português).
NOME_QUIMICO = {
    "R22": "Clorodifluorometano", "R32": "Difluorometano", "R125": "Pentafluoroetano",
    "R134a": "1,1,1,2-Tetrafluoroetano", "R143a": "1,1,1-Trifluoroetano", "R152A": "1,1-Difluoroetano",
    "R1234yf": "2,3,3,3-Tetrafluoropropeno", "R1234ze(E)": "trans-1,3,3,3-Tetrafluoropropeno",
    "R227EA": "1,1,1,2,3,3,3-Heptafluoropropano", "R115": "Cloropentafluoroetano",
    "R12": "Diclorodifluorometano", "n-Propane": "Propano", "IsoButane": "Isobutano",
    "n-Butane": "Butano", "Ammonia": "Amônia", "CarbonDioxide": "Dióxido de carbono",
}
# Designação ASHRAE dos componentes (como aparece na composição das misturas).
DESIGNACAO = {
    "R22": "R-22", "R32": "R-32", "R125": "R-125", "R134a": "R-134a", "R143a": "R-143a", "R152A": "R-152a",
    "R1234yf": "R-1234yf", "R1234ze(E)": "R-1234ze(E)", "R227EA": "R-227ea", "R115": "R-115", "R12": "R-12",
    "n-Propane": "R-290", "IsoButane": "R-600a", "n-Butane": "R-600", "Ammonia": "R-717", "CarbonDioxide": "R-744",
}
# Completa o que o CoolProp não traz (GWP AR4; ODP do Protocolo de Montreal).
GWP_FALTANTE = {"Ammonia": 0, "IsoButane": 3, "n-Butane": 3}
ODP = {"R22": 0.055, "R12": 1.0, "R115": 0.6}
FORMULA_FIXA = {"Ammonia": "NH₃", "CarbonDioxide": "CO₂"}

# Referência geral de campo: família, óleo usual, aplicação e o que substitui.
CAMPO = {
    "R22": ("HCFC", "Mineral ou alquilbenzeno", "Ar-condicionado e refrigeração antigos (em eliminação)", None),
    "R410A": ("HFC", "POE", "Ar-condicionado split e residencial", "R-22"),
    "R32": ("HFC", "POE ou PVE", "Ar-condicionado split e inverter", "R-410A"),
    "R454B": ("HFO/HFC", "POE", "Ar-condicionado", "R-410A"),
    "R407C": ("HFC", "POE", "Ar-condicionado e chillers", "R-22"),
    "R134a": ("HFC", "POE (PAG no automotivo)", "Refrigeradores, chillers e ar automotivo", "R-12"),
    "R1234yf": ("HFO", "PAG ou POE", "Ar-condicionado automotivo", "R-134a"),
    "R1234ze": ("HFO", "POE", "Chillers e bombas de calor", "R-134a"),
    "R513A": ("HFO/HFC", "POE", "Refrigeração comercial e chillers", "R-134a"),
    "R404A": ("HFC", "POE", "Refrigeração comercial de média e baixa temperatura", "R-502"),
    "R507A": ("HFC", "POE", "Refrigeração comercial de baixa temperatura", "R-502"),
    "R448A": ("HFO/HFC", "POE", "Refrigeração comercial", "R-404A"),
    "R449A": ("HFO/HFC", "POE", "Refrigeração comercial", "R-404A"),
    "R452A": ("HFO/HFC", "POE", "Transporte frigorífico e refrigeração comercial", "R-404A"),
    "R454C": ("HFO/HFC", "POE", "Refrigeração comercial", "R-404A"),
    "R455A": ("HFO/HFC/CO₂", "POE", "Refrigeração comercial", "R-404A"),
    "R407A": ("HFC", "POE", "Refrigeração comercial", "R-22 e R-404A"),
    "R407F": ("HFC", "POE", "Refrigeração comercial", "R-22 e R-404A"),
    "R422D": ("HFC/HC", "Mineral, alquilbenzeno ou POE", "Retrofit de sistemas com R-22", "R-22"),
    "R427A": ("HFC", "POE", "Retrofit de sistemas com R-22", "R-22"),
    "R290": ("HC (natural)", "Mineral ou POE, conforme o compressor", "Refrigeração comercial compacta e ar-condicionado pequeno", "R-22 e R-404A"),
    "R600a": ("HC (natural)", "Mineral ou alquilbenzeno", "Refrigeradores e freezers domésticos", "R-12 e R-134a"),
    "R12": ("CFC", "Mineral", "Refrigeradores e ar automotivo antigos (proibido)", None),
    "R502": ("CFC/HCFC", "Mineral ou alquilbenzeno", "Refrigeração de baixa temperatura antiga (proibido)", None),
    "R717": ("Natural", "Mineral ou PAO", "Refrigeração industrial (não usar cobre nem latão)", None),
    "R744": ("Natural", "POE ou PAG", "Refrigeração comercial transcrítica e cascata", "R-404A"),
}

CLASSE = {
    "A1": "Baixa toxicidade, não inflamável",
    "A2L": "Baixa toxicidade, levemente inflamável",
    "A3": "Baixa toxicidade, altamente inflamável",
    "B2L": "Maior toxicidade, levemente inflamável",
    "A2": "Baixa toxicidade, inflamável",
    "B1": "Maior toxicidade, não inflamável",
    "B2": "Maior toxicidade, inflamável",
    "sem classe": "Sem classe de segurança publicada na ASHRAE 34",
    "sem classe (inflamável)": "Sem classe publicada na ASHRAE 34; é inflamável",
}

SUB = str.maketrans("0123456789", "₀₁₂₃₄₅₆₇₈₉")


def formula(nome):
    """CoolProp dá "C_{1}F_{2}H_{2}"; devolve a fórmula de Hill com subscritos: CH₂F₂."""
    if nome in FORMULA_FIXA:
        return FORMULA_FIXA[nome]
    bruto = CP.get_fluid_param_string(nome, "formula")
    partes = dict((el, int(n)) for el, n in re.findall(r"([A-Z][a-z]?)_\{(\d+)\}", bruto))
    if not partes:
        return bruto
    if "C" in partes:
        ordem = ["C"] + (["H"] if "H" in partes else []) + sorted(k for k in partes if k not in ("C", "H"))
    else:
        ordem = sorted(partes)
    return "".join(el + (str(partes[el]).translate(SUB) if partes[el] > 1 else "") for el in ordem)


def prop(*args):
    try:
        v = CP.PropsSI(*args)
        return v if v == v and abs(v) < 1e20 else None
    except Exception:
        return None


def gwp(nome):
    v = prop("GWP100", nome)
    return GWP_FALTANTE.get(nome, v if v is not None and v >= 0 else None)


def arred(v, casas):
    return None if v is None else round(v, casas)


def _sat(st, entrada, *valores):
    try:
        st.update(entrada, *valores)
        return st
    except Exception:
        return None


def novos():
    """Ficha dos fluidos de fluidos_lista.py, na mesma ordem e com o mesmo rótulo de saturacao.json."""
    registrar_pares()
    tabelas = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src/data/saturacao.json").read_text())
    for f in tabelas["fluidos"]:
        fid = f["id"]
        if f["grupo"] == "comum":
            continue
        mistura = f["tipo"] == "mistura"
        massa = FL.MISTURAS[fid][0] if mistura else {fid: 100}
        familias = [FC.COMPONENTE[c][1] for c in massa]
        oleo, aplicacao, substitui, nota = FC.CAMPO.get(fid, (None, None, None, None))
        info = {"id": fid, "rotulo": f["rotulo"], "classe": f["classe"], "classeTexto": CLASSE[f["classe"]], "tipo": f["tipo"],
                "familia": FC.familia(massa), "oleo": oleo or FC.oleo_padrao(familias),
                "aplicacao": aplicacao or "Uso raro: veja a indicação do fabricante", "substitui": substitui}
        form = lambda c: FC.FORMULA.get(c) or formula(FL.CP_NOME[c])
        gw = [FC.COMPONENTE[c][2] for c in massa]
        info["gwp"] = None if None in gw else round(sum(w * g for w, g in zip(massa.values(), gw)) / 100)
        info["odp"] = round(sum(w * FC.COMPONENTE[c][3] for c, w in massa.items()) / 100, 3)
        if mistura:
            info["composicao"] = [{"componente": FL.rotulo(c), "nome": FC.COMPONENTE[c][0], "formula": form(c), "massa": w}
                                  for c, w in massa.items()]
        else:
            info["nomeQuimico"], info["formula"] = FC.COMPONENTE[fid][0], form(fid)
            info["cas"] = SO_PRESSAO.get(fid) or CP.get_fluid_param_string(FL.CP_NOME[fid], "CAS")
        tb = to = pc = rho = None
        if fid in SO_PRESSAO:
            # Só pressão de vapor: a ebulição sai da própria tabela do app.
            info["massaMolar"] = FC.MASSA_MOLAR[fid]
            for i, (a, b) in enumerate(zip(f["bolha"], f["bolha"][1:])):
                if a <= 101.325 <= b:
                    tb = to = f["tmin"] + i + (101.325 - a) / (b - a)
        else:
            st = estado(fid)
            info["massaMolar"] = round(st.molar_mass() * 1000, 2)
            s = _sat(st, CP.PQ_INPUTS, 101325, 0)
            tb = s and s.T() - 273.15
            s = _sat(st, CP.PQ_INPUTS, 101325, 1)
            to = s and s.T() - 273.15
            s = _sat(st, CP.QT_INPUTS, 0, 298.15) if f["tcrit"] is None or f["tcrit"] > 25 else None
            i = 25 - f["tmin"]
            # Só vale se a pressão bater com a da tabela (perto do ponto crítico o cálculo pode cair em solução falsa).
            if s and i < len(f["bolha"]) and abs(s.p() / 1000 / f["bolha"][i] - 1) < 0.01:
                rho = s.rhomass()
            try:
                pc = CP.PropsSI("pcrit", FL.CP_NOME[fid]) if not mistura else (st.p_critical() if f["tcrit"] else None)
            except Exception:
                pc = None
        if mistura:
            info["serie"] = "azeotrópica" if f["rotulo"].startswith("R-5") or fid == "R723" else "zeotrópica"
            if tb is not None and to is not None:
                info["glide"] = round(to - tb, 1) + 0.0
                if info["serie"] == "zeotrópica" and to - tb < 0.5:
                    info["serie"] = "quase azeotrópica"
        info["ebulicaoBolha"], info["ebulicaoOrvalho"] = arred(tb, 1), arred(to, 1)
        info["tcrit"], info["pcritBar"] = arred(f["tcrit"], 1), arred(pc and pc / 1e5, 1)
        info["densidadeLiquido25"] = arred(rho, 0)
        if nota:
            info["nota"] = nota
        print(info["rotulo"], info["familia"], info["gwp"], info["odp"], info["massaMolar"], info["ebulicaoBolha"], info["ebulicaoOrvalho"],
              info["tcrit"], info["pcritBar"], info["densidadeLiquido25"], file=sys.stderr)
        yield info


def gerar():
    saida = {"fonte": f"CoolProp {CoolProp.__version__}; GWP 100 anos IPCC AR4", "fluidos": []}
    for fid, nome, rotulo, classe, tipo in FLUIDOS:
        ref = "HEOS::" + nome
        info = {"id": fid, "rotulo": rotulo, "classe": classe, "classeTexto": CLASSE[classe], "tipo": tipo}
        familia, oleo, aplicacao, substitui = CAMPO[fid]
        info.update({"familia": familia, "oleo": oleo, "aplicacao": aplicacao, "substitui": substitui})
        if tipo == "mistura":
            st = CP.AbstractState("HEOS", nome)
            nomes, x = st.fluid_names(), st.get_mole_fractions()
            massas = [CP.PropsSI("M", n) for n in nomes]
            mm = sum(xi * mi for xi, mi in zip(x, massas))
            w = [xi * mi / mm for xi, mi in zip(x, massas)]
            info["composicao"] = [{"componente": DESIGNACAO.get(n, n), "nome": NOME_QUIMICO.get(n, n),
                                   "formula": formula(n), "massa": round(wi * 100, 1)} for n, wi in zip(nomes, w)]
            gw = [gwp(n) for n in nomes]
            info["gwp"] = round(sum(wi * g for wi, g in zip(w, gw))) if None not in gw else None
            info["odp"] = round(sum(wi * ODP.get(n, 0) for wi, n in zip(w, nomes)), 3)
            info["massaMolar"] = round(mm * 1000, 2)
            info["serie"] = "azeotrópica" if rotulo.startswith("R-5") else "zeotrópica"
        else:
            info["nomeQuimico"] = NOME_QUIMICO.get(nome)
            info["formula"] = formula(nome)
            try:
                info["cas"] = CP.get_fluid_param_string(nome, "CAS")
            except Exception:
                info["cas"] = None
            g = gwp(nome)
            info["gwp"] = None if g is None else int(round(g))
            info["odp"] = ODP.get(nome, 0)
            info["massaMolar"] = arred(prop("M", nome) * 1000, 2)
        tb = prop("T", "P", 101325, "Q", 0, ref)
        to = prop("T", "P", 101325, "Q", 1, ref) if tipo == "mistura" else tb
        info["ebulicaoBolha"] = arred(tb - 273.15 if tb else None, 1)
        info["ebulicaoOrvalho"] = arred(to - 273.15 if to else None, 1)
        if tipo == "mistura" and tb and to:
            info["glide"] = round(to - tb, 1)
            if info["serie"] == "zeotrópica" and to - tb < 0.5:
                info["serie"] = "quase azeotrópica"
        if fid == "R744":
            # A 1 atm o CO₂ não tem líquido: passa direto de sólido a gás (gelo-seco).
            info["ebulicaoBolha"] = info["ebulicaoOrvalho"] = None
            info["nota"] = "A 1 atm o CO₂ sublima a −78,5 °C (gelo-seco); só existe líquido acima de 5,2 bar (ponto triplo)."
        tc, pc = prop("Tcrit", ref), prop("pcrit", ref)
        info["tcrit"] = arred(tc - 273.15 if tc else None, 1)
        info["pcritBar"] = arred(pc / 1e5 if pc else None, 1)
        d = prop("D", "T", 298.15, "Q", 0, ref)
        info["densidadeLiquido25"] = arred(d, 0) if tc and tc > 298.15 else None
        saida["fluidos"].append(info)
        print(f"{rotulo:20s} {info.get('formula') or [c['componente'] + ' ' + str(c['massa']) for c in info['composicao']]} "
              f"M={info['massaMolar']} GWP={info['gwp']} ODP={info['odp']} Teb={info['ebulicaoBolha']}/{info['ebulicaoOrvalho']} "
              f"Tc={info['tcrit']} Pc={info['pcritBar']} rho={info['densidadeLiquido25']}", file=sys.stderr)
    saida["fluidos"].extend(novos())
    return saida


if __name__ == "__main__":
    dados = gerar()
    destino = pathlib.Path(__file__).resolve().parent.parent / "src" / "data" / "fluidos-info.json"
    destino.write_text(json.dumps(dados, ensure_ascii=False, indent=1))
    print("gravado", destino, file=sys.stderr)
