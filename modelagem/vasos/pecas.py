"""Separador de óleo, acumulador de sucção e reservatório de líquido. Geometria própria.

Eixos em mm: x = direita, z = para cima (zero na base de cada peça), y = profundidade (o observador está em -y).
Origens: F cota de fabricante; I inferida do corte publicado; E estimada; P proposta.
  Separador: Danfoss OUB 4, ficha AI213886423775en-000801 (p. 2, corte; p. 3 a 5, cotas).
  Acumulador: Sanhua ACM-P00127-181, catálogo da série P (p. 2, corte e tabela).
  Reservatório: 17 l, volume publicado da unidade Danfoss 114N3626; formato proposto (docs/simulador-vulkan/26).
"""
import cadquery as cq

from nucleo import V, Corte, Montagem, cilindro, poligono_regular, prisma, revolucao
from vet.te2 import curva

SEPARADOR = {
    'H': (263.0, 'F', 'altura total'), 'D': (131.0, 'F', 'diâmetro do corpo'),
    'z_oleo': (9.0, 'F', 'eixo da conexão de óleo'), 'z_entrada': (76.0, 'F', 'eixo da entrada de vapor (H3 + H4)'),
    'z_saida': (202.0, 'F', 'eixo da saída de vapor (entrada + H1)'), 'x_conexao': (94.0, 'F', 'do eixo à face das conexões'),
    'x_oleo': (72.0, 'F', 'do eixo à ponta da conexão de óleo'), 'x_cinta': (85.0, 'F', 'do eixo à ponta da cinta'),
    'posicao_oleo': (0.0, 'P', 'na peça real a conexão de óleo fica a 90° das outras; aqui foi girada para o plano do corte'),
    'z_divisoria': (148.0, 'I', 'divisória entre o concentrador e a câmara de óleo'),
    'camara_r': (54.0, 'I', 'câmara de óleo, por fora'), 'camara_x': (-4.0, 'I', 'desvio da câmara: a folga maior fica no lado oposto à entrada'),
    'boia_r': (38.0, 'I', 'boia'), 'malha_e': (34.0, 'I', 'espessura do concentrador'),
    'parede': (3.0, 'E', 'espessura da carcaça'), 'curso': (13.0, 'P', 'subida da boia no desenho'),
}
ACUMULADOR = {
    'L': (327.2, 'F', 'do fundo à ponta dos tubos'), 'D': (127.0, 'F', 'diâmetro'), 'd1': (22.4, 'F', 'tubos'),
    'L1': (40.4, 'F', 'altura dos tubos acima do corpo'), 'd2': (1.4, 'F', 'furo de retorno de óleo'), 'tela': (30, 'F', 'malhas por polegada da tela do furo'),
    'x_entrada': (-40.0, 'P', 'entrada; no catálogo os tubos ficam mais juntos'), 'x_saida': (40.0, 'P', 'saída, no alinhamento do U'),
    'x_u': (-4.0, 'P', 'perna do U que recebe o vapor'), 'parede': (3.0, 'E', 'espessura do corpo'), 'tubo_e': (1.2, 'E', 'espessura dos tubos'),
    'z_equilibrio': (262.0, 'I', 'furo de equilíbrio, no alto da perna de saída'),
}
RESERVATORIO = {
    'L': (541.0, 'E', 'comprimento'), 'D': (200.0, 'E', 'diâmetro, para cerca de 17 l'), 'x_pescador': (72.0, 'P', 'tubo pescador'),
    'z_pescador': (24.0, 'P', 'ponta do pescador'), 'z_entrada': (88.0, 'P', 'entrada, na altura da saída do condensador do desenho'),
    'tubo': (40.0, 'P', 'tubos no dobro do tamanho, como os do circuito'), 'parede': (4.0, 'E', 'espessura'),
}
NOMES = {
    'separador.corpo': 'Carcaça', 'separador.camara': 'Câmara de óleo', 'separador.divisoria': 'Divisória', 'separador.malha': 'Concentrador de óleo',
    'separador.boia': 'Boia', 'separador.alavanca': 'Alavanca da boia', 'separador.agulha': 'Agulha', 'separador.sede': 'Sede do retorno de óleo',
    'separador.conexao_oleo': 'Conexão de retorno de óleo', 'separador.entrada': 'Entrada de vapor', 'separador.saida': 'Saída de vapor',
    'separador.cinta': 'Cinta de fixação', 'separador.suporte_boia': 'Apoio da alavanca',
    'acumulador.corpo': 'Corpo', 'acumulador.tubo_entrada': 'Entrada', 'acumulador.defletor': 'Defletor', 'acumulador.tubo_u': 'Tubo em U',
    'acumulador.tela': 'Tela do furo de óleo', 'acumulador.prisioneiro': 'Prisioneiro de fixação',
    'reservatorio.corpo': 'Corpo', 'reservatorio.pescador': 'Tubo pescador', 'reservatorio.valvula': 'Válvula de serviço',
    'reservatorio.entrada': 'Entrada de líquido', 'reservatorio.seguranca': 'Válvula de segurança', 'reservatorio.pes': 'Pés',
}
MOVEIS = ('separador.boia', 'separador.alavanca', 'separador.agulha')
INTEIRAS = MOVEIS + ('separador.suporte_boia', 'separador.malha', 'reservatorio.seguranca', 'reservatorio.valvula')
PIVO = (42.0, 58.0)          # eixo da alavanca da boia (x, z)
BOIA = (-12.0, 78.0)


