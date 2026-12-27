"""Imagens das três peças e da solenoide (Blender Cycles sobre as malhas do OCCT). Só aparência.

uso (com o python do bpy, a partir de modelagem/): python vasos/render.py <malhas> <saida> <peça> <fora|corte|camada> [amostras]
"""
import math
import os
import sys

MALHAS_DIR, SAIDA, PECA, VISTA = sys.argv[1:5]
AMOSTRAS = int(sys.argv[5]) if len(sys.argv) > 5 else 40
sys.argv = ['', os.path.join(MALHAS_DIR, PECA + ('_inteiro' if VISTA == 'fora' else '_corte')), 'x.png', 'realista']
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'render'))
sys.dont_write_bytecode = True

import bpy
import numpy as np
from mathutils import Matrix, Vector

import blender as b

S, CENA, mat = b.S, b.CENA, b.material
QUADRO, PX = {'separador': ((-100, 92, -6, 270), 6), 'acumulador': ((-72, 72, -24, 336), 6), 'tanque': ((-146, 118, -6, 566), 4), 'solenoide': ((-60, 76, -18, 82), 14),
             'kp5': ((-4, 88, -34, 74), 12), 'acb': ((-16, 16, -3, 66), 20)}[PECA]
M = {
    'pintura_sep': mat('p_sep', (0.012, 0.21, 0.19), 0.35, 0.28, verniz=0.6), 'pintura_acu': mat('p_acu', (0.035, 0.11, 0.40), 0.35, 0.28, verniz=0.6),
    'pintura_res': mat('p_res', (0.10, 0.13, 0.19), 0.45, 0.26, verniz=0.6),
    'preto': mat('p_preto', (0.022, 0.024, 0.028), 0.25, 0.24, verniz=0.8), 'niquel': mat('v_niquel', (0.20, 0.205, 0.21), 0.75, 0.42), 'latao_fosco': mat('v_latao_f', (0.42, 0.24, 0.045), 0.8, 0.42),
    'latao': mat('v_latao', (0.83, 0.54, 0.15), 1.0, 0.27), 'cobre': mat('v_cobre', (0.90, 0.40, 0.20), 1.0, 0.22, bump=0.03, escala=50),
    'inox': mat('v_inox', (0.70, 0.73, 0.77), 1.0, 0.24), 'aco': mat('v_aco', (0.36, 0.45, 0.60), 1.0, 0.28), 'aco_escuro': mat('v_escuro', (0.10, 0.11, 0.13), 1.0, 0.35),
    'agulha': mat('v_agulha', (0.88, 0.80, 0.55), 1.0, 0.14), 'boia': mat('v_boia', (0.72, 0.78, 0.88), 1.0, 0.5),
    'aco_claro': mat('v_claro', (0.62, 0.68, 0.78), 1.0, 0.24), 'prato': mat('v_prato', (0.80, 0.83, 0.88), 1.0, 0.2), 'ptfe': mat('v_ptfe', (0.86, 0.87, 0.84), 0.0, 0.4),
    'borracha': mat('v_borracha', (0.012, 0.012, 0.015), 0.0, 0.6), 'enrolamento': mat('v_enrol', (0.80, 0.25, 0.07), 1.0, 0.3), 'plastico': mat('v_plast', (0.55, 0.57, 0.60), 0.0, 0.45),
    'capa': mat('v_capa', (0.16, 0.18, 0.21), 0.0, 0.42), 'azul': mat('v_azul', (0.01, 0.12, 0.55), 0.0, 0.32, verniz=0.4), 'escuro': mat('v_caixa', (0.035, 0.04, 0.05), 0.0, 0.42),
    'chapa': mat('v_chapa', (0.17, 0.25, 0.36), 0.55, 0.5), 'latao_frente': mat('v_latfr', (0.52, 0.29, 0.05), 0.35, 0.45), 'parafuso': mat('v_paraf', (0.30, 0.36, 0.45), 0.45, 0.42),
    'chapa_e': mat('v_chapa_e', (0.10, 0.20, 0.34), 0.4, 0.45), 'chapa_b': mat('v_chapa_b', (0.50, 0.36, 0.06), 0.4, 0.42), 'chapa_p': mat('v_chapa_p', (0.24, 0.29, 0.37), 0.45, 0.42),
    'cobre_frente': mat('v_cobfr', (0.62, 0.20, 0.06), 0.35, 0.42), 'prata_frente': mat('v_prafr', (0.55, 0.58, 0.63), 0.4, 0.4),
    'terra': mat('v_terra', (0.05, 0.36, 0.10), 0.4, 0.42), 'isolante': mat('v_isol', (0.03, 0.033, 0.04), 0.0, 0.45), 'baquelite': mat('v_baq', (0.26, 0.075, 0.03), 0.0, 0.42), 'prata': mat('v_prata', (0.92, 0.93, 0.95), 1.0, 0.16),
    'vermelho': mat('v_verm', (0.62, 0.02, 0.015), 0.0, 0.35, verniz=0.4), 'capa_acb': mat('v_capaacb', (0.03, 0.17, 0.12), 0.0, 0.4, verniz=0.3),
    'malha': mat('v_malha', (0.62, 0.66, 0.72), 1.0, 0.35), 'tela': mat('v_tela', (0.78, 0.74, 0.62), 1.0, 0.35),
}
CORTE = {'chapa_e': mat('w_chapa_e', (0.13, 0.25, 0.42), 0.3, 0.5), 'chapa_b': mat('w_chapa_b', (0.55, 0.40, 0.07), 0.3, 0.5), 'chapa_p': mat('w_chapa_p', (0.30, 0.36, 0.45), 0.4, 0.5),
         'preto': mat('w_preto', (0.30, 0.37, 0.48), 0.55, 0.45), 'pintura': mat('w_aco', (0.30, 0.37, 0.48), 0.55, 0.45), 'cobre': mat('w_cobre', (0.62, 0.20, 0.07), 0.3, 0.5), 'inox': mat('w_inox', (0.42, 0.48, 0.57), 0.5, 0.45),
         'latao': mat('w_latao', (0.55, 0.30, 0.05), 0.3, 0.5), 'prato': mat('w_prato', (0.62, 0.68, 0.78), 0.4, 0.4), 'enrolamento': mat('w_enrol', (0.62, 0.17, 0.04), 0.5, 0.45),
         'isolante': mat('w_isol', (0.05, 0.055, 0.065), 0.0, 0.5), 'chapa': mat('w_chapa', (0.42, 0.48, 0.57), 0.5, 0.45), 'niquel': mat('w_niq', (0.42, 0.48, 0.57), 0.5, 0.45),
         'capa': mat('w_capa', (0.30, 0.33, 0.38), 0.0, 0.5), 'escuro': mat('w_caixa', (0.10, 0.115, 0.14), 0.0, 0.5)}


