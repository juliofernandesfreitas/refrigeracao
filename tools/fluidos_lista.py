"""Lista de todos os fluidos do app: composição, classe de segurança, grupo, nomes comerciais e uso.

- COMUNS: os 26 fluidos de sempre, na ordem em que aparecem primeiro na lista do app.
- PUROS e MISTURAS: os demais (antigos, retrofit, HFC, HFO, naturais e ultrabaixa temperatura).
- PARES_AJUSTADOS: pares que o CoolProp não tem. O parâmetro foi ajustado às tabelas publicadas (ver docs/teoria/fluidos-fontes.md).
- FORA: fluidos conhecidos que ficaram de fora, com o motivo.

Composições e classes: ASHRAE 34 pelo folheto UNEP/ASHRAE (outubro de 2026), BITZER A-540 e fichas dos fabricantes.
"""

# Componente (designação sem hífen) → nome no CoolProp.
CP_NOME = {
    "R11": "R11", "R12": "R12", "R13": "R13", "R14": "R14", "R21": "R21", "R22": "R22", "R23": "R23", "R32": "R32",
    "R40": "R40", "R41": "R41", "R50": "Methane", "R113": "R113", "R114": "R114", "R115": "R115", "R116": "R116",
    "R123": "R123", "R124": "R124", "R125": "R125", "R134a": "R134a", "R141b": "R141b", "R142b": "R142b",
    "R143a": "R143a", "R152a": "R152A", "R161": "R161", "R170": "Ethane", "R218": "R218", "R227ea": "R227EA",
    "R236ea": "R236EA", "R236fa": "R236FA", "R245ca": "R245ca", "R245fa": "R245fa", "R290": "n-Propane",
    "RC270": "CycloPropane", "RC318": "RC318", "R365mfc": "R365MFC", "R600": "n-Butane", "R600a": "IsoButane",
    "R601": "n-Pentane", "R601a": "Isopentane", "R610": "DiethylEther", "R717": "Ammonia", "R718": "Water",
    "R744": "CarbonDioxide", "R744A": "NitrousOxide", "R764": "SulfurDioxide", "RE170": "DimethylEther",
    "R13I1": "R13I1", "R1123": "R1123", "R1130E": "R1130(E)", "R1132E": "R1132(E)", "R1132a": "R1132a",
    "R1150": "Ethylene", "R1224ydZ": "R1224YDZ", "R1233zdE": "R1233zd(E)", "R1234yf": "R1234yf",
    "R1234ze": "R1234ze(E)", "R1234zeZ": "R1234ze(Z)", "R1243zf": "R1243zf", "R1270": "Propylene",
    "R1336mzzE": "R1336mzz(E)", "R1336mzzZ": "R1336mzz(Z)",
}

# id, classe ASHRAE 34 ("" = sem classe publicada), nome entre parênteses no rótulo (ou None)
PUROS = [
    # CFC, HCFC, halons e os refrigerantes do começo do século XX
    ("R11", "A1", None), ("R13", "A1", None), ("R12B1", "", None), ("R13B1", "A1", None), ("R21", "B1", None),
    ("R113", "A1", None), ("R114", "A1", None), ("R115", "A1", None), ("R123", "B1", None), ("R124", "A1", None),
    ("R141b", "", None), ("R142b", "A2", None), ("R30", "B1", "cloreto de metileno"), ("R40", "B2", "cloreto de metila"),
    ("R160", "", "cloreto de etila"), ("R610", "", "éter etílico"), ("R611", "B2", "formiato de metila"),
    ("R630", "", "metilamina"), ("R631", "", "etilamina"), ("R764", "B1", "dióxido de enxofre"),
    # HFC e PFC
    ("R14", "A1", None), ("R23", "A1", None), ("R41", "", None), ("R116", "A1", None), ("R125", "A1", None),
    ("R143a", "A2L", None), ("R152a", "A2", None), ("R161", "", None), ("R218", "A1", None), ("R227ea", "A1", None),
    ("R236ea", "", None), ("R236fa", "A1", None), ("R245ca", "", None), ("R245fa", "B1", None),
    ("RC318", "A1", None), ("R365mfc", "", None),
    # HFO, HCFO e iodado
    ("R1233zdE", "A1", None), ("R1224ydZ", "A1", None), ("R1336mzzE", "A1", None), ("R1336mzzZ", "A1", None),
    ("R1234zeZ", "", None), ("R1243zf", "", None), ("R1123", "", None), ("R1132E", "B2", None),
    ("R1130E", "B2", None), ("R13I1", "A1", None),
    # Naturais
    ("R1270", "A3", "propileno"), ("R170", "A3", "etano"), ("R1150", "A3", "etileno"), ("R50", "A3", "metano"),
    ("R600", "A3", "butano"), ("R601", "A3", "pentano"), ("R601a", "A3", "isopentano"), ("RC270", "", "ciclopropano"),
    ("RE170", "A3", "éter dimetílico"), ("R718", "A1", "água"), ("R744A", "", "óxido nitroso"),
]

