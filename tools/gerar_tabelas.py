"""Gera as tabelas de saturação (bolha e orvalho) de cada fluido com o CoolProp.

Saída: src/data/saturacao.json com pressão absoluta em kPa para cada °C.
Os 26 fluidos comuns ficam aqui; os demais estão em fluidos_lista.py. Cada fluido novo é conferido com os pontos de
fluidos_conferencia.py: acima de LIMITE_FORA a geração para; acima de LIMITE_NOTA (ou sem segunda fonte) o app avisa.
Uso: python3 tools/gerar_tabelas.py   (pip install CoolProp==8.1.0 chemicals)
"""
import itertools, json, math, sys, pathlib
import CoolProp
import CoolProp.CoolProp as CP
import fluidos_lista as FL
from fluidos_conferencia import EBULICAO, PONTOS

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


# ---------- Fluidos de fluidos_lista.py ----------

LIMITE_NOTA, LIMITE_FORA = 1.25, 2.3
# Sem equação completa no CoolProp: pressão de vapor da biblioteca chemicals (CAS, correlação por faixa).
SO_PRESSAO = {
    "R12B1": "353-59-3", "R13B1": "75-63-8", "R30": "75-09-2", "R160": "75-00-3", "R611": "107-31-3",
    "R630": "74-89-5", "R631": "75-04-7",
}


def _tem_par(a, b):
    ca, cb = (CP.get_fluid_param_string(x, "CAS") for x in (a, b))
    for x, y in ((ca, cb), (cb, ca)):
        try:
            CP.get_mixture_binary_pair_data(x, y, "gammaT")
            return True
        except Exception as e:
            if "match the parameter" in str(e):
                return True  # par existe em outro formato
    return False


def registrar_pares():
    """Completa os pares que faltam no CoolProp com os ζ de FL.PARES (nunca troca um par que já existe)."""
    CP.set_config_bool(CP.OVERWRITE_BINARY_INTERACTION, True)
    for (x, y), zeta in FL.PARES.items():
        a, b = FL.CP_NOME[x], FL.CP_NOME[y]
        if _tem_par(a, b):
            raise SystemExit(f"par {x}/{y} já existe no CoolProp: tire de PARES")
        ca, cb = (CP.get_fluid_param_string(n, "CAS") for n in (a, b))
        CP.apply_simple_mixing_rule(ca, cb, "linear")
        t1, t2 = CP.PropsSI("Tcrit", a), CP.PropsSI("Tcrit", b)
        g = (t1 + t2 + zeta) / (2 * math.sqrt(t1 * t2))
        try:
            CP.set_mixture_binary_pair_data(ca, cb, "gammaT", g)
        except ValueError:
            CP.set_mixture_binary_pair_data(cb, ca, "gammaT", g)


def estado(fid):
    """AbstractState do fluido novo (puro ou mistura pela composição em massa)."""
    if fid in FL.MISTURAS:
        comp = FL.MISTURAS[fid][0]
        nomes = [FL.CP_NOME[c] for c in comp]
        mol = [w / CP.PropsSI("M", n) for w, n in zip(comp.values(), nomes)]
        st = CP.AbstractState("HEOS", "&".join(nomes))
        st.set_mole_fractions([m / sum(mol) for m in mol])
        return st
    return CP.AbstractState("HEOS", FL.CP_NOME[fid])


def _so_pressao(fid):
    """(função P(T °C) em kPa, Tcrit °C) para os fluidos sem equação no CoolProp."""
    from chemicals import vapor_pressure as vp
    from chemicals import Antoine, TRC_Antoine_extended
    from chemicals.critical import Tc
    cas = SO_PRESSAO[fid]
    tc = Tc(cas)
    if cas in vp.Psat_data_Perrys2_8.index:
        c = vp.Psat_data_Perrys2_8.loc[cas]
        return (lambda t: math.exp(c.C1 + c.C2 / (t + 273.15) + c.C3 * math.log(t + 273.15) + c.C4 * (t + 273.15) ** c.C5) / 1000), tc - 273.15
    ant, ext = vp.Psat_data_AntoinePoling.loc[cas], vp.Psat_data_AntoineExtended.loc[cas]

    def p(t):
        k = t + 273.15
        if k <= ant.Tmax:
            return Antoine(k, A=ant.A, B=ant.B, C=ant.C) / 1000
        return TRC_Antoine_extended(k, *[ext[n] for n in ("Tc", "to", "A", "B", "C", "n", "E", "F")]) / 1000 if ext.Tmin <= k <= ext.Tmax else None
    return p, tc - 273.15


def faixa(fid):
    """Limites (°C) da tabela do fluido."""
    t0 = {"R14": -150, "R50": -170, "R1150": -140, "R496A": -130}.get(fid, -110 if fid in FL.ULTRABAIXA else TMIN)
    return t0, 120 if fid in FL.ALTA_TEMPERATURA else TMAX