def calota(r, z, sobe, n=10, s=1):
    """Perfil elíptico [(r, z)] da borda ao centro."""
    import math
    return [(r * math.cos(math.pi / 2 * i / n), z + s * sobe * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]


def casca(r, z0, z1, baixo, alto, e):
    def cheio(d):
        q = calota(r - d, z0, baixo - d, s=-1)[::-1] + calota(r - d, z1, alto - d)
        q[0], q[-1] = (0, q[0][1]), (0, q[-1][1])
        return revolucao(q)
    return cheio(0), cheio(e)


def deitar(s):
    return s.rotate(V(0, 0, 0), V(0, 1, 0), 90)


def separador():
    m = Montagem('separador', SEPARADOR)
    p = m.p
    R, e, zi, zo = p('D') / 2, p('parede'), p('z_entrada'), p('z_saida')
    fora, dentro = casca(R, 36, 232, 17, p('H') - 232, e)
    bocal = lambda z, r: cilindro(V(-79.9, 0, z), V(-R + 6, 0, z), r)
    corpo = fora.fuse(bocal(zi, 14.5)).fuse(bocal(zo, 14.5)).fuse(cilindro(V(28, 0, 2), V(28, 0, 24), 13.0))
    corpo = corpo.fuse(revolucao([(R - 1, 131), (R + 1.8, 131), (R + 1.8, 143), (R - 1, 146)]))
    corpo = corpo.cut(dentro).cut(bocal(zi, 11.5)).cut(bocal(zo, 11.5)).cut(cilindro(V(28, 0, 6), V(28, 0, 30), 5.02))
    corpo = corpo.cut(cilindro(V(28, 0, 9), V(45, 0, 9), 5.02))
    m.juntar('separador.corpo', corpo, 'pintura_sep', 'F')
    for nome, z in (('entrada', zi), ('saida', zo)):
        porca = poligono_regular(V(-p('x_conexao'), 0, z), V(-76, 0, z), 20).cut(cilindro(V(-95, 0, z), V(-79.9, 0, z), 11.5)).cut(cilindro(V(-79.95, 0, z), V(-75, 0, z), 14.55))
        m.juntar('separador.' + nome, porca, 'latao', 'F')
    rc, xc, zd = p('camara_r'), p('camara_x'), p('z_divisoria')
    cam = revolucao([(0, 33.5), (rc - 8, 33.5), (rc - 2, 36), (rc, 42), (rc, zd - 0.02), (rc - 1.6, zd - 0.02), (rc - 1.6, 43), (rc - 3.4, 37.6), (rc - 8.6, 35.1), (0, 35.1)], (xc, 0))
    m.juntar('separador.camara', cam.cut(cilindro(V(28, 0, 30), V(28, 0, 40), 7.02)), 'inox', 'I')
    div = revolucao([(0, zd), (R - e - 0.05, zd), (R - e - 0.05, zd + 7), (R - e - 1.6, zd + 7), (R - e - 1.6, zd + 1.6), (0, zd + 1.6)])
    div = div.cut(cq.Solid.makeBox(40, 200, 30, V(51, -100, zd - 5)))
    for x in (-11, 11):
        div = div.cut(cilindro(V(x, 0, zd - 1), V(x, 0, zd + 3), 1.6))
    m.juntar('separador.divisoria', div, 'inox', 'I')
    me = p('malha_e') / 2
    m.juntar('separador.malha', cq.Solid.makeBox(2 * me, 124, 150, V(-me, -62, zd + 1.65)).intersect(casca(R - e - 0.1, 36, 232, 13, p('H') - 232 - e - 0.1, 1)[0]).cut(m.pecas['separador.divisoria'].solido), 'malha', 'I')
    sede = revolucao([(2.2, 21), (5, 21), (5, 27), (7, 27.5), (7, 41), (4.2, 44), (2.2, 44)], (28, 0))
    m.juntar('separador.sede', sede, 'latao', 'I')
    con = cilindro(V(41.02, 0, 9), V(p('x_oleo'), 0, 9), 6.2, 3.0).fuse(poligono_regular(V(46, 0, 9), V(56, 0, 9), 8.9).cut(cilindro(V(40, 0, 9), V(60, 0, 9), 3.0)))
    m.juntar('separador.conexao_oleo', con, 'latao', 'F')
    m.juntar('separador.boia', cq.Solid.makeSphere(p('boia_r'), V(0, 0, 0), V(0, 0, 1), -90, 90, 360).moved(cq.Location(V(BOIA[0], 0, BOIA[1]))), 'boia', 'I')
    bra = prisma([(15, -4), (46, -4), (46, 4), (15, 4)], PIVO[1] - 1.5, PIVO[1] + 1.5)
    esf = cq.Solid.makeSphere(p('boia_r') + 0.02, V(0, 0, 0), V(0, 0, 1), -90, 90, 360).moved(cq.Location(V(BOIA[0], 0, BOIA[1])))
    m.juntar('separador.alavanca', bra.cut(esf).fuse(cilindro(V(42, -5, PIVO[1]), V(42, 5, PIVO[1]), 2.6)), 'aco', 'I')
    m.juntar('separador.agulha', revolucao([(0, 40.5), (2.15, 44.6), (2.6, 46), (2.6, 56.4), (0, 56.4)], (28, 0)), 'agulha', 'I')
    ap = cilindro(V(42, 6, PIVO[1]), V(42, 8, PIVO[1]), 5).fuse(prisma([(39.5, 6), (44.5, 6), (44.5, 8), (39.5, 8)], 39, PIVO[1]))
    m.juntar('separador.suporte_boia', ap, 'aco', 'P')
    cinta = revolucao([(R + 0.05, 98), (R + 1.8, 98), (R + 1.8, 118), (R + 0.05, 118)]).fuse(cq.Solid.makeBox(18, 3, 20, V(R + 1, 2, 98)))
    m.juntar('separador.cinta', cinta.fuse(poligono_regular(V(78, 0, 108), V(78, 8, 108), 6)), 'inox', 'F')
    return m


def acumulador():
    m = Montagem('acumulador', ACUMULADOR)
    p = m.p
    R, e, r, t = p('D') / 2, p('parede'), p('d1') / 2, p('tubo_e')
    zt, zc = p('L') - p('L1'), p('L')          # topo do corpo; ponta dos tubos
    fora, dentro = casca(R - 1.5, 14, zt - 14, 14, 14, e)
    corpo = fora
    for z0, z1 in ((14, 26), (zt - 26, zt - 14)):          # abas das tampas
        corpo = corpo.fuse(revolucao([(R - 3, z0), (R, z0 + 1), (R, z1 - 1), (R - 3, z1)]))
    corpo = corpo.cut(dentro)
    for x in (p('x_entrada'), p('x_saida')):
        corpo = corpo.cut(cilindro(V(x, 0, zt - 40), V(x, 0, zt + 5), r + 0.02))
    m.juntar('acumulador.corpo', corpo, 'pintura_acu', 'F')
    xi, xo, xu = p('x_entrada'), p('x_saida'), p('x_u')
    m.juntar('acumulador.tubo_entrada', cilindro(V(xi, 0, zt - 26), V(xi, 0, zc), r, r - t), 'cobre', 'F')
    # chapa curva que joga a mistura contra a parede; o vapor passa por baixo e pela frente dela
    perfil = cq.Workplane('XZ').polyline([(xi + r + 1.2, zt - 14), (xi + r + 1.2, zt - 46), (xi + 2, zt - 62), (xi + 1.2, zt - 60.6), (xi + r - 0.2 + 0.05, zt - 45.4), (xi + r + 0.05, zt - 14)]).close().extrude(24, both=True).val()
    m.juntar('acumulador.defletor', perfil.intersect(dentro), 'inox', 'P')
    u = curva([(V(xu, 0, zt - 36), 0), (V(xu, 0, 16), 21.9), (V(xo, 0, 16), 21.9), (V(xo, 0, zc), 0)], r, r - t)
    xm = (xu + xo) / 2
    u = u.cut(cilindro(V(xm, 0, 0), V(xm, 0, 9), p('d2') / 2 + 0.35)).cut(cilindro(V(xo - r - 2, 0, p('z_equilibrio')), V(xo - r + 3, 0, p('z_equilibrio')), 1.2))
    m.juntar('acumulador.tubo_u', u, 'cobre', 'F')
    return m, xm


def reservatorio():
    m = Montagem('reservatorio', RESERVATORIO)
    p = m.p
    L, R, e, r = p('L'), p('D') / 2, p('parede'), p('tubo') / 2
    na = lambda s: deitar(s).moved(cq.Location(V(0, 0, R)))
    fora, dentro = casca(R, 52, L - 52, 52, 52, e)
    fora, dentro = na(fora), na(dentro)
    xp, ze = p('x_pescador'), p('z_entrada')
    corpo = fora.fuse(cilindro(V(xp, 0, 180), V(xp, 0, 212), r + 7)).cut(dentro).cut(cilindro(V(xp, 0, 150), V(xp, 0, 215), r + 0.02))
    corpo = corpo.cut(cilindro(V(-5, 0, ze), V(40, 0, ze), r + 0.02))
    m.juntar('reservatorio.corpo', corpo, 'pintura_res', 'E')
    m.juntar('reservatorio.entrada', cilindro(V(-16, 0, ze), V(16, 0, ze), r, r - 2.5), 'cobre', 'P')
    chanfro = prisma([(xp - 40, -40), (xp + 40, -40), (xp + 40, 40), (xp - 40, 40)], 0, p('z_pescador')).rotate(V(xp - r, 0, p('z_pescador')), V(xp - r, 1, p('z_pescador')), -14)
    m.juntar('reservatorio.pescador', cilindro(V(xp, 0, 10), V(xp, 0, 250), r, r - 2.5).cut(chanfro), 'cobre', 'P')
    val = revolucao([(r + 0.05, 212.05), (r + 9, 212.05), (r + 9, 224), (r + 5, 227), (r + 5, 240), (r + 0.05, 240)], (xp, 0))
    val = val.fuse(poligono_regular(V(xp + r + 3, 0, 232), V(xp + r + 26, 0, 232), 9)).fuse(cilindro(V(xp + r + 26, 0, 232), V(xp + r + 38, 0, 232), 4.5)).cut(cilindro(V(xp, 0, 200), V(xp, 0, 250), r + 0.05))
    m.juntar('reservatorio.valvula', val, 'latao', 'P')
    xs = 400
    seg = revolucao([(0, 198.6), (8, 198.6), (8, 208), (13, 208), (13, 220), (9, 223), (9, 246), (6, 250), (0, 250)], (xs, 0)).cut(fora)
    m.juntar('reservatorio.seguranca', seg, 'latao', 'P')
    for x in (130, 405):
        pe = cq.Solid.makeBox(26, 130, 40, V(x - 13, -65, -12)).cut(fora)
        m.juntar('reservatorio.pes', max(pe.Solids(), key=lambda s: s.Volume()), 'aco_escuro', 'P')
    return m


def acumulador_completo():
    m, xm = acumulador()
    cesto = revolucao([(0, 3.9), (6, 3.9), (6, 12.0), (5.4, 12.0), (5.4, 4.5), (0, 4.5)], (xm, 0)).cut(m.pecas['acumulador.tubo_u'].solido)
    m.juntar('acumulador.tela', max(cesto.Solids(), key=lambda s: s.Volume()), 'tela', 'I')
    pr = cilindro(V(0, 0, -20), V(0, 0, 0.5), 4.7).cut(m.pecas['acumulador.corpo'].solido)
    m.juntar('acumulador.prisioneiro', max(pr.Solids(), key=lambda s: s.Volume()), 'aco', 'F')
    m.xm = xm
    return m


CONSTROI = {'separador': separador, 'acumulador': acumulador_completo, 'reservatorio': reservatorio}
MEIA = Corte(prisma([(-300, -300), (900, -300), (900, 0), (-300, 0)], -100, 500), [(V(0, 0, 0), V(0, 1, 0))])
