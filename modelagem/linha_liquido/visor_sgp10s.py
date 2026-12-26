"""Visor de líquido Danfoss SGP 10s N (solda ODF 3/8 pol.), geometria própria.

Eixos em mm: x = tubo (sentido do fluxo), z = eixo do vidro (para cima), y = profundidade (o observador está em -y).
Origens: F ficha Danfoss AI556919029172en-000201; M medido por nós no CAD de envelope do SGP 10s I
(mesma linha da tabela de medidas do SGP 10s N); I inferido do corte da ficha, p. 11; E estimado; P proposto.
"""
import math

import cadquery as cq

from nucleo import V, Corte, Montagem, cilindro, mola, prisma, revolucao

PARAMETROS = {
    'L': (119.0, 'F', 'comprimento total; ficha p. 13'),
    'L1': (8.0, 'F', 'profundidade da bolsa de solda; ficha p. 13 (o SGN 10s é que tem 9 mm)'),
    'H': (24.0, 'F', 'altura total; o CAD mede 23,7 mm'),
    'H1': (15.0, 'F', 'do eixo do tubo ao topo; o CAD mede 14,8 mm'),
    'B1': (14.0, 'F', 'largura do corpo nas conexões'),
    'D': (27.0, 'F', 'diâmetro da cabeça; o CAD mede 26,5 mm sem os relevos'),
    'D1': (9.53, 'F', 'conexão de 3/8 pol.'),
    'r_inferior': (11.0, 'M', 'cilindro inferior do corpo'),
    'z_base': (-8.9, 'M', 'base do corpo'),
    'z_topo': (14.75, 'M', 'topo do corpo'),
    'r_alojamento': (10.2, 'M', 'alojamento do vidro'),
    'r_abertura': (8.85, 'M', 'abertura da borda rebatida'),
    'r_camara': (7.0, 'M', 'furo sob o vidro, por dentro da etiqueta'),
    'z_vidro': (6.6, 'M', 'face de baixo do vidro'),
    'z_vidro_topo': (12.6, 'M', 'face de cima do vidro'),
    'r_papel': (2.5, 'M', 'papel indicador'),
    'r_suporte': (3.37, 'M', 'suporte do indicador'),
    'ri_tubo': (3.76, 'M', 'raio interno do tubo do visor'),
    'z_fundo': (-7.0, 'I', 'fundo da câmara'),
    'r_passagem': (3.9, 'I', 'passagem no corpo de latão'),
    'z_suporte': (-1.6, 'I', 'extremidade inferior do suporte'),
    'r_guia': (1.9, 'I', 'guia da mola'),
    'x_tubo': (16.2, 'E', 'até onde o tubo entra no corpo'),
    'mola_voltas': (9, 'E', 'espiras da mola'),
    'mola_fio': (0.25, 'E', 'raio do fio da mola'),
}

NOMES = {
    'visor_liquido.corpo': 'Corpo',
    'visor_liquido.tubo_entrada': 'Tubo de entrada',
    'visor_liquido.tubo_saida': 'Tubo de saída',
    'visor_liquido.solda_entrada': 'Anel de solda (entrada)',
    'visor_liquido.solda_saida': 'Anel de solda (saída)',
    'visor_liquido.guia_mola': 'Guia da mola',
    'visor_liquido.mola': 'Mola',
    'visor_liquido.suporte_indicador': 'Suporte do indicador',
    'visor_liquido.papel_indicador': 'Papel indicador de umidade',
    'visor_liquido.etiqueta': 'Etiqueta de referência',
    'visor_liquido.vidro': 'Vidro',
    'visor_liquido.anel_ptfe': 'Anel de PTFE',
}


def arredondar(perfil, corte, viva=lambda x, r: False):
    """Troca cada quina fora do eixo por uma curva curta (corte em mm, até 45% do lado). Raio estimado: as fontes não o dão."""
    saida, n = [], len(perfil)
    for i, (x, r) in enumerate(perfil):
        (xa, ra), (xb, rb) = perfil[i - 1], perfil[(i + 1) % n]
        da, db = math.hypot(xa - x, ra - r), math.hypot(xb - x, rb - r)
        if r == 0 or min(da, db) < 1e-6 or viva(x, r):
            saida.append((x, r))
            continue
        ca, cb = min(corte, 0.45 * da) / da, min(corte, 0.45 * db) / db
        a, b = (x + (xa - x) * ca, r + (ra - r) * ca), (x + (xb - x) * cb, r + (rb - r) * cb)
        for k in range(5):
            t = k / 4
            saida.append(tuple((1 - t) ** 2 * a[j] + 2 * t * (1 - t) * (x, r)[j] + t * t * b[j] for j in (0, 1)))
    return saida


def rev_x(perfil, corte=0, viva=lambda x, r: False):
    """Revolução em torno do eixo do tubo; perfil [(x, r)]."""
    perfil = arredondar(perfil, corte, viva) if corte else perfil
    fio = cq.Wire.makePolygon([V(x, 0, r) for x, r in perfil], close=True)
    return cq.Solid.revolve(cq.Face.makeFromWires(fio), 360, V(0, 0, 0), V(1, 0, 0))


def arredondar_eixo(perfil, corte):
    """Mesmo arredondamento para perfis [(r, z)] em torno do eixo do vidro."""
    return [(r, z) for z, r in arredondar([(z, r) for r, z in perfil], corte)]