def trama(m, escala, limite):
    """Fios cruzados por transparência."""
    nt = m.node_tree
    geo, soma = nt.nodes.new('ShaderNodeNewGeometry'), nt.nodes.new('ShaderNodeMath')
    soma.operation = 'MAXIMUM'
    for i, ang in enumerate((-45, 45)):
        w, mp = nt.nodes.new('ShaderNodeTexWave'), nt.nodes.new('ShaderNodeMapping')
        w.bands_direction, w.inputs['Scale'].default_value, w.inputs['Distortion'].default_value = 'X', escala, 1.2
        mp.inputs['Rotation'].default_value = (0, math.radians(ang), 0)
        nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
        nt.links.new(mp.outputs[0], w.inputs['Vector'])
        nt.links.new(w.outputs['Fac'], soma.inputs[i])
    lim = nt.nodes.new('ShaderNodeMath')
    lim.operation, lim.inputs[1].default_value = 'GREATER_THAN', limite
    nt.links.new(soma.outputs[0], lim.inputs[0])
    nt.links.new(lim.outputs[0], nt.nodes['Principled BSDF'].inputs['Alpha'])


trama(M['malha'], 11, 0.72)
trama(M['tela'], 40, 0.62)

CAMADAS = {'solenoide': {'nucleo': ('nucleo_movel', 'sede_piloto', 'mola_vedacao'), 'diafragma': ('diafragma',), 'mola': ('mola',)},
           'kp5': {**{n: (n,) for n in ('porca', 'porca_dif', 'mola', 'mola_dif', 'mola_f', 'mola_dif_f', 'estribo', 'braco', 'fole', 'gatilho')}, 'eixos': ('eixo_faixa', 'eixo_dif'), 'contato': ('lamina', 'pastilha_movel')},
           'acb': {**{n: (n,) for n in ('disco', 'eixo', 'mola', 'mola_f')}, 'contato': ('lamina', 'pastilha_movel')}}.get(
    PECA, {'boia': ('boia', 'alavanca'), 'agulha': ('agulha',), 'malha': ('malha',)})
