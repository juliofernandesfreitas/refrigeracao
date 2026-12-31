"""Válvula solenoide pilotada, normalmente fechada, no porte da Danfoss EVR 6 de 10 mm. Geometria própria.

Eixos em mm: x = sentido do líquido (entrada à esquerda), z = eixo da bobina, y = profundidade (observador em -y).
Origens: F cota da ficha AI249086497583en-001401 (p. 29); I inferida do corte publicado (p. 24), com a escala
conferida por L, W e H2; E estimada; P proposta.
"""
import cadquery as cq

from nucleo import V, Corte, Montagem, cilindro, mola, prisma, revolucao

PARAMETROS = {
    'L': (111.0, 'F', 'comprimento entre as pontas de solda'), 'L2': (8.0, 'F', 'profundidade da bolsa de solda'), 'd': (10.0, 'F', 'tubo'),
    'H1': (14.0, 'F', 'do eixo do tubo ao fundo'), 'H2': (78.0, 'F', 'do eixo do tubo ao topo da bobina'), 'W': (34.0, 'F', 'largura da tampa'),
    'Lc': (72.0, 'F', 'do eixo à ponta da caixa de terminais, bobina de 10 W'), 'W1': (47.0, 'F', 'largura da bobina'),
    'orificio_r': (3.0, 'I', 'orifício principal'), 'z_sede': (7.7, 'I', 'sede principal'), 'z_piloto': (12.3, 'I', 'sede do furo piloto'),
    'piloto_r': (0.6, 'E', 'furo piloto'), 'curso_nucleo': (2.1, 'I', 'folga entre o núcleo móvel e o fixo, no corte'),
    'curso_diafragma': (1.5, 'P', 'subida do diafragma no desenho; menor que a do núcleo, para o piloto seguir aberto'),
    'r_equilibrio': (9.6, 'P', 'posição do furo de equilíbrio; o tamanho não é publicado'),
}
NOMES = {
    'corpo': 'Corpo', 'conexoes': 'Tubos de solda', 'anel': 'Anel de aperto do diafragma', 'vedacao_corpo': 'Vedação', 'tampa': 'Tampa e tubo do núcleo',
    'nucleo_fixo': 'Núcleo fixo', 'anel_sombra': 'Anel de cobre do núcleo fixo', 'nucleo_movel': 'Núcleo móvel', 'sede_piloto': 'Vedação do piloto',
    'mola_vedacao': 'Mola da vedação', 'mola': 'Mola do núcleo', 'diafragma': 'Diafragma com furo piloto', 'enrolamento': 'Enrolamento da bobina',
    'carretel': 'Carretel', 'ferro': 'Ferro da bobina', 'bobina': 'Capa da bobina', 'capuz': 'Trava da bobina', 'caixa': 'Caixa de terminais',
    'prensa': 'Prensa-cabo', 'terminal': 'Terminais', 'oring': 'Anel O', 'parafusos': 'Parafusos da tampa',
}
CORPO = {'nucleo_movel': 'nucleo', 'sede_piloto': 'nucleo', 'mola_vedacao': 'nucleo', 'diafragma': 'diafragma'}
INTEIRAS = ('mola', 'mola_vedacao', 'terminal', 'parafusos')
MEIA = Corte(prisma([(-200, -200), (200, -200), (200, 0), (-200, 0)], -60, 160), [(V(0, 0, 0), V(0, 1, 0))])


def caixa(x0, x1, y, z0, z1, r=0):
    s = cq.Workplane('XY').box(x1 - x0, 2 * y, z1 - z0).translate(((x0 + x1) / 2, 0, (z0 + z1) / 2))
    return (s.edges('|Y').fillet(r) if r else s).val()


def eixo(z0, z1, r, ri=0.0):
    return cilindro(V(0, 0, z0), V(0, 0, z1), r, ri)


def tubo(x0, x1, r, ri=0.0, z=0.0):
    return cilindro(V(x0, 0, z), V(x1, 0, z), r, ri)


