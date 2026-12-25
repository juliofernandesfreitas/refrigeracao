"""Textos da ficha dos fluidos de fluidos_lista.py: nome químico, GWP, ODP, óleo, aplicação e o que substitui.

GWP de 100 anos: IPCC AR4 (o que a ficha do app usa). HFO e naturais que o AR4 não traz: folheto UNEP/ASHRAE.
Óleo e aplicação são referência geral. O que não tem texto próprio fica com o texto da família, sem inventar uso.
"""

# designação: (nome químico, família, GWP AR4 ou None, ODP)
COMPONENTE = {
    "R11": ("Triclorofluorometano", "CFC", 4750, 1), "R12": ("Diclorodifluorometano", "CFC", 10900, 1),
    "R13": ("Clorotrifluorometano", "CFC", 14400, 1), "R12B1": ("Bromoclorodifluorometano", "Halon", 1890, 3),
    "R13B1": ("Bromotrifluorometano", "Halon", 7140, 10), "R21": ("Diclorofluorometano", "HCFC", 151, 0.04),
    "R22": ("Clorodifluorometano", "HCFC", 1810, 0.055), "R113": ("1,1,2-Triclorotrifluoroetano", "CFC", 6130, 0.8),
    "R114": ("1,2-Diclorotetrafluoroetano", "CFC", 10000, 1), "R115": ("Cloropentafluoroetano", "CFC", 7370, 0.6),
    "R123": ("2,2-Dicloro-1,1,1-trifluoroetano", "HCFC", 77, 0.02), "R124": ("2-Cloro-1,1,1,2-tetrafluoroetano", "HCFC", 609, 0.022),
    "R141b": ("1,1-Dicloro-1-fluoroetano", "HCFC", 725, 0.11), "R142b": ("1-Cloro-1,1-difluoroetano", "HCFC", 2310, 0.065),
    "R30": ("Diclorometano", "Clorado", 9, 0), "R40": ("Clorometano", "Clorado", 13, 0.02), "R160": ("Cloroetano", "Clorado", None, 0),
    "R610": ("Éter dietílico", "Histórico", None, 0), "R611": ("Formiato de metila", "Histórico", None, 0),
    "R630": ("Metilamina", "Histórico", None, 0), "R631": ("Etilamina", "Histórico", None, 0),
    "R764": ("Dióxido de enxofre", "Histórico", 0, 0),
    "R14": ("Tetrafluorometano", "PFC", 7390, 0), "R116": ("Hexafluoroetano", "PFC", 12200, 0), "R218": ("Octafluoropropano", "PFC", 8830, 0),
    "RC318": ("Octafluorociclobutano", "PFC", 10300, 0), "R23": ("Trifluorometano", "HFC", 14800, 0),
    "R32": ("Difluorometano", "HFC", 675, 0), "R41": ("Fluorometano", "HFC", 92, 0), "R125": ("Pentafluoroetano", "HFC", 3500, 0),
    "R134a": ("1,1,1,2-Tetrafluoroetano", "HFC", 1430, 0), "R143a": ("1,1,1-Trifluoroetano", "HFC", 4470, 0),
    "R152a": ("1,1-Difluoroetano", "HFC", 124, 0), "R161": ("Fluoroetano", "HFC", 12, 0),
    "R227ea": ("1,1,1,2,3,3,3-Heptafluoropropano", "HFC", 3220, 0), "R236ea": ("1,1,1,2,3,3-Hexafluoropropano", "HFC", 1370, 0),
    "R236fa": ("1,1,1,3,3,3-Hexafluoropropano", "HFC", 9810, 0), "R245ca": ("1,1,2,2,3-Pentafluoropropano", "HFC", 693, 0),
    "R245fa": ("1,1,1,3,3-Pentafluoropropano", "HFC", 1030, 0), "R365mfc": ("1,1,1,3,3-Pentafluorobutano", "HFC", 794, 0),
    "R1234yf": ("2,3,3,3-Tetrafluoropropeno", "HFO", 4, 0), "R1234ze": ("trans-1,3,3,3-Tetrafluoropropeno", "HFO", 6, 0),
    "R1234zeZ": ("cis-1,3,3,3-Tetrafluoropropeno", "HFO", 1, 0), "R1243zf": ("3,3,3-Trifluoropropeno", "HFO", 1, 0),
    "R1123": ("Trifluoroeteno", "HFO", 1, 0), "R1132E": ("trans-1,2-Difluoroeteno", "HFO", 1, 0), "R1132a": ("1,1-Difluoroeteno", "HFO", 1, 0),
    "R1336mzzE": ("trans-1,1,1,4,4,4-Hexafluoro-2-buteno", "HFO", 18, 0), "R1336mzzZ": ("cis-1,1,1,4,4,4-Hexafluoro-2-buteno", "HFO", 9, 0),
    "R1233zdE": ("trans-1-Cloro-3,3,3-trifluoropropeno", "HCFO", 5, 0), "R1224ydZ": ("cis-1-Cloro-2,3,3,3-tetrafluoropropeno", "HCFO", 4, 0),
    "R1130E": ("trans-1,2-Dicloroeteno", "HCO", 1, 0), "R13I1": ("Trifluoroiodometano", "Iodado", 1, 0),
    "R50": ("Metano", "HC", 25, 0), "R170": ("Etano", "HC", 6, 0), "R290": ("Propano", "HC", 3, 0), "R600": ("Butano", "HC", 3, 0),
    "R600a": ("Isobutano", "HC", 3, 0), "R601": ("Pentano", "HC", 5, 0), "R601a": ("Isopentano", "HC", 5, 0),
    "RC270": ("Ciclopropano", "HC", None, 0), "R1150": ("Eteno", "HC", 4, 0), "R1270": ("Propeno", "HC", 2, 0),
    "RE170": ("Éter dimetílico", "Éter", 1, 0), "R717": ("Amônia", "Natural", 0, 0), "R718": ("Água", "Natural", 0, 0),
    "R744": ("Dióxido de carbono", "CO₂", 1, 0), "R744A": ("Óxido nitroso", "Natural", 298, 0),
}
FORMULA = {
    "R30": "CH₂Cl₂", "R40": "CH₃Cl", "R160": "C₂H₅Cl", "R610": "C₄H₁₀O", "R611": "C₂H₄O₂", "R630": "CH₅N", "R631": "C₂H₇N",
    "R764": "SO₂", "R12B1": "CBrClF₂", "R13B1": "CBrF₃", "R717": "NH₃", "R718": "H₂O", "R744": "CO₂", "R744A": "N₂O",
    "R1123": "C₂HF₃", "R1130E": "C₂H₂Cl₂", "R1132E": "C₂H₂F₂", "R1132a": "C₂H₂F₂", "R1224ydZ": "C₃HClF₄", "R1233zdE": "C₃H₂ClF₃",
    "R1336mzzE": "C₄H₂F₆", "R1336mzzZ": "C₄H₂F₆",
}
MASSA_MOLAR = {"R12B1": 165.36, "R13B1": 148.91, "R30": 84.93, "R160": 64.51, "R611": 60.05, "R630": 31.06, "R631": 45.08}

