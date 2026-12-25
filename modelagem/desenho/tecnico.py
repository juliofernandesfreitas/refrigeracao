"""Corte técnico vetorial a partir dos sólidos OCCT: seções exatas + arestas visíveis.

uso: python tecnico.py <saida.svg>
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import cadquery as cq
from OCP.BRepLib import BRepLib
from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt
from OCP.HLRAlgo import HLRAlgo_Projector
from OCP.HLRBRep import HLRBRep_PolyAlgo, HLRBRep_PolyHLRToShape

import nucleo
from compressor import mtz80

THETA = 40.0
COR_ORIGEM = {'F': '#0b3d91', 'M': '#0b3d91', 'C': '#00796b', 'E': '#e65100', 'P': '#ad1457', 'I': '#6a1b9a'}
# material lógico -> (cor de fundo, hachura)
HACHURA = {
    'pintura': ('#0d47a1', None), 'bloco': ('#cfe3f7', 'h45'), 'biela': ('#ffd9a0', 'h135'), 'pistao': ('#ffe6b8', 'h45d'),
    'eixo': ('#ffc46b', 'h135d'), 'moente': ('#ffb347', 'h135d'), 'contrapeso': ('#b0bec5', 'x'), 'aco': ('#dfe6ea', 'h135d'),
    'aco_escuro': ('#90a4ae', 'h45d'), 'chapas': ('#c5cae9', 'v'), 'cobre': ('#ff8a50', 'x'), 'envoltoria_cobre': ('#ffab76', 'x'),
    'latao': ('#ffe082', 'h45d'), 'valvula': ('#f06292', None), 'tubo': ('#d98c5f', None), 'isolante': ('#fff59d', None),
    'borracha': ('#37474f', None), 'mola': ('#00a152', None), 'preto': ('#263238', None), 'oleo': ('#ffca28', None),
    'oleo_fio': ('#ff8f00', None), 'vidro': ('#b3e5fc', None), 'silencioso': ('#ffd600', None), 'alu_usinado': ('#eceff1', 'h45'),
}


def amostrar(aresta, n=18):
    if aresta.geomType() == 'LINE':
        return [aresta.positionAt(0), aresta.positionAt(1)]
    return [aresta.positionAt(i / n) for i in range(n + 1)]


def contorno(wire):
    pts = []
    for a in wire.Edges():  # arestas já vêm em ordem no fio; inverte a que começar pelo lado errado
        s = amostrar(a)
        if pts and (s[0] - pts[-1]).Length > (s[-1] - pts[-1]).Length:
            s = s[::-1]
        elif len(pts) > 1 and (s[0] - pts[-1]).Length > 1e-3 and (s[0] - pts[0]).Length < 1e-3:
            pts = pts[::-1]
        pts += s
    return pts


def secoes(m, poses, corte, eixo, valor):
    """[(peça, [contornos])] das faces que ficaram no plano de corte, e os sólidos já cortados."""
    faces, resto = [], []
    for p, s in m.posicionadas(poses):
        s = nucleo.aplicar_cortes(s, [corte])
        if not s.Faces():
            continue
        resto.append((p, s))
        for f in s.Faces():
            if f.geomType() != 'PLANE':
                continue
            c = f.Center()
            n = f.normalAt(c)
            if abs(getattr(c, eixo) - valor) < 1e-3 and abs(abs(getattr(n, eixo)) - 1) < 1e-4:
                faces.append((p, [contorno(w) for w in [f.outerWire()] + f.innerWires()]))
    return faces, resto


def arestas_visiveis(solidos, direcao, xdir):
    comp = cq.Compound.makeCompound(solidos)
    comp.mesh(0.25, 0.3)
    alg = HLRBRep_PolyAlgo()
    alg.Load(comp.wrapped)
    alg.Projector(HLRAlgo_Projector(gp_Ax2(gp_Pnt(0, 0, 0), gp_Dir(*direcao), gp_Dir(*xdir))))
    alg.Update()
    saida = HLRBRep_PolyHLRToShape()
    saida.Update(alg)
    linhas = []
    for forma in (saida.VCompound(), saida.OutLineVCompound()):
        if forma.IsNull():
            continue
        BRepLib.BuildCurves3d_s(forma)
        for a in cq.Shape.cast(forma).Edges():
            linhas.append([(q.x, q.y) for q in (a.positionAt(0), a.positionAt(1))])
    return linhas


class Folha:
    def __init__(self, w, h):
        self.o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Arial,Helvetica,sans-serif">',
                  '<defs>']
        for nome, ang, passo, cruz in (('h45', 45, 7, False), ('h45d', 45, 4, False), ('h135', -45, 7, False), ('h135d', -45, 4, False), ('v', 90, 3, False), ('x', 45, 5, True)):
            l = f'<line x1="0" y1="0" x2="0" y2="{passo}" stroke="#263238" stroke-width="0.7"/>' + (f'<line x1="0" y1="0" x2="{passo}" y2="0" stroke="#263238" stroke-width="0.7"/>' if cruz else '')
            self.o.append(f'<pattern id="{nome}" patternUnits="userSpaceOnUse" width="{passo}" height="{passo}" patternTransform="rotate({ang})">{l}</pattern>')
        self.o += ['</defs>', f'<rect width="{w}" height="{h}" fill="#fbfcfe"/>']

    def add(self, s):
        self.o.append(s)

    def texto(self, x, y, t, tam=14, cor='#111', ancora='start', peso='normal', rot=0):
        r = f' transform="rotate({rot} {x:.1f} {y:.1f})"' if rot else ''
        self.add(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{tam}" fill="{cor}" text-anchor="{ancora}" font-weight="{peso}"{r}>{t}</text>')

    def linha(self, p, cor='#111', w=1.0, traco=None, extra=''):
        d = f' stroke-dasharray="{traco}"' if traco else ''
        self.add(f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="none" stroke="{cor}" stroke-width="{w}"{d} {extra}/>')

    def salvar(self, caminho):
        with open(caminho, 'w') as f:
            f.write('\n'.join(self.o + ['</svg>']))


def desenhar_vista(f, faces, linhas, uv, T, recorte=None):
    """Arestas visíveis ao fundo e, por cima, as seções preenchidas e hachuradas."""
    ini = f'<g clip-path="url(#{recorte})">' if recorte else '<g>'
    f.add(ini)
    d = ' '.join(f'M{T(*a)[0]:.1f},{T(*a)[1]:.1f}L{T(*b)[0]:.1f},{T(*b)[1]:.1f}' for a, b in linhas)
    f.add(f'<path d="{d}" fill="none" stroke="#78909c" stroke-width="0.6"/>')
    for p, ws in faces:
        cor, hach = HACHURA[p.material]
        d = ''.join('M' + 'L'.join(f'{T(*uv(q))[0]:.1f},{T(*uv(q))[1]:.1f}' for q in w) + 'Z' for w in ws)
        f.add(f'<path d="{d}" fill="{cor}" fill-rule="evenodd" stroke="#102027" stroke-width="0.9"/>')
        if hach:
            f.add(f'<path d="{d}" fill="url(#{hach})" fill-rule="evenodd" stroke="none"/>')
    f.add('</g>')


def cota(f, a, b, afast, texto, origem, vertical=False):
    cor = COR_ORIGEM[origem]
    if vertical:
        x = afast
        f.linha([(a[0], a[1]), (x - 6, a[1])], cor, 0.6)
        f.linha([(b[0], b[1]), (x - 6, b[1])], cor, 0.6)
        f.linha([(x, a[1]), (x, b[1])], cor, 1.1, extra='marker-start="url(#s)" marker-end="url(#s)"')
        f.texto(x - 5, (a[1] + b[1]) / 2, f'{texto} [{origem}]', 13, cor, 'middle', 'bold', -90)
        for y in (a[1], b[1]):
            f.linha([(x - 4, y + 4), (x + 4, y - 4)], cor, 1.6)
    else:
        y = afast
        f.linha([(a[0], a[1]), (a[0], y + 6)], cor, 0.6)
        f.linha([(b[0], b[1]), (b[0], y + 6)], cor, 0.6)
        f.linha([(a[0], y), (b[0], y)], cor, 1.1)
        f.texto((a[0] + b[0]) / 2, y - 5, f'{texto} [{origem}]', 13, cor, 'middle', 'bold')
        for x in (a[0], b[0]):
            f.linha([(x - 4, y + 4), (x + 4, y - 4)], cor, 1.6)


def balao(f, n, alvo, pos):
    f.linha([alvo, pos], '#263238', 0.9)
    f.add(f'<circle cx="{alvo[0]:.1f}" cy="{alvo[1]:.1f}" r="2.6" fill="#263238"/>')
    f.add(f'<circle cx="{pos[0]:.1f}" cy="{pos[1]:.1f}" r="13" fill="#fff" stroke="#263238" stroke-width="1.3"/>')
    f.texto(pos[0], pos[1] + 5, str(n), 14, '#111', 'middle', 'bold')


ITENS = [  # (número, chave da âncora, nome, identificador, onde)
    (1, None, 'Carcaça (inferior, superior, solda)', 'carcaca', 'A'), (2, 'enrolamento', 'Enrolamento do estator', 'motor.estator.enrolamento_superior', 'A'),
    (3, 'estator', 'Pacote do estator', 'motor.estator.pacote', 'A'), (4, 'rotor', 'Rotor de gaiola', 'motor.rotor', 'A'),
    (5, 'suporte', 'Suporte do motor', 'motor.suporte', 'A'), (6, 'eixo', 'Virabrequim', 'virabrequim_conjunto.virabrequim', 'A'),
    (7, 'contrapeso', 'Contrapeso', 'virabrequim_conjunto.contrapeso', 'A'), (8, 'pistao_1', 'Pistão, anel e pino', 'pistao_1', 'A'),
    (9, 'biela_1', 'Biela', 'biela_1', 'A'), (10, 'cabecote_1', 'Cabeçote e válvulas', 'cabecote_1', 'A'),
    (11, 'silencioso_1', 'Silencioso de descarga', 'descarga_interna.silencioso_1', 'A'), (12, 'tubo_descarga', 'Tubo de descarga', 'descarga_interna.tubo_descarga', 'A'),
    (13, 'mola_2', 'Mola da suspensão', 'suspensao.mola_2', 'A'), (14, 'pescador', 'Pescador de óleo', 'virabrequim_conjunto.pescador_oleo', 'A'),
    (15, 'oleo', 'Óleo POE (1,8 L)', 'carter.oleo', 'A'), (16, 'mancal_inferior', 'Mancal inferior', 'bloco.mancal_inferior', 'A'),
    (17, 'moente', 'Moente comum às duas bielas', 'virabrequim.moente', 'B'), (18, 'pistao_2', 'Pistão 2', 'pistao_2', 'B'),
    (19, 'mola_1', 'Braço e assento de mola', 'bloco.assento_mola_1', 'B'), (20, 'laco', 'Laço de descarga no cárter', 'descarga_interna.tubo_descarga', 'B'),
]


def gerar(saida):
    m = mtz80.montar()
    poses = mtz80.poses(m, THETA)
    anc = mtz80.ancoras(m, THETA)
    meia = nucleo.Corte(nucleo.prisma([(-420, -420), (420, -420), (420, 0), (-420, 0)], -60, 520), [])
    fa, resto_a = secoes(m, poses, meia, 'y', 0.0)
    la = arestas_visiveis([s for _, s in resto_a], (0, -1, 0), (1, 0, 0))
    acima = nucleo.Corte.acima(104)
    fora_b = mtz80.cortes_da_vista(m, 'tecnico_a')
    m_b = nucleo.Montagem(m.nome, m.parametros)
    m_b.pecas = {k: v for k, v in m.pecas.items() if fora_b(k) is not None and k != 'compressor.carter.oleo'}
    fb, resto_b = secoes(m_b, poses, acima, 'z', 104.0)
    lb = arestas_visiveis([s for _, s in resto_b], (0, 0, 1), (1, 0, 0))

    f = Folha(2000, 1420)
    f.add('<defs><marker id="s" markerWidth="1" markerHeight="1"/><clipPath id="det"><circle cx="1745" cy="985" r="232"/></clipPath></defs>')
    f.texto(30, 42, 'PROPOSTA 1 · Corte técnico de engenharia — MTZ80-9VI (compressor hermético alternativo, 2 cilindros em V 90°)', 27, '#0b2447', peso='bold')
    f.texto(30, 68, 'Geometria própria em CadQuery/OCCT. Medidas internas estimadas ou propostas: não são dados da Danfoss. Representação ilustrativa, sem simulação física.', 16, '#b71c1c')

    # Seção A: plano X–Z pelo eixo do cilindro 1
    k = 2.55
    TA = lambda u, v: (500 + u * k, 1190 - v * k)
    desenhar_vista(f, fa, la, lambda q: (q.x, q.z), TA)
    f.texto(500, 100, f'CORTE A — plano X–Z pelo eixo do cilindro 1 · θ = {THETA:.0f}°', 17, '#0b2447', 'middle', 'bold')
    f.linha([TA(0, -8), TA(0, 420)], '#d50000', 0.8, '18 4 3 4')
    f.linha([TA(-20, 112), TA(160, 112)], '#d50000', 0.8, '18 4 3 4')
    cota(f, TA(-150, 0), TA(-60, 413), 62, '413', 'F', True)
    cota(f, TA(-160, 0), TA(-150, 265), 92, '265 sucção', 'F', True)
    cota(f, TA(-95, 0), TA(-20, 112), 122, '112 eixo cil. 1', 'P', True)
    cota(f, TA(-144, 385), TA(144, 385), TA(0, 416.5)[1], 'Ø 288', 'F')
    cota(f, TA(-75, 290), TA(75, 290), TA(0, 352)[1], 'Ø 150 estator', 'E')
    cota(f, TA(-35, 197), TA(35, 197), TA(0, 176)[1], 'Ø 70 rotor', 'E')
    cota(f, TA(0, 30), TA(126.8, 77), TA(0, -16)[1], '126,8 face do cabeçote', 'C')
    cota(f, TA(-75, 195), TA(-75, 290), TA(-86, 0)[0], '95 pacote', 'E', True)
    # ponto da chamada no corte A (x, h em mm) e posição do balão
    chamadas = {
        1: ((141, 330), (905, 300)), 6: ((0, 290), (905, 420)), 11: ((105, 270), (905, 495)), 3: ((60, 262), (905, 558)), 4: ((22, 230), (905, 625)),
        5: ((70, 150), (905, 780)), 10: ((122, 135), (905, 850)), 9: ((45, 112), (905, 920)), 8: ((82, 96), (905, 990)), 15: ((100, 50), (905, 1110)),
        2: ((-52, 310), (192, 390)), 12: ((-93, 240), (192, 578)), 7: ((-38, 150), (192, 790)), 13: ((-113, 80), (192, 930)),
        16: ((-30, 52), (192, 1040)), 14: ((12, 26), (192, 1118)),
    }
    for n, (ponto, pos) in chamadas.items():
        balao(f, n, TA(*ponto), pos)

    # Seção B: planta no nível dos cilindros
    k2 = 1.74
    TB = lambda u, v: (1240 + u * k2, 385 - v * k2)
    desenhar_vista(f, fb, lb, lambda q: (q.x, q.y), TB)
    f.texto(1240, 100, 'CORTE B — planta em h = 104 · os dois cilindros e a biela-manivela', 17, '#0b2447', 'middle', 'bold')
    f.linha([TB(-160, 0), TB(160, 0)], '#d50000', 0.8, '18 4 3 4')
    f.linha([TB(0, -160), TB(0, 160)], '#d50000', 0.8, '18 4 3 4')
    f.add(f'<circle cx="{TB(0, 0)[0]:.1f}" cy="{TB(0, 0)[1]:.1f}" r="{117.5 * k2:.1f}" fill="none" stroke="{COR_ORIGEM["M"]}" stroke-width="1" stroke-dasharray="8 5"/>')
    f.texto(*TB(-92, 96), 'R 117,5 pinos [M]', 13, COR_ORIGEM['M'], 'middle', 'bold')
    f.texto(*TB(62, -40), 'Ø 50 cilindro [P]', 13, COR_ORIGEM['P'], 'start', 'bold')
    f.texto(*TB(-70, -44), 'r = 17,29 [C] · L = 62 [P]', 13, COR_ORIGEM['C'], 'middle', 'bold')
    f.texto(*TB(48, 66), 'V 90° [I]', 14, COR_ORIGEM['I'], 'start', 'bold')
    for n, chave, _, _, onde in ITENS:
        if onde != 'B':
            continue
        p = nucleo.pol(84, -125, 57) if n == 20 else anc[chave]
        pos = {17: (1020, 505), 18: (1085, 185), 19: (1525, 180), 20: (1040, 628)}[n]
        balao(f, n, TB(p.x, p.y), pos)

    # Detalhe C: pilha de válvulas, ampliada a partir da mesma seção
    k3 = 6.4
    TC = lambda u, v: (1705 + (u - 115.8) * k3, 985 - (v - 112) * k3)
    perto = [(p, w) for p, w in fa if p.id.startswith(('compressor.cabecote_1', 'compressor.pistao_1', 'compressor.bloco.cilindro_1'))]
    f.add('<circle cx="1745" cy="985" r="232" fill="#fff" stroke="#0b2447" stroke-width="2"/>')
    desenhar_vista(f, perto, [], lambda q: (q.x, q.z), TC, 'det')
    f.texto(1745, 735, 'DETALHE C — cabeçote e válvulas', 17, '#0b2447', 'middle', 'bold')
    for j, (nome, u, v) in enumerate((('junta', 105.3, 143), ('espaçador de sucção', 107.2, 138), ('tampa', 124, 133), ('placa de válvulas', 111, 126),
                                      ('válvula de descarga', 114.6, 118), ('mola', 116.2, 112), ('alojamento', 120.2, 104), ('junta da tampa', 115, 90),
                                      ('válvula de sucção', 108.6, 92), ('parafuso', 129, 83))):
        px, py = 1850, 838 + j * 33
        f.linha([TC(u, v), (px - 8, py), (px - 2, py)], '#263238', 0.8)
        f.add(f'<circle cx="{TC(u, v)[0]:.1f}" cy="{TC(u, v)[1]:.1f}" r="2.2" fill="#263238"/>')
        f.texto(px, py + 4, nome, 13, '#111', 'start', 'bold')
    f.add(f'<circle cx="{TA(117, 112)[0]:.1f}" cy="{TA(117, 112)[1]:.1f}" r="40" fill="none" stroke="#0b2447" stroke-width="1.4" stroke-dasharray="6 4"/>')
    f.texto(TA(117, 112)[0] + 30, TA(117, 112)[1] + 46, 'C', 16, '#0b2447', peso='bold')

    # Lista de peças e legenda
    f.add('<rect x="990" y="702" width="500" height="556" fill="#fff" stroke="#0b2447" stroke-width="1.4"/>')
    f.texto(1005, 726, 'Nº  Peça · identificador (prefixo compressor.)', 14, '#0b2447', peso='bold')
    for i, (n, _, nome, ident, _) in enumerate(ITENS):
        y = 752 + i * 25
        f.texto(1022, y, str(n), 13.5, '#111', 'middle', 'bold')
        f.texto(1042, y, nome, 13.5)
        f.texto(1482, y, ident, 11.5, '#546e7a', 'end')
    y = 1290
    f.texto(30, y, 'Origem das cotas:', 16, '#111', peso='bold')
    for i, (cod, txt) in enumerate((('F', 'publicada pelo fabricante (verificada)'), ('M', 'medida no STEP do fabricante (verificada)'), ('C', 'calculada'),
                                    ('I', 'inferida de ilustração'), ('E', 'estimada (±20 %)'), ('P', 'proposta por nós'))):
        x = 190 + (i % 3) * 420
        yy = y + (i // 3) * 26
        f.texto(x, yy, f'[{cod}] {txt}', 15, COR_ORIGEM[cod], peso='bold')
    f.texto(30, 1365, 'Laranja: biela-manivela · azul claro: bloco de alumínio · amarelo: óleo e silencioso · rosa: válvulas · verde: molas · azul escuro: carcaça.', 14)
    f.texto(30, 1392, 'Cortes exatos (OCCT) das mesmas peças usadas nas propostas 2 e 3. Arestas cinza: o que fica atrás do plano. Sentido de giro a confirmar.', 14)
    f.salvar(saida)
    print('secoes', len(fa), len(fb), 'arestas', len(la), len(lb))


if __name__ == '__main__':
    gerar(sys.argv[1])
