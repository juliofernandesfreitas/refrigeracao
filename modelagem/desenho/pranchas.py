"""Monta as pranchas das propostas 2 e 3: imagens do Blender + rótulos vetoriais.

uso: python pranchas.py <pasta_dos_renders>   (grava realista.svg e hibrido.svg na mesma pasta)
Os rótulos usam os pontos projetados pelo Blender (arquivos .json ao lado de cada PNG).
"""
import base64
import json
import os
import sys

PASTA = sys.argv[1]
AVISO = 'Geometria própria (CadQuery/OCCT). Medidas internas estimadas ou propostas. Representação ilustrativa: não é simulação física nem desenho de fabricação.'


def img(nome, x, y, w, h):
    with open(os.path.join(PASTA, nome), 'rb') as f:
        d = base64.b64encode(f.read()).decode()
    return f'<image x="{x}" y="{y}" width="{w}" height="{h}" href="data:image/png;base64,{d}"/>'


def pontos(nome):
    with open(os.path.join(PASTA, nome + '.json')) as f:
        return json.load(f)


def texto(x, y, t, tam=20, cor='#fff', ancora='start', peso='normal'):
    return f'<text x="{x}" y="{y}" font-size="{tam}" fill="{cor}" text-anchor="{ancora}" font-weight="{peso}">{t}</text>'


def inicio(w, h, c0, c1):
    return [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Arial,Helvetica,sans-serif">',
            f'<defs><radialGradient id="f" cx="42%" cy="42%" r="75%"><stop offset="0" stop-color="{c0}"/><stop offset="1" stop-color="{c1}"/></radialGradient></defs>',
            f'<rect width="{w}" height="{h}" fill="url(#f)"/>']


def distribuir(itens, y0, y1, passo):
    """Afasta rótulos empilhados, mantendo a ordem vertical."""
    itens.sort(key=lambda i: i[0])
    ys = []
    for y, *_ in itens:
        ys.append(max(y, ys[-1] + passo if ys else y0))
    for i in range(len(ys) - 1, -1, -1):
        limite = y1 if i == len(ys) - 1 else ys[i + 1] - passo
        ys[i] = min(ys[i], limite)
    return ys