def _casas(p):
    return round(p, 4 if p < 10 else 2)


def tabela(fid):
    mistura, (t0, t1) = fid in FL.MISTURAS, faixa(fid)
    if fid in SO_PRESSAO:
        f, tc = _so_pressao(fid)
        psat = lambda t, q: f(t)
    else:
        st = estado(fid)
        if mistura:
            try:
                tc = st.T_critical() - 273.15
            except Exception:
                tc = None
        else:
            tc = CP.PropsSI("Tcrit", FL.CP_NOME[fid]) - 273.15
            t0 = max(t0, math.ceil(CP.PropsSI("Tmin", FL.CP_NOME[fid]) - 273.15 + 0.1))

        def psat(t, q, perto=None):
            try:
                st.update(CP.QT_INPUTS, q, t + 273.15)
                p = st.p() / 1000
                if perto is None or abs(math.log(p / perto)) < 0.01:
                    return p
            except Exception:
                if perto is None:
                    raise
            # Não convergiu ou caiu em solução falsa: procura a pressão que ferve em t, partindo da vizinhança.
            def erro(p):
                st.update(CP.PQ_INPUTS, p * 1000, q)
                return st.T() - 273.15 - t
            a, b = perto * 0.997, perto * 1.003
            ea, eb = erro(a), erro(b)
            for _ in range(12):
                if abs(eb) < 1e-5:
                    break
                a, ea, b = b, eb, b - eb * (b - a) / (eb - ea)
                eb = erro(b)
            if abs(eb) > 1e-3 or abs(math.log(b / perto)) > 0.01:
                raise ValueError("sem solução")
            return b
    lados = []
    for q in ((0, 1) if mistura else (0,)):
        col = []
        for t in range(t0, t1 + 1):
            try:
                v = None if tc is not None and t >= tc else psat(t, q)
                col.append(None if v is None or not math.isfinite(v) or v <= 0 else v)
            except Exception:
                col.append(None)
        lados.append(col)
    if not mistura:
        lados.append(list(lados[0]))
    # Solução falsa do cálculo de equilíbrio perto do ponto crítico: a curva de ln(P) × 1/T sai do lugar.
    for col in lados:
        for i in range(2, len(col)):
            if None in col[i - 2:i + 1] or (col[i] > col[i - 1] and abs(math.log(col[i] / col[i - 1]) - math.log(col[i - 1] / col[i - 2])) < 0.004 + 0.03 * math.log(col[i - 1] / col[i - 2])):
                continue
            col[i] = None
        # Depois de uma lacuna a comparação acima não vale: confere contra a reta dos dois últimos pontos bons.
        bons = [i for i, v in enumerate(col) if v is not None][:2]
        for i in range(bons[1] + 1, len(col)):
            if col[i] is None:
                continue
            a, b = bons[-2:]
            inv = lambda j: 1 / (t0 + j + 273.15)
            reta = math.log(col[b]) + math.log(col[b] / col[a]) * (inv(i) - inv(b)) / (inv(b) - inv(a))
            if i - b > 1 and abs(math.log(col[i]) - reta) > 0.03:
                col[i] = None
            else:
                bons.append(i)
    if mistura:
        for q, col in enumerate(lados):  # segunda tentativa, da esquerda para a direita
            for i in range(3, len(col)):
                if col[i] is None and None not in col[i - 3:i] and (tc is None or t0 + i < tc - 1):
                    a, b, c = (math.log(x) for x in col[i - 3:i])
                    try:
                        col[i] = psat(t0 + i, q, math.exp(3 * c - 3 * b + a))
                    except Exception:
                        pass
    estimados = set()
    for col in lados:
        pts = [i for i, v in enumerate(col) if v is not None]
        for i in range(pts[0], pts[-1]):
            if col[i] is None:
                a, b = max(p for p in pts if p < i), min(p for p in pts if p > i)
                inv = lambda j: 1 / (t0 + j + 273.15)
                x = (inv(i) - inv(a)) / (inv(b) - inv(a))
                col[i] = math.exp(math.log(col[a]) + x * math.log(col[b] / col[a]))
                estimados.add(t0 + i)
    # Começa e termina onde os dois lados existem.
    ok = [i for i in range(len(lados[0])) if lados[0][i] is not None and lados[1][i] is not None]
    i0, i1 = ok[0], ok[-1]
    lados = [[None if v is None else _casas(v) for v in c[i0:i1 + 1]] for c in lados]
    if any(b < o * 0.999 for b, o in zip(*lados)):
        print([(t0 + i0 + i, b, o) for i, (b, o) in enumerate(zip(*lados)) if b < o * 0.999], file=sys.stderr)
        raise SystemExit(f"{fid}: orvalho acima da bolha")
    return t0 + i0, lados[0], lados[1], sorted(e for e in estimados if t0 + i0 <= e <= t0 + i1), tc


