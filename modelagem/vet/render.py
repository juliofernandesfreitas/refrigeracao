"""Imagens da VET TE2 e do bulbo para a prévia (Blender Cycles sobre as malhas do OCCT).

uso (com o python do bpy, a partir de modelagem/): python vet/render.py <malhas> <saida> <vista> [amostras] [peça]
vistas: fora, fundo, moveis, det_fundo, det_moveis, circuito_fora, circuito_corte
Só aparência: aqui não se cria nem se move peça. As peças móveis saem uma por imagem, na posição fechada.
"""
import json
import math
import os
import sys

MALHAS_DIR, SAIDA, VISTA = sys.argv[1:4]
AMOSTRAS = int(sys.argv[4]) if len(sys.argv) > 4 else 64
SO = sys.argv[5] if len(sys.argv) > 5 else ''        # só esta peça, na vista moveis
CIRC, DET = VISTA.startswith('circuito'), VISTA.startswith('det')
ARQ = ('circuito_' if CIRC else 'vet_') + ('inteiro' if VISTA.endswith('fora') else 'corte')
sys.argv = ['', os.path.join(MALHAS_DIR, ARQ), 'x.png', 'realista']
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'render'))
sys.dont_write_bytecode = True

import bpy
import numpy as np
from mathutils import Matrix, Vector

import blender as b

S, CENA = b.S, b.CENA
QUADRO, PX = (-38, 56, -64, 50), 24          # x0, x1, z0, z1 em mm; px por mm
if DET:
    QUADRO, PX = (-9, 9, -17, 6), 72
if CIRC:
    QUADRO, PX = (-90, 140, -14, 104), 16
MOVEIS = ('diafragma', 'apoio_diafragma', 'haste', 'mola', 'apoio_mola', 'agulha', 'mola_orificio', 'parafuso_ajuste')
F = 2.13 if CIRC else 1.0
DET_MOVEIS = ('haste', 'agulha', 'mola_orificio')

mat = b.material
M = {
    'latao': mat('v_latao', (0.83, 0.54, 0.15), 1.0, 0.27, bump=0.018, escala=90),
    'cobre': mat('v_cobre', (0.90, 0.40, 0.20), 1.0, 0.22, bump=0.03, escala=50),
    'inox': mat('v_inox', (0.70, 0.73, 0.77), 1.0, 0.22),
    'aco': mat('v_aco', (0.36, 0.45, 0.60), 1.0, 0.28),
    'haste': mat('v_haste', (0.70, 0.78, 0.88), 1.0, 0.16),
    'agulha': mat('v_agulha', (0.88, 0.80, 0.55), 1.0, 0.14),
    'sede': mat('v_sede', (0.75, 0.66, 0.40), 1.0, 0.2),
    'mola': mat('v_mola', (0.78, 0.81, 0.86), 1.0, 0.18),
    'diafragma': mat('v_diafragma', (0.92, 0.86, 0.62), 1.0, 0.2),
    'aluminio': mat('v_aluminio', (0.80, 0.84, 0.90), 1.0, 0.3),
    'borracha': mat('v_borracha', (0.02, 0.02, 0.022), 0.0, 0.55),
    'tela': mat('v_tela', (0.78, 0.74, 0.62), 1.0, 0.35),
}
CORTE = {   # face cortada: o próprio metal, usinado
    'latao_movel': mat('w_latao2', (0.60, 0.36, 0.09), 0.2, 0.6),
    'latao': mat('w_latao', (0.40, 0.19, 0.025), 0.2, 0.6), 'cobre': mat('w_cobre', (0.46, 0.10, 0.03), 0.2, 0.6),
    'inox': mat('w_inox', (0.12, 0.17, 0.27), 0.2, 0.55), 'aco': mat('w_aco', (0.10, 0.20, 0.42), 0.35, 0.5),
    'sede': mat('w_sede', (0.62, 0.60, 0.50), 0.4, 0.4), 'diafragma': mat('w_diafragma', (0.95, 0.72, 0.16), 0.3, 0.4),
}


def tela():
    """Malha do filtro: fios cruzados por transparência."""
    nt = M['tela'].node_tree
    geo, soma = nt.nodes.new('ShaderNodeNewGeometry'), nt.nodes.new('ShaderNodeMath')
    soma.operation = 'MAXIMUM'
    for i, d in enumerate(((1, 0, 1), (-1, 0, 1))):
        w = nt.nodes.new('ShaderNodeTexWave')
        w.bands_direction = 'X'
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Rotation'].default_value = (0, math.radians(45 if i else -45), 0)
        w.inputs['Scale'].default_value = 62
        nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
        nt.links.new(mp.outputs[0], w.inputs['Vector'])
        nt.links.new(w.outputs['Fac'], soma.inputs[i])
    lim = nt.nodes.new('ShaderNodeMath')
    lim.operation, lim.inputs[1].default_value = 'GREATER_THAN', 0.62
    nt.links.new(soma.outputs[0], lim.inputs[0])
    nt.links.new(lim.outputs[0], nt.nodes['Principled BSDF'].inputs['Alpha'])


tela()


