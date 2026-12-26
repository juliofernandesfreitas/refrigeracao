"""Válvula de expansão termostática Danfoss TE2 068Z3445, com bulbo e equalização externa. Geometria própria.

Eixos em mm: x = saída da válvula, z = haste (para cima), y = profundidade (o observador está em -y).
A origem é o cruzamento da haste com o eixo da saída.
Origens: F cotas e corte da ficha AI556829249127en-000101 (p. 11 e 16); I medido por nós no corte da p. 11
(9,49 px/mm, conferido pelas cotas 30, 35 e 50 mm); E estimado; P proposto.
O corte da ficha é da T2 (equalização interna). Aqui o piso da câmara da mola é fechado e a tomada fica atrás, como na TE2.
"""
import math

import cadquery as cq

from nucleo import V, Corte, Montagem, cilindro, mola, poligono_regular, prisma, revolucao

PARAMETROS = {
    'z_topo': (30.0, 'F', 'do eixo da saída ao topo do elemento termostático'),
    'z_base': (-35.0, 'F', 'do eixo da saída à ponta da rosca de entrada'),
    'x_saida': (54.0, 'F', 'do eixo da haste à ponta do tubo de saída (solda)'),
    'x_tampa': (-35.0, 'F', 'do eixo da haste à tampa do parafuso de ajuste'),
    'y_equalizacao': (34.0, 'F', 'do eixo da haste à ponta do tubo de equalização'),
    'D_saida': (12.7, 'F', 'bolsa de solda de 1/2 pol.'),
    'D_equalizacao': (6.35, 'F', 'bolsa de solda de 1/4 pol.'),
    'D_entrada': (9.53, 'F', 'tubo de 3/8 pol. com flange'),
    'bulbo_L': (50.0, 'F', 'comprimento do bulbo, com a ponta selada'),
    'bulbo_D': (14.5, 'F', 'diâmetro do bulbo'),
    'z_equalizacao': (6.9, 'I', 'altura da tomada, medida no desenho cotado'),
    'r_flange': (20.5, 'I', 'disco do elemento termostático'),
    'r_diafragma': (16.0, 'I', 'parte livre do diafragma'),
    'z_diafragma': (23.6, 'I', 'plano do diafragma'),
    'r_camara': (9.2, 'I', 'câmara da mola'),
    'r_coluna': (10.7, 'I', 'corpo em volta da haste'),
    'r_haste': (2.05, 'I', 'haste'),
    'r_guia': (3.8, 'I', 'guia da haste, por fora'),
    'r_mola': (5.4, 'I', 'raio médio da mola de regulagem'),
    'r_cartucho': (4.75, 'I', 'conjunto do orifício, por fora'),
    'r_passagem': (4.35, 'I', 'canal de saída no corpo'),
    'ajuste_graus': (30.0, 'I', 'inclinação do parafuso de ajuste'),
    'r_bobina': (24.2, 'I', 'capilar enrolado, por fora'),
    'r_capilar': (0.87, 'I', 'raio do capilar'),
    'curso': (0.9, 'P', 'curso da haste no desenho; a ficha não informa'),
    'z_piso': (5.6, 'P', 'piso fechado entre a câmara da mola e a saída (só na TE2)'),
    'r_sede': (1.2, 'P', 'furo da sede; o tamanho real depende do cartucho'),
    'z_sede': (-3.4, 'P', 'aresta de vedação; o corte não mostra a linha de contato'),
    'diafragma_e': (0.30, 'E', 'espessura desenhada do diafragma'),
    'molas_voltas': (4.5, 'E', 'espiras da mola de regulagem'),
    'succao_D': (22.2, 'P', 'linha de sucção de 7/8 pol. para mostrar o bulbo'),
    'evaporador_passo': (26.0, 'P', 'distância entre passes; evaporador reduzido, fora de escala'),
    'bulbo_x': (8.0, 'P', 'posição do bulbo ao longo da sucção no desenho'),
    'succao_z': (78.0, 'P', 'altura da sucção no desenho'),
    'bulbo_graus': (30.0, 'P', 'posição do bulbo no tubo: 1 hora (F-001: 1h a 4h até 22 mm)'),
}