def hibrido():
    pt = pontos('hibrido')
    k = 1080 / pt['w']
    ix, iy, iw, ih = 410, 100, 1080, pt['h'] * k
    o = inicio(2400, 1940, '#1d3b63', '#060b16')
    o.append(img('hibrido.png', ix, iy, iw, ih))
    o.append(texto(40, 56, 'PROPOSTA 3 · Visualização híbrida — realismo com leitura didática', 36, '#fff', peso='bold'))
    o.append(texto(40, 86, AVISO, 18, '#ffcdd2'))
    LAR, ROS, VER, AZU, CIA, VERM, OUR, CIN = '#ffa000', '#ff4fa3', '#21d86a', '#9fc4ff', '#21c8ff', '#ff5a36', '#ffd166', '#e0e6ef'
    rotulos = {  # âncora: (texto, cor, lado)
        'succao': ('Sucção (gás frio, baixa pressão)', CIA, 'd'), 'gas_succao': ('Gás de sucção (frio) refrigera o motor', CIA, 'd'),
        'gas_motor': ('Gás desce para os cabeçotes', CIA, 'd'), 'descarga': ('Descarga (gás quente, alta pressão)', VERM, 'e'),
        'enrolamento': ('Enrolamento do motor', OUR, 'e'), 'estator': ('Estator em corte', CIN, 'e'), 'rotor': ('Rotor de gaiola', CIN, 'd'),
        'eixo': ('Virabrequim vertical', LAR, 'd'), 'canal_oleo': ('Canal helicoidal de óleo', OUR, 'd'), 'silencioso_1': ('Silencioso 1 em meio corte', VERM, 'd'),
        'silencioso_2': ('Silencioso 2', VERM, 'e'), 'valvula_alivio': ('Válvula de alívio interna', ROS, 'd'), 'coletor': ('Coletor de descarga', VERM, 'd'),
        'suporte': ('Suporte do motor', AZU, 'e'), 'cabecote_1': ('Cabeçote 1 em corte', AZU, 'd'), 'valvulas_1': ('Válvulas de lâmina', ROS, 'd'),
        'cabecote_2': ('Cabeçote 2', AZU, 'd'), 'cilindro_1': ('Cilindro 1', AZU, 'e'), 'pistao_1': ('Pistão 1', LAR, 'e'), 'pistao_2': ('Pistão 2', LAR, 'd'),
        'moente': ('Biela-manivela (um só moente)', LAR, 'e'), 'mola_2': ('Suspensão: 3 molas', VER, 'e'), 'oleo': ('Óleo no cárter', OUR, 'e'),
        'mancal_inferior': ('Bloco e mancais', AZU, 'e'),
    }
    lados = {'e': [], 'd': []}
    for chave, (t, cor, _) in rotulos.items():
        if chave == 'enrolamento':  # fios são curvas: usa a âncora projetada
            x, y = pt['pontos'][chave]
        elif chave in pt['visiveis']:
            x, y = pt['visiveis'][chave]
        else:
            print('rótulo omitido (peça encoberta nesta vista):', t)
            continue
        lados['e' if x < pt['w'] / 2 else 'd'].append((iy + y * k, ix + x * k, t, cor))
    for lado, itens in lados.items():
        ys = distribuir(itens, 140, iy + ih - 30, 46)
        for (ay, ax, t, cor), y in zip(itens, ys):
            x, anc, cot = (385, 'end', 405) if lado == 'e' else (1515, 'start', 1495)
            o.append(f'<polyline points="{ax:.0f},{ay:.0f} {cot},{y:.0f} {x + (6 if lado == "e" else -6)},{y:.0f}" fill="none" stroke="{cor}" stroke-width="1.6" opacity="0.9"/>')
            o.append(f'<circle cx="{ax:.0f}" cy="{ay:.0f}" r="5" fill="{cor}" stroke="#06101f" stroke-width="1.5"/>')
            o.append(texto(x, y + 6, t, 19, cor, anc, 'bold'))
    # vista complementar: planta
    o.append('<rect x="1850" y="120" width="520" height="640" rx="18" fill="#f4f7fb"/>')
    o.append(texto(2110, 158, 'Vista complementar: planta em corte', 22, '#0b2447', 'middle', 'bold'))
    o.append(img('planta.png', 1860, 170, 500, 500))
    p2 = pontos('planta')
    for chave, t, dx, dy in (('pistao_1', 'pistão 1', 0, 92), ('pistao_2', 'pistão 2', -120, 4), ('moente', 'moente', 74, -52), ('contrapeso', 'contrapeso', -92, 62)):
        x, y = p2['pontos'][chave]
        x, y = 1860 + x * 500 / p2['w'], 170 + y * 500 / p2['h']
        o.append(f'<polyline points="{x:.0f},{y:.0f} {x + dx:.0f},{y + dy:.0f}" stroke="#0b2447" stroke-width="1.5" fill="none"/>')
        o.append(f'<rect x="{x + dx - 52:.0f}" y="{y + dy - 17:.0f}" width="104" height="24" rx="6" fill="#0b2447"/>')
        o.append(texto(round(x + dx), round(y + dy), t, 16, '#fff', 'middle', 'bold'))
    o.append(texto(2110, 700, f'θ = {p2["theta"]:.0f}° · cilindros a 90° (inferido) · s = 34,58 mm (calculado)', 17, '#0b2447', 'middle'))
    o.append(texto(2110, 730, 'Sentido de giro: a confirmar', 16, '#b71c1c', 'middle'))
    # legenda de cores
    o.append('<rect x="1850" y="790" width="520" height="430" rx="18" fill="#0c1a30" stroke="#35567f"/>')
    o.append(texto(1880, 830, 'Cor = conjunto (destacável por toque)', 21, '#fff', peso='bold'))
    for i, (cor, t) in enumerate(((LAR, 'biela-manivela: eixo, bielas, pistões'), (ROS, 'válvulas'), (VER, 'suspensão'), (AZU, 'bloco, cilindros, cabeçotes'),
                                  (OUR, 'cobre e óleo'), (CIA, 'refrigerante em baixa pressão'), (VERM, 'refrigerante em alta pressão'), ('#1f6fd0', 'carcaça em transparência'), ('#e0261b', 'faces cortadas'))):
        y = 866 + i * 38
        o.append(f'<rect x="1880" y="{y - 17}" width="34" height="22" rx="5" fill="{cor}"/>')
        o.append(texto(1928, y, t, 19, '#e6eefb'))
    o.append('<rect x="1850" y="1250" width="520" height="200" rx="18" fill="#0c1a30" stroke="#35567f"/>')
    for i, t in enumerate(('Renderizado: a imagem 3D, a planta e os', 'quatro quadros abaixo (Blender/Cycles).', 'Conceitual: os rótulos desta prancha, o toque',
                           'para destacar e a animação no aplicativo.', 'Setas: trajeto esquemático, não escoamento.')):
        o.append(texto(1880, 1288 + i * 33, t, 19, '#ffd9a0' if i < 2 else '#cfe0ff'))
    # quadros de animação
    o.append(texto(40, 1560, 'Preparação para animação: as mesmas peças em quatro ângulos do virabrequim (só a pose muda; a geometria não é reconstruída)', 23, '#fff', peso='bold'))
    for i, th in enumerate((0, 90, 180, 270)):
        x = 90 + i * 580
        o.append(f'<rect x="{x}" y="1580" width="480" height="340" rx="14" fill="#f4f7fb"/>')
        o.append(f'<svg x="{x}" y="1580" width="480" height="340" viewBox="30 40 400 380">{img(f"anim_{th:03d}.png", 0, 0, 460, 460)}</svg>')
        o.append(texto(x + 16, 1612, f'θ = {th}°', 24, '#0b2447', peso='bold'))
    with open(os.path.join(PASTA, 'hibrido.svg'), 'w') as f:
        f.write('\n'.join(o + ['</svg>']))


