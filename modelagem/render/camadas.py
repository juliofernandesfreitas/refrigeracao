"""Camadas para a interface em celular: imagens separadas e mapa de identificadores.

uso: python camadas.py <pasta_das_malhas> <pasta_de_saida> <geral|mecanismo> [largura]

geral      interior.webp (corte), fechado.webp (carcaça inteira), fluxo.webp (setas), ids_*.png
mecanismo  fundo.webp + uma imagem por corpo móvel, em vista ortogonal (animável por transformação 2D)
Cada conjunto sai com um .json (identificadores, ordem das camadas, escala). Nada aqui cria peça.
"""
import json
import os
import sys

MALHAS_DIR, SAIDA_DIR, CONJUNTO = sys.argv[1:4]
LARGURA = int(sys.argv[4]) if len(sys.argv) > 4 else 1080
PREFIXO = os.path.join(MALHAS_DIR, {'geral': 'hero_075', 'mecanismo': 'mecanismo_000'}[CONJUNTO])
sys.argv = ['', PREFIXO, os.path.join(SAIDA_DIR, 'x.png'), 'realista']
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy
import numpy as np
from mathutils import Vector

import blender as b

CENA = b.CENA
os.makedirs(SAIDA_DIR, exist_ok=True)


def configurar(w, h, amostras, formato='WEBP'):
    r = CENA.render
    r.engine = 'CYCLES'
    r.resolution_x, r.resolution_y = w, h
    r.film_transparent = True
    r.image_settings.file_format = formato
    r.image_settings.color_mode = 'RGBA'
    r.image_settings.quality = 90
    CENA.cycles.samples = amostras
    CENA.cycles.use_denoising = amostras > 1
    CENA.view_settings.view_transform = 'AgX'
    CENA.view_settings.look = 'AgX - Medium High Contrast'


SO_IDS = os.environ.get('SO_IDS') == '1'  # refaz só os mapas de identificadores


def render(nome):
    if SO_IDS and not nome.startswith('ids_'):
        return
    CENA.render.filepath = os.path.join(SAIDA_DIR, nome)
    bpy.ops.render.render(write_still=True)
    print('PRONTO', nome, flush=True)


def mapa_ids(nome, indice):
    """Cada peça com uma cor plana igual ao seu número (canal vermelho), sem suavização."""
    mats = {}
    for o in CENA.collection.objects:
        if o.type not in ('MESH', 'CURVE'):
            continue
        n = indice.get(o.get('id', ''), 0)
        o.hide_render = not n or o['id'] == 'compressor.carter.oleo'
        if o.hide_render:
            continue
        if n not in mats:
            m = bpy.data.materials.new(f'id{n}')
            m.use_nodes = True
            nt = m.node_tree
            nt.nodes.remove(nt.nodes['Principled BSDF'])
            em = nt.nodes.new('ShaderNodeEmission')
            em.inputs['Color'].default_value = (n / 255, n / 255, n / 255, 1)
            nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
            mats[n] = m
        o.data.materials.clear()
        o.data.materials.append(mats[n])
    configurar(CENA.render.resolution_x, CENA.render.resolution_y, 1, 'PNG')
    CENA.view_settings.view_transform = 'Raw'
    CENA.view_settings.look = 'None'
    CENA.render.dither_intensity = 0
    CENA.cycles.filter_width = 0.01
    render(nome)
    CENA.cycles.filter_width = 1.5


def limpar_cena():
    for o in list(CENA.collection.objects):
        bpy.data.objects.remove(o)
    b.OBJETOS.clear()