NOMES = {
    'expansao.corpo': 'Corpo de latão', 'expansao.guia_haste': 'Guia da haste', 'expansao.tubo_saida': 'Tubo de saída',
    'expansao.anel_saida': 'Anel do tubo de saída', 'expansao.tubo_entrada': 'Tubo de líquido', 'expansao.porca_entrada': 'Porca flange',
    'expansao.tubo_equalizacao': 'Tubo de equalização', 'expansao.tampa_ajuste': 'Tampa do ajuste',
    'expansao.parafuso_ajuste': 'Parafuso de ajuste', 'expansao.vedacao_ajuste': 'Vedação do parafuso',
    'expansao.elemento_superior': 'Elemento termostático (parte de cima)', 'expansao.elemento_inferior': 'Elemento termostático (parte de baixo)',
    'expansao.diafragma': 'Diafragma', 'expansao.apoio_diafragma': 'Apoio do diafragma', 'expansao.haste': 'Haste',
    'expansao.mola': 'Mola de regulagem', 'expansao.apoio_mola': 'Apoio móvel da mola', 'expansao.agulha': 'Agulha (cone)',
    'expansao.sede': 'Sede', 'expansao.orificio': 'Conjunto do orifício', 'expansao.guia_agulha': 'Guia da agulha',
    'expansao.mola_orificio': 'Mola do orifício', 'expansao.apoio_mola_orificio': 'Apoio da mola do orifício',
    'expansao.filtro': 'Filtro de entrada', 'expansao.filtro_suporte': 'Suporte do filtro', 'expansao.capilar': 'Capilar', 'expansao.capilar_enrolado': 'Capilar enrolado',
    'expansao.capilar_linha': 'Capilar', 'expansao.equalizacao_linha': 'Linha de equalização externa',
    'evaporador.tubo': 'Tubo do evaporador', 'evaporador.aletas': 'Aletas do evaporador', 'linha_succao.reducao': 'Redução da sucção',
    'expansao.bulbo': 'Bulbo', 'expansao.bulbo.cinta': 'Cinta do bulbo', 'linha_succao.tubo': 'Tubo de sucção',
}
MOVEIS = ('diafragma', 'apoio_diafragma', 'haste', 'mola', 'apoio_mola', 'agulha', 'mola_orificio', 'parafuso_ajuste')


def eixo_ajuste(s, lado=0.0):
    """Ponto no eixo do parafuso; s = 0 na ponta, negativo para fora."""
    a = math.radians(PARAMETROS['ajuste_graus'][0])
    return V(-7.5 + s * math.cos(a) - lado * math.sin(a), 0, 9.4 + s * math.sin(a) + lado * math.cos(a))


def cil_ajuste(s0, s1, r, ri=0.0):
    return cilindro(eixo_ajuste(s0), eixo_ajuste(s1), r, ri)


def rev_x(perfil):
    fio = cq.Wire.makePolygon([V(x, 0, r) for x, r in perfil], close=True)
    return cq.Solid.revolve(cq.Face.makeFromWires(fio), 360, V(0, 0, 0), V(1, 0, 0))


def rosca(perfil_r, z0, z1, passo, fundo):
    """Filetes anelares (aparência de rosca), como perfil [(r, z)] de cima para baixo."""
    n = int((z0 - z1) / passo)
    q = []
    for i in range(n):
        z = z0 - i * passo
        q += [(perfil_r - fundo, z), (perfil_r, z - passo / 2)]
    return q + [(perfil_r - fundo, z0 - n * passo)]


def aranha(r0, r1, re, z0, z1):
    """Anel ligado à parede por três braços; o plano do corte passa entre eles."""
    s = revolucao([(r0, z0), (r1, z0), (r1, z1), (r0, z1)])
    for a in (90, 210, 330):
        c, n = math.cos(math.radians(a)), math.sin(math.radians(a))
        pts = [(u * c - v * n, u * n + v * c) for u, v in ((r1 - 0.2, -0.5), (re, -0.5), (re, 0.5), (r1 - 0.2, 0.5))]
        s = s.fuse(prisma(pts, z0, z1))
    return s