def realista():
    pt = pontos('realista')
    o = inicio(2400, 1600, '#f7f9fc', '#b9c3d2')
    k = 1180 / pt['w']
    o.append(img('realista.png', 30, 110, 1180, pt['h'] * k))
    o.append(texto(40, 56, 'PROPOSTA 2 · Corte industrial realista', 38, '#0b2447', peso='bold'))
    o.append(texto(40, 88, AVISO, 18, '#8e1616'))
    pv = pontos('valvulas')
    cx, cy, cw, ch = 220, 130, 1290, 600  # recorte útil da vista explodida
    kv = 1120 / cw
    vx, vy = 1250, 190
    o.append('<rect x="1240" y="120" width="1140" height="1220" rx="18" fill="#ffffff" opacity="0.75"/>')
    o.append(texto(1810, 170, 'Vista complementar: cabeçote 1 explodido, na ordem de montagem', 24, '#0b2447', 'middle', 'bold'))
    o.append(f'<svg x="{vx}" y="{vy}" width="1120" height="{ch * kv:.0f}" viewBox="{cx} {cy} {cw} {ch}">{img("valvulas.png", 0, 0, pv["w"], pv["h"])}</svg>')
    nomes = ['junta do cilindro', 'espaçador de sucção', 'lâmina de sucção', 'placa de válvulas', 'lâmina de descarga', 'mola de apoio', 'alojamento', 'junta da tampa', 'tampa do cabeçote', 'parafusos']
    base = vy + ch * kv
    for i, nome in enumerate(nomes):
        x, y = pv['pontos'][f'c{i}']
        x, y = vx + (x - cx) * kv, vy + (y - cy) * kv
        yn = y - 34 - (30 if i % 2 else 0)
        o.append(f'<line x1="{x:.0f}" y1="{y:.0f}" x2="{x:.0f}" y2="{yn:.0f}" stroke="#0b2447" stroke-width="1.5"/>')
        o.append(f'<circle cx="{x:.0f}" cy="{yn:.0f}" r="16" fill="#0b2447"/>')
        o.append(texto(round(x), round(yn + 6), i + 1, 17, '#fff', 'middle', 'bold'))
        o.append(texto(1300 + (i // 5) * 560, round(base + 50 + (i % 5) * 38), f'{i + 1}. {nome}', 24, '#102027'))
    y = base + 280
    o.append(f'<rect x="1270" y="{y:.0f}" width="1080" height="330" rx="18" fill="#0b2447"/>')
    linhas = ['Prioridade: materiais, profundidade, acabamentos e aparência construtiva.',
              'Aço pintado azul com primer interno, faces de corte vermelhas, alumínio',
              'fundido, aço usinado, chapas do motor, fios e tubos de cobre, molas e coxins.',
              'Renderizado: as duas imagens (Blender/Cycles, luz de estúdio, em CPU).',
              'Conceitual: textos desta prancha. No app, exigiria imagens pré-renderizadas.',
              'Gotas e setas de gás são anotação visual, não escoamento calculado.']
    for i, t in enumerate(linhas):
        o.append(texto(1305, round(y + 58 + i * 46), t, 23, '#ffffff' if i < 3 else '#ffd9a0'))
    with open(os.path.join(PASTA, 'realista.svg'), 'w') as f:
        f.write('\n'.join(o + ['</svg>']))


if __name__ == '__main__':
    hibrido()
    realista()
    print('ok')