def construir():
    m = Montagem('solenoide', PARAMETROS)
    p = m.p
    meio, ro, zs, zp = p('L') / 2, p('orificio_r'), p('z_sede'), p('z_piloto')

    def j(nome, s, mat, origem='I'):
        m.juntar(nome, s, mat, origem, CORPO.get(nome, ''))

    c = tubo(-27.4, 27.4, 6.5).fuse(eixo(0, 14.1, 15)).fuse(caixa(-4.6, 4.6, 5, -p('H1'), -4, 3))
    c = c.cut(eixo(5, 15, 11.4)).fuse(eixo(4.5, zs, ro + 1.3))
    c = c.cut(tubo(-28, -6, 4.1)).cut(tubo(-ro, 28, 4.1)).cut(cilindro(V(-8, 0, 0), V(-8, 0, 6), 2.4)).cut(eixo(0, 9, ro))
    c = c.cut(tubo(-28, -23.3, 4.82)).cut(tubo(23.3, 28, 4.82)).cut(cilindro(V(0, -9, -9.6), V(0, 9, -9.6), 2.2)).cut(eixo(12.4, 15, 13.9))
    j('corpo', c, 'latao')
    for s in (-1, 1):
        a, b, d = s * 23.35, s * (meio - p('L2') - 2), s * meio
        t = tubo(a, b, 4.8, 4.1)
        bolsa = revolucao([(4.1, 0), (4.8, 0), (5.7, 2), (5.7, 10), (5.02, 10), (5.02, 2)]).rotate(V(0, 0, 0), V(0, 1, 0), 90 * s).moved(cq.Location(V(b, 0, 0)))
        j('conexoes', t.fuse(bolsa), 'cobre', 'F')
        assert abs(b + s * 10 - d) < 1e-6
    j('anel', revolucao([(8.4, 9.2), (11.35, 8.5), (11.35, 12.3), (8.4, 12.3)]), 'latao')
    j('vedacao_corpo', eixo(12.45, 14.05, 13.85, 11.5), 'borracha')
    tampa = caixa(-p('W') / 2, p('W') / 2, 17, 14.12, 16.2, 0).fuse(eixo(12.4, 69, 7.4)).fuse(revolucao([(0, 69), (7.4, 69), (6.6, 70.3), (5, 70.9), (0, 71)]))
    tampa = tampa.cut(eixo(12, 69.6, 6.85))
    j('tampa', tampa, 'inox', 'F')
    j('nucleo_fixo', eixo(48.9, 69.5, 6.8).cut(eixo(48, 50.8, 5.5, 4.4)), 'aco')
    j('anel_sombra', eixo(48.95, 50.75, 5.45, 4.45), 'cobre')
    n = eixo(12.9, 48.9 - p('curso_nucleo'), 6.35).cut(eixo(12, 21.7, 4.1)).cut(eixo(21, 27, 1.2)).cut(eixo(26, 48, 2.2)).cut(revolucao([(0, 44.8), (2.2, 44.8), (3, 47), (0, 47)]))
    j('nucleo_movel', n, 'aco_claro')
    j('sede_piloto', eixo(zp, 15, 4.0), 'ptfe')
    j('mola_vedacao', mola(0, 0, 3.45, 15.4, 21.2, 2.6, 0.38), 'aco')
    j('mola', mola(0, 0, 1.72, 26.3, 48.6, 21, 0.27), 'aco')
    # prato do diafragma com o furo piloto; a parte flexível, até o anel, é desenhada na prévia porque se deforma
    d = revolucao([(0, 6.9), (1.5, 6.9), (1.5, zs), (7.6, zs), (7.6, zs + 0.9), (6.3, zs + 0.9), (5.9, zs + 0.5), (2.3, zs + 0.5), (2.1, 10.2), (1.2, 10.8), (1.0, zp), (0, zp)])
    j('diafragma', d.cut(eixo(6, 13, p('piloto_r'))), 'prato')
    j('enrolamento', eixo(29.7, 54.8, 16.5, 10.3), 'enrolamento')
    j('carretel', eixo(27.8, 56.8, 17.6, 8.9).cut(eixo(29.65, 54.85, 18, 10.25)), 'plastico')
    for z0, z1 in ((22.8, 26.9), (57.6, 61.8)):
        j('ferro', eixo(z0, z1, 15.4, 8.3), 'aco')
    b = caixa(-22.2, 27.2, 23, 19.6, 65, 2.2).cut(eixo(19, 66, 8.2)).cut(eixo(27.75, 56.85, 17.65)).cut(eixo(22.7, 27, 15.5)).cut(eixo(57.5, 61.9, 15.5)).cut(eixo(19, 22.2, 10))
    j('bobina', b, 'capa', 'F')
    j('oring', cq.Solid.makeTorus(8.75, 1.15, V(0, 0, 20.9), V(0, 0, 1)), 'borracha')
    k = eixo(65.05, p('H2') - 1.4, 17.2).fuse(revolucao([(0, 76.6), (17.2, 76.6), (16.2, 78), (0, 78)])).cut(eixo(65, 74.5, 15)).cut(eixo(64, 72, 8))
    j('capuz', k.fuse(eixo(72.4, 74.6, 9)), 'azul', 'F')
    cx = caixa(28.4, 46.4, 22, 19.4, 65, 2).fuse(caixa(40, 61.6, 15, 19.4, 44.6, 1.5))
    cx = cx.cut(caixa(31, 44, 19, 22, 62, 1)).cut(tubo(43, 70, 9.6, z=32))
    j('caixa', cx, 'escuro', 'F')
    j('prensa', tubo(52, p('Lc'), 9.55, 7, z=32).fuse(tubo(62, 68, 12, 7, z=32)), 'plastico', 'F')
    for z in (44, 53):
        j('terminal', tubo(32, 38, 2.6, z=z).fuse(tubo(31.05, 32, 1.2, z=z)), 'latao')
    for x in (-13.4, 13.4):
        j('parafusos', cilindro(V(x, 12.6, 16.25), V(x, 12.6, 18.6), 2.7), 'aco')
    return m
