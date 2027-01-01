"""PET-AD-004: verificação independente do balanço de umidade da adega.

Rode na estação de engenharia, com as bibliotecas já instaladas (não instala nada):
    py -3.14 verificar_umidade.py

Os valores de CASOS saíram do app (commit do balanço de umidade). O script os refaz com PsychroLib e CoolProp,
confere as unidades com Pint e as identidades do SHR com SymPy. Sai com código 1 se algo passar da tolerância.
"""
import sys

import psychrolib
import sympy as sp
from CoolProp.CoolProp import PropsSI
from CoolProp.HumidAirProp import HAPropsSI
from pint import UnitRegistry

CASOS = [
 {
  "nome": "padrao",
  "altitude": 0,
  "sala_t": 25,
  "sala_ur": 60.00000000000001,
  "adega_t": 13,
  "adega_ur": 65,
  "app": {
   "w_sala": 0.011895048534430516,
   "w_adega": 0.006033909230117346,
   "v_adega": 0.8184943002014841,
   "ar_kg_dia": 2.660144101450789,
   "pessoas_kg_dia": 0.05142857142857143,
   "pessoas_latente_kJ_dia": 126,
   "sensivel_kJ_dia": 22534.321957802385,
   "tira_092": 0.7997984723266149,
   "tira_075": 3.0658941439186913
  }
 },
 {
  "nome": "sala_umida_porta",
  "altitude": 0,
  "sala_t": 28,
  "sala_ur": 80,
  "adega_t": 13,
  "adega_ur": 65,
  "app": {
   "w_sala": 0.01914419558941843,
   "w_adega": 0.006033909230117346,
   "v_adega": 0.8184943002014841,
   "ar_kg_dia": 15.25449054876968,
   "pessoas_kg_dia": 0.05142857142857143,
   "pessoas_latente_kJ_dia": 126,
   "sensivel_kJ_dia": 42388.90042466643,
   "tira_092": 1.5044862617450367,
   "tira_075": 5.767197336689311
  }
 },
 {
  "nome": "sala_seca",
  "altitude": 0,
  "sala_t": 20,
  "sala_ur": 30,
  "adega_t": 13,
  "adega_ur": 65,
  "app": {
   "w_sala": 0.0043367880478915105,
   "w_adega": 0.006033909230117346,
   "v_adega": 0.8184943002014841,
   "ar_kg_dia": -0.7702575673338788,
   "pessoas_kg_dia": 0.05142857142857143,
   "pessoas_latente_kJ_dia": 126,
   "sensivel_kJ_dia": 12394.661225093727,
   "tira_092": 0.4399169911302119,
   "tira_075": 1.6863484659991461
  }
 },
 {
  "nome": "altitude_1061",
  "altitude": 1061,
  "sala_t": 25,
  "sala_ur": 60.00000000000001,
  "adega_t": 13,
  "adega_ur": 65,
  "app": {
   "w_sala": 0.013545374123115756,
   "w_adega": 0.006862253274022537,
   "v_adega": 0.9308584155940084,
   "ar_kg_dia": 2.6670703055588607,
   "pessoas_kg_dia": 0.05142857142857143,
   "pessoas_latente_kJ_dia": 126,
   "sensivel_kJ_dia": 21694.58747772245,
   "tira_092": 0.7699942316849135,
   "tira_075": 2.9516445547921695
  }
 }
]

H_FG_APP = 2450.0  # kJ/kg, valor adotado na ficha F-007
# Tolerâncias relativas: psicrometria do app (gás ideal, Hyland-Wexler) contra as bibliotecas.
TOL_W, TOL_V, TOL_UNIDADE = 0.01, 0.005, 1e-9

psychrolib.SetUnitSystem(psychrolib.SI)
u = UnitRegistry()
falhas = []


def conferir(caso, nome, app, ref, tol):
    erro = abs(app - ref) / abs(ref) if ref else abs(app)
    ok = erro <= tol
    print(f"  {'ok ' if ok else 'FALHOU'} {nome:34s} app {app:12.6g}  ref {ref:12.6g}  erro {100 * erro:.3f}%")
    if not ok:
        falhas.append(f"{caso}: {nome}")