def construir():
    m = Montagem('vet_te2', PARAMETROS)
    p = m.p
    zb, rc, rp = p('z_base'), p('r_coluna'), p('r_passagem')

    # ---- corpo
    corpo = revolucao([(0, 20.4), (11.7, 20.4), (11.7, 16.6), (10.9, 15.8), (rc, 14.5), (rc, -23.2), (9.3, -25.2)]
                      + rosca(8.0, -25.6, -32.6, 1.4, 0.75) + [(8.0, -33.2), (6.4, zb), (0, zb)])
    corpo = corpo.fuse(poligono_regular(V(6, 0, 0), V(22.2, 0, 0), 11.6)).fuse(cil_ajuste(-14.0, 2.0, 7.0)).fuse(cil_ajuste(-19.0, -13.5, 5.6))
    corpo = corpo.fuse(cilindro(V(0, 8, p('z_equalizacao')), V(0, 14.5, p('z_equalizacao')), 5.6))
    corpo = corpo.cut(revolucao([(0, p('z_piso')), (p('r_camara'), p('z_piso')), (p('r_camara'), 21), (0, 21)]))
    corpo = corpo.cut(revolucao([(0, zb - 1), (4.82, zb - 1), (4.82, -1.0), (5.2, -0.4), (5.2, 3.5), (0, 3.5)]))
    corpo = corpo.cut(cilindro(V(0, 0, 0), V(23, 0, 0), rp)).cut(cilindro(V(14, 0, 0), V(23, 0, 0), 6.52))
    corpo = corpo.cut(cil_ajuste(-20, 3, 3.45)).cut(cilindro(V(0, 0, 2), V(0, 0, 7), p('r_guia') + 0.01))
    corpo = corpo.cut(cilindro(V(0, 8, p('z_equalizacao')), V(0, 16, p('z_equalizacao')), 2.0)).cut(cilindro(V(0, 11.5, p('z_equalizacao')), V(0, 16, p('z_equalizacao')), 3.92))
    m.juntar('expansao.corpo', corpo, 'latao', 'I')
    m.juntar('expansao.guia_haste', revolucao([(p('r_haste') + 0.04, 2.6), (p('r_guia'), 2.6), (p('r_guia'), 18.6), (3.4, 19.2), (p('r_haste') + 0.04, 19.2)]), 'latao', 'I')

    # ---- tubos
    rs = p('D_saida') / 2
    m.juntar('expansao.tubo_saida', rev_x([(14.02, 5.5), (14.02, 6.5), (43.0, 6.5), (45.2, rs + 1.05), (p('x_saida'), rs + 1.05), (p('x_saida'), rs), (45.4, rs), (43.2, 5.5)]), 'cobre', 'I')
    m.juntar('expansao.anel_saida', rev_x([(22.22, 6.52), (22.22, 8.6), (22.6, 9.0), (25.0, 9.0), (25.4, 8.6), (25.4, 6.52)]), 'latao', 'I')
    re = p('D_equalizacao') / 2
    ze = p('z_equalizacao')
    tubo_eq = cilindro(V(0, 11.52, ze), V(0, 27, ze), 3.9, re - 0.1).fuse(cilindro(V(0, 26.8, ze), V(0, p('y_equalizacao'), ze), 3.95, re))
    m.juntar('expansao.tubo_equalizacao', tubo_eq, 'cobre', 'I')
    ro, ri = p('D_entrada') / 2, p('D_entrada') / 2 - 0.8
    m.juntar('expansao.tubo_entrada', revolucao([(ri, -62), (ro, -62), (ro, -41.9), (7.35, -38.75), (7.0, -38.1), (6.62, -37.9), (ri, -41.3)]), 'cobre', 'E')
    porca = poligono_regular(V(0, 0, -50), V(0, 0, -26.4), 11.0).intersect(revolucao([(0, -50), (8.6, -50), (11.0, -47.6), (11.0, -27.4), (10.2, -26.4), (0, -26.4)]))
    porca = porca.cut(revolucao([(0, -26), (8.04, -26), (8.04, -36.5), (7.5, -38.65), (ro + 0.06, -42.1), (ro + 0.06, -51), (0, -51)]))
    m.juntar('expansao.porca_entrada', porca, 'latao', 'E')

    # ---- conjunto do orifício (cartucho)
    rk = p('r_cartucho')
    m.juntar('expansao.orificio', revolucao([(rk, -34.6), (rk, -9.0), (4.1, -7.9), (4.1, -6.9), (4.45, -6.2), (4.45, -1.1), (4.1, -0.75), (2.7, -0.75), (2.7, -1.1), (4.0, -1.1),
                                             (4.1, -1.3), (4.1, -6.0), (3.75, -6.8), (3.75, -8.0), (rk - 0.35, -9.2), (rk - 0.35, -34.6)]), 'inox', 'I')
    zs, r0 = p('z_sede'), p('r_sede')
    m.juntar('expansao.sede', revolucao([(r0, zs), (3.0, zs), (4.08, zs + 0.6), (4.08, -1.35), (3.6, -1.15), (1.9, -1.15), (r0, -1.9)]), 'sede', 'P')
    m.juntar('expansao.agulha', revolucao([(0, -0.35), (0.6, -0.35), (0.68, -0.45), (0.68, zs + 0.75), (r0, zs + 0.001), (1.9, zs - 1.0), (1.9, -9.0), (1.0, -9.0), (1.0, -10.6), (0.7, -11.0), (0, -11.0)]), 'agulha', 'P')
    m.juntar('expansao.guia_agulha', aranha(1.95, 2.75, 3.74, -7.9, -6.6), 'inox', 'P')
    m.juntar('expansao.apoio_mola_orificio', aranha(0.9, 2.2, 4.38, -15.0, -14.2), 'inox', 'P')
    m.juntar('expansao.mola_orificio', mola(0, 0, 1.45, -13.95, -9.25, 5, 0.22), 'mola', 'E')
    m.juntar('expansao.filtro', revolucao([(3.55, -33.6), (3.75, -33.6), (3.75, -24.0), (4.25, -21.6), (3.3, -20.4), (0, -20.0), (0, -20.25), (3.15, -20.6), (3.95, -21.7), (3.55, -24.0)]), 'tela', 'I')
    m.juntar('expansao.filtro_suporte', revolucao([(2.1, -41.4), (2.75, -41.4), (6.3, -37.4), (6.3, zb - 0.62), (4.35, zb - 0.62), (4.35, -33.2), (3.77, -33.2), (3.77, -33.65), (2.1, -33.65)]), 'latao', 'I')

    # ---- mola de regulagem e parafuso
    m.juntar('expansao.apoio_mola', revolucao([(p('r_guia') + 0.06, 7.0), (5.95, 7.0), (6.55, 7.6), (6.55, 8.6), (4.6, 8.6), (4.6, 13.6), (p('r_guia') + 0.06, 13.6)]), 'aco', 'I')
    m.juntar('expansao.mola', mola(0, 0, p('r_mola'), 9.17, 22.0, p('molas_voltas'), 0.55), 'mola', 'E')
    paraf = cil_ajuste(-20.0, 0.0, 3.4).cut(cil_ajuste(-8.0, -6.6, 5, 2.85))
    for i in range(6):
        paraf = paraf.cut(cil_ajuste(-18.6 + i * 1.3, -18.1 + i * 1.3, 5, 3.0))
    a = math.radians(p('ajuste_graus'))
    fenda = cq.Workplane(cq.Plane(origin=eixo_ajuste(-20), xDir=(0, 1, 0), normal=(math.cos(a), 0, math.sin(a)))).rect(8, 1.1).extrude(2.0).val()
    m.juntar('expansao.parafuso_ajuste', paraf.cut(fenda), 'aco', 'I')
    m.juntar('expansao.vedacao_ajuste', cil_ajuste(-7.95, -6.65, 3.44, 2.87), 'borracha', 'I')
    tampa = poligono_regular(eixo_ajuste(-26.3), eixo_ajuste(-14.2), 9.6).cut(cil_ajuste(-24.4, -14, 5.64)).intersect(
        cil_ajuste(-26.3, -14.2, 9.3))
    m.juntar('expansao.tampa_ajuste', tampa, 'latao', 'I')

    # ---- elemento termostático
    rf, rd, zd, zt = p('r_flange'), p('r_diafragma'), p('z_diafragma'), p('z_topo')
    m.juntar('expansao.elemento_superior', revolucao([(0.95, zt), (2.0, zt - 0.25), (3.6, zt - 1.3), (4.6, zt - 3.0), (6.2, 25.9), (rf - 0.4, 25.0), (rf, 24.7), (rf, zd + 0.18), (rd, zd + 0.18), (rd - 1.2, 24.05),
                                                      (6.0, 24.7), (3.7, 26.1), (2.8, 27.8), (1.4, 28.8), (0.95, 28.9)]), 'inox', 'I')
    m.juntar('expansao.elemento_inferior', revolucao([(rd, zd - 0.18), (rf, zd - 0.18), (rf, 22.5), (rf - 0.3, 22.3), (17.0, 22.3), (15.4, 20.42), (9.3, 20.42), (9.3, 21.6), (14.8, 21.6)]), 'inox', 'I')
    e = p('diafragma_e') / 2
    onda = [(0, 0), (9.6, 0), (11.2, -0.25), (12.6, -0.5), (14.0, -0.25), (15.2, 0), (rf - 0.5, 0)]
    m.juntar('expansao.diafragma', revolucao([(r, zd + z + e) for r, z in onda] + [(r, zd + z - e) for r, z in reversed(onda)]), 'diafragma', 'I')
    m.juntar('expansao.apoio_diafragma', revolucao([(0, zd - e - 0.01), (9.0, zd - e - 0.01), (9.0, 22.6), (6.3, 22.6), (4.5, 22.6), (3.6, 21.5), (2.5, 21.5), (2.5, 22.4), (0, 22.4)]), 'aco', 'I')
    m.juntar('expansao.haste', revolucao([(0, 22.38), (p('r_haste'), 22.38), (p('r_haste'), 0.3), (1.6, -0.1), (0.6, -0.1), (0.6, -0.34), (0, -0.34)]), 'haste', 'I')

    # ---- capilar enrolado e bulbo na sucção (o bulbo é outra peça do conjunto, no seu próprio lugar)
    rcap, rb = p('r_capilar'), p('r_bobina') - p('r_capilar')
    m.juntar('expansao.capilar', cilindro(V(0, 0, 28.95), V(0, 0, 33.0), rcap + 0.06, 0.35), 'inox', 'I')
    for i in range(8):
        m.juntar('expansao.capilar_enrolado', cq.Solid.makeTorus(rb, rcap, V(0, 0, 33.9 + i * 2.02 * rcap), V(0, 0, 1)), 'inox', 'I')
    m.nomes = NOMES
    return m


