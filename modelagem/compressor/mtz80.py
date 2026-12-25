"""Danfoss Maneurop MTZ80-9VI: modelo ILUSTRATIVO próprio (CadQuery/OCCT), em milímetros.

Hierarquia, identificadores, eixos e parâmetros do documento 19 (etapa 2B.4-A2). Medidas internas
são estimadas ou propostas: não são especificação da Danfoss. Nada aqui calcula refrigeração.
Referência: origem no eixo da carcaça, na base dos coxins; Z para cima; X no eixo do cilindro 1.
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import cadquery as cq

from nucleo import (V, Corte, Montagem, caixa_girada, cilindro, mola, pol, poligono_regular, prisma, revolucao, varrer)

PARAMETROS = {
    # nome: (valor, origem, nota) — F fabricante, M medido no STEP, C calculado, I inferido, E estimado, P proposto
    'deslocamento_cm3': (135.78, 'F', 'por rotação, dois cilindros'),
    'altura': (413.0, 'F', ''), 'diametro_externo': (288.0, 'F', ''),
    'h_succao': (265.0, 'F', ''), 'h_descarga': (74.0, 'F', ''),
    'r_molas': (117.5, 'M', 'raio dos pinos'), 'az_molas': ((45.0, 165.0, -75.0), 'M', ''),
    'D': (50.0, 'P', 'diâmetro do cilindro, parâmetro livre'), 'curso': (34.58, 'C', 'da cilindrada e de D'),
    'r': (17.29, 'C', 'raio da manivela'), 'L': (62.0, 'P', 'biela entre centros'),
    'hc': (25.0, 'P', 'pino ao topo'), 'saia': (17.5, 'P', ''), 'e_cab': (22.0, 'P', 'placa + cabeçote'), 'folga_pms': (0.5, 'P', ''),
    'alfa': ((0.0, 90.0), 'I', 'V a 90°'), 'h_cil': ((112.0, 96.0), 'P', 'altura dos eixos'),
    'nivel_oleo': (63.0, 'C', 'aproximado, sem submersos'),
    'estator_De': (150.0, 'E', ''), 'rotor_D': (70.0, 'E', ''), 'pacote_h': ((195.0, 290.0), 'E', ''),
    'silencioso_D': (43.0, 'E', ''),
}


def posicao_pino(m, i, theta):
    """Distância do pino do pistão ao eixo (§6.1 do documento 19)."""
    r, L = m.p('r'), m.p('L')
    phi = math.radians(theta - m.p('alfa')[i])
    return r * math.cos(phi) + math.sqrt(L * L - (r * math.sin(phi)) ** 2)


def poses(m, theta):
    """Posição de cada corpo móvel para o ângulo θ do virabrequim. Função pura."""
    r = m.p('r')
    px, py = r * math.cos(math.radians(theta)), r * math.sin(math.radians(theta))
    z = V(0, 0, 1)
    res = {'virabrequim': cq.Location(V(0, 0, 0), z, theta)}
    for i, (a, h) in enumerate(zip(m.p('alfa'), m.p('h_cil'))):
        x = posicao_pino(m, i, theta)
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        ang = math.degrees(math.atan2(x * s - py, x * c - px))
        res[f'biela_{i + 1}'] = cq.Location(V(px, py, h), z, ang)
        res[f'pistao_{i + 1}'] = cq.Location(V(x * c, x * s, h), z, a)
    return res


# ------------------------------------------------------------------ conjuntos
def _carcaca(m):
    inf = [(0, 12), (30, 13.5), (60, 18), (90, 27), (110, 32), (125, 39), (136, 48), (140.9, 62), (140.9, 152),
           (138.2, 152), (138.2, 62), (134, 50), (125, 41.7), (110, 36), (90, 30), (60, 20.9), (30, 16.4), (0, 14.9)]
    sup = [(143.9, 138), (143.9, 362), (142, 372), (132, 382), (112, 389.5), (90, 397), (60, 405), (30, 411.5), (0, 413.4),
           (0, 410.4), (30, 408.9), (60, 404.4), (90, 396.8), (110, 389.8), (125, 383.6), (137, 372), (140.9, 362), (140.9, 138)]
    m.juntar('compressor.carcaca.inferior', revolucao(inf), 'pintura', 'M')
    m.juntar('compressor.carcaca.superior', revolucao(sup), 'pintura', 'M')
    m.juntar('compressor.carcaca.solda', revolucao([(143.9, 140), (147.1, 142), (147.1, 148), (143.9, 150)]), 'aco_escuro', 'M')
    m.juntar('compressor.carcaca.base', revolucao([(100, 23), (130, 23), (130, 27.5), (100, 27.5)]).cut(m.pecas['compressor.carcaca.inferior'].solido), 'aco_escuro', 'E')
    for n, a in enumerate(m.p('az_molas'), 1):
        pe = caixa_girada(a, 120, 172, -24, 24, 20, 27).cut(m.pecas['compressor.carcaca.inferior'].solido)
        m.juntar(f'compressor.carcaca.pe_{n}', pe, 'aco_escuro', 'M')
        m.juntar(f'compressor.carcaca.coxim_{n}', cilindro(pol(157, a, 0), pol(157, a, 20), 16), 'borracha', 'M')
        m.juntar(f'compressor.carcaca.pe_{n}', poligono_regular(pol(157, a, 27), pol(157, a, 34), 7), 'aco', 'E')
    for ident, a, h in (('conexao_succao', -163, m.p('h_succao')), ('conexao_descarga', -165, m.p('h_descarga'))):
        m.juntar(f'compressor.carcaca.{ident}', cilindro(pol(143.9 if h > 150 else 140.9, a, h), pol(155, a, h), 17, 12), 'latao', 'M')
        m.juntar(f'compressor.carcaca.{ident}', poligono_regular(pol(155, a, h), pol(167, a, h), 21).cut(cilindro(pol(150, a, h), pol(170, a, h), 12)), 'latao', 'M')
    # altura do fabricante (h 68); o azimute não está nos documentos 18 e 19 (proposto, a confirmar)
    m.juntar('compressor.carcaca.conexao_equalizacao', cilindro(pol(140.9, -105, 68), pol(156, -105, 68), 9, 6), 'latao', 'P')
    m.juntar('compressor.carcaca.schrader', cilindro(pol(143.9, -125, 252), pol(163, -125, 252), 6, 2), 'latao', 'M')
    m.juntar('compressor.carcaca.visor_oleo', cilindro(pol(140.9, -45, 64), pol(150, -45, 64), 19, 13), 'latao', 'M')
    m.juntar('compressor.carcaca.visor_oleo.vidro', cilindro(pol(142, -45, 64), pol(147, -45, 64), 13), 'vidro', 'M')
    m.juntar('compressor.carcaca.poco_aquecedor_ptc', cilindro(pol(98, 15, 51), pol(138.2, 15, 51), 9, 7), 'aco_escuro', 'M')
    m.juntar('compressor.carcaca.olhal', varrer([pol(144, 18, 345), pol(158, 18, 362), pol(158, 18, 384), pol(150, 18, 396), pol(138, 18, 384)], 4), 'aco_escuro', 'M')
    m.juntar('compressor.carcaca.caixa_terminal', caixa_girada(-127, 144, 186, -42, 42, 36, 127), 'preto', 'M')
    m.juntar('compressor.carcaca.terminal_hermetico', cilindro(pol(120, -127, 98), pol(144, -127, 98), 16, 10), 'aco', 'M')
    lat = V(-math.sin(math.radians(-127)), math.cos(math.radians(-127)), 0)
    for k in range(3):
        d = math.radians(120 * k + 90)
        o = lat * (6 * math.cos(d)) + V(0, 0, 6 * math.sin(d))
        m.juntar('compressor.carcaca.terminal_hermetico', cilindro(pol(108, -127, 98) + o, pol(146, -127, 98) + o, 1.8), 'aco', 'M')


def _suspensao_e_bloco(m):
    D = m.p('D')
    for n, a in enumerate(m.p('az_molas'), 1):
        c = pol(m.p('r_molas'), a, 0)
        em = lambda h: V(c.x, c.y, h)
        m.juntar(f'compressor.suspensao.pino_{n}', cilindro(em(38), em(78), 8), 'aco', 'M')
        m.juntar(f'compressor.suspensao.pino_{n}', cilindro(em(42), em(47), 20, 8), 'aco', 'I')
        m.juntar(f'compressor.suspensao.mola_{n}', mola(c.x, c.y, 15.5, 50, 105, 6.5, 2.9), 'mola', 'E')
        m.juntar(f'compressor.bloco.assento_mola_{n}', cilindro(em(108), em(116), 20), 'bloco', 'I')
        m.juntar(f'compressor.bloco.assento_mola_{n}', caixa_girada(a, 46, 108, -9, 9, 108, 116), 'bloco', 'I')
        m.juntar(f'compressor.bloco.assento_mola_{n}', poligono_regular(em(116), em(123), 8), 'bloco', 'I')
    m.juntar('compressor.suspensao.batente_superior', cilindro(V(0, 0, 362), V(0, 0, 368), 14, 9), 'aco_escuro', 'I')
    def aliviar(solido):  # a saia do pistão chega a u = L − r − saia ≈ 27 mm no ponto morto inferior
        for a, h in zip(m.p('alfa'), m.p('h_cil')):
            solido = solido.cut(cilindro(pol(26, a, h), pol(62, a, h), D / 2 + 0.6))
        return solido

    m.juntar('compressor.bloco.mancal_inferior', aliviar(revolucao([(14.2, 34), (30, 34), (33, 40), (33, 62), (44, 66), (44, 80), (14.2, 80)])), 'bloco', 'I')
    m.juntar('compressor.bloco.mancal_inferior.bucha', cilindro(V(0, 0, 40), V(0, 0, 80), 14.2, 12.7), 'latao', 'P')
    camara = revolucao([(40, 66), (48, 66), (48, 134), (40, 134)])
    for a, h in zip(m.p('alfa'), m.p('h_cil')):  # passagens das bielas e pistões
        camara = camara.cut(cilindro(V(0, 0, h), pol(62, a, h), D / 2 + 0.05))
    m.juntar('compressor.bloco', camara, 'bloco', 'I')
    m.juntar('compressor.bloco.mancal_superior', aliviar(revolucao([(15.6, 126), (44, 126), (48, 134), (48, 139.5), (15.6, 139.5)])), 'bloco', 'I')
    m.juntar('compressor.bloco.mancal_superior.bucha', cilindro(V(0, 0, 127), V(0, 0, 139), 15.6, 14.1), 'latao', 'P')
    face = m.p('r') + m.p('L') + m.p('hc') + m.p('folga_pms')
    for n, (a, h) in enumerate(zip(m.p('alfa'), m.p('h_cil')), 1):
        furo = cilindro(pol(34, a, h), pol(face + 2, a, h), D / 2 + 0.05)
        camisa = cilindro(pol(44, a, h), pol(face, a, h), 32).fuse(caixa_girada(a, face - 8, face, -35, 35, h - 35, h + 35)).cut(furo).clean()
        m.juntar(f'compressor.bloco.cilindro_{n}', camisa, 'bloco', 'P')


def _eixo_bielas_pistoes(m):
    r, L, D = m.p('r'), m.p('L'), m.p('D')
    girar = 'virabrequim'
    eixo = cilindro(V(0, 0, 18), V(0, 0, 81), 12.6)
    for h0, h1 in ((81, 88.5), (119.5, 126)):
        pts = [(19 * math.cos(math.pi / 2 + math.pi * k / 16), 19 * math.sin(math.pi / 2 + math.pi * k / 16)) for k in range(17)]
        pts += [(r + 17 * math.cos(-math.pi / 2 + math.pi * k / 16), 17 * math.sin(-math.pi / 2 + math.pi * k / 16)) for k in range(17)]
        eixo = eixo.fuse(prisma(pts, h0, h1))
    eixo = eixo.fuse(cilindro(V(0, 0, 126), V(0, 0, 141), 14)).fuse(cilindro(V(0, 0, 141), V(0, 0, 302), 12.5))
    m.juntar('compressor.virabrequim_conjunto.virabrequim', eixo.clean(), 'eixo', 'P', girar)
    m.juntar('compressor.virabrequim_conjunto.virabrequim.moente', cilindro(V(r, 0, 88), V(r, 0, 120), 13.5), 'moente', 'E', girar)
    pts = [(16 * math.cos(math.radians(85)), 16 * math.sin(math.radians(85)))]
    pts += [(45 * math.cos(math.radians(115 + 130 * k / 20)), 45 * math.sin(math.radians(115 + 130 * k / 20))) for k in range(21)]
    pts += [(16 * math.cos(math.radians(275)), 16 * math.sin(math.radians(275)))]
    m.juntar('compressor.virabrequim_conjunto.contrapeso', prisma(pts, 144, 157).cut(cilindro(V(0, 0, 143), V(0, 0, 158), 12.5)), 'contrapeso', 'E', girar)
    pescador = cilindro(V(0, 0, 20), V(0, 0, 34), 17, 12.6).fuse(cilindro(V(0, 0, 20), V(0, 0, 18), 12.6))
    m.juntar('compressor.virabrequim_conjunto.pescador_oleo', pescador, 'contrapeso', 'I', girar)
    for h0, h1, raio, v, fio_r in ((36, 79, 12.0, 2.2, 0.65), (143, 193, 13.0, 2.2, 0.9), (293, 301, 13.0, 0.4, 0.9)):
        m.juntar('compressor.virabrequim_conjunto.virabrequim.canal_oleo', mola(0, 0, raio, h0, h1, v, fio_r), 'oleo_fio', 'I', girar)
    for n in (1, 2):
        biela, pistao = f'biela_{n}', f'pistao_{n}'
        cabeca = cilindro(V(0, 0, -6.8), V(0, 0, 6.8), 20, 13.6)
        pe = cilindro(V(L, 0, -6.5), V(L, 0, 6.5), 10.5, 7.1)
        haste = prisma([(18, 9.5), (28, 6), (48, 5), (L - 8.5, 7), (L - 8.5, -7), (48, -5), (28, -6), (18, -9.5)], -4.5, 4.5)
        corpo = cabeca.fuse(pe).fuse(haste.cut(cilindro(V(0, 0, -9), V(0, 0, 9), 13.6)).cut(cilindro(V(L, 0, -9), V(L, 0, 9), 7.1))).clean()
        m.juntar(f'compressor.{biela}', corpo, 'biela', 'P', biela)
        for s in (-1, 1):
            m.juntar(f'compressor.{biela}.parafuso', poligono_regular(V(-13, 11 * s, 0), V(-18, 11 * s, 0), 3.2), 'contrapeso', 'E', biela)
        corpo = cilindro(V(-m.p('saia'), 0, 0), V(m.p('hc'), 0, 0), D / 2 - 0.08)
        corpo = corpo.cut(cilindro(V(-m.p('saia') - 1, 0, 0), V(13, 0, 0), 19))
        corpo = corpo.cut(cilindro(V(0, 0, -30), V(0, 0, 30), 7.05)).cut(cilindro(V(16.5, 0, 0), V(19.7, 0, 0), 28, 23.2))
        m.juntar(f'compressor.{pistao}', corpo, 'pistao', 'P', pistao)
        m.juntar(f'compressor.{pistao}.anel', cilindro(V(16.7, 0, 0), V(19.5, 0, 0), D / 2 - 0.05, 23.25), 'contrapeso', 'E', pistao)
        m.juntar(f'compressor.{pistao}.pino', cilindro(V(0, 0, -20.5), V(0, 0, 20.5), 7, 3.5), 'eixo', 'E', pistao)
        for s in (-1, 1):
            m.juntar(f'compressor.{pistao}.tampao_pino', cilindro(V(0, 0, 20.6 * s), V(0, 0, 22.6 * s), 7), 'latao', 'E', pistao)


def _cabecotes(m):
    face = m.p('r') + m.p('L') + m.p('hc') + m.p('folga_pms')
    for n, (a, h) in enumerate(zip(m.p('alfa'), m.p('h_cil')), 1):
        base = f'compressor.cabecote_{n}'
        u = lambda x: pol(x, a, h)
        lado = V(-math.sin(math.radians(a)), math.cos(math.radians(a)), 0)
        em = lambda x, v, w: u(x) + lado * v + V(0, 0, w)
        furo = lambda x0, x1, v, w, r, ri=0.0: cilindro(em(x0 - 2, v, w), em(x1 + 2, v, w), r, ri)
        placa = lambda x0, x1, meia: caixa_girada(a, x0, x1, -meia, meia, h - meia, h + meia)
        m.juntar(f'{base}.junta', placa(face, face + 1, 34).cut(furo(face, face + 1, 0, 0, 24)), 'preto', 'I')
        m.juntar(f'{base}.espacador_succao', placa(face + 1, face + 3.4, 33).cut(furo(face + 1, face + 3.4, 0, 0, 24)), 'aco', 'I')
        m.juntar(f'{base}.valvula_succao', cilindro(u(face + 3.4), u(face + 4.1), 23.5, 15.5), 'valvula', 'I')
        x0, x1 = face + 4.1, face + 8.6
        externa = placa(x0, x1, 33).cut(furo(x0, x1, 0, 0, 14))
        for k in range(8):
            ang = math.pi / 4 * k
            externa = externa.cut(furo(x0, x1, 19.5 * math.cos(ang), 19.5 * math.sin(ang), 3.2))
        m.juntar(f'{base}.placa_valvulas.placa_externa', externa, 'aco_escuro', 'I')
        m.juntar(f'{base}.placa_valvulas.placa_interna', cilindro(u(x0), u(x1), 14).cut(furo(x0, x1, 0, 0, 9, 5.5)), 'aco', 'I')
        for k, ang in enumerate((math.pi / 4, math.pi * 3 / 4, math.pi * 5 / 4, math.pi * 7 / 4), 1):
            m.juntar(f'{base}.placa_valvulas.rebite_{k}', cilindro(em(x1, 12 * math.cos(ang), 12 * math.sin(ang)), em(x1 + 0.6, 12 * math.cos(ang), 12 * math.sin(ang)), 1.8), 'latao', 'I')
        m.juntar(f'{base}.valvula_descarga', cilindro(u(face + 9.2), u(face + 10), 10.2, 4), 'valvula', 'I')
        helice = mola(0, 0, 7.5, 0, 3.0, 2.5, 0.8).rotate(V(0, 0, 0), V(0, 1, 0), 90).rotate(V(0, 0, 0), V(0, 0, 1), a).translate(u(face + 10.8))
        m.juntar(f'{base}.valvula_descarga.mola', helice, 'aco', 'I')
        m.juntar(f'{base}.valvula_descarga.alojamento', cilindro(u(face + 14.6), u(face + 16.2), 14, 3), 'aco', 'I')
        tampa = placa(face + 12.2, face + m.p('e_cab'), 35).cut(cilindro(u(face + 8), u(face + 18), 18))
        m.juntar(f'{base}.junta_tampa', placa(face + 8.6, face + 12.2, 34).cut(furo(face + 8.6, face + 12.2, 0, 0, 18)), 'preto', 'I')
        m.juntar(f'{base}.tampa', tampa, 'bloco', 'P')
        fim = face + m.p('e_cab')
        for k, (v, w) in enumerate(((-28, -28), (28, -28), (-28, 28), (28, 28), (0, -29), (0, 29)), 1):
            m.juntar(f'{base}.parafuso_{k}', poligono_regular(em(fim, v, w), em(fim + 5, v, w), 4.6), 'contrapeso', 'E')


def _motor(m):
    h0, h1 = m.p('pacote_h')
    re = m.p('estator_De') / 2
    pts = []
    for k in range(24):
        a = 15 * k
        for da, r in ((0, 36), (4.0, 36), (4.6, 39), (2.6, 56), (12.4, 56), (10.4, 39), (11.0, 36)):
            pts.append((r * math.cos(math.radians(a + da)), r * math.sin(math.radians(a + da))))
    pacote = cilindro(V(0, 0, h0), V(0, 0, h1), re).cut(prisma(pts, h0 - 1, h1 + 1))
    m.juntar('compressor.motor.estator.pacote', pacote, 'chapas', 'E')
    for k in range(24):
        a = 15 * k + 7.5
        barra = prisma([(r * math.cos(math.radians(a + d)), r * math.sin(math.radians(a + d))) for r, d in ((40, -3.4), (55, -4.6), (55, 4.6), (40, 3.4))], h0 - 2, h1 + 2)
        m.juntar('compressor.motor.estator.enrolamento_ranhuras', barra, 'cobre', 'E')
    m.juntar('compressor.motor.estator.enrolamento_superior', revolucao([(41, 292), (68, 292), (64, 320), (56, 328), (46, 322)]), 'envoltoria_cobre', 'E')
    m.juntar('compressor.motor.estator.enrolamento_inferior', revolucao([(41, 193), (68, 193), (64, 170), (56, 162), (46, 166)]), 'envoltoria_cobre', 'E')
    rr = m.p('rotor_D') / 2
    m.juntar('compressor.motor.rotor', revolucao([(12.6, 197), (rr, 197), (rr, 288), (12.6, 288)]), 'chapas', 'E', 'virabrequim')
    for a0, a1 in ((188, 197), (288, 297)):
        m.juntar('compressor.motor.rotor.gaiola', revolucao([(18, a0), (33, a0), (33, a1), (18, a1)]), 'alu_usinado', 'E', 'virabrequim')
    suporte = revolucao([(52, 139.5), (80, 139.5), (80, 150), (74, 160), (58, 160), (52, 150)])
    for n, a in enumerate((135, 225, 315, 45), 1):
        suporte = suporte.cut(cilindro(pol(78, a, 130), pol(78, a, 200), 4.1))
        m.juntar(f'compressor.motor.parafuso_{n}', cilindro(pol(78, a, 140), pol(78, a, 298), 4).fuse(poligono_regular(pol(78, a, 298), pol(78, a, 305), 7)), 'aco', 'I')
        aba = caixa_girada(a, 74, 84, -8, 8, 284, 290).cut(cilindro(pol(78, a, 270), pol(78, a, 300), 4.1)).cut(pacote)
        m.juntar('compressor.motor.estator.abas', aba, 'contrapeso', 'I')
    m.juntar('compressor.motor.suporte', suporte, 'bloco', 'I')
    m.juntar('compressor.motor.protetor', caixa_girada(130, 46, 66, -13, 13, 329, 341), 'preto', 'I')
    for k in range(3):
        pts = [pol(60, 138 + 4 * k, 326), pol(92, 170 + 4 * k, 300 - 4 * k), pol(100, 205 + 3 * k, 200), pol(100, 228 + 2 * k, 122), pol(108, 233, 100 + 4 * k)]
        m.juntar('compressor.motor.chicote', varrer(pts, 1.8), 'isolante' if k != 1 else 'preto', 'I')


def _descarga_e_oleo(m):
    rs = m.p('silencioso_D') / 2
    for n, a in enumerate(m.p('alfa'), 1):
        ident = f'compressor.descarga_interna.silencioso_{n}'
        c = pol(105, a, 0)
        perfil = [(0, 157), (12, 158), (19, 163), (rs, 172), (rs, 285), (19, 294), (12, 299), (0, 300), (0, 297.5), (11, 297), (17, 292), (rs - 2.2, 285), (rs - 2.2, 172), (17, 165), (11, 161), (0, 159.5)]
        m.juntar(ident, revolucao(perfil, (c.x, c.y)), 'silencioso', 'E')
        for h in (178, 278):
            m.juntar(ident, cilindro(V(c.x, c.y, h), V(c.x, c.y, h + 5), rs + 1.2, rs), 'silencioso', 'E')
        if n == 1:
            m.juntar(f'{ident}.tubo_interno', cilindro(V(c.x, c.y, 148), V(c.x, c.y, 240), 6.5, 5), 'tubo', 'I')
            for h in (195, 245):
                m.juntar(f'{ident}.chicana', cilindro(V(c.x, c.y, h), V(c.x, c.y, h + 2.5), rs - 2.3, 7), 'aco', 'I')
        h = m.p('h_cil')[n - 1]
        lado = V(-math.sin(math.radians(a)), math.cos(math.radians(a)), 0) * (-1 if n == 1 else 1)
        m.juntar(f'{ident}.entrada', varrer([pol(120, a, h - 14) + lado * 34, pol(120, a, h - 10) + lado * 46, pol(117, a, 138) + lado * 42, pol(108, a, 150) + lado * 16, V(c.x, c.y, 159)], 6.5), 'tubo', 'I')
    coletor = pol(100, 140, 368)
    for n, a in enumerate(m.p('alfa'), 1):
        meio = (a + 140) / 2
        m.juntar('compressor.descarga_interna.tubo_descarga', varrer([pol(105, a, 299), pol(105, a, 345), pol(101, a + 6, 368), pol(88, meio, 377), coletor], 6.4), 'tubo', 'I')
    m.juntar('compressor.descarga_interna.coletor', cilindro(coletor - V(0, 0, 16), coletor + V(0, 0, 10), 11), 'latao', 'I')
    caminho = [coletor - V(0, 0, 14), pol(112, 143, 330), pol(115, 144, 240), pol(115, 144, 147), pol(105, 146, 85), pol(84, 135, 57), pol(66, 95, 52),
               pol(63, 45, 52), pol(64, 0, 52), pol(64, -45, 52), pol(68, -90, 52), pol(84, -125, 57), pol(108, -150, 68), pol(134, -165, 74), pol(150, -165, 74)]
    m.juntar('compressor.descarga_interna.tubo_descarga', varrer(caminho, 6.4), 'tubo', 'M')
    base = pol(105, 0, 262) + V(0, rs, 0)
    m.juntar('compressor.descarga_interna.valvula_alivio', poligono_regular(base, base + V(0, 8, 0), 9), 'latao', 'I')
    m.juntar('compressor.descarga_interna.valvula_alivio', cilindro(base + V(0, 8, 0), base + V(0, 22, 0), 7), 'latao', 'I')
    nivel = m.p('nivel_oleo')
    oleo = revolucao([(0, 15.1), (30, 16.6), (60, 21.1), (90, 30.2), (110, 36.2), (125, 41.9), (133.8, 50), (137.9, nivel - 1), (138.1, nivel), (0, nivel)])
    for ident in ('compressor.bloco.mancal_inferior', 'compressor.virabrequim_conjunto.virabrequim'):
        oleo = oleo.cut(cilindro(V(0, 0, 17), V(0, 0, nivel + 1), 33 if 'mancal' in ident else 12.7))
    m.juntar('compressor.carter.oleo', oleo, 'oleo', 'C')


def _trajetos(m):
    """Caminhos para desenho (gás e óleo). São anotação, não simulação de escoamento."""
    s = [[pol(182, -163, 265), pol(150, -163, 265), pol(122, -163, 266), pol(104, -163, 282)],
         [pol(108, -150, 282), pol(100, -122, 324), pol(80, -95, 354), pol(46, -85, 360), pol(34, -78, 346)],
         [pol(108, 170, 282), pol(100, 152, 322), pol(78, 135, 352), pol(45, 145, 360), pol(36, 150, 346)],
         [pol(60, -34, 362), pol(98, -30, 330), pol(100, -28, 240), pol(98, -18, 185), pol(96, 2, 172)]]
    for i, (a, h) in enumerate(zip(m.p('alfa'), m.p('h_cil'))):
        k = 1 if a == 0 else -1
        s.append([pol(90, a + k * 42, 192), pol(106, a + k * 32, 170), pol(112, a + k * 24, h + 36), pol(108, a + k * 19, h + 12)])
    d = [[pol(105, 0, 240), pol(105, 0, 266), pol(105, 0, 292)],
         [pol(124, 144, 232), pol(124, 144, 206), pol(124, 144, 180)],
         [pol(64, 80, 66), pol(64, 62, 66), pol(64, 46, 66)],
         [pol(64, 6, 66), pol(64, -12, 66), pol(64, -30, 66)],
         [pol(172, -165, 74), pol(188, -165, 74), pol(206, -165, 74)]]
    m.trajetos = [{'linha': 'linha_succao', 'pontos': [(p.x, p.y, p.z) for p in c]} for c in s]
    m.trajetos += [{'linha': 'linha_descarga', 'pontos': [(p.x, p.y, p.z) for p in c]} for c in d]


def montar():
    m = Montagem('compressor.mtz80_9vi', PARAMETROS)
    for passo in (_carcaca, _suspensao_e_bloco, _eixo_bielas_pistoes, _cabecotes, _motor, _descarga_e_oleo, _trajetos):
        passo(m)
    for n in (1, 2):
        m.juntas[f'biela_{n}'] = {'tipo': 'plana', 'eixo': (0, 0, 1), 'depende_de': 'theta'}
        m.juntas[f'pistao_{n}'] = {'tipo': 'prismatica', 'azimute': m.p('alfa')[n - 1], 'depende_de': 'theta'}
    m.juntas['virabrequim'] = {'tipo': 'rotativa', 'eixo': (0, 0, 1), 'origem': (0, 0, 0), 'gl': 'theta'}
    return m


def ancoras(m, theta):
    """Pontos de chamada de rótulos, em mm."""
    ps = poses(m, theta)
    r = m.p('r')
    a = {}
    for n, (al, h) in enumerate(zip(m.p('alfa'), m.p('h_cil')), 1):
        x = posicao_pino(m, n - 1, theta)
        lado = V(-math.sin(math.radians(al)), math.cos(math.radians(al)), 0) * (1 if n == 1 else -1)
        a[f'pistao_{n}'] = pol(x + 14, al, h + 2) + lado * 12
        px, py = r * math.cos(math.radians(theta)), r * math.sin(math.radians(theta))
        a[f'biela_{n}'] = V((px + x * math.cos(math.radians(al))) / 2, (py + x * math.sin(math.radians(al))) / 2, h + 5)
        a[f'cilindro_{n}'] = pol(66, al, h) + lado * 31
        a[f'cabecote_{n}'] = pol(124, al, h + (22 if n == 2 else -6)) + lado * (-22)
        a[f'valvulas_{n}'] = pol(111, al, h) + lado * 14
    th = math.radians(theta)
    a.update({
        'moente': V(r * math.cos(th), r * math.sin(th), 121), 'contrapeso': pol(36, theta + 180, 157),
        'eixo': pol(12.5, 45, 299), 'canal_oleo': pol(14, 45, 172), 'pescador': pol(17, 45, 28), 'oleo': pol(125, -20, 63),
        'mola_1': pol(117.5, 45, 78), 'mola_2': pol(117.5, 165, 78), 'mola_3': pol(117.5, -75, 78),
        'estator': pol(75, 118, 245), 'enrolamento': pol(58, 135, 318), 'rotor': pol(35, 82, 250), 'protetor': pol(55, 130, 342),
        'suporte': pol(80, 135, 150), 'silencioso_1': pol(127, 0, 225), 'silencioso_2': pol(105, 90, 270) + V(0, 20, 0),
        'valvula_alivio': pol(105, 0, 262) + V(0, 39, 0), 'coletor': pol(100, 140, 368), 'tubo_descarga': pol(115, 144, 240), 'laco': pol(64, 45, 52),
        'succao': pol(150, -163, 265), 'descarga': pol(188, -165, 74), 'gas_succao': pol(100, -122, 324), 'gas_motor': pol(100, -28, 250),
        'mancal_inferior': pol(33, 45, 52),
    })
    return a


# ------------------------------------------------------------------ vistas
# Setores abertos na vista em corte (graus); o Blender usa os mesmos para os detalhes visuais.
SETORES = {'carcaca': (-34, 112), 'estator': (-8, 98), 'rotor': (8, 82), 'suporte': (-30, 120), 'camara': (-40, 130)}


def cortes_da_vista(m, vista):
    """Devolve função id -> lista de cortes (None = peça fora da vista)."""
    h1, h2 = m.p('h_cil')
    if vista in ('hero', 'hibrido'):
        frente, oleo = Corte.setor(*SETORES['carcaca'], h0=37), Corte.setor(*SETORES['carcaca'], h0=37)
        motor, rotor, suporte = Corte.setor(*SETORES['estator'], 150, 345), Corte.setor(*SETORES['rotor'], 170, 310), Corte.setor(*SETORES['suporte'], 100, 200)
        camara, sup = Corte.setor(*SETORES['camara'], 80, 200), Corte.setor(*SETORES['suporte'], 100, 200)
        c1, c2 = Corte.acima(h1, 0, 28, 145), Corte.acima(h2, 90, 28, 145)
        sil = Corte(caixa_girada(0, 105, 150, -40, 40, 150, 310), [(V(105, 0, 0), V(1, 0, 0))])

        def f(i):
            if i.startswith(('compressor.carcaca.inferior', 'compressor.carcaca.superior', 'compressor.carcaca.solda', 'compressor.carcaca.olhal', 'compressor.carcaca.poco')):
                return [frente]
            if i == 'compressor.carter.oleo':
                return [oleo]
            if i == 'compressor.motor.parafuso_4':
                return None
            if i.startswith(('compressor.motor.estator', 'compressor.motor.protetor')):
                return [motor]
            if i.startswith('compressor.motor.rotor'):
                return [rotor]
            if i == 'compressor.motor.suporte':
                return [suporte]
            if i == 'compressor.bloco':
                return [camara]
            if i.startswith('compressor.bloco.mancal_superior'):
                return [sup]
            if i.startswith(('compressor.cabecote_1', 'compressor.bloco.cilindro_1')):
                return [c1]
            if i.startswith('compressor.bloco.cilindro_2'):
                return [c2]
            if i.startswith('compressor.descarga_interna.silencioso_1') and not i.endswith(('tubo_interno', 'chicana', 'entrada')):
                return [sil]
            return []
        return f
    if vista in ('planta', 'tecnico_a'):
        corte = Corte.acima(104)

        def f(i):
            if i.startswith(('compressor.motor', 'compressor.carcaca.superior', 'compressor.carcaca.solda', 'compressor.carcaca.olhal', 'compressor.carcaca.conexao_succao', 'compressor.carcaca.schrader')):
                return None
            if i.startswith('compressor.descarga_interna') and 'tubo_descarga' not in i:
                return None
            if vista == 'planta' and i == 'compressor.carter.oleo':
                return None
            if i.startswith(('compressor.bloco.assento_mola', 'compressor.virabrequim_conjunto.contrapeso')):
                return []
            return [corte]
        return f
    if vista == 'mecanismo':  # planta para animação: peças móveis inteiras, estáticas cortadas
        h1, h2 = m.p('h_cil')
        baixo = Corte.acima(104)

        def f(i):
            if i.startswith(('compressor.motor', 'compressor.descarga_interna', 'compressor.carcaca.superior', 'compressor.carcaca.solda', 'compressor.carcaca.olhal', 'compressor.carcaca.conexao_succao', 'compressor.carcaca.schrader', 'compressor.bloco.mancal_superior', 'compressor.carter.oleo', 'compressor.suspensao.batente')):
                return None
            if i.endswith(('canal_oleo', 'pescador_oleo', 'tampao_pino')):
                return None
            for n, h in ((1, h1), (2, h2)):
                if i.startswith((f'compressor.cabecote_{n}', f'compressor.bloco.cilindro_{n}')):
                    return [Corte.acima(h)]
                if i in (f'compressor.pistao_{n}', f'compressor.pistao_{n}.anel'):
                    return [Corte.acima(h)]
                if i == f'compressor.pistao_{n}.pino':
                    return [Corte.acima(h + 8)]
            if i.startswith(('compressor.biela', 'compressor.virabrequim_conjunto.contrapeso', 'compressor.virabrequim_conjunto.virabrequim.moente', 'compressor.bloco.assento_mola')):
                return []
            if i == 'compressor.virabrequim_conjunto.virabrequim':
                return [Corte.acima(119)]
            if i == 'compressor.bloco':
                return [Corte.acima(h2)]
            return [baixo]
        return f
    if vista == 'tecnico_xz':  # remove a metade y < 0: o observador olha no sentido +Y
        corte = Corte(prisma([(-420, -420), (420, -420), (420, 0), (-420, 0)], -60, 520), [(V(0, 0, 0), V(0, 1, 0))])
        return lambda i: [corte]
    return lambda i: []