def importar():
    objs = []
    for p in b.MANIFESTO['pecas']:
        v, t, marca = b.MALHAS[f"v{p['i']}"] * S, b.MALHAS[f"t{p['i']}"], b.MALHAS[f"m{p['i']}"]
        me = bpy.data.meshes.new(p['id'])
        me.from_pydata(v.tolist(), [], t.tolist())
        me.update()
        o = bpy.data.objects.new(p['id'], me)
        CENA.collection.objects.link(o)
        me.materials.append(M[p['material']])
        outra = p['material'] == 'latao' and p['id'].split('.')[1] in ('porca_entrada', 'tampa_ajuste', 'guia_haste', 'filtro_suporte', 'anel_saida')
        me.materials.append(CORTE.get('latao_movel' if outra else p['material'], M[p['material']]))
        me.polygons.foreach_set('material_index', marca.astype(np.int32))
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), dtype=bool))
        o['id'], o['n'] = p['id'], p['i'] + 1
        objs.append(o)
    return objs


def estudio():
    x0, x1, z0, z1 = QUADRO
    alvo = Vector(((x0 + x1) / 2, 0, (z0 + z1) / 2)) * S
    cam = bpy.data.cameras.new('cam')
    o = bpy.data.objects.new('cam', cam)
    CENA.collection.objects.link(o)
    o.location, o.rotation_euler = alvo + Vector((0, -10, 0)), (math.pi / 2, 0, 0)
    cam.type, cam.ortho_scale = 'ORTHO', max(x1 - x0, z1 - z0) * S
    CENA.camera = o
    w = bpy.data.worlds.new('mundo')
    CENA.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value, bg.inputs['Strength'].default_value = (0.50, 0.60, 0.78, 1), 0.5
    # a luz é a mesma em todas as vistas da válvula: as peças móveis combinam com o fundo
    c = Vector((0.0, 0, 0.0)) if not CIRC else alvo
    for x, y, z, forca, lx, ly, cor in ((-0.7, 1.1, 1.0, 130, 2.6, 0.5, (1.0, 0.95, 0.87)), (0.9, 0.35, 1.2, 60, 2.2, 0.35, (0.86, 0.92, 1.0)),
                                        (0.0, -1.3, 0.7, 46, 3.2, 0.35, (0.60, 0.78, 1.0)), (0.1, 1.5, -0.5, 90, 3.0, 0.4, (0.75, 0.87, 1.0)), (-0.2, 0.1, 2.2, 42, 2.4, 1.4, (1, 1, 1))):
        l = bpy.data.lights.new('area', 'AREA')
        l.shape, l.size, l.size_y, l.energy, l.color = 'RECTANGLE', lx * F, ly * F, forca * F * F, cor
        q = bpy.data.objects.new('area', l)
        CENA.collection.objects.link(q)
        q.location = c + Vector((x, -z, y)) * (3.2 if CIRC else 1.5)
        z_ = (q.location - c).normalized()
        x_ = (Vector((1, 0, 0)) - z_ * z_.x).normalized()
        q.rotation_euler = Matrix((x_, z_.cross(x_), z_)).transposed().to_euler()
    r = CENA.render
    r.engine, r.film_transparent = 'CYCLES', True
    r.resolution_x, r.resolution_y = round((x1 - x0) * PX), round((z1 - z0) * PX)
    r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA'
    CENA.cycles.samples, CENA.cycles.use_denoising = AMOSTRAS, True
    CENA.cycles.transparent_max_bounces = 16
    CENA.view_settings.view_transform, CENA.view_settings.look, CENA.view_settings.exposure = 'AgX', 'AgX - High Contrast', -0.6


def render(nome):
    CENA.render.filepath = os.path.join(SAIDA, nome + '.png')
    bpy.ops.render.render(write_still=True)


def ids(objs, nome):
    """Número da peça por pixel, para o toque."""
    CENA.cycles.samples, CENA.cycles.use_denoising, CENA.cycles.filter_width = 1, False, 0.01
    CENA.view_settings.view_transform, CENA.view_settings.look, CENA.view_settings.exposure = 'Raw', 'None', 0
    CENA.render.image_settings.file_format, CENA.render.image_settings.color_depth = 'OPEN_EXR', '32'
    for o in objs:
        m = bpy.data.materials.new('id')
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.remove(nt.nodes['Principled BSDF'])
        em = nt.nodes.new('ShaderNodeEmission')
        em.inputs['Color'].default_value = (o['n'], 0, 0, 1)
        nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
        o.data.materials.clear()
        o.data.materials.append(m)
        o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), np.int32))
    CENA.render.filepath = os.path.join(SAIDA, f'_{nome}.exr')
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(CENA.render.filepath)
    im.colorspace_settings.name = 'Non-Color'
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[::-1]
    np.save(os.path.join(SAIDA, nome + '_ids.npy'), np.rint(a[..., 0] * (a[..., 3] > 0.5)).astype(np.uint8))
    json.dump({o['n']: o['id'] for o in objs}, open(os.path.join(SAIDA, nome + '_ids.json'), 'w'))
    os.remove(CENA.render.filepath)


os.makedirs(SAIDA, exist_ok=True)
objs = importar()
estudio()
curto = lambda o: o['id'].split('.', 1)[1]
if VISTA.endswith('moveis'):
    for o in objs:
        if curto(o) == SO if SO else curto(o) in (DET_MOVEIS if DET else MOVEIS + ('filtro',)):
            # as peças fixas (e a haste, para a mola) recortam o que fica atrás delas
            for q in objs:
                fixa = curto(q) not in MOVEIS or (curto(q) == 'haste' and curto(o) in ('mola', 'apoio_mola'))
                q.hide_render, q.is_holdout = not (q is o or fixa), q is not o
            render(('det_' if DET else 'mov_') + curto(o))
else:
    if VISTA.endswith('fundo'):
        for o in objs:
            o.hide_render = curto(o) in MOVEIS
    render(VISTA)
    if not DET:
        for o in objs:
            o.hide_render = False
        ids(objs, VISTA)
print('PRONTO', VISTA)
