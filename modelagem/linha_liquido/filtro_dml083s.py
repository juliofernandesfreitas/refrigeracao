"""Filtro secador Danfoss DML 083S (023Z5058, cobre puro, solda 3/8 pol.), geometria própria.

x = sentido do fluxo, com zero na face de entrada da carcaça; z para cima; o observador está em -y.
Origens: F ficha AI192386435941en-001405; M medido por nós no CAD de envelope ID572656931294-0101 (só o exterior);
I inferido do corte 23Z22.11.13 da ficha (p. 7), que está em escala: A e D2 dão o mesmo fator; E estimado; P proposto.
"""
import math

import cadquery as cq

from linha_liquido.visor_sgp10s import MEIA, rev_x  # noqa: F401  (MEIA: o mesmo corte)
from nucleo import V, Montagem, cilindro, prisma

PARAMETROS = {
    'L': (139.0, 'F', 'comprimento total (5,47 pol.; p. 13); o CAD mede 139,4 mm'),
    'A': (101.0, 'F', 'carcaça (3,98 pol.); o CAD mede 101,4 mm'),
    'B': (120.0, 'F', 'entre batentes de solda (4,72 pol.)'),
    'D1': (58.0, 'F', 'no cordão central (2,28 pol.); o CAD mede 57,5 mm'),
    'D2': (54.0, 'F', 'corpo (2,13 pol.); o CAD mede 53,5 mm'),
    'x_fim': (101.4, 'M', 'face de saída da carcaça'),
    'toco': (19.0, 'M', 'comprimento de cada conexão'),
    'r_toco': (5.51, 'M', 'raio externo da conexão'),
    'ri_toco': (4.77, 'M', 'raio interno da conexão'),
    'parede': (1.6, 'I', 'chapa da carcaça'),
    'r_nucleo': (22.0, 'I', 'raio do núcleo'),
    'x_nucleo': (8.9, 'I', 'frente do núcleo'),
    'x_nucleo_fim': (83.9, 'I', 'face de trás do núcleo'),
    'x_cavidade': (62.4, 'I', 'ponta da cavidade cônica de saída'),
    'x_manta': (74.0, 'I', 'começo da aba da manta'),
    'x_placa': (87.3, 'I', 'placa perfurada'),
    'r_placa': (23.4, 'I', 'raio da placa'),
    'furo': (1.2, 'E', 'raio dos furos da placa'),
    'passo': (4.9, 'I', 'distância entre furos no corte'),
    'mola_esp': (0.6, 'I', 'espessura da mola'),
    'mola_braco': (9.0, 'P', 'largura dos braços: a ficha só mostra a mola de perfil'),
}

NOMES = {
    'filtro_secador.conexao_entrada': 'Conexão de entrada',
    'filtro_secador.conexao_saida': 'Conexão de saída',
    'filtro_secador.carcaca_entrada': 'Carcaça, metade de entrada',
    'filtro_secador.carcaca_saida': 'Carcaça, metade de saída',
    'filtro_secador.cordao': 'Cordão de solda da carcaça',
    'filtro_secador.mola': 'Mola',
    'filtro_secador.nucleo': 'Núcleo sólido',
    'filtro_secador.manta': 'Manta de poliéster',
    'filtro_secador.placa': 'Placa perfurada',
}

# meia carcaça, lado da entrada: (x, r) por fora (M) e por dentro (I)
FORA = [(0, 5.51), (0, 11.76), (2.05, 15.54), (11.09, 21.41), (11.55, 22.25), (11.55, 24.25), (12.3, 26.0), (14.05, 26.75), (47.2, 26.75)]
DENTRO = [(1.6, 5.51), (1.6, 11.3), (3.35, 14.45), (12.6, 20.45), (13.15, 21.8), (13.15, 24.0), (13.6, 24.8), (14.4, 25.15), (50.7, 25.15)]
NUCLEO = [(8.9, 0), (10.0, 10), (12.0, 16.9), (17.0, 22), (82.1, 22), (83.4, 21.5), (83.9, 20.2), (83.9, 15.5), (79.2, 7.7), (64.4, 2.9), (62.9, 1.8), (62.4, 0)]
MANTA = [(74.0, 22.05), (74.0, 25.1), (85.6, 25.1), (86.8, 24.3), (87.25, 23.2), (87.25, 0), (84.0, 0), (84.0, 20.3), (83.5, 21.6), (82.2, 22.05)]