def construir():
    m = Montagem('visor_sgp10s', PARAMETROS)
    p = m.p
    tubo_ri, meio = p('ri_tubo'), p('L') / 2
    ext = revolucao(arredondar_eixo([(0, p('z_base')), (9.0, p('z_base')), (p('r_inferior'), -6.1), (p('r_inferior'), 2.2), (12.7, 2.2), (13.25, 2.7),
                     (13.25, 10.4), (12.75, 10.9), (12.75, 12.94), (10.17, p('z_topo')), (0, p('z_topo'))], 0.5))
    rb = p('B1') / 2
    ext = ext.fuse(rev_x([(-23.5, 0), (-23.5, 5.8), (-23.3, 6.0), (-16.5, 6.0), (-15.92, rb), (15.92, rb), (16.5, 6.0), (23.3, 6.0), (23.5, 5.8), (23.5, 0)], 0.3))
    ra, zt = p('r_alojamento'), p('z_vidro_topo')
    oco = revolucao([(0, p('z_fundo')), (p('r_camara') - 1.2, p('z_fundo')), (p('r_camara'), p('z_fundo') + 1.2), (p('r_camara'), 6.3), (ra, 6.3), (ra, zt + 0.05),
                     (9.55, zt + 0.05), (p('r_abertura'), 13.7), (8.95, 14.12), (9.85, 14.76), (0, 14.76)])
    passagem = cilindro(V(-24, 0, 0), V(24, 0, 0), p('r_passagem'))
    m.juntar('visor_liquido.corpo', ext.cut(oco).cut(passagem).cut(cilindro(V(-24, 0, 0), V(-p('x_tubo'), 0, 0), 4.765)).cut(cilindro(V(p('x_tubo'), 0, 0), V(24, 0, 0), 4.765)), 'latao', 'M')
    for lado, s in (('entrada', -1), ('saida', 1)):
        t = rev_x([(s * x, r) for x, r in ((p('x_tubo'), tubo_ri), (p('x_tubo'), 4.76), (47.5, 4.76), (51.4, 5.76), (meio - 0.2, 5.76), (meio, 5.56), (meio, 4.97),
                                           (meio - 0.2, 4.77), (meio - p('L1'), 4.77), (47.77, tubo_ri))], 0.35)
        m.juntar(f'visor_liquido.tubo_{lado}', t, 'cobre', 'M')
        m.juntar(f'visor_liquido.solda_{lado}', rev_x([(s * 23.5, 4.77), (s * 23.5, 5.7), (s * 23.95, 5.25), (s * 24.5, 4.77)]), 'prata', 'I')
    zs, rs, zv = p('z_suporte'), p('r_suporte'), p('z_vidro')
    sup = revolucao([(2.3, zs), (rs, zs), (rs, zv), (p('r_papel') + 0.02, zv), (p('r_papel') + 0.02, 6.33), (1.0, 6.33), (1.0, 5.2), (2.3, 5.2)])
    for y in (-1, 1):  # janelas por onde o fluido chega ao papel
        sup = sup.cut(cq.Solid.makeBox(1.6, 1.8, 0.75, V(-0.8, 2.35 if y > 0 else -4.15, 5.45)))
    m.juntar('visor_liquido.suporte_indicador', sup, 'plastico', 'I')
    m.juntar('visor_liquido.papel_indicador', cilindro(V(0, 0, 6.34), V(0, 0, zv), p('r_papel')), 'papel', 'M')
    m.juntar('visor_liquido.guia_mola', revolucao([(0, p('z_fundo')), (p('r_guia'), p('z_fundo')), (p('r_guia'), -1.9), (2.2, -1.9), (2.2, -1.2), (1.2, -1.2), (1.2, 0.6), (0, 0.6)]), 'latao', 'I')
    m.juntar('visor_liquido.mola', mola(0, 0, 1.75, -0.9, 4.9, p('mola_voltas'), p('mola_fio')), 'inox', 'E')
    m.juntar('visor_liquido.etiqueta', revolucao([(p('r_camara') + 0.02, 6.3), (9.85, 6.3), (9.85, zv - 0.01), (p('r_camara') + 0.02, zv - 0.01)]), 'etiqueta', 'M')
    m.juntar('visor_liquido.vidro', revolucao([(0, zv), (9.9, zv), (9.9, 11.95), (9.5, 12.28), (9.5, zt), (0, zt)]), 'vidro', 'M')
    m.juntar('visor_liquido.anel_ptfe', revolucao([(9.92, 10.96), (ra - 0.01, 10.96), (ra - 0.01, zt + 0.04), (9.52, zt + 0.04), (9.52, 12.3), (9.92, 11.97)]), 'ptfe', 'M')
    # volumes de fluido, para os motores científicos futuros: complemento exato dos sólidos
    livre = cilindro(V(-16.2, 0, 0), V(16.2, 0, 0), p('r_passagem')).fuse(revolucao([(0, p('z_fundo')), (5.8, p('z_fundo')), (7, p('z_fundo') + 1.2), (7, zv), (0, zv)]))
    for i in ('suporte_indicador', 'papel_indicador', 'guia_mola', 'mola', 'corpo'):
        livre = livre.cut(m.pecas['visor_liquido.' + i].solido)
    m.fluidos = {'visor_liquido.fluido.entrada': rev_x([(-51.5, 0), (-51.5, 4.77), (-47.77, tubo_ri), (-16.2, tubo_ri), (-16.2, 0)]),
                 'visor_liquido.fluido.camara': livre,
                 'visor_liquido.fluido.saida': rev_x([(51.5, 0), (51.5, 4.77), (47.77, tubo_ri), (16.2, tubo_ri), (16.2, 0)])}
    m.nomes = NOMES
    return m


MEIA = Corte(prisma([(-200, -80), (200, -80), (200, 0), (-200, 0)], -60, 60), [(V(0, 0, 0), V(0, 1, 0))])
BASE = Corte(prisma([(-200, -80), (200, -80), (200, 80), (-200, 80)], 0, 60), [(V(0, 0, 0), V(0, 0, 1))])
