"""Verificação, malhas e seção da solenoide. uso (a partir de modelagem/): python -m solenoide.gerar <pasta_de_saida>"""
import json
import sys

import cadquery as cq

from nucleo import V, exportar_malhas, interferencias
from solenoide import evr


def secao(q):
    v = []
    for f in cq.Face.makePlane(400, 400, V(0, 0.01, 0), V(0, 1, 0)).intersect(q).Faces():
        p, t = f.tessellate(0.03, 0.1)
        v += [[[[round(p[i].x, 3), round(p[i].z, 3)] for i in c]] for c in t]
    return v


def pose(abre):
    n, d = evr.PARAMETROS['curso_nucleo'][0], evr.PARAMETROS['curso_diafragma'][0]
    return {'nucleo': cq.Location(V(0, 0, n * abre)), 'diafragma': cq.Location(V(0, 0, d * abre))}


m, pasta = evr.construir(), sys.argv[1]
extra = {'nomes': evr.NOMES, 'parametros': m.parametros}
exportar_malhas(m, pose(0), lambda i: [], f'{pasta}/solenoide_inteiro', extra, 0.03)
exportar_malhas(m, pose(0), lambda i: [] if i in evr.INTEIRAS else [evr.MEIA], f'{pasta}/solenoide_corte', extra, 0.03)
json.dump({q.id: secao(q.solido) for q in m.pecas.values()}, open(f'{pasta}/solenoide_secao.json', 'w'))
l, fixas = list(m.pecas.values()), {}
for i, a in enumerate(l):
    for b in l[i + 1:]:
        if not a.movel and not b.movel:
            v = sum(s.Volume() for s in a.solido.intersect(b.solido).Solids())
            if v > 0.5:
                fixas[f'{a.id} x {b.id}'] = round(v, 2)
bb = cq.Compound.makeCompound([q.solido for q in l]).BoundingBox()
rel = {'invalidas': [q.id for q in l if not q.solido.isValid()], 'fixas_mm3': fixas,
       'moveis_mm3': {' x '.join(k): [round(v[0], 2), v[1]] for k, v in interferencias(m, pose, (0, .5, 1), (('mola', 'nucleo'),), 0.2).items()},
       'caixa': [round(v, 1) for v in (bb.xmin, bb.xmax, bb.zmin, bb.zmax)]}
json.dump(rel, open(f'{pasta}/solenoide_verificacao.json', 'w'), ensure_ascii=False, indent=1)
print(json.dumps(rel, ensure_ascii=False, indent=1))