def curva(pontos, r, ri=0.0):
    """Tubo por trechos retos e curvas de 90° com raio: [(ponto, raio da curva)]."""
    arestas, ult = [], pontos[0][0]
    for i in range(1, len(pontos) - 1):
        q, raio = pontos[i]
        a, c = (pontos[i - 1][0] - q).normalized(), (pontos[i + 1][0] - q).normalized()
        d = raio / math.tan(math.acos(max(-1, min(1, a.dot(c)))) / 2)
        p0, p1 = q + a * d, q + c * d
        meio = (a + c).normalized()
        centro = q + meio * math.hypot(raio, d)
        if (p0 - ult).Length > 1e-4:
            arestas.append(cq.Edge.makeLine(ult, p0))
        arestas.append(cq.Edge.makeThreePointArc(p0, centro - meio * raio, p1))
        ult = p1
    arestas.append(cq.Edge.makeLine(ult, pontos[-1][0]))
    fio = cq.Wire.assembleEdges(arestas)
    t, o = fio.tangentAt(0), pontos[0][0]
    face = cq.Face.makeFromWires(cq.Wire.makeCircle(r, o, t), [cq.Wire.makeCircle(ri, o, t)] if ri else [])
    return cq.Solid.sweep(face, fio, isFrenet=False, transitionMode='round')


