"""BCCT · etapa K · gerador dos oráculos congelados de CV-0001 e CV-0002.

Implementação independente (Python, sem importar nada de tools/bcct/referencia/) das contas que fixam as
saídas esperadas e as tolerâncias dos casos. Entradas: só os valores impressos na Tabela 1 do IAPWS SR1-86(1992),
p. 7, e as constantes CODATA 2022 e IAPWS G5-01. Roda com `python3 -I tools/bcct/oraculos/clapeyron_iapws.py`
e imprime os números que estão nos arquivos CV-0001 e CV-0002. Os oráculos não mudam quando o executor muda:
uma diferença se investiga (BCCT-12 §7.9, regra 2).
"""
from decimal import Decimal as D, getcontext

getcontext().prec = 40

# Tabela 1, p. 7, como impressa (texto), para saber o meio algarismo do último dígito.
TAB = {
    "273.16": {"p": "611.657", "dpdT": "44.436693", "rho_l": "999.789", "rho_v": "0.00485426", "h_l": "0.611786", "h_v": "2500.5e3"},
    "373.1243": {"p": "0.101325e6", "dpdT": "3.616e3", "rho_l": "958.365", "rho_v": "0.597586", "h_l": "419.05e3", "h_v": "2675.7e3"},
    "647.096": {"p": "22.064e6", "dpdT": "268e3", "rho_l": "322", "rho_v": "322", "h_l": "2086.6e3", "h_v": "2086.6e3"},
}
R_MOLAR = D("6.02214076e23") * D("1.380649e-23")  # CODATA 2022 / SI 2019: R = N_A·k, exata
M_AGUA = D("18.015268e-3")  # IAPWS G5-01 §3.2 (Mu = 1e-3 kg/mol; incerteza relativa 4,5e-10, SI p. 130)
R_ESP = R_MOLAR / M_AGUA


def meio(texto: str) -> D:
    """Meio algarismo do último dígito impresso."""
    mant, _, exp = texto.lower().partition("e")
    casas = len(mant.split(".")[1]) if "." in mant else 0
    return D(5) * D(10) ** (-(casas + 1) + (int(exp) if exp else 0))


def num(texto: str) -> D:
    return D(texto)


print(f"R = {R_MOLAR} J/(mol K); R_esp = R/M = {R_ESP} J/(kg K)")

print("\nCV-0001: h_lv = T·dp/dT·(1/ρ'' − 1/ρ') contra h'' − h'")
for T, t in TAB.items():
    Tn = num(T)
    dp, rl, rv = num(t["dpdT"]), num(t["rho_l"]), num(t["rho_v"])
    esperado = num(t["h_v"]) - num(t["h_l"])
    calc = Tn * dp * (1 / rv - 1 / rl)
    # limite de arredondamento: derivadas parciais × meio algarismo, mais os meios algarismos de h'' e h'
    lim = abs(Tn * (1 / rv - 1 / rl)) * meio(t["dpdT"]) + abs(Tn * dp / rv**2) * meio(t["rho_v"]) + abs(Tn * dp / rl**2) * meio(t["rho_l"])
    lim += meio(t["h_v"]) + meio(t["h_l"])
    if rv == rl:
        lim = D(0)  # no ponto crítico ρ' = ρ'' = ρc por definição: diferença exatamente nula
    print(f"  T={T}: esperado={esperado} J/kg  calculado={calc:.6f}  diferença={calc - esperado:.3f}  limite de arredondamento={lim:.3f}")

print("\nCV-0002a: Clausius-Clapeyron diferencial. Desvio previsto = Z''·(1 − ρ''/ρ') − 1, com Z'' = p/(ρ''·R_esp·T)")
for T in ("273.16", "373.1243"):
    t = TAB[T]
    Tn, p, rl, rv, dp = num(T), num(t["p"]), num(t["rho_l"]), num(t["rho_v"]), num(t["dpdT"])
    h = num(t["h_v"]) - num(t["h_l"])
    Z = p / (rv * R_ESP * Tn)
    previsto = Z * (1 - rv / rl) - 1
    obs = (p * h / (R_ESP * Tn * Tn)) / dp - 1
    # arredondamento: relativo de p, ρ'', ρ' (no previsto) e de p, h, dp/dT (no observado)
    rel = lambda chave: meio(t[chave]) / abs(num(t[chave]))
    lim = 2 * rel("p") + rel("rho_v") + rel("rho_l") * (rv / rl) + rel("dpdT") + (meio(t["h_v"]) + meio(t["h_l"])) / h
    print(f"  T={T}: Z''={Z:.6f}  previsto={previsto:.6e}  observado={obs:.6e}  limite={lim:.3e}  faixa=[{previsto - lim:.6e}, {previsto + lim:.6e}]")

print("\nCV-0002b: Clausius-Clapeyron integrada de 273,16 K a 373,1243 K")
T1, T2 = D("273.16"), D("373.1243")
p1, p2 = num(TAB["273.16"]["p"]), num(TAB["373.1243"]["p"])
h1 = num(TAB["273.16"]["h_v"]) - num(TAB["273.16"]["h_l"])
h2 = num(TAB["373.1243"]["h_v"]) - num(TAB["373.1243"]["h_l"])
for nome, h in (("h_lv em T1", h1), ("h_lv em T2", h2), ("h_lv médio", (h1 + h2) / 2)):
    k = (h / R_ESP) * (1 / T1 - 1 / T2)
    calc = p1 * (k).exp()
    desvio = calc / p2 - 1
    # arredondamento de h (meios algarismos de h'' e h'), de p1 e de p2, propagado
    dh = (meio(TAB["273.16"]["h_v"]) + meio(TAB["373.1243"]["h_v"])) / 2 if nome == "h_lv médio" else (meio(TAB["273.16"]["h_v"]) if nome == "h_lv em T1" else meio(TAB["373.1243"]["h_v"]))
    lim = (1 + desvio) * ((dh / R_ESP) * (1 / T1 - 1 / T2) + meio(TAB["273.16"]["p"]) / p1 + meio(TAB["373.1243"]["p"]) / p2)
    print(f"  {nome}: h={h} J/kg  p2={calc:.3f} Pa  desvio={desvio:.6e}  limite={lim:.3e}")
