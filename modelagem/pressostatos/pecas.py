"""Pressostatos de alta: Danfoss KP5 (060-117191) e ACB (referência 061F6050). Geometria própria.

Eixos em mm: x = largura, z = altura, y = profundidade (observador em -y). KP5: z = 0 no fundo da caixa. ACB: z = 0 na boca da conexão.
Origens: F cota de ficha ou desenho do fabricante; M medida no STEP do fabricante; I inferida do corte publicado; E estimada; P proposta.
"""
import cadquery as cq

from nucleo import V, Corte, Montagem, cilindro, mola, poligono_regular, prisma, revolucao, varrer

MEIA = Corte(prisma([(-200, -200), (200, -200), (200, 0), (-200, 0)], -60, 160), [(V(0, 0, 0), V(0, 1, 0))])
KP5 = {
    'L': (84.0, 'F', 'largura da caixa'), 'P': (44.0, 'F', 'profundidade da caixa'), 'H': (66.0, 'M', 'altura da caixa'),
    'x_con': (24.5, 'M', 'eixo da conexão até a lateral'), 'z_con': (-28.6, 'M', 'ponta da conexão'), 'sextavado': (12.0, 'F', 'chave da conexão'),
    'x_cabo': (60.0, 'M', 'eixo da entrada de cabo'), 'x_dif': (44.0, 'I', 'eixo do diferencial'), 'z_braco': (58.4, 'I', 'braço principal'),
    'curso': (1.2, 'P', 'subida do fole no desenho; o curso não é publicado'), 'giro_contato': (8.0, 'P', 'giro da lâmina do contato, para cada lado'),
}
ACB = {
    'D': (23.5, 'F', 'diâmetro do corpo'), 'h_con': (16.4, 'F', 'altura da conexão'), 'h_corpo': (33.0, 'F', 'altura do corpo'), 'h_capa': (24.0, 'F', 'altura até o ombro'),
    'sextavado': (14.0, 'F', 'chave da conexão'), 'rosca': (11.11, 'F', 'rosca 7/16-20 UNF'), 'flecha': (0.9, 'P', 'curvatura do diafragma no desenho; ampliada'),
    'x_fio': (6.2, 'I', 'posição dos terminais'), 'giro_contato': (13.0, 'P', 'giro da lâmina do contato'),
}
MOVEIS = {
    'kp5': {'porca': 'porca', 'porca_dif': 'porca_dif', 'mola': 'mola', 'mola_dif': 'mola_dif', 'mola_f': 'mola', 'mola_dif_f': 'mola_dif',
            'eixo_faixa': 'eixos', 'eixo_dif': 'eixos', 'estribo': 'estribo', 'braco': 'braco', 'fole': 'fole',
            'lamina': 'contato', 'pastilha_movel': 'contato', 'gatilho': 'gatilho'},
    'acb': {'disco': 'disco', 'eixo': 'eixo', 'lamina': 'contato', 'pastilha_movel': 'contato', 'mola': 'mola', 'mola_f': 'mola'},
}
INTEIRAS = {
    'kp5': ('mola', 'mola_dif', 'mola_f', 'mola_dif_f', 'eixo_faixa', 'eixo_dif', 'parafuso_trava', 'parafusos', 'fios', 'terra', 'lamina', 'pastilha_movel', 'gatilho'),
    'acb': ('mola', 'mola_f', 'eixo', 'lamina', 'pastilha_movel', 'pino'),
}