def construir_circuito():
    """Evaporador reduzido, sucção com o bulbo, capilar e linha de equalização, nos eixos da válvula."""
    m = Montagem('vet_circuito', PARAMETROS)
    p = m.p
    r, rb, g = p('succao_D') / 2, p('bulbo_D') / 2, math.radians(p('bulbo_graus'))
    xb, zc, h, L = p('bulbo_x'), p('succao_z'), p('evaporador_passo'), p('bulbo_L')
    yb, zb = -(r + rb) * math.sin(g), zc + (r + rb) * math.cos(g)
    re, ri = 6.3, 5.5
    x0, x1 = 78.0, 118.0
    caminho = [(V(45.6, 0, 0), 0)]
    for k in range(3):
        x = x1 + h / 2 if k % 2 == 0 else x0 - h / 2
        caminho += [(V(x, 0, k * h), h / 2 - 0.001), (V(x, 0, (k + 1) * h), h / 2 - 0.001)]
    caminho.append((V(74.0, 0, zc), 0))
    m.juntar('evaporador.tubo', curva(caminho, re, ri), 'cobre', 'P')
    furos = [cilindro(V(70, 0, k * h), V(130, 0, k * h), re + 0.05) for k in range(4)]
    for i in range(15):
        a = cq.Solid.makeBox(0.4, 16, 3 * h + 20, V(x0 + 5 + i * 2.35, 0.0, -10))
        for f in furos:
            a = a.cut(f)
        m.juntar('evaporador.aletas', a, 'aluminio', 'P')
    na_succao = lambda s: s.moved(cq.Location(V(0, 0, zc)))
    m.juntar('linha_succao.reducao', na_succao(rev_x([(82.0, re + 0.02), (82.0, re + 1.0), (73.6, re + 1.0), (66.0, r + 1.1), (58.0, r + 1.1), (58.0, r + 0.02), (65.6, r + 0.02), (73.2, re + 0.02)])), 'cobre', 'P')
    tubo = na_succao(cilindro(V(-92, 0, 0), V(65.4, 0, 0), r, r - 1.1))
    xt, rt = -62.0, 3.175
    tubo = tubo.cut(cilindro(V(xt, 0, zc - 15), V(xt, 0, zc), rt + 0.02))
    m.juntar('linha_succao.tubo', tubo, 'cobre', 'P')
    ze = p('z_equalizacao')
    m.juntar('expansao.equalizacao_linha', curva([(V(xt, 0, zc - r + 1.2), 0), (V(xt, 0, 26), 9), (V(xt, 36, ze - 6), 9), (V(-20, 46, ze), 9), (V(0, 46, ze), 9), (V(0, 33.0 - 5.8, ze), 0)], rt - 0.1, rt - 0.9), 'cobre', 'P')

    def casca(d):
        k = rb - d
        q = [(-L / 2 + 1.6 + d, 0), (-L / 2 + 1.6 + d, k - 0.4), (-L / 2 + 2.0 + d, k), (L / 2 - rb, k)]
        q += [(L / 2 - rb + k * math.sin(t), k * math.cos(t)) for t in (math.pi / 2 * i / 10 for i in range(1, 11))]
        return rev_x(q).moved(cq.Location(V(xb, yb, zb)))
    selo = cq.Solid.makeSphere(1.5, V(0, 0, 0), V(0, 0, 1), -90, 90, 360).moved(cq.Location(V(xb - L / 2 + 1.5, yb, zb)))
    rc = p('r_capilar')
    xf = xb + L / 2
    m.juntar('expansao.bulbo', casca(0).fuse(selo).cut(casca(0.6)).cut(cilindro(V(xf - 2, yb, zb), V(xf + 1, yb, zb), rc)), 'inox', 'F')
    m.juntar('expansao.capilar_linha', curva([(V(xf - 0.9, yb, zb), 0), (V(50, yb, zb), 7), (V(50, yb - 8, 60), 7), (V(p('r_bobina') - 4, -3, 48.4), 0)], rc - 0.01, 0.35), 'inox', 'P')
    for i, x in enumerate((xb - 13.0, xb + 13.0)):
        faixa = lambda e: cq.Wire.makePolygon([V(x - 4, y, z + zc) for y, z in envoltoria(r + e, rb + e, yb, zb - zc)], close=True)
        anel = cq.Solid.extrudeLinear(cq.Face.makeFromWires(faixa(0.55), [faixa(0.08)]), V(8, 0, 0))
        m.juntar('expansao.bulbo.cinta' + ('_2' if i else ''), anel, 'inox', 'P')
    m.yb, m.zb = yb, zb
    m.nomes = {**NOMES, 'expansao.bulbo.cinta_2': 'Cinta do bulbo'}
    return m


def envoltoria(r0, r1, y1, z1, n=40):
    """Contorno convexo de dois círculos: tubo na origem e bulbo em (y1, z1)."""
    d, ang = math.hypot(y1, z1), math.atan2(z1, y1)
    b = math.acos((r0 - r1) / d)
    q = [(r0 * math.cos(t), r0 * math.sin(t)) for t in (ang + b + (2 * math.pi - 2 * b) * i / n for i in range(n + 1))]
    return q + [(y1 + r1 * math.cos(t), z1 + r1 * math.sin(t)) for t in (ang - b + 2 * b * i / n for i in range(n + 1))]


MEIA = Corte(prisma([(-200, -80), (200, -80), (200, 0), (-200, 0)], -100, 100), [(V(0, 0, 0), V(0, 1, 0))])


def corte_bulbo(yb):
    return Corte(prisma([(-200, -80), (200, -80), (200, yb), (-200, yb)], -100, 100), [(V(0, yb, 0), V(0, 1, 0))])