ORDEM_FAMILIA = ["CFC", "Halon", "HCFC", "HCFO", "HCO", "HFO", "Iodado", "HFC", "PFC", "HC", "Éter", "CO₂", "Natural", "Clorado", "Histórico"]
FAMILIA_PURO = {"HC": "HC (natural)", "Éter": "Éter", "Clorado": "Hidrocarboneto clorado", "Histórico": "Fluido histórico",
                "Iodado": "Iodado (CF₃I)", "HCO": "Clorado de baixo GWP"}

PROIBIDO = "Produção encerrada pelo Protocolo de Montreal."
# id: (óleo ou None, aplicação, substitui, nota). None no óleo = texto da família.
CAMPO = {
    "R11": (None, "Chillers centrífugos antigos e limpeza de sistemas", None, PROIBIDO),
    "R13": (None, "Cascata de ultrabaixa temperatura antiga", None, PROIBIDO),
    "R12B1": (None, "Extintor (halon 1211); raro em refrigeração", None, PROIBIDO),
    "R13B1": (None, "Baixa temperatura antiga e extintor (halon 1301)", None, PROIBIDO),
    "R21": (None, "Uso antigo em ambientes muito quentes", None, None),
    "R113": (None, "Chillers centrífugos antigos e solvente", None, PROIBIDO),
    "R114": (None, "Bombas de calor e chillers antigos de alta temperatura", None, PROIBIDO),
    "R115": (None, "Componente do R-502", None, PROIBIDO),
    "R123": (None, "Chillers centrífugos de baixa pressão", "R-11", None),
    "R124": (None, "Alta temperatura e componente de misturas de retrofit", "R-114", None),
    "R141b": (None, "Limpeza de sistemas e expansão de espuma", "R-11", None),
    "R142b": (None, "Alta temperatura e componente de misturas", None, None),
    "R30": (None, "Uso antigo em baixa pressão; hoje só solvente", None, "Vapor tóxico: trabalhe com ventilação."),
    "R40": (None, "Refrigeradores e balcões do começo do século XX", None,
            "Tóxico e inflamável. Nunca use com alumínio: a reação forma um gás que pega fogo sozinho no ar."),
    "R160": ("Conforme o fabricante", "Refrigeradores do começo do século XX", None, None),
    "R610": ("Conforme o fabricante", "Primeiras máquinas de gelo do século XIX", None, None),
    "R611": ("Conforme o fabricante", "Refrigeradores domésticos dos anos 1920 e 1930", None, "Tóxico e inflamável."),
    "R630": ("Conforme o fabricante", "Uso histórico", None, None), "R631": ("Conforme o fabricante", "Uso histórico", None, None),
    "R764": ("Mineral", "Refrigeradores e balcões até os anos 1940", None, "Muito tóxico e irritante; com umidade forma ácido."),
    "R14": (None, "Cascata de ultrabaixa temperatura", None, None), "R23": (None, "Estágio de baixa em cascata", "R-13 e R-503", None),
    "R41": (None, "Ultrabaixa temperatura; uso raro", None, None), "R116": (None, "Componente de misturas de cascata", None, None),
    "R125": (None, "Componente de misturas; extintor", None, None), "R143a": (None, "Componente do R-404A e do R-507A", None, None),
    "R152a": (None, "Componente de misturas; aerossol", "R-12", None), "R218": (None, "Componente de misturas de retrofit", None, None),
    "R227ea": (None, "Alta temperatura e extintor", "R-114", None), "R236fa": (None, "Chillers de alta temperatura e extintor", "R-114", None),
    "R245fa": (None, "Bombas de calor, ciclo Rankine e espuma", "R-11 e R-123", None),
    "RC318": (None, "Componente de misturas; uso industrial", None, None), "R365mfc": (None, "Expansão de espuma e solvente", "R-141b", None),
    "R1233zdE": ("Conforme o fabricante do chiller", "Chillers centrífugos de baixa pressão", "R-123", None),
    "R1224ydZ": ("Conforme o fabricante do chiller", "Chillers de baixa pressão e bombas de calor", "R-123 e R-245fa", None),
    "R1336mzzE": (None, "Bombas de calor de alta temperatura", None, None), "R1336mzzZ": (None, "Chillers de baixa pressão e bombas de calor", "R-123 e R-245fa", None),
    "R1234zeZ": (None, "Bombas de calor de alta temperatura (em estudo)", None, None), "R1243zf": (None, "Componente de misturas (em estudo)", None, None),
    "R1123": (None, "Componente de misturas (em estudo)", None, "Puro, pode se decompor sozinho sob pressão: só é usado em mistura."),
    "R1132E": (None, "Componente de misturas novas", None, None), "R1130E": (None, "Componente do R-514A", None, None),
    "R13I1": (None, "Componente de misturas novas, para baixar a inflamabilidade", None, None),
    "R1270": (None, "Refrigeração comercial e bombas de calor", "R-22 e R-404A", None),
    "R170": (None, "Estágio de baixa em cascata", "R-23 e R-503", None), "R1150": (None, "Ultrabaixa temperatura e petroquímica", None, None),
    "R50": (None, "Criogenia e gás natural", None, None), "R600": (None, "Bombas de calor e componente de misturas", None, None),
    "R601": (None, "Alta temperatura e expansão de espuma", None, None), "R601a": (None, "Componente de misturas; ciclo Rankine", None, None),
    "RC270": (None, "Uso raro", None, None), "RE170": ("Conforme o fabricante", "Componente de misturas; uso raro puro", None, None),
    "R718": ("Conforme o fabricante", "Chillers de absorção e de vácuo", None, "A tabela mostra a saturação da água, útil também na desidratação a vácuo."),
    "R744A": ("Conforme o fabricante", "Cascata de ultrabaixa temperatura; uso raro", None, "Oxidante: óleo comum pode pegar fogo."),
    # misturas
    "R400 50/50": (None, "Alta temperatura antiga", None, PROIBIDO), "R400 60/40": (None, "Alta temperatura antiga", None, PROIBIDO),
    "R500": (None, "Ar-condicionado e desumidificadores antigos", None, PROIBIDO), "R501": (None, "Uso antigo raro", None, PROIBIDO),
    "R503": (None, "Cascata de ultrabaixa temperatura antiga", None, PROIBIDO),
    **{k: ("Alquilbenzeno ou mineral, conforme o fabricante", "Retrofit de sistemas com R-12", "R-12", None)
       for k in ("R401A", "R401B", "R401C", "R406A", "R409A", "R409B", "R412A", "R414A", "R414B")},
    **{k: ("Conforme o fabricante", "Retrofit de sistemas com R-12", "R-12", None) for k in ("R416A", "R420A")},
    **{k: ("Alquilbenzeno ou mineral, conforme o fabricante", "Retrofit de sistemas com R-502", "R-502", None)
       for k in ("R402A", "R402B", "R403B", "R408A", "R411B", "R509A")},
    **{k: (None, "Alternativa ao R-22", "R-22", None) for k in ("R411A", "R415A", "R415B", "R418A")},
    **{k: ("Mineral, alquilbenzeno ou POE", "Retrofit de sistemas com R-22", "R-22", None)
       for k in ("R417A", "R417B", "R421A", "R422B", "R424A", "R438A", "R453A", "R458A")},
    **{k: ("Mineral, alquilbenzeno ou POE", "Retrofit de baixa temperatura", "R-502 e R-22", None) for k in ("R422A", "R422C", "R428A", "R434A")},
    **{k: ("Mineral, alquilbenzeno ou POE", "Retrofit de sistemas com R-12", "R-12", None) for k in ("R413A", "R426A", "R437A")},
    "R407B": (None, "Baixa temperatura", "R-502", None), "R407D": (None, "Média temperatura e transporte", "R-12", None),
    "R407H": (None, "Refrigeração comercial", "R-404A e R-22", None), "R410B": (None, "Ar-condicionado", "R-22", None),
    "R423A": (None, "Chillers centrífugos", "R-12", None), "R442A": (None, "Refrigeração comercial", "R-404A", None),
    "R508A": (None, "Estágio de baixa em cascata", "R-13 e R-503", None), "R508B": (None, "Estágio de baixa em cascata", "R-13 e R-503", None),
    "R469A": (None, "Câmaras de ensaio de ultrabaixa temperatura", "R-23", None), "R472A": (None, "Câmaras de ensaio de ultrabaixa temperatura", "R-23", None),
    "R472B": (None, "Câmaras de ensaio de ultrabaixa temperatura", "R-23", None), "R473A": (None, "Câmaras de ensaio e ultrabaixa temperatura", "R-23", None),
    "R444A": (None, "Ar-condicionado automotivo", "R-134a", None), "R444B": (None, "Ar-condicionado", "R-22", None),
    "R447A": (None, "Ar-condicionado", "R-410A", None), "R447B": (None, "Ar-condicionado", "R-410A", None),
    "R446A": (None, "Ar-condicionado", "R-410A", None), "R452B": (None, "Ar-condicionado e chillers", "R-410A", None),
    "R459A": (None, "Ar-condicionado", "R-410A", None), "R463A": (None, "Ar-condicionado", "R-410A", None), "R466A": (None, "Ar-condicionado", "R-410A", None),
    "R448B": (None, "Refrigeração comercial", "R-404A", None), "R449B": (None, "Refrigeração comercial", "R-404A", None),
    "R449C": (None, "Refrigeração comercial e ar-condicionado", "R-404A e R-22", None), "R452C": (None, "Refrigeração comercial e transporte", "R-404A", None),
    "R454A": (None, "Refrigeração comercial", "R-404A", None), "R457A": (None, "Refrigeração comercial", "R-404A", None),
    "R465A": (None, "Refrigeração comercial", "R-404A", None), "R468A": (None, "Refrigeração comercial", "R-404A", None),
    "R450A": (None, "Refrigeração comercial e chillers", "R-134a", None), "R451A": (None, "Média temperatura", "R-134a", None),
    "R451B": (None, "Média temperatura", "R-134a", None), "R456A": (None, "Média temperatura", "R-134a", None),
    "R513B": (None, "Refrigeração comercial e chillers", "R-134a", None), "R515A": (None, "Chillers e bombas de calor", "R-134a", None),
    "R515B": (None, "Chillers e bombas de calor", "R-134a", None), "R516A": (None, "Média temperatura", "R-134a", None),
    "R471A": (None, "Média temperatura comercial", "R-134a", None), "R476A": (None, "Média temperatura e chillers", "R-134a", None),
    "R514A": ("Conforme o fabricante do chiller", "Chillers centrífugos de baixa pressão", "R-123", None),
    "R436A": (None, "Refrigeradores e balcões pequenos", "R-12 e R-134a", None), "R436B": (None, "Refrigeradores e balcões pequenos", "R-12 e R-134a", None),
    "R441A": (None, "Refrigeradores e balcões pequenos", "R-134a", None), "R443A": (None, "Ar-condicionado e refrigeração", "R-22", None),
    "R433A": (None, "Ar-condicionado e refrigeração", "R-22", None),
    "R723": ("Conforme o fabricante", "Refrigeração industrial de pequeno porte (não usar cobre nem latão)", "R-717", None),
}


def oleo_padrao(familias):
    f = set(familias)
    if f & {"CFC", "HCFC", "Halon", "Clorado"}:
        return "Mineral ou alquilbenzeno"
    if f == {"HC"}:
        return "Mineral ou POE, conforme o compressor"
    if f <= {"HFC", "HFO", "PFC", "CO₂"}:
        return "POE"
    return "Conforme o fabricante"  # HC em mistura pode pedir óleo mineral ou POE: não chuta


def familia(comp):
    fs = {COMPONENTE[c][1] for c in comp}
    if len(comp) == 1:
        f = next(iter(fs))
        return FAMILIA_PURO.get(f, f)
    if fs == {"HC"}:
        return "HC (natural)"
    return "/".join(x for x in ORDEM_FAMILIA if x in fs)
