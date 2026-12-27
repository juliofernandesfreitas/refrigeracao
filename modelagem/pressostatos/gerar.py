"""Verificação e malhas dos pressostatos. uso (a partir de modelagem/): python -m pressostatos.gerar <kp5|acb> <pasta_de_saida>"""
import json
import sys

import cadquery as cq

from nucleo import exportar_malhas, interferencias
from pressostatos import pecas

nome, pasta = sys.argv[1:3]
m = pecas.PECAS[nome]()
fora = lambda i: [] if i in pecas.INTEIRAS[nome] else [pecas.MEIA]
neutra = {q.movel: cq.Location() for q in m.pecas.values() if q.movel}
exportar_malhas(m, pecas.pose(nome, 0), lambda i: [], f'{pasta}/{nome}_inteiro', {'parametros': m.parametros}, 0.04)
exportar_malhas(m, neutra, fora, f'{pasta}/{nome}_corte', {'parametros': m.parametros}, 0.04)
l, fixas = list(m.pecas.values()), {}
for i, a in enumerate(l):
    for b in l[i + 1:]:
        if not a.movel and not b.movel:
            v = sum(s.Volume() for s in a.solido.intersect(b.solido).Solids())
            if v > 0.5:
                fixas[f'{a.id} x {b.id}'] = round(v, 2)
# molas, fole e disco mudam de forma no desenho: não entram na conta
ign = [(x, '') for x in ('mola', 'fole', 'disco')]
mov = interferencias(m, lambda s: pecas.pose(nome, s), (0, .5, 1), ign, 0.2)
bb = cq.Compound.makeCompound([q.solido for q in l]).BoundingBox()
rel = {'invalidas': [q.id for q in l if not q.solido.isValid()], 'fixas_mm3': fixas, 'moveis_mm3': {' x '.join(k): [round(v[0], 2), v[1]] for k, v in mov.items()},
       'caixa': [round(v, 1) for v in (bb.xmin, bb.xmax, bb.ymin, bb.ymax, bb.zmin, bb.zmax)]}
json.dump(rel, open(f'{pasta}/{nome}_verificacao.json', 'w'), ensure_ascii=False, indent=1)
print(nome, json.dumps(rel, ensure_ascii=False))
