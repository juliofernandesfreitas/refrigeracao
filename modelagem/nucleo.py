"""Núcleo comum da modelagem: CadQuery sobre Open CASCADE (OCCT).

Uma Montagem guarda sólidos B-rep em milímetros, um por identificador, construídos uma única vez.
Movimento é só posição (pose) aplicada ao sólido já pronto; nada é reconstruído a cada quadro.
Vistas (cortes e peças escondidas) são operações booleanas feitas na saída, sem alterar o sólido.
Serve a qualquer equipamento: cada componente é um módulo que devolve uma Montagem.
"""
import json
import math
from dataclasses import dataclass, field

import cadquery as cq
import numpy as np

V = cq.Vector
ORIGENS = {'F': 'fabricante', 'M': 'medido', 'C': 'calculado', 'I': 'inferido', 'E': 'estimado', 'P': 'proposto'}


# ------------------------------------------------------------------ geometria
def pol(r, a, h):
    a = math.radians(a)
    return V(r * math.cos(a), r * math.sin(a), h)


def prisma(pontos, h0, h1):
    """Extrusão vertical de um polígono [(x, y)]."""
    fio = cq.Wire.makePolygon([V(x, y, h0) for x, y in pontos], close=True)
    return cq.Solid.extrudeLinear(cq.Face.makeFromWires(fio), V(0, 0, h1 - h0))


def revolucao(perfil, centro=(0, 0), angulo=360):
    """Sólido de revolução em torno de um eixo vertical, a partir do polígono fechado [(r, h)]."""
    cx, cy = centro
    fio = cq.Wire.makePolygon([V(cx + r, cy, h) for r, h in perfil], close=True)
    return cq.Solid.revolveFace(cq.Face.makeFromWires(fio), angulo, V(cx, cy, 0), V(cx, cy, 1)) if hasattr(cq.Solid, 'revolveFace') \
        else cq.Solid.revolve(cq.Face.makeFromWires(fio), angulo, V(cx, cy, 0), V(cx, cy, 1))


def cilindro(p0, p1, r, ri=0.0):
    """Cilindro maciço ou tubo reto entre dois pontos."""
    d = p1 - p0
    s = cq.Solid.makeCylinder(r, d.Length, p0, d.normalized())
    if ri:
        s = s.cut(cq.Solid.makeCylinder(ri, d.Length, p0, d.normalized()))
    return s


def poligono_regular(p0, p1, r, lados=6):
    """Sextavado (ou outro prisma regular) entre dois pontos."""
    d = p1 - p0
    plano = cq.Plane(origin=p0, normal=d.normalized())
    return cq.Workplane(plano).polygon(lados, 2 * r).extrude(d.Length).val()


def caixa_girada(alfa, u0, u1, v0, v1, h0, h1):
    """Bloco alinhado ao azimute alfa: u radial, v transversal."""
    c, s = math.cos(math.radians(alfa)), math.sin(math.radians(alfa))
    return prisma([(u * c - v * s, u * s + v * c) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))], h0, h1)


def varrer(pontos, r, ri=0.0, suave=True):
    """Tubo de seção circular ao longo de um caminho (spline ou segmentos)."""
    if suave and len(pontos) > 2:
        caminho = cq.Wire.assembleEdges([cq.Edge.makeSpline(pontos)])
    else:
        caminho = cq.Wire.assembleEdges([cq.Edge.makeLine(a, b) for a, b in zip(pontos, pontos[1:])])
    t = caminho.tangentAt(0)
    circulos = [cq.Wire.makeCircle(r, pontos[0], t)] + ([cq.Wire.makeCircle(ri, pontos[0], t)] if ri else [])
    face = cq.Face.makeFromWires(circulos[0], circulos[1:])
    return cq.Solid.sweep(face, caminho, isFrenet=False, transitionMode='round')


def mola(cx, cy, raio, h0, h1, voltas, fio_r):
    """Mola ou canal helicoidal de eixo vertical."""
    altura = h1 - h0
    helice = cq.Wire.makeHelix(altura / voltas, altura, raio, center=V(cx, cy, h0))
    p = helice.positionAt(0)
    circ = cq.Wire.makeCircle(fio_r, p, helice.tangentAt(0))
    return cq.Solid.sweep(cq.Face.makeFromWires(circ), helice, isFrenet=True)


def setor(a0, a1, h0=-60, h1=520, R=420):
    """Cunha usada como ferramenta de corte."""
    pts = [(0, 0)] + [(R * math.cos(math.radians(a0 + (a1 - a0) * i / 12)), R * math.sin(math.radians(a0 + (a1 - a0) * i / 12))) for i in range(13)]
    return prisma(pts, h0, h1)


@dataclass
class Corte:
    """Ferramenta de corte e os planos cujas faces resultantes são "face de corte"."""
    solido: cq.Shape
    planos: list = field(default_factory=list)  # [(ponto, normal)]

    @staticmethod
    def setor(a0, a1, h0=-60, h1=520):
        planos = [(V(0, 0, 0), V(-math.sin(math.radians(a)), math.cos(math.radians(a)), 0)) for a in (a0, a1)]
        planos += [(V(0, 0, h), V(0, 0, 1)) for h in (h0, h1) if -60 < h < 520]
        return Corte(setor(a0, a1, h0, h1), planos)

    @staticmethod
    def acima(h, alfa=None, u0=None, u1=None, meia=70, topo=520):
        """Remove o que está acima de h; com alfa, só no trecho radial [u0, u1] daquele azimute."""
        s = prisma([(-420, -420), (420, -420), (420, 420), (-420, 420)], h, topo) if alfa is None else caixa_girada(alfa, u0, u1, -meia, meia, h, topo)
        return Corte(s, [(V(0, 0, h), V(0, 0, 1))])


