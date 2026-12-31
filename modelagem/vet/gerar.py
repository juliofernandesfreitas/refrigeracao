"""Verificação, malhas e mapas de fluido da VET TE2 com bulbo.

uso (a partir de modelagem/; a pasta de saída já deve existir): python -m vet.gerar <pasta_de_saida> [verificar]
"""
import itertools
import json
import sys

import cadquery as cq

from nucleo import V, exportar_malhas
from vet import te2

DESCEM = ('expansao.haste', 'expansao.agulha', 'expansao.apoio_diafragma')
INTEIRAS = tuple('expansao.' + k for k in ('haste', 'agulha', 'mola', 'mola_orificio', 'parafuso_ajuste', 'filtro', 'capilar', 'capilar_enrolado'))


def deslocada(q, abertura, curso):
    return q.solido.moved(cq.Location(V(0, 0, -abertura * curso))) if q.id in DESCEM else q.solido


def verificar(m, abertura=0.0):
    """Validade dos sólidos e volume comum entre pares (mm³), com a válvula fechada (0) ou aberta (1).
    Diafragma e molas se deformam: na posição aberta ficam fora da conta."""
    curso = m.p('curso')
    pecas = [(q.id, deslocada(q, abertura, curso)) for q in m.pecas.values()
             if not (abertura and q.id in ('expansao.diafragma', 'expansao.mola', 'expansao.mola_orificio'))]
    comuns = {}
    for (a, sa), (b, sb) in itertools.combinations(pecas, 2):
        x, y = sa.BoundingBox(), sb.BoundingBox()
        if x.xmax < y.xmin or y.xmax < x.xmin or x.ymax < y.ymin or y.ymax < x.ymin or x.zmax < y.zmin or y.zmax < x.zmin:
            continue
        v = sum(s.Volume() for s in sa.intersect(sb).Solids())
        if v > 0.02:
            comuns[f'{a} x {b}'] = round(v, 3)
    return {'pecas': len(pecas), 'invalidas': [i for i, s in pecas if not s.isValid()], 'interferencias_mm3': comuns}


def cruzadas(m, b):
    v = {}
    for x in m.pecas.values():
        for y in b.pecas.values():
            c = sum(s.Volume() for s in x.solido.intersect(y.solido).Solids())
            if c > 0.02:
                v[f'{x.id} x {y.id}'] = round(c, 3)
    return v


def envoltoria(m, ids):
    bb = cq.Compound.makeCompound([m.pecas[i].solido for i in ids]).BoundingBox()
    return [round(v, 1) for v in (bb.xmin, bb.xmax, bb.ymin, bb.ymax, bb.zmin, bb.zmax)]


def secao(m, ids, y=0.0):
    """Contornos (x, z) das peças no plano do corte, para o mapa das regiões de fluido."""
    plano = cq.Face.makePlane(400, 400, V(0, y, 0), V(0, 1, 0))
    saida = {}
    for i in ids:
        q = []
        for f in plano.intersect(m.pecas[i].solido).Faces():
            pts = lambda w: [[round(p.x, 3), round(p.z, 3)] for e in _ordem(w) for p in e]
            q.append([pts(f.outerWire())] + [pts(w) for w in f.innerWires()])
        saida[i] = q
    return saida


def _ordem(fio):
    n = max(24, int(fio.Length() / 0.08))
    return [[fio.positionAt(k / n)] for k in range(n)]


def main():
    pasta = sys.argv[1]
    m, b = te2.construir(), te2.construir_circuito()
    extra = {'nomes': m.nomes, 'parametros': m.parametros}
    exportar_malhas(m, {}, lambda i: [], f'{pasta}/vet_inteiro', extra, 0.02)
    exportar_malhas(m, {}, lambda i: [] if i in INTEIRAS else [te2.MEIA], f'{pasta}/vet_corte', extra, 0.02)
    eb = {'nomes': b.nomes, 'parametros': b.parametros}
    exportar_malhas(b, {}, lambda i: [], f'{pasta}/circuito_inteiro', eb, 0.03)
    exportar_malhas(b, {}, lambda i: [te2.corte_bulbo(b.yb)] if i.startswith('expansao.bulbo') else [] if i == 'expansao.capilar_linha' else [te2.MEIA], f'{pasta}/circuito_corte', eb, 0.03)
    fixas = [i for i in m.pecas if i.split('.')[1] not in te2.MOVEIS]
    json.dump({'vet': secao(m, fixas), 'moveis': secao(m, ['expansao.' + k for k in te2.MOVEIS]), 'bulbo': {'yb': b.yb, 'zb': b.zb},
               'circuito': secao(b, ['linha_succao.tubo', 'linha_succao.reducao', 'evaporador.tubo', 'expansao.equalizacao_linha']), 'casca': secao(b, ['expansao.bulbo'], b.yb), 'parametros': m.parametros, 'nomes': b.nomes | m.nomes},
              open(f'{pasta}/secao.json', 'w'), ensure_ascii=False)
    if 'verificar' in sys.argv:
        corpo = [i for i in m.pecas if i.split('.')[1] not in ('tubo_entrada', 'porca_entrada', 'filtro_suporte', 'capilar', 'capilar_enrolado')]
        rel = {'fechada': verificar(m), 'aberta': verificar(m, 1.0), 'circuito': verificar(b), 'circuito_com_valvula': cruzadas(m, b), 'envoltoria_mm': envoltoria(m, corpo), 'bulbo_mm': envoltoria(b, ['expansao.bulbo'])}
        json.dump(rel, open(f'{pasta}/verificacao.json', 'w'), ensure_ascii=False, indent=1)
        print(json.dumps(rel, ensure_ascii=False, indent=1))


main()