for c in CASOS:
    a, nome = c["app"], c["nome"]
    print(f"\n== {nome} (altitude {c['altitude']} m)")
    p = psychrolib.GetStandardAtmPressure(c["altitude"])
    refs = {}
    for lado in ("sala", "adega"):
        t, ur = c[f"{lado}_t"], c[f"{lado}_ur"] / 100
        w_psy = psychrolib.GetHumRatioFromRelHum(t, ur, p)
        w_cp = HAPropsSI("W", "T", t + 273.15, "P", p, "R", ur)
        conferir(nome, f"W {lado} (PsychroLib)", a[f"w_{lado}"], w_psy, TOL_W)
        conferir(nome, f"W {lado} (CoolProp)", a[f"w_{lado}"], w_cp, TOL_W)
        refs[lado] = (w_psy, w_cp)
    t, ur = c["adega_t"], c["adega_ur"] / 100
    v_psy = psychrolib.GetMoistAirVolume(t, refs["adega"][0], p)
    v_cp = HAPropsSI("Vda", "T", t + 273.15, "P", p, "R", ur)
    conferir(nome, "v adega (PsychroLib)", a["v_adega"], v_psy, TOL_V)
    conferir(nome, "v adega (CoolProp)", a["v_adega"], v_cp, TOL_V)
    # Água do ar: mesma massa de ar seco do app (vazão ÷ v), com W das bibliotecas.
    vazao = a["ar_kg_dia"] / (a["w_sala"] - a["w_adega"]) * a["v_adega"] * u.m**3 / u.day
    for lib, i, v in (("PsychroLib", 0, v_psy), ("CoolProp", 1, v_cp)):
        agua = (vazao / (v * u.m**3 / u.kg) * (refs["sala"][i] - refs["adega"][i])).to(u.kg / u.day).magnitude
        conferir(nome, f"água do ar kg/dia ({lib})", a["ar_kg_dia"], agua, 0.02)
    # Unidades: kJ/dia ÷ kJ/kg tem que dar kg/dia.
    pessoas = (a["pessoas_latente_kJ_dia"] * u.kJ / u.day / (H_FG_APP * u.kJ / u.kg)).to(u.kg / u.day).magnitude
    conferir(nome, "água das pessoas (Pint)", a["pessoas_kg_dia"], pessoas, TOL_UNIDADE)
    for chave, shr in (("tira_092", 0.92), ("tira_075", 0.75)):
        q_lat = a["sensivel_kJ_dia"] * u.kJ / u.day * (1 - shr) / shr
        agua = (q_lat / (H_FG_APP * u.kJ / u.kg)).to(u.kg / u.day).magnitude
        conferir(nome, f"água tirada SHR {shr} (Pint)", a[chave], agua, TOL_UNIDADE)

print("\n== SymPy: identidades do SHR")
qs, ql, shr, sens, hfg = sp.symbols("q_s q_l SHR S h_fg", positive=True)
solucao = sp.solve(sp.Eq(shr, qs / (qs + ql)), ql)[0]
horas = sens / qs
identidades = {
    "q_l = q_s (1 - SHR) / SHR": sp.simplify(solucao - qs * (1 - shr) / shr),
    "água do dia não depende das horas": sp.simplify(solucao * horas / hfg - sens * (1 - shr) / (shr * hfg)),
}
for nome, resto in identidades.items():
    print(f"  {'ok ' if resto == 0 else 'FALHOU'} {nome}")
    if resto != 0:
        falhas.append(nome)

print("\n== h_fg adotado (2450 kJ/kg) contra a água saturada (CoolProp, informativo)")
for t in (5, 13, 25):
    h = (PropsSI("H", "T", t + 273.15, "Q", 1, "Water") - PropsSI("H", "T", t + 273.15, "Q", 0, "Water")) / 1000
    print(f"  a {t:2d} °C: {h:7.1f} kJ/kg  ({100 * (h - H_FG_APP) / H_FG_APP:+.2f}%)")

print("\nRESULTADO:", "TUDO DENTRO DA TOLERÂNCIA" if not falhas else f"{len(falhas)} FORA: {falhas}")
sys.exit(1 if falhas else 0)