def geral():
    w, h = LARGURA, int(LARGURA * 1.22)
    alvo = Vector((0, 0, 200)) * b.S
    b.luzes(alvo)
    b.camera(alvo, 41, 31, 20, 130)
    b.importar()
    antes = set(CENA.collection.objects)
    b.enrolamento_e_gotas()
    for o in set(CENA.collection.objects) - antes:  # fios finos herdam o identificador da envoltória
        z = o.data.splines[0].points[0].co.z / b.S
        mat = o.data.materials[0].name
        o['id'] = 'compressor.carter.oleo' if mat == 'oleo_fio' else f"compressor.motor.estator.enrolamento_{'superior' if z > 250 else 'inferior'}"
    ids = [''] + sorted({o['id'] for o in CENA.collection.objects if o.get('id')})
    indice = {n: i for i, n in enumerate(ids) if i}
    configurar(w, h, 64)
    render('interior.webp')
    antes = set(CENA.collection.objects)
    b.setas()
    setas = set(CENA.collection.objects) - antes
    for o in CENA.collection.objects:
        if o.type in ('MESH', 'CURVE') and o not in setas:
            o.is_holdout = True
    configurar(w, h, 24)
    render('fluxo.webp')
    for o in setas:
        bpy.data.objects.remove(o)
    for o in CENA.collection.objects:
        o.is_holdout = False
    mapa_ids('ids_interior.png', indice)

    # carcaça fechada: mesmas peças sem corte, mesma câmera
    b.MANIFESTO = json.load(open(os.path.join(MALHAS_DIR, 'fechado_075.json')))
    b.MALHAS = np.load(os.path.join(MALHAS_DIR, 'fechado_075.npz'))
    limpar_cena()
    b.luzes(alvo)
    b.camera(alvo, 41, 31, 20, 130)
    b.importar(lambda i: i.startswith('compressor.carcaca'))
    for i in {o['id'] for o in b.OBJETOS} - set(ids):
        ids.append(i)
    indice = {n: i for i, n in enumerate(ids) if i}
    configurar(w, h, 48)
    render('fechado.webp')
    mapa_ids('ids_fechado.png', indice)
    json.dump({'largura': w, 'altura': h, 'theta': 75, 'ids': ids}, open(os.path.join(SAIDA_DIR, 'geral.json'), 'w'))


def mecanismo():
    w = h = LARGURA
    orto = 3.2
    alvo = Vector((0, 0, 90)) * b.S
    b.luzes(alvo, 0.32)
    cam = bpy.data.cameras.new('topo')
    cam.type, cam.ortho_scale = 'ORTHO', orto
    o = bpy.data.objects.new('topo', cam)
    o.location = (0, 0, 20)
    CENA.collection.objects.link(o)
    CENA.camera = o
    b.importar()
    for ob in b.OBJETOS:  # assentos das molas escuros, para as bielas se destacarem
        if ob['id'].startswith('compressor.bloco.assento'):
            m = ob.data.materials[0].copy()
            no = m.node_tree.nodes.get('Principled BSDF')
            if no:
                no.inputs['Base Color'].default_value = (0.045, 0.055, 0.07, 1)
                ob.data.materials[0] = m
    corpos = {  # camada -> prefixos; a ordem é a de desenho, de baixo para cima
        'pistao_1': ['compressor.pistao_1'], 'pistao_2': ['compressor.pistao_2'],
        'virabrequim': ['compressor.virabrequim_conjunto.virabrequim'],
        'biela_2': ['compressor.biela_2'], 'biela_1': ['compressor.biela_1'],
        'pino_1': ['compressor.pistao_1.pino'], 'pino_2': ['compressor.pistao_2.pino'],
        'contrapeso': ['compressor.virabrequim_conjunto.contrapeso'],
    }

    def camada(ident):
        for nome in ('pino_1', 'pino_2'):
            if ident == corpos[nome][0]:
                return nome
        for nome, prefixos in corpos.items():
            if any(ident == p or ident.startswith(p + '.') for p in prefixos):
                return nome
        return 'fundo'

    ids = [''] + sorted({o['id'] for o in b.OBJETOS})
    indice = {n: i for i, n in enumerate(ids) if i}
    ordem = ['fundo'] + list(corpos)
    configurar(w, h, 48)
    CENA.view_settings.exposure = -0.75
    for nome in ordem:
        for ob in b.OBJETOS:
            ob.hide_render = camada(ob['id']) != nome
        render(f'{nome}.webp')
    fundo = {i: n for i, n in indice.items() if camada(i) == 'fundo'}
    mapa_ids('ids_fundo.png', fundo)
    json.dump({'largura': w, 'altura': h, 'px_por_mm': w / (orto / b.S), 'theta_ref': 0, 'camadas': ordem, 'ids': ids,
               'parametros': {k: b.MANIFESTO['parametros'][k]['valor'] for k in ('r', 'L', 'alfa')}},
              open(os.path.join(SAIDA_DIR, 'mecanismo.json'), 'w'))


{'geral': geral, 'mecanismo': mecanismo}[CONJUNTO]()