# id: (composição em % de massa, classe)
MISTURAS = {
    "R400 50/50": ({"R12": 50, "R114": 50}, "A1"), "R400 60/40": ({"R12": 60, "R114": 40}, "A1"),
    "R401A": ({"R22": 53, "R152a": 13, "R124": 34}, "A1"), "R401B": ({"R22": 61, "R152a": 11, "R124": 28}, "A1"),
    "R401C": ({"R22": 33, "R152a": 15, "R124": 52}, "A1"),
    "R402A": ({"R125": 60, "R290": 2, "R22": 38}, "A1"), "R402B": ({"R125": 38, "R290": 2, "R22": 60}, "A1"),
    "R403A": ({"R290": 5, "R22": 75, "R218": 20}, "A2"), "R403B": ({"R290": 5, "R22": 56, "R218": 39}, "A1"),
    "R405A": ({"R22": 45, "R152a": 7, "R142b": 5.5, "RC318": 42.5}, ""),
    "R406A": ({"R22": 55, "R600a": 4, "R142b": 41}, "A2"),
    "R407B": ({"R32": 10, "R125": 70, "R134a": 20}, "A1"), "R407D": ({"R32": 15, "R125": 15, "R134a": 70}, "A1"),
    "R407E": ({"R32": 25, "R125": 15, "R134a": 60}, "A1"), "R407G": ({"R32": 2.5, "R125": 2.5, "R134a": 95}, "A1"),
    "R407H": ({"R32": 32.5, "R125": 15, "R134a": 52.5}, "A1"), "R407I": ({"R32": 19.5, "R125": 8.5, "R134a": 72}, "A1"),
    "R408A": ({"R125": 7, "R143a": 46, "R22": 47}, "A1"),
    "R409A": ({"R22": 60, "R124": 25, "R142b": 15}, "A1"), "R409B": ({"R22": 65, "R124": 25, "R142b": 10}, "A1"),
    "R410B": ({"R32": 45, "R125": 55}, "A1"),
    "R411A": ({"R1270": 1.5, "R22": 87.5, "R152a": 11}, "A2"), "R411B": ({"R1270": 3, "R22": 94, "R152a": 3}, "A2"),
    "R412A": ({"R22": 70, "R218": 5, "R142b": 25}, "A2"), "R413A": ({"R218": 9, "R134a": 88, "R600a": 3}, "A2"),
    "R414A": ({"R22": 51, "R124": 28.5, "R600a": 4, "R142b": 16.5}, "A1"),
    "R414B": ({"R22": 50, "R124": 39, "R600a": 1.5, "R142b": 9.5}, "A1"),
    "R415A": ({"R22": 82, "R152a": 18}, "A2"), "R415B": ({"R22": 25, "R152a": 75}, "A2"),
    "R416A": ({"R134a": 59, "R124": 39.5, "R600": 1.5}, "A1"),
    "R417A": ({"R125": 46.6, "R134a": 50, "R600": 3.4}, "A1"), "R417B": ({"R125": 79, "R134a": 18.3, "R600": 2.7}, "A1"),
    "R417C": ({"R125": 19.5, "R134a": 78.8, "R600": 1.7}, "A1"), "R418A": ({"R290": 1.5, "R22": 96, "R152a": 2.5}, "A2"),
    "R419A": ({"R125": 77, "R134a": 19, "RE170": 4}, "A2"), "R419B": ({"R125": 48.5, "R134a": 48, "RE170": 3.5}, "A2"),
    "R420A": ({"R134a": 88, "R142b": 12}, "A1"),
    "R421A": ({"R125": 58, "R134a": 42}, "A1"), "R421B": ({"R125": 85, "R134a": 15}, "A1"),
    "R422A": ({"R125": 85.1, "R134a": 11.5, "R600a": 3.4}, "A1"), "R422B": ({"R125": 55, "R134a": 42, "R600a": 3}, "A1"),
    "R422C": ({"R125": 82, "R134a": 15, "R600a": 3}, "A1"), "R422E": ({"R125": 58, "R134a": 39.3, "R600a": 2.7}, "A1"),
    "R423A": ({"R134a": 52.5, "R227ea": 47.5}, "A1"),
    "R424A": ({"R125": 50.5, "R134a": 47, "R600a": .9, "R600": 1, "R601a": .6}, "A1"),
    "R425A": ({"R32": 18.5, "R134a": 69.5, "R227ea": 12}, "A1"),
    "R426A": ({"R125": 5.1, "R134a": 93, "R600": 1.3, "R601a": .6}, "A1"),
    "R427C": ({"R32": 25, "R125": 25, "R143a": 10, "R134a": 40}, "A1"),
    "R428A": ({"R125": 77.5, "R143a": 20, "R290": .6, "R600a": 1.9}, "A1"),
    "R429A": ({"RE170": 60, "R152a": 10, "R600a": 30}, "A3"), "R430A": ({"R152a": 76, "R600a": 24}, "A3"),
    "R431A": ({"R290": 71, "R152a": 29}, "A3"), "R432A": ({"R1270": 80, "RE170": 20}, "A3"),
    "R433A": ({"R1270": 30, "R290": 70}, "A3"), "R433B": ({"R1270": 5, "R290": 95}, "A3"),
    "R433C": ({"R1270": 25, "R290": 75}, "A3"), "R433D": ({"R1270": 35, "R290": 65}, "A3"),
    "R434A": ({"R125": 63.2, "R143a": 18, "R134a": 16, "R600a": 2.8}, "A1"),
    "R435A": ({"RE170": 80, "R152a": 20}, "A3"),
    "R436A": ({"R290": 56, "R600a": 44}, "A3"), "R436B": ({"R290": 52, "R600a": 48}, "A3"), "R436C": ({"R290": 95, "R600a": 5}, "A3"),
    "R437A": ({"R125": 19.5, "R134a": 78.5, "R600": 1.4, "R601": .6}, "A1"),
    "R438A": ({"R32": 8.5, "R125": 45, "R134a": 44.2, "R600": 1.7, "R601a": .6}, "A1"),
    "R439A": ({"R32": 50, "R125": 47, "R600a": 3}, "A2"), "R440A": ({"R290": .6, "R134a": 1.6, "R152a": 97.8}, "A2"),
    "R441A": ({"R170": 3.1, "R290": 54.8, "R600a": 6, "R600": 36.1}, "A3"),
    "R442A": ({"R32": 31, "R125": 31, "R134a": 30, "R152a": 3, "R227ea": 5}, "A1"),
    "R443A": ({"R1270": 55, "R290": 40, "R600a": 5}, "A3"),
    "R444A": ({"R32": 12, "R152a": 5, "R1234ze": 83}, "A2L"), "R444B": ({"R32": 41.5, "R152a": 10, "R1234ze": 48.5}, "A2L"),
    "R445A": ({"R744": 6, "R134a": 9, "R1234ze": 85}, "A2L"), "R446A": ({"R32": 68, "R1234ze": 29, "R600": 3}, "A2L"),
    "R447A": ({"R32": 68, "R125": 3.5, "R1234ze": 28.5}, "A2L"), "R447B": ({"R32": 68, "R125": 8, "R1234ze": 24}, "A2L"),
    "R448B": ({"R32": 21, "R125": 21, "R1234yf": 20, "R134a": 31, "R1234ze": 7}, "A1"),
    "R449B": ({"R32": 25.2, "R125": 24.3, "R1234yf": 23.2, "R134a": 27.3}, "A1"),
    "R449C": ({"R32": 20, "R125": 20, "R1234yf": 31, "R134a": 29}, "A1"),
    "R450A": ({"R134a": 42, "R1234ze": 58}, "A1"),
    "R451A": ({"R1234yf": 89.8, "R134a": 10.2}, "A2L"), "R451B": ({"R1234yf": 88.8, "R134a": 11.2}, "A2L"),
    "R452B": ({"R32": 67, "R125": 7, "R1234yf": 26}, "A2L"), "R452C": ({"R32": 12.5, "R125": 61, "R1234yf": 26.5}, "A1"),
    "R453A": ({"R32": 20, "R125": 20, "R134a": 53.8, "R227ea": 5, "R600": .6, "R601a": .6}, "A1"),
    "R454A": ({"R32": 35, "R1234yf": 65}, "A2L"), "R454D": ({"R32": 43, "R1234yf": 57}, "A2L"),
    "R455B": ({"R744": 6, "R32": 42, "R1234yf": 52}, "A2L"), "R455C": ({"R744": 3, "R32": 43, "R1234yf": 54}, "A2L"),
    "R456A": ({"R32": 6, "R134a": 45, "R1234ze": 49}, "A1"),
    "R457A": ({"R32": 18, "R1234yf": 70, "R152a": 12}, "A2L"), "R457B": ({"R32": 35, "R1234yf": 55, "R152a": 10}, "A2L"),
    "R457C": ({"R32": 7.5, "R1234yf": 78, "R152a": 14.5}, "A2L"), "R457D": ({"R32": 4, "R1234yf": 82, "R152a": 14}, "A2L"),
    "R458A": ({"R32": 20.5, "R125": 4, "R134a": 61.4, "R227ea": 13.5, "R236fa": .6}, "A1"),
    "R459A": ({"R32": 68, "R1234yf": 26, "R1234ze": 6}, "A2L"), "R459B": ({"R32": 21, "R1234yf": 69, "R1234ze": 10}, "A2L"),
    "R460A": ({"R32": 12, "R125": 52, "R134a": 14, "R1234ze": 22}, "A1"),
    "R460B": ({"R32": 28, "R125": 25, "R134a": 20, "R1234ze": 27}, "A1"),
    "R460C": ({"R32": 2.5, "R125": 2.5, "R134a": 46, "R1234ze": 49}, "A1"),
    "R461A": ({"R125": 55, "R143a": 5, "R134a": 32, "R227ea": 5, "R600a": 3}, "A1"),
    "R462A": ({"R32": 9, "R125": 42, "R143a": 2, "R134a": 44, "R600": 3}, "A2"),
    "R463A": ({"R744": 6, "R32": 36, "R125": 30, "R1234yf": 14, "R134a": 14}, "A1"),
    "R464A": ({"R32": 27, "R125": 27, "R1234ze": 40, "R227ea": 6}, "A1"),
    "R465A": ({"R32": 21, "R290": 7.9, "R1234yf": 71.1}, "A2"), "R466A": ({"R32": 49, "R125": 11.5, "R13I1": 39.5}, "A1"),
    "R467A": ({"R32": 22, "R125": 5, "R134a": 72.4, "R600a": .6}, "A2L"),
    "R468A": ({"R1132a": 3.5, "R32": 21.5, "R1234yf": 75}, "A2L"), "R468B": ({"R1132a": 6, "R32": 13, "R1234yf": 81}, "A2L"),
    "R468C": ({"R1132a": 6, "R32": 42, "R1234yf": 52}, "A2L"),
    "R469A": ({"R744": 35, "R32": 32.5, "R125": 32.5}, "A1"),
    "R470A": ({"R744": 10, "R32": 17, "R125": 19, "R134a": 7, "R1234ze": 44, "R227ea": 3}, "A1"),
    "R470B": ({"R744": 10, "R32": 11.5, "R125": 11.5, "R134a": 3, "R1234ze": 57, "R227ea": 7}, "A1"),
    "R471A": ({"R1234ze": 78.7, "R227ea": 4.3, "R1336mzzE": 17}, "A1"),
    "R472A": ({"R744": 69, "R32": 12, "R134a": 19}, "A1"), "R472B": ({"R744": 58, "R32": 10, "R134a": 32}, "A1"),
    "R473A": ({"R1132a": 20, "R23": 10, "R744": 60, "R125": 10}, "A1"),
    "R474A": ({"R1132E": 23, "R1234yf": 77}, "A2L"), "R474B": ({"R1132E": 31.5, "R1234yf": 68.5}, "A2L"),
    "R475A": ({"R1234yf": 45, "R134a": 43, "R1234ze": 12}, "A1"), "R475B": ({"R1234yf": 35.4, "R134a": 10.1, "R1234ze": 54.5}, "A2L"),
    "R476A": ({"R134a": 10, "R1234ze": 78, "R1336mzzE": 12}, "A1"),
    "R477A": ({"R1270": 84, "R600a": 16}, "A3"), "R477B": ({"R1270": 38, "R600a": 62}, "A3"),
    "R478A": ({"R744": 7, "R32": 26, "R125": 15, "R134a": 15, "R152a": 3, "R1234ze": 30, "R227ea": 4}, "A2L"),
    "R479A": ({"R1132E": 28, "R32": 21.5, "R1234yf": 50.5}, "A2L"), "R479B": ({"R1132E": 23, "R32": 44, "R1234yf": 33}, "A2L"),
    "R480A": ({"R744": 5, "R1234ze": 86, "R227ea": 9}, "A1"),
    "R481A": ({"R32": 16.9, "R125": 6.3, "R134a": 74.4, "R1233zdE": 1.8, "R601a": .6}, "A1"),
    "R482A": ({"R134a": 10, "R1234ze": 83.5, "R1224ydZ": 6.5}, "A1"),
    "R483A": ({"R290": 15, "R600": 85}, "A3"), "R484A": ({"R1270": 12, "R600": 88}, "A3"),
    "R486A": ({"R1234yf": 21.9, "R134a": 6.3, "R13I1": 38, "R1234ze": 33.8}, "A1"),
    "R487A": ({"R170": 20, "R1270": 80}, "A3"), "R487B": ({"R170": 17, "R1270": 83}, "A3"),
    "R488A": ({"R32": 6, "R1234yf": 50, "R152a": 3, "R1234ze": 41}, "A2L"),
    "R489A": ({"R50": 1.5, "R1150": 22, "R600": 76.5}, "A3"), "R490A": ({"R1150": 7.9, "R1270": 92.1}, "A3"),
    "R491A": ({"R1132E": 35, "R152a": 65}, "A2"),
    "R493A": ({"R290": 9.4, "R600a": 30.9, "R600": 59.7}, "A3"), "R493B": ({"R290": 11.8, "R600a": 29.1, "R600": 59.1}, "A3"),
    "R493C": ({"R290": 15.1, "R600a": 28.3, "R600": 56.6}, "A3"),
    "R494A": ({"R744": 4, "R152a": 60, "R13I1": 36}, "A2"), "R494B": ({"R744": 4, "R152a": 38, "R13I1": 58}, "A2L"),
    "R495A": ({"R32": 4.5, "R1234yf": 76, "R134a": 9, "R1234ze": 10.5}, "A2L"),
    "R496A": ({"R14": 18, "R23": 37.8, "R116": 44.2}, "A1"), "R497A": ({"R1270": 15, "R13I1": 85}, "A2"),
    "R498A": ({"R170": 7, "R290": 8, "R13I1": 85}, "A3"), "R499A": ({"R170": 8, "R290": 92}, "A3"),
    "R4101A": ({"R32": 11, "R152a": 30.5, "R13I1": 58.5}, "A2L"),
    "R4102A": ({"R134a": 10, "R1234ze": 60, "R1233zdE": 30}, "A1"),
    "R4103A": ({"R32": 10, "R152a": 22, "R13I1": 17, "R1234ze": 51}, "A2L"), "R4104A": ({"R1132a": 5.4, "R13I1": 94.6}, "A2L"),
    "R4105A": ({"R744": .8, "R32": 15, "R1234yf": 70, "R1234ze": 12.2, "R600a": 2}, "A2L"),
    "R4106A": ({"R744": 2, "R32": 72.8, "R125": 5.2, "R1234ze": 20}, "A2L"),
    "R500": ({"R12": 73.8, "R152a": 26.2}, "A1"), "R501": ({"R22": 75, "R12": 25}, "A1"),
    "R503": ({"R23": 40.1, "R13": 59.9}, ""),
    "R508A": ({"R23": 39, "R116": 61}, "A1"), "R508B": ({"R23": 46, "R116": 54}, "A1"), "R509A": ({"R22": 44, "R218": 56}, "A1"),
    "R510A": ({"RE170": 88, "R600a": 12}, "A3"), "R511A": ({"R290": 95, "RE170": 5}, "A3"),
    "R512A": ({"R134a": 5, "R152a": 95}, "A2"), "R513B": ({"R1234yf": 58.5, "R134a": 41.5}, "A1"),
    "R514A": ({"R1336mzzZ": 74.7, "R1130E": 25.3}, "B1"), "R515A": ({"R1234ze": 88, "R227ea": 12}, "A1"),
    "R515B": ({"R1234ze": 91.1, "R227ea": 8.9}, "A1"), "R516A": ({"R1234yf": 77.5, "R134a": 8.5, "R152a": 14}, "A2L"),
    "R723": ({"R717": 60, "RE170": 40}, "B2"),
}