# ------------------------------------------------------------------ montagem
@dataclass
class Peca:
    id: str
    solido: cq.Shape
    material: str          # nome lógico; cada saída decide a aparência
    origem: str = 'P'      # F M C I E P
    movel: str = ''        # corpo móvel a que pertence ('' = fixa)


class Montagem:
    def __init__(self, nome, parametros):
        self.nome = nome
        self.parametros = parametros   # {nome: (valor, origem, nota)}
        self.pecas = {}
        self.ancoras = {}              # pontos de chamada, na pose de referência
        self.juntas = {}               # corpo móvel -> descrição da junta

    def p(self, nome):
        return self.parametros[nome][0]

    def juntar(self, ident, solido, material, origem='P', movel=''):
        """Acrescenta um sólido ao identificador (vários sólidos viram um composto)."""
        if ident in self.pecas:
            ant = self.pecas[ident]
            partes = ant.solido.Solids() + solido.Solids()
            ant.solido = cq.Compound.makeCompound(partes)
        else:
            self.pecas[ident] = Peca(ident, solido, material, origem, movel)

    def posicionadas(self, poses):
        """Sólidos na pose dada ({corpo: cq.Location}); os fixos saem como estão."""
        for p in self.pecas.values():
            yield p, (p.solido.moved(poses[p.movel]) if p.movel else p.solido)


# ------------------------------------------------------------------ saídas
def aplicar_cortes(solido, cortes):
    bb = solido.BoundingBox()
    for c in cortes:
        cb = c.solido.BoundingBox()
        if bb.xmax < cb.xmin or cb.xmax < bb.xmin or bb.ymax < cb.ymin or cb.ymax < bb.ymin or bb.zmax < cb.zmin or cb.zmax < bb.zmin:
            continue
        solido = solido.cut(c.solido)
    return solido


def face_de_corte(face, cortes):
    if not cortes or face.geomType() != 'PLANE':
        return False
    c = face.Center()
    n = face.normalAt(c)
    for corte in cortes:
        for ponto, normal in corte.planos:
            if abs(abs(n.dot(normal)) - 1) < 1e-4 and abs((c - ponto).dot(normal)) < 1e-3:
                return True
    return False


def exportar_malhas(montagem, poses, cortes_por_peca, destino, extra=None, tol=0.12):
    """Grava <destino>.npz (vértices, triângulos, marca de corte) e <destino>.json (manifesto)."""
    dados, lista = {}, []
    for i, (p, solido) in enumerate(montagem.posicionadas(poses)):
        cortes = cortes_por_peca(p.id)
        if cortes is None:   # peça escondida nesta vista
            continue
        solido = aplicar_cortes(solido, cortes)
        verts, tris, marca = [], [], []
        for f in solido.Faces():
            v, t = f.tessellate(tol, 0.2)
            base = len(verts)
            verts.extend((q.x, q.y, q.z) for q in v)
            m = 1 if face_de_corte(f, cortes) else 0
            tris.extend((a + base, b + base, c + base) for a, b, c in t)
            marca.extend([m] * len(t))
        if not tris:
            continue
        dados[f'v{i}'] = np.array(verts, dtype=np.float32)
        dados[f't{i}'] = np.array(tris, dtype=np.int32)
        dados[f'm{i}'] = np.array(marca, dtype=np.int8)
        lista.append({'i': i, 'id': p.id, 'material': p.material, 'origem': p.origem, 'movel': p.movel})
    np.savez_compressed(destino + '.npz', **dados)
    with open(destino + '.json', 'w') as f:
        json.dump({'montagem': montagem.nome, 'unidade': 'mm', 'pecas': lista, **(extra or {})}, f, ensure_ascii=False)
    return lista


def interferencias(montagem, pose_de, thetas, pares_ignorados=(), minimo=1.0):
    """Volume comum (mm³) entre corpos diferentes, em cada posição. Só pares com pelo menos um móvel."""
    achados = {}
    fixas = [(p, p.solido, p.solido.BoundingBox()) for p in montagem.pecas.values() if not p.movel]
    for th in thetas:
        poses = pose_de(th)
        moveis = [(p, s, s.BoundingBox()) for p, s in montagem.posicionadas(poses) if p.movel]
        for k, (a, sa, ba) in enumerate(moveis):
            for b, sb, bb in fixas + [x for x in moveis[k + 1:] if x[0].movel != a.movel]:
                if ba.xmax < bb.xmin or bb.xmax < ba.xmin or ba.ymax < bb.ymin or bb.ymax < ba.ymin or ba.zmax < bb.zmin or bb.zmax < ba.zmin:
                    continue
                if any(x in a.id and y in b.id or x in b.id and y in a.id for x, y in pares_ignorados):
                    continue
                vol = sum(s.Volume() for s in sa.intersect(sb).Solids())
                if vol > minimo:
                    chave = (a.id, b.id)
                    if vol > achados.get(chave, (0, 0))[0]:
                        achados[chave] = (vol, th)
    return achados
