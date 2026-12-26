"""Verificação, malhas e seções do separador, do acumulador e do tanque de líquido.

uso (a partir de modelagem/; a pasta de saída já deve existir): python -m vasos.gerar <pasta_de_saida> <peça>
"""
import json
import math
import sys

import cadquery as cq

from nucleo import V, exportar_malhas
from vasos import pecas as k


def secao(q):
    """Triângulos (x, z) da peça no plano do corte."""
    plano = cq.Face.makePlane(2000, 2000, V(0, 0.01, 0), V(0, 1, 0))
    v = []
    for f in plano.intersect(q).Faces():
        p, t = f.tessellate(0.05, 0.1)
        v += [[[[round(p[i].x, 2), round(p[i].z, 2)] for i in c]] for c in t]
    return v


def comuns(m, giro=0.0):
    """Volume comum entre pares (mm³), com a boia baixa (0) ou levantada."""
    l = []
    for q in m.pecas.values():
        s = q.solido
        if giro and q.id in k.MOVEIS:
            if q.id.endswith('agulha'):
                s = s.moved(cq.Location(V(0, 0, giro * 14)))
            else:
                s = s.rotate(V(k.PIVO[0], 0, k.PIVO[1]), V(k.PIVO[0], 1, k.PIVO[1]), math.degrees(giro))
        l.append((q.id, s))
    v = {}
    for i, (a, sa) in enumerate(l):
        for b, sb in l[i + 1:]:
            c = sum(s.Volume() for s in sa.intersect(sb).Solids())
            if c > 1:
                v[f'{a} x {b}'] = round(c, 1)
    return v


def main():
    pasta, nome = sys.argv[1:3]
    rel, m = {}, k.CONSTROI[nome]()
    extra = {'nomes': k.NOMES, 'parametros': m.parametros}
    exportar_malhas(m, {}, lambda i: [], f'{pasta}/{nome}_inteiro', extra, 0.06)
    exportar_malhas(m, {}, lambda i: [] if i in k.INTEIRAS else [k.MEIA], f'{pasta}/{nome}_corte', extra, 0.06)
    json.dump({q.id: secao(q.solido) for q in m.pecas.values()}, open(f'{pasta}/{nome}_secao.json', 'w'))
    bb = cq.Compound.makeCompound([q.solido for q in m.pecas.values()]).BoundingBox()
    rel[nome] = {'invalidas': [q.id for q in m.pecas.values() if not q.solido.isValid()], 'interferencias_mm3': comuns(m),
                 'caixa': [round(v, 1) for v in (bb.xmin, bb.xmax, bb.zmin, bb.zmax)]}
    if nome == 'separador':
        rel[nome]['boia_levantada_mm3'] = comuns(m, m.p('curso') / (k.PIVO[0] - k.BOIA[0]))
    json.dump(rel, open(f'{pasta}/{nome}_verificacao.json', 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(rel, ensure_ascii=False, indent=1))


main()