# Pares ausentes no CoolProp: ζ (K) da regra Tred = Σxi·Tci + Σxi·xj·ζij, com volume pela regra linear.
# "ajustado" = resolvido para bater com tabelas publicadas; os demais seguem o par parecido (mesma família).
PARES = {
    ("R22", "R124"): -22.2,      # R-401A e R-409A; confere em R-401B/C, R-409B, R-414A/B
    ("R152a", "R124"): -5, ("R125", "R22"): -12,  # R-402A/B e R-408A
    ("R290", "R218"): -60,       # R-403B
    ("R22", "R600a"): -52.7, ("R600a", "R142b"): -1.5,  # R-406A
    ("R218", "R142b"): -91,      # R-412A
    ("R218", "R600a"): -11,      # R-413A
    ("R124", "R600"): 9.7, ("R124", "R600a"): -50,  # R-416A, R-414A/B
    ("R125", "R601"): -80, ("R134a", "R601"): -90,  # parecido com R-600; confere em R-437A
    ("R32", "R601a"): -105, ("R125", "R601a"): -78, ("R134a", "R601a"): -90, ("R227ea", "R601a"): -5,  # R-438A, R-453A
    ("RE170", "R152a"): -18.9,   # R-435A
    ("R170", "R13I1"): 22.1, ("R1270", "R13I1"): 14.0, ("R1270", "R600"): 12.0,  # R-498A, R-497A, R-484A
    ("R1132a", "R1234yf"): -10.3, ("R1132a", "R32"): -20.5,  # R-468A/B/C
    ("R1132a", "R744"): -13.2, ("R1132a", "R125"): -5, ("R1132a", "R23"): -5,  # R-473A
    ("R717", "RE170"): -65.7,    # R-723
    ("R1132a", "R13I1"): -16.1,  # R-4104A
    ("R1132E", "R152a"): -5, ("R1233zdE", "R601a"): -5, ("R1234yf", "R13I1"): -5, ("R1234ze", "R1224ydZ"): -5,
    ("R1234ze", "R1233zdE"): -5, ("R1234ze", "R600"): -5, ("R125", "R1233zdE"): -5, ("R134a", "R1224ydZ"): -5,
    ("R134a", "R13I1"): -5, ("R14", "R116"): -5, ("R143a", "R227ea"): -5, ("R227ea", "R236fa"): -5, ("R32", "R1233zdE"): -5,
}