def caixa(x0, x1, y0, y1, z0, z1, r=0):
    s = cq.Workplane('XY').box(x1 - x0, y1 - y0, z1 - z0).translate(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    return (s.edges('|Y').fillet(r) if r else s).val()


def eixo(x, z0, z1, r, ri=0.0, y=0.0):
    return cilindro(V(x, y, z0), V(x, y, z1), r, ri)


def rosca(x, z0, z1, r, passo, prof):
    """Filetes desenhados como anéis: aparência, sem hélice."""
    p, z, n = [(0, z0)], z0, round((z1 - z0) / passo)
    for i in range(n):
        p += [(r - prof, z0 + i * passo), (r, z0 + (i + .5) * passo)]
    return revolucao(p + [(r - prof, z1), (0, z1)], (x, 0))


def lamina(pontos, y0, y1, e):
    """Chapa dobrada em trechos retos, na horizontal ou na vertical: linha média [(x, z)] com espessura e."""
    s = None
    for (xa, za), (xb, zb) in zip(pontos, pontos[1:]):
        t = caixa(min(xa, xb) - e / 2, max(xa, xb) + e / 2, y0, y1, min(za, zb) - e / 2, max(za, zb) + e / 2)
        s = s.fuse(t) if s else t
    return s


def metades(s):
    """Fundo e frente da mola: o eixo passa entre as duas camadas do desenho."""
    return s.cut(MEIA.solido), s.intersect(MEIA.solido)


def montar(nome, parametros):
    m = Montagem(nome, parametros)
    return m, m.p, lambda n, s, mat, o='I': m.juntar(n, s, mat, o, MOVEIS[nome].get(n, ''))


def kp5():
    m, p, j = montar('kp5', KP5)
    L, H, Y, xc, xd, xe, zb = p('L'), p('H'), p('P') / 2, p('x_con'), p('x_dif'), p('x_cabo'), p('z_braco')
    c = caixa(0, L, -Y + 1.5, Y, 0, H, 1.5).cut(caixa(1.2, L - 1.2, -Y, Y - 1.2, 1.2, H - 1.2))
    c = c.cut(eixo(xc, -1, 2, 14.7)).cut(eixo(xe, -1, 2, 10.6))
    for x in (xc, xd, 57.5):
        c = c.cut(eixo(x, H - 2, H + 1, 3))
    for z in (18, 47):
        c = c.cut(cilindro(V(6.5, Y - 2, z), V(6.5, Y + 1, z), 2.4))
    j('caixa', c, 'chapa', 'F')
    j('tampa', caixa(.3, L - .3, -Y, -Y + 1.4, .3, H - .3, 2).cut(caixa(14, 35, -Y - 1, -Y + 2, 16, 54, 2)).cut(caixa(39, 50, -Y - 1, -Y + 2, 16, 54, 2)), 'plastico', 'P')
    j('placa_trava', caixa(xc - 7, xd + 7, -6, 6, H, H + .9).cut(eixo(xc, H - 1, H + 2, 3)).cut(eixo(xd, H - 1, H + 2, 3)), 'aco_claro')
    # conexão, prato e fole
    j('prato', revolucao([(13.6, 1.2), (13.6, 0), (12.2, 0), (9.6, -5.4), (3.2, -5.4), (3.2, -6.6), (10.3, -6.6), (13, -1.2), (15, -1.2), (15, 0), (14.6, 1.2)], (xc, 0)), 'aco')
    con = poligono_regular(V(xc, 0, -14), V(xc, 0, -6.6), p('sextavado') / 2 / .866).fuse(rosca(xc, -26, -14, 5.55, 1.27, .75))
    con = con.fuse(revolucao([(0, p('z_con')), (3.2, p('z_con')), (4.8, -26), (0, -26)], (xc, 0))).cut(eixo(xc, -30, -5, 2.3))
    j('conexao', con, 'niquel', 'M')
    ext = [(7.4 if i % 2 else 5.3, -5.3 + i * 1.02) for i in range(17)]
    j('fole', revolucao([(2.4, -5.35)] + ext + [(6, 11.4), (0, 11.4), (0, 10.9)] + [(r - .5, z) for r, z in reversed(ext)] + [(2.4, -5)], (xc, 0)), 'cobre')
    # faixa: eixo, porca que sobe e desce, mola principal; estribo leva o empurrão do fole ao braço
    for n, x, z0, r, rh in (('eixo_faixa', xc, 22, 2.5, 5.4), ('eixo_dif', xd, 36, 2.1, 4.8)):
        j(n, rosca(x, z0, 56, r, 1, .35).fuse(eixo(x, 56, H + 1, r)).fuse(poligono_regular(V(x, 0, H + 1), V(x, 0, H + 4.6), rh)), 'latao')
    j('porca', eixo(xc, 47.6, 49, 11.4, 2.6).fuse(eixo(xc, 43, 54, 5, 2.6)), 'chapa_p')
    for n, q in zip(('mola', 'mola_f'), metades(mola(xc, 0, 9.4, 14.6, 46, 5, 1.55))):
        j(n, q, 'azul')
    est = eixo(xc, 11.5, 13, 11.6).fuse(caixa(xc - 11, xc + 11, 11.4, 12.8, 11.5, zb - .8))
    j('estribo', est, 'chapa_e')
    j('braco', caixa(12, 78.6, -7, 12.8, zb - .7, zb + .7).cut(eixo(xc, 50, 62, 3.6)).cut(eixo(xd, 50, 62, 3.2)).fuse(caixa(77.2, 78.6, 2, 9, 52.4, zb)), 'chapa_b')
    # diferencial
    j('porca_dif', eixo(xd, 43.4, 44.8, 6, 2.2).fuse(eixo(xd, 41, 46.5, 3.4, 2.2)), 'chapa_p')
    for n, q in zip(('mola_dif', 'mola_dif_f'), metades(mola(xd, 0, 4.7, 27.4, 42.6, 6, .62))):
        j(n, q, 'latao')
    j('base_dif', eixo(xd, 25.6, 26.8, 5.8).fuse(caixa(xd - 1.2, xd + 1.2, 0, 20, 25.6, 26.8)), 'chapa_p')
    # bloco de contatos, visto de frente
    b = caixa(50.4, 82, 9, 20, 20, 55.2, 1).cut(caixa(52, 80.6, 7, 17, 36.5, 54)).fuse(caixa(50.4, 82, 3, 20, 20, 22.6))
    for x in (50.4, 60.2, 70.4, 80.6):
        b = b.fuse(caixa(x, x + 1.4, 1, 12, 20, 36.4))
    j('bloco', b, 'baquelite')
    for x in (56, 66, 76):
        j('terminais', caixa(x - 3.8, x + 3.8, 6.2, 8, 24, 36), 'latao_frente')
        q = cilindro(V(x, 1.6, 29.4), V(x, 6.2, 29.4), 3.7)
        j('parafusos', q.cut(caixa(x - 3.2, x + 3.2, 1, 2.6, 28.9, 29.9)).cut(caixa(x - .5, x + .5, 1, 2.6, 26.2, 32.6)), 'parafuso')
    j('contato_4', lamina([(55, 35), (55, 52), (65.5, 52)], 6, 9, .9), 'latao_frente')
    j('contato_2', lamina([(66, 35), (66, 41.2)], 6, 9, .9).fuse(caixa(62, 67, 6, 9, 40.8, 41.7)), 'latao_frente')
    j('suporte_1', lamina([(77.6, 35), (77.6, 46.4)], 6, 9, 1.2), 'latao_frente')
    j('pastilhas', eixo(64, 50, 51.6, 1.5, y=7.5).fuse(eixo(64, 41.7, 43.2, 1.5, y=7.5)), 'prata_frente')
    # lâmina comum na posição do meio; os dois encostos ficam a giro_contato para cada lado
    j('lamina', lamina([(77.4, 46.6), (62.5, 46.6)], 5.6, 8.6, .8), 'cobre_frente')
    j('pastilha_movel', eixo(64, 45, 48.2, 1.4, y=7.1), 'prata_frente')
    j('gatilho', prisma([(-2.6, -1.4), (2.6, -.6), (2.6, .6), (-2.6, 1.4)], 0, 3).rotate(V(0, 0, 0), V(1, 0, 0), 90).moved(cq.Location(V(74, 7, 51.4))), 'latao_frente')
    j('parafuso_trava', eixo(57.5, 60, H + 1, 2.6).fuse(eixo(57.5, H + .2, H + 3.6, 4.4)), 'latao')
    j('terra', cilindro(V(40, 14, 15), V(40, 19, 15), 4.2).cut(caixa(36.5, 43.5, 13, 15, 14.4, 15.6)), 'terra')
    g = revolucao([(11.6, 2.6), (12.6, 2.6), (12.6, 1.2), (10.4, 1.2), (10.4, 0), (12, 0), (12, -1.6), (9.4, -1.6), (9.4, -4.2), (7.4, -4.2), (7.4, -7.4), (6, -7.4), (6, -10.6), (4.2, -10.6), (4.2, 2.6)], (xe, 0))
    j('passa_cabo', g, 'borracha')
    for x, dx, mat in ((56, -2.5, 'escuro'), (66, 0, 'azul'), (76, 2.5, 'vermelho')):
        j('fio_' + mat, varrer([V(xe + dx, 4, -24), V(xe + dx, 4, -4), V((x + xe) / 2 + dx / 2, 3.6, 10), V(x, 3.4, 20), V(x, 3.4, 24.6)], 1.15), mat, 'P')
    return m


def acb():
    m, p, j = montar('acb', ACB)
    R, b, xf, f = p('D') / 2, p('h_con'), p('x_fio'), p('flecha')
    rr, topo, ombro = p('rosca') / 2, b + p('h_corpo'), b + p('h_capa')
    con = poligono_regular(V(0, 0, 0), V(0, 0, 13.6), p('sextavado') / 2 / .866).fuse(eixo(0, 13.6, 16.8, 4.6))
    con = con.intersect(revolucao([(0, 0), (7.2, 0), (8.2, 1), (8.2, 12.4), (7, 13.6), (7, 17), (0, 17)]))
    j('conexao', con.cut(rosca(0, -.01, 9.2, rr, 1.27, .7)).cut(revolucao([(0, 9), (4.8, 9), (1.6, 12), (1.6, 18), (0, 18)])), 'latao', 'F')
    j('pino', eixo(0, 5.6, 16, .75).fuse(eixo(0, 12.6, 13.4, 1.65)), 'latao', 'F')
    j('fundo', revolucao([(4.6, 14.4), (6.4, 14.4), (7.6, 16.4), (10.9, 16.4), (10.9, 24), (10.1, 24), (10.1, 17.2), (7.2, 17.2), (6, 15.2), (4.6, 15.2)]), 'inox', 'F')
    z = 20.6
    arco = [(9.3 * i / 14, z - f * (1 - (i / 14) ** 2)) for i in range(15)]
    j('disco', revolucao(arco + [(r, h + .4) for r, h in reversed(arco)]), 'cobre')
    j('vedacao', eixo(0, 17.2, z - .05, 10.05, 8.2), 'borracha')
    j('guia', eixo(0, 22.2, 27.6, 10.05, 2.05).fuse(eixo(0, z + .45, 22.2, 10.05, 8.6)), 'ptfe')
    j('eixo', eixo(0, z - f + .42, 31.2, 1.95), 'aco_claro')
    capa = eixo(0, 24.05, ombro, R).fuse(eixo(0, 22.6, 24.05, R, 10.95))
    capa = capa.cut(eixo(0, 24, 27.7, 10.1)).cut(eixo(0, 27.6, 38, 9.4))
    for s in (-1, 1):
        capa = capa.fuse(revolucao([(0, ombro - .1), (5.2, ombro - .1), (3.6, topo), (0, topo)], (s * xf, 0)))
    for s in (-1, 1):
        capa = capa.cut(eixo(s * xf, 37, topo + 1, 1.95)).cut(caixa(s * xf - 1.6, s * xf + 1.6, -1.2, 1.2, 37, 43.5))
    j('capa', capa.intersect(eixo(0, 20, 60, R)), 'capa_acb', 'F')
    j('terminal_e', caixa(-xf - .5, -xf + .5, -1.6, 1.6, 27.7, 42).fuse(caixa(-xf - .5, -2.9, -1.6, 1.6, 28.6, 29.6)), 'latao')
    j('terminal_d', caixa(xf - .5, xf + .5, -1.6, 1.6, 27.7, 42).fuse(caixa(4.6, xf + .5, -1.6, 1.6, 30.4, 31.5)), 'latao')
    j('pastilha', eixo(-4, 29.6, 30.6, 1.1), 'prata_frente')
    j('lamina', lamina([(5.4, 31.9), (-4.9, 31.9)], -1.5, 1.5, .5), 'cobre_frente')
    j('pastilha_movel', eixo(-4, 30.62, 31.7, 1.1), 'prata_frente')
    for n, q in zip(('mola', 'mola_f'), metades(mola(0, 0, 1.6, 32.6, 37.7, 5, .3))):
        j(n, q, 'azul')
    for s in (-1, 1):
        j('isolacao', eixo(s * xf, 43.6, 70, 1.9, .95), 'isolante', 'F')
        j('cobre_fio', eixo(s * xf, 42, 70, .9), 'cobre', 'F')
    return m


PECAS = {'kp5': kp5, 'acb': acb}


def pose(nome, s):
    """Posição para s = 0 (normal) a 1 (desarmado)."""
    if nome == 'kp5':
        c, g, x, z = KP5['curso'][0], KP5['giro_contato'][0], KP5['x_dif'][0], KP5['z_braco'][0]
        import math
        a = math.degrees(math.atan(c / (x - KP5['x_con'][0]))) * s
        gira = lambda px, pz, graus: cq.Location(V(px, 0, pz)) * cq.Location(V(), V(0, 1, 0), graus) * cq.Location(V(-px, 0, -pz))
        o = cq.Location()
        return {'porca': o, 'porca_dif': o, 'mola': o, 'mola_dif': o, 'eixos': o, 'fole': o, 'estribo': cq.Location(V(0, 0, c * s)),
                'braco': gira(x, z, a), 'contato': gira(77.4, 46.6, g * (2 * s - 1)), 'gatilho': gira(74, 51.4, 14 * (2 * s - 1))}
    f, g = ACB['flecha'][0], ACB['giro_contato'][0]
    o = cq.Location()
    return {'disco': o, 'mola': o, 'eixo': cq.Location(V(0, 0, 2 * f * s)), 'contato': cq.Location(V(5.4, 0, 31.9)) * cq.Location(V(), V(0, 1, 0), g * s) * cq.Location(V(-5.4, 0, -31.9))}
