"""Verificação e malhas dos componentes da linha de líquido.

uso (a partir de modelagem/; a pasta de saída já deve existir): python -m linha_liquido.gerar <pasta_de_saida> [verificar]
"""
import itertools
import json
import sys

from linha_liquido import filtro_dml083s, visor_sgp10s
from nucleo import exportar_malhas

INTERNAS_INTEIRAS = ('nucleo', 'mola', 'manta', 'placa', 'suporte', 'papel', 'guia', 'vidro', 'etiqueta', 'ptfe')


def verificar(m):
    """Validade dos sólidos e volume comum entre todos os pares (mm³)."""
    pecas = list(m.pecas.values())
    invalidas = [q.id for q in pecas if not q.solido.isValid()]
    comuns = {}
    for a, b in itertools.combinations(pecas, 2):
        v = sum(s.Volume() for s in a.solido.intersect(b.solido).Solids())
        if v > 0.05:
            comuns[f'{a.id} x {b.id}'] = round(v, 2)
    return {'pecas': len(pecas), 'invalidas': invalidas, 'interferencias_mm3': comuns,
            'volumes_mm3': {q.id: round(q.solido.Volume(), 1) for q in pecas},
            'fluidos_mm3': {k: round(s.Volume(), 1) for k, s in m.fluidos.items()},
            **({'interno_mm3': round(m.volume_interno.Volume(), 1)} if hasattr(m, 'volume_interno') else {})}


def main():
    pasta = sys.argv[1]
    rel = {}
    for nome, mod in (('filtro', filtro_dml083s), ('visor', visor_sgp10s)):
        m = mod.construir()
        extra = {'nomes': m.nomes, 'parametros': m.parametros}
        exportar_malhas(m, {}, lambda i: [], f'{pasta}/{nome}_inteiro', extra, 0.03)
        exportar_malhas(m, {}, lambda i: [] if i.endswith('.mola') and nome == 'visor' else [mod.MEIA], f'{pasta}/{nome}_corte', extra, 0.03)
        exportar_malhas(m, {}, lambda i: [] if any(k in i.split('.')[1] for k in INTERNAS_INTEIRAS) else [mod.MEIA], f'{pasta}/{nome}_miolo', extra, 0.03)
        if nome == 'visor':   # fundo do corpo visto pelo lado do vidro, para a carcaça transparente
            exportar_malhas(m, {}, lambda i: [visor_sgp10s.BASE] if any(k in i for k in ('corpo', 'tubo', 'solda', 'guia')) else None, f'{pasta}/visor_base', extra, 0.03)
        if 'verificar' in sys.argv:
            rel[nome] = verificar(m)
    if rel:
        json.dump(rel, open(f'{pasta}/verificacao.json', 'w'), ensure_ascii=False, indent=1)
        print(json.dumps(rel, ensure_ascii=False, indent=1))


main()