SOLTAS = sum(CAMADAS.values(), ())
for p in b.MANIFESTO['pecas']:
    curto = p['id'].split('.')[-1]
    if VISTA == 'corte' and curto in SOLTAS or VISTA in CAMADAS and curto not in CAMADAS[VISTA]:
        continue
    v, t, marca = b.MALHAS[f"v{p['i']}"] * S, b.MALHAS[f"t{p['i']}"], b.MALHAS[f"m{p['i']}"]
    me = bpy.data.meshes.new(p['id'])
    me.from_pydata(v.tolist(), [], t.tolist())
    me.update()
    o = bpy.data.objects.new(p['id'], me)
    CENA.collection.objects.link(o)
    me.materials.append(M[p['material']])
    me.materials.append(CORTE.get(p['material'] if p['material'] in CORTE else p['material'].split('_')[0] if p['material'] != 'capa_acb' else '', M[p['material']]))
    me.polygons.foreach_set('material_index', marca.astype(np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), dtype=bool))

x0, x1, z0, z1 = QUADRO
alvo, F = Vector(((x0 + x1) / 2, 0, (z0 + z1) / 2)) * S, max(x1 - x0, z1 - z0) / 114
cam = bpy.data.cameras.new('cam')
o = bpy.data.objects.new('cam', cam)
CENA.collection.objects.link(o)
o.location, o.rotation_euler = alvo + Vector((0, -30, 0)), (math.pi / 2, 0, 0)
cam.type, cam.ortho_scale = 'ORTHO', max(x1 - x0, z1 - z0) * S
CENA.camera = o
w = bpy.data.worlds.new('mundo')
CENA.world = w
w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value, w.node_tree.nodes['Background'].inputs['Strength'].default_value = (0.50, 0.60, 0.78, 1), 0.4
for x, y, z, forca, lx, ly, cor in ((-0.7, 1.1, 1.0, 130, 2.6, 0.5, (1.0, 0.95, 0.87)), (0.9, 0.35, 1.2, 60, 2.2, 0.35, (0.86, 0.92, 1.0)),
                                    (0.0, -1.3, 0.7, 46, 3.2, 0.35, (0.60, 0.78, 1.0)), (-0.2, 0.1, 2.2, 90, 2.4, 1.4, (1, 1, 1))):
    l = bpy.data.lights.new('area', 'AREA')
    l.shape, l.size, l.size_y, l.energy, l.color = 'RECTANGLE', lx * F, ly * F, 0.42 * forca * F * F, cor
    q = bpy.data.objects.new('area', l)
    CENA.collection.objects.link(q)
    q.location = alvo + Vector((x, -z, y)) * 1.5 * F
    z_ = (q.location - alvo).normalized()
    x_ = (Vector((1, 0, 0)) - z_ * z_.x).normalized()
    q.rotation_euler = Matrix((x_, z_.cross(x_), z_)).transposed().to_euler()
r = CENA.render
r.engine, r.film_transparent, r.threads_mode, r.threads = 'CYCLES', True, 'FIXED', 2
r.resolution_x, r.resolution_y = round((x1 - x0) * PX), round((z1 - z0) * PX)
r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA'
CENA.cycles.samples, CENA.cycles.use_denoising, CENA.cycles.transparent_max_bounces = AMOSTRAS, True, 16
CENA.view_settings.view_transform, CENA.view_settings.look, CENA.view_settings.exposure = 'AgX', 'AgX - High Contrast', -0.5
r.filepath = os.path.join(SAIDA, f'{PECA}_{VISTA}.png')
bpy.ops.render.render(write_still=True)