# Conhecidos que ficaram fora: o cálculo e as fontes publicadas discordam demais (K na saturação).
FORA = {
    "R403A": "as tabelas publicadas discordam em mais de 3 K",
    "R405A": "as tabelas publicadas discordam em cerca de 3 K",
    "R445A": "o cálculo e o ponto de bolha publicado discordam em 9 K", "R470A": "o cálculo e o ponto de bolha publicado discordam em 4 K", "R470B": "o cálculo e o ponto de bolha publicado discordam em 6 K",
    "R474A": "o cálculo e o ponto de bolha publicado discordam em 3 K", "R474B": "o cálculo e o ponto de bolha publicado discordam em 4 K", "R478A": "o cálculo e o ponto de bolha publicado discordam em 2 K",
    "R479A": "o cálculo e o ponto de bolha publicado discordam em 4 K", "R479B": "mesmo problema do R-479A", "R480A": "o cálculo e o ponto de bolha publicado discordam em 10 K",
    "R489A": "o cálculo e o ponto de bolha publicado discordam em 5 K", "R1132a": "o cálculo e o ponto de ebulição publicado discordam em 3 K",
    "R504": "a tabela publicada discorda em 4 K do cálculo e não fecha com o próprio ponto de ebulição",
}

ROTULO_FIXO = {
    "R1233zdE": "R-1233zd(E)", "R1224ydZ": "R-1224yd(Z)", "R1336mzzE": "R-1336mzz(E)", "R1336mzzZ": "R-1336mzz(Z)",
    "R1234zeZ": "R-1234ze(Z)", "R1132E": "R-1132(E)", "R1130E": "R-1130(E)", "R1234ze": "R-1234ze(E)",
}