def espelhar(perfil, fim=101.4):
    return [(fim - x, r) for x, r in perfil]


def encontro(x, r):
    """Quinas que ficam vivas: junta soldada das metades e furo das conexões."""
    return abs(r - 5.51) < 1e-6 or 50 < x < 51.4


def construir():
    m = Montagem('filtro_dml083s', PARAMETROS)
    p = m.p
    fim = p('x_fim')
    meia = FORA + [(48.9, 28.2), (50.68, 28.2)] + DENTRO[::-1]
    m.juntar('filtro_secador.carcaca_entrada', rev_x(meia, 1.6, encontro), 'pintura_preta', 'M')
    m.juntar('filtro_secador.carcaca_saida', rev_x(espelhar(meia), 1.6, encontro), 'pintura_preta', 'M')
    m.juntar('filtro_secador.cordao', rev_x([(49.1, 28.21), (49.6, 28.75), (51.8, 28.75), (52.3, 28.21)], 0.5), 'pintura_preta', 'I')
    for lado, f in (('entrada', lambda q: q), ('saida', espelhar)):
        toco = rev_x(f([(-p('toco'), p('ri_toco')), (-p('toco'), p('r_toco')), (2.6, p('r_toco')), (2.6, p('ri_toco')), (-9.0, p('ri_toco')), (-9.25, 4.3), (-9.75, 4.3), (-10.0, p('ri_toco'))]))
        m.juntar(f'filtro_secador.conexao_{lado}', toco, 'cobre', 'M')
    m.juntar('filtro_secador.nucleo', rev_x(NUCLEO, 1.2), 'nucleo', 'I')
    m.juntar('filtro_secador.manta', rev_x(MANTA, 1.0), 'manta', 'I')
    xp, passo = p('x_placa'), p('passo')
    placa = cilindro(V(xp, 0, 0), V(xp + 0.85, 0, 0), p('r_placa'))
    furos = []
    for i in range(-6, 7):
        for j in range(-6, 7):
            y, z = (i + 0.5 * (j % 2)) * passo, j * passo * math.sqrt(3) / 2
            if math.hypot(y, z) < p('r_placa') - 2.2:
                furos.append(cilindro(V(xp - 1, y, z), V(xp + 2, y, z), p('furo')))
    m.juntar('filtro_secador.placa', placa.cut(*furos), 'aco', 'I')
    # mola em calota rasa, recortada em cruz
    R, e = 55.0, p('mola_esp')
    calota = cq.Solid.makeSphere(R, V(8.25 + R, 0, 0), V(0, 0, 1), -90, 90, 360).cut(cq.Solid.makeSphere(R - e, V(8.25 + R, 0, 0), V(0, 0, 1), -90, 90, 360))
    b = p('mola_braco') / 2
    cruz = cq.Solid.makeBox(8, 2 * b, 39.2, V(7, -b, -19.6)).fuse(cq.Solid.makeBox(8, 39.2, 2 * b, V(7, -19.6, -b)))
    m.juntar('filtro_secador.mola', calota.intersect(cruz), 'inox', 'P')
    dentro = rev_x([(2.6, 0)] + DENTRO[1:] + espelhar(DENTRO[1:])[::-1] + [(fim - 2.6, 0)])
    total = dentro
    for i in ('mola', 'nucleo', 'manta', 'placa'):
        total = total.cut(m.pecas['filtro_secador.' + i].solido)
    antes = prisma([(-1, -40), (p('x_nucleo_fim'), -40), (p('x_nucleo_fim'), 40), (-1, 40)], -40, 40)
    cone = rev_x([(62.4, 0), (62.9, 1.8), (64.4, 2.9), (79.2, 7.7), (83.9, 15.5), (84.0, 0)])
    m.fluidos = {'filtro_secador.fluido.entrada_e_folga': total.intersect(antes).cut(cone), 'filtro_secador.fluido.cavidade': cone,
                 'filtro_secador.fluido.saida': total.cut(antes).cut(cone)}
    m.volume_interno = dentro
    m.nomes = NOMES
    return m