def _tsat(t0, col, p):
    for i in range(len(col) - 1):
        if col[i] <= p <= col[i + 1]:
            x = math.log(p / col[i]) / math.log(col[i + 1] / col[i])
            a, b = 1 / (t0 + i + 273.15), 1 / (t0 + i + 1 + 273.15)
            return 1 / (a + x * (b - a)) - 273.15
    return None


def conferir(fid, t0, bolha, orvalho):
    """Desvios (K na temperatura de saturação) contra a segunda fonte: [(fonte, °C publicado, lado, desvio)]."""
    r = []
    if fid in EBULICAO:
        b, o, fonte = EBULICAO[fid]
        for lado, col, t in (("bolha", bolha, b), ("orvalho", orvalho, o)):
            c = _tsat(t0, col, 101.325)
            if c is None and fid not in SO_PRESSAO:  # ferve abaixo do começo da tabela: calcula direto
                try:
                    st = estado(fid)
                    st.update(CP.PQ_INPUTS, 101325, 0 if lado == "bolha" else 1)
                    c = st.T() - 273.15
                except Exception:
                    c = None
            if c is not None:
                r.append((fonte, t, lado, c - t))
    for tf, pb, po, fonte in PONTOS.get(fid, []):
        for lado, col, p in (("bolha", bolha, pb), ("orvalho", orvalho, po)):
            c = None if p is None else _tsat(t0, col, (p + 14.696) * 6.894757)
            if c is not None:
                r.append((fonte, (tf - 32) / 1.8, lado, c - (tf - 32) / 1.8))
    return r


# Uma fonte destoa das outras: a tabela segue as demais, e a nota do app diz a diferença.
FONTE_DESTOANTE = {"R403B": "Wikipedia", "R412A": "Wikipedia", "R413A": "Wikipedia", "R414A": "CERN", "R424A": "Gasco", "R426A": "Gas Servei"}


def nota_de(fid, desvios):
    if not desvios:
        return "Calculado pelo CoolProp. Não achei uma segunda tabela publicada para conferir: confirme com o fabricante."
    pior = max(abs(d) for *_, d in desvios)
    if pior > LIMITE_NOTA:
        return f"O cálculo e a tabela publicada diferem em até {pior:.1f} K neste fluido. Confirme com o fabricante.".replace(".", ",", 1)
    return None


def novos():
    registrar_pares()
    itens = [(f, c, n, "puro") for f, c, n in FL.PUROS] + [(f, c, None, "mistura") for f, (_, c) in FL.MISTURAS.items() if f not in FL.FORA]
    for fid, classe, nome, tipo in itens:
        t0, bolha, orvalho, est, tc = tabela(fid)
        desv = conferir(fid, t0, bolha, orvalho)
        bons = [d for d in desv if d[0] != FONTE_DESTOANTE.get(fid)]
        pior = max((abs(d[3]) for d in bons), default=0)
        print(f"{fid:12s} {t0}..{t0 + len(bolha) - 1} tc={tc and round(tc, 1)} est={est} pontos={len(desv)} pior={pior:.2f}"
              + (" <<<" if pior > LIMITE_NOTA else ""), file=sys.stderr)
        if pior > LIMITE_FORA:
            raise SystemExit(f"{fid}: {pior:.1f} K fora da segunda fonte: {bons}")
        comp = list(FL.MISTURAS[fid][0]) if tipo == "mistura" else [fid]
        sem = "sem classe (inflamável)" if fid in FL.INFLAMAVEL_SEM_CLASSE else "sem classe"
        f = {"id": fid, "rotulo": FL.rotulo(fid, nome), "classe": classe or sem, "tipo": tipo, "tcrit": tc and round(tc, 2),
             "grupo": FL.grupo(fid, comp), "tmin": t0, "estimados": est, "bolha": bolha,
             "orvalho": orvalho if tipo == "mistura" else None}
        nota = nota_de(fid, desv)
        if nota:
            f["nota"] = nota
        yield f, desv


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
    for f in saida["fluidos"]:
        f["grupo"] = "comum"
    for f, _ in novos():
        saida["fluidos"].append(f)
    for f in saida["fluidos"]:
        if f["tipo"] == "puro":
            f["orvalho"] = None  # igual à bolha: o app copia
        if FL.APELIDOS.get(f["id"]):
            f["apelidos"] = FL.APELIDOS[f["id"]]
    saida["fora"] = [{"id": k, "rotulo": FL.rotulo(k), "motivo": v} for k, v in FL.FORA.items()]
    return saida


if __name__ == "__main__":
    dados = gerar()
    destino = pathlib.Path(__file__).resolve().parent.parent / "src" / "data" / "saturacao.json"
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")))
    print("gravado", destino, file=sys.stderr)