# Nomes comerciais, para achar na busca.
APELIDOS = {
    "R11": ["CFC-11", "Freon 11"], "R12": ["Freon 12"], "R22": ["Freon 22"], "R13B1": ["Halon 1301"], "R12B1": ["Halon 1211"],
    "R401A": ["MP39"], "R401B": ["MP66"], "R401C": ["MP52"], "R402A": ["HP80"], "R402B": ["HP81"], "R404A": ["HP62", "FX70"],
    "R403B": ["ISCEON 69L"], "R406A": ["GHG12", "Autofrost"], "R407A": ["Klea 60"], "R407B": ["Klea 61"], "R407C": ["Klea 66", "AC9000"],
    "R407F": ["Performax LT"], "R408A": ["FX10"], "R409A": ["FX56"], "R409B": ["FX57"], "R410A": ["Puron", "AZ20"],
    "R412A": ["TP5R"], "R413A": ["MO49", "ISCEON 49"], "R414A": ["GHGX4"], "R414B": ["Hot Shot"], "R416A": ["FRIGC", "FR12"],
    "R417A": ["MO59", "NU22"], "R421A": ["Choice"], "R422A": ["MO79"], "R422B": ["NU22B"], "R422C": ["One Shot"], "R422D": ["MO29"],
    "R423A": ["39TC"], "R424A": ["RS44"], "R426A": ["RS24"], "R427A": ["FX100"], "R428A": ["RS52"], "R434A": ["RS45"],
    "R437A": ["MO49 Plus"], "R438A": ["MO99"], "R442A": ["RS50"], "R453A": ["RS70"], "R458A": ["TdX 20", "Bluon"],
    "R448A": ["N40"], "R449A": ["XP40"], "R450A": ["N13"], "R452A": ["XP44"], "R452B": ["XL55"], "R454A": ["XL40"],
    "R454B": ["XL41", "Puron Advance"], "R454C": ["XL20"], "R455A": ["L40X"], "R466A": ["N41"], "R471A": ["N71"],
    "R473A": ["Klea 473A"], "R507A": ["AZ50"], "R508B": ["Suva 95"], "R513A": ["XP10"], "R514A": ["XP30"], "R515B": ["N15"],
    "R1234yf": ["YF"], "R1233zdE": ["Solstice ZD"], "R1224ydZ": ["Amolea"], "R718": ["H2O"], "R764": ["SO2", "gás sulfuroso"],
    "R744A": ["N2O"], "R30": ["diclorometano"], "R40": ["clorometano"], "R1270": ["propeno"], "RE170": ["DME", "dimetil éter"],
    "R1150": ["eteno"],
}

ULTRABAIXA = {"R13", "R14", "R23", "R41", "R50", "R116", "R170", "R1150", "R744A", "R1132a", "R469A", "R472A", "R472B", "R473A",
              "R487A", "R487B", "R496A", "R503", "R508A", "R508B"}
# Vão até 120 °C (bombas de calor e chillers de baixa pressão); os demais param em 70 °C.
ALTA_TEMPERATURA = {"R11", "R113", "R123", "R141b", "R245fa", "R245ca", "R365mfc", "R601", "R601a", "R718", "R1233zdE",
                    "R1224ydZ", "R1336mzzE", "R1336mzzZ", "R1234zeZ", "R514A"}
CLORADOS = {"R11", "R12", "R12B1", "R13", "R13B1", "R21", "R22", "R30", "R40", "R113", "R114", "R115", "R123", "R124", "R141b", "R142b"}
HISTORICOS = {"R160", "R610", "R611", "R630", "R631", "R764"}
HFO = {"R1123", "R1130E", "R1132E", "R1132a", "R1224ydZ", "R1233zdE", "R1234yf", "R1234ze", "R1234zeZ", "R1243zf",
       "R1336mzzE", "R1336mzzZ", "R13I1"}
NATURAIS = {"R50", "R170", "R290", "R600", "R600a", "R601", "R601a", "RC270", "R1150", "R1270", "RE170", "R717", "R718", "R744", "R744A"}
# Inflamáveis sem classe ASHRAE 34 publicada.
INFLAMAVEL_SEM_CLASSE = {"R141b", "R160", "R610", "R630", "R631", "R41", "R161", "R365mfc", "R1234zeZ", "R1243zf", "R1123", "RC270"}


def rotulo(fid, nome=None):
    if fid.startswith("R400 "):
        return f"R-400 ({fid[5:]})"
    base = ROTULO_FIXO.get(fid) or "R-" + fid[1:]
    return f"{base} ({nome})" if nome else base


def grupo(fid, componentes):
    c = set(componentes)
    if c & (CLORADOS | HISTORICOS):
        return "antigo"
    if fid in ULTRABAIXA:
        return "ultrabaixa"
    if c <= NATURAIS:
        return "natural"
    return "hfo" if c & HFO else "hfc"
