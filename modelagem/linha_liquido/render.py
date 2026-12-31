"""Imagens dos componentes da linha de líquido para a prévia (Blender Cycles sobre as malhas do OCCT).

uso (com o python do bpy): python linha_liquido/render.py <malhas> <saida> <visor|filtro> <corte|miolo|fechado|topo|base|pecas> [amostras]
Cada vista sai em PNG com fundo transparente, na escala fixa de PX px/mm, mais um .npz com os passes técnicos
(normal, profundidade e número da peça por pixel). Aqui não se cria nem se move peça, salvo na vista 'pecas'.
"""
import json
import math
import os
import sys

MALHAS_DIR, SAIDA, COMP, VISTA = sys.argv[1:5]
AMOSTRAS = int(sys.argv[5]) if len(sys.argv) > 5 else 64
ARQ = {'corte': 'corte', 'miolo': 'miolo', 'base': 'base'}.get(VISTA, 'inteiro')
sys.argv = ['', os.path.join(MALHAS_DIR, f'{COMP}_{ARQ}'), os.path.join(SAIDA, 'x.png'), 'realista']
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'render'))
sys.dont_write_bytecode = True

import bpy
import numpy as np
from mathutils import Vector

import blender as b

S, CENA = b.S, b.CENA
PX = {'visor': 20, 'filtro': 14}[COMP]
QUADRO = {'visor': (-60, 60, -10.5, 16.5), 'filtro': (-20, 121.4, -30, 30)}[COMP]   # x0, x1, z0, z1 em mm
if VISTA in ('topo', 'base'):
    QUADRO, PX = (-60, 60, -15, 15), 24
os.makedirs(SAIDA, exist_ok=True)

mat = b.material
M = {
    'latao': mat('l_latao', (0.86, 0.58, 0.17), 1.0, 0.25, bump=0.05, escala=60),
    'cobre': mat('l_cobre', (0.90, 0.40, 0.20), 1.0, 0.22, bump=0.03, escala=50),
    'prata': mat('l_prata', (0.86, 0.84, 0.78), 1.0, 0.30),
    'inox': mat('l_inox', (0.72, 0.74, 0.77), 1.0, 0.20),
    'aco': mat('l_aco', (0.62, 0.66, 0.72), 1.0, 0.26),
    'plastico': mat('l_plastico', (0.86, 0.87, 0.86), 0.0, 0.42, verniz=0.2),
    'papel': mat('l_papel', (0.80, 0.80, 0.78), 0.0, 0.85),
    'etiqueta': mat('l_etiqueta', (0.82, 0.82, 0.80), 0.0, 0.7),
    'ptfe': mat('l_ptfe', (0.93, 0.94, 0.95), 0.0, 0.38),
    'vidro': mat('l_vidro', (0.90, 0.98, 1.0), 0.0, 0.02, transm=1.0, ior=1.5),
    'pintura_preta': mat('l_pintura', (0.012, 0.014, 0.018), 0.0, 0.34, verniz=0.35, bump=0.10, escala=120),
    'nucleo': mat('l_nucleo', (0.66, 0.47, 0.27), 0.0, 0.82),
    'manta': mat('l_manta', (0.88, 0.89, 0.92), 0.0, 0.95),
}
CORTE = {  # face cortada: o próprio material, usinado e claro (o vermelho fica reservado ao líquido)
    'latao': mat('c_latao', (0.60, 0.33, 0.06), 0.35, 0.5),
    'cobre': mat('c_cobre', (0.62, 0.20, 0.08), 0.35, 0.5),
    'pintura_preta': mat('c_aco', (0.20, 0.26, 0.36), 0.35, 0.5),
}

INTERNO = mat('l_interno', (0.42, 0.46, 0.52), 0.8, 0.42, bump=0.05, escala=40)   # chapa sem pintura por dentro


def textura(nome, no, prop, forca, dist, manchas=None):
    """Relevo próprio: grãos ligados no núcleo e fibras na manta."""
    m = M[nome]
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    geo, tx, bp = nt.nodes.new('ShaderNodeNewGeometry'), nt.nodes.new(no), nt.nodes.new('ShaderNodeBump')
    for k, v in prop.items():
        tx.inputs[k].default_value = v
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = manchas or (1, 1, 1)
    nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
    nt.links.new(mp.outputs[0], tx.inputs['Vector'])
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = forca, dist
    bp.invert = no.endswith('Voronoi')
    saida = 'Distance' if no.endswith('Voronoi') else 'Fac'
    nt.links.new(tx.outputs[saida], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    if no.endswith('Voronoi'):
        hsv, sep = nt.nodes.new('ShaderNodeHueSaturation'), nt.nodes.new('ShaderNodeSeparateColor')
        faixa = nt.nodes.new('ShaderNodeMapRange')
        faixa.inputs['To Min'].default_value, faixa.inputs['To Max'].default_value = 0.62, 1.30
        hsv.inputs['Color'].default_value = p.inputs['Base Color'].default_value
        nt.links.new(tx.outputs['Color'], sep.inputs[0])
        nt.links.new(sep.outputs[0], faixa.inputs['Value'])
        nt.links.new(faixa.outputs[0], hsv.inputs['Value'])
        nt.links.new(hsv.outputs[0], p.inputs['Base Color'])


textura('nucleo', 'ShaderNodeTexVoronoi', {'Scale': 110.0}, 0.9, 0.006)
textura('manta', 'ShaderNodeTexNoise', {'Scale': 60.0, 'Detail': 9.0}, 0.9, 0.012, (1, 1, 4))


def importar(filtro=lambda i: True):
    objs = []
    for p in b.MANIFESTO['pecas']:
        if not filtro(p['id']):
            continue
        v, t, marca = b.MALHAS[f"v{p['i']}"] * S, b.MALHAS[f"t{p['i']}"], b.MALHAS[f"m{p['i']}"]
        me = bpy.data.meshes.new(p['id'])
        me.from_pydata(v.tolist(), [], t.tolist())
        me.update()
        o = bpy.data.objects.new(p['id'], me)
        CENA.collection.objects.link(o)
        m = M[p['material']]
        me.materials.append(m)
        me.materials.append(CORTE.get(p['material'], m))
        me.materials.append(INTERNO)
        indice = marca.astype(np.int32)
        if p['material'] == 'pintura_preta':   # a pintura é só por fora: por dentro a normal aponta para o eixo
            nf, cf = np.empty(len(indice) * 3, np.float32), np.empty(len(indice) * 3, np.float32)
            me.polygons.foreach_get('normal', nf)
            me.polygons.foreach_get('center', cf)
            nf, cf = nf.reshape(-1, 3), cf.reshape(-1, 3)
            radial = nf[:, 1] * cf[:, 1] + nf[:, 2] * cf[:, 2]
            chapa = np.hypot(cf[:, 1], cf[:, 2]) / S
            tampa = (np.abs(nf[:, 0]) > 0.99) & (chapa < 14) & (cf[:, 0] / S > 0.5) & (cf[:, 0] / S < 100.9)
            indice = np.where((indice == 0) & ((radial < -1e-4) | tampa), 2, indice)
        me.polygons.foreach_set('material_index', indice)
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), dtype=bool))
        o['id'], o['n'] = p['id'], p['i'] + 1
        objs.append(o)
    return objs


def base_camera(direcao):
    """Eixos direita e cima da câmera que olha de 'direcao' para a peça."""
    d = Vector(direcao).normalized()
    cima = Vector((0, 1, 0)) if abs(d.z) > 0.99 else Vector((0, 0, 1))
    direita = cima.cross(d).normalized()
    return d, direita, d.cross(direita)


def camera(alvo, direcao, largura):
    d, r, u = base_camera(direcao)
    cam = bpy.data.cameras.new('cam')
    o = bpy.data.objects.new('cam', cam)
    CENA.collection.objects.link(o)
    o.location = alvo + d * 10
    o.rotation_euler = (alvo - o.location).to_track_quat('-Z', 'Y').to_euler()
    cam.type, cam.ortho_scale = 'ORTHO', largura
    CENA.camera = o
    return d, r, u


def luzes(alvo, eixos, tam):
    """Estúdio: luz principal no alto à esquerda, faixas compridas (brilho em linha no metal) e contraluz."""
    d, r, u = eixos
    w = bpy.data.worlds.new('mundo')
    CENA.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value, bg.inputs['Strength'].default_value = (0.50, 0.60, 0.78, 1), 0.42
    for x, y, z, forca, lx, ly, cor in ((-0.7, 1.1, 1.0, 130, 2.6, 0.5, (1.0, 0.95, 0.87)), (0.9, 0.35, 1.2, 60, 2.2, 0.35, (0.86, 0.92, 1.0)),
                                        (0.0, -1.3, 0.7, 46, 3.2, 0.35, (0.60, 0.78, 1.0)), (0.1, 1.5, -0.5, 90, 3.0, 0.4, (0.75, 0.87, 1.0)), (-0.2, 0.1, 2.2, 42, 2.4, 1.4, (1, 1, 1))):
        l = bpy.data.lights.new('area', 'AREA')
        l.shape, l.size, l.size_y = 'RECTANGLE', lx * tam, ly * tam
        l.energy, l.color = forca * tam * tam, cor
        o = bpy.data.objects.new('area', l)
        CENA.collection.objects.link(o)
        o.location = alvo + (r * x + u * y + d * z) * tam * 1.5
        z_ = (o.location - alvo).normalized()
        x_ = (r - z_ * r.dot(z_)).normalized()
        y_ = z_.cross(x_)
        from mathutils import Matrix
        o.rotation_euler = Matrix((x_, y_, z_)).transposed().to_euler()


def configurar(w, h, amostras):
    r = CENA.render
    r.engine = 'CYCLES'
    r.resolution_x, r.resolution_y, r.film_transparent = w, h, True
    r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA'
    CENA.cycles.samples, CENA.cycles.use_denoising = amostras, True
    CENA.cycles.transparent_max_bounces, CENA.cycles.transmission_bounces = 16, 10
    CENA.cycles.caustics_refractive = CENA.cycles.caustics_reflective = False
    CENA.view_settings.view_transform, CENA.view_settings.look = 'AgX', 'AgX - High Contrast'
    CENA.view_settings.exposure = -0.75


def render(nome):
    CENA.render.filepath = os.path.join(SAIDA, nome)
    bpy.ops.render.render(write_still=True)


def passes(nome, objs, eixos, alvo):
    """Dois renders de emissão em ponto flutuante: normal na base da câmera; número da peça e profundidade (mm)."""
    d, r, u = eixos

    def emissor(ligar):
        m = bpy.data.materials.new('passe')
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.remove(nt.nodes['Principled BSDF'])
        em, geo, co = nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeNewGeometry'), nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(co.outputs[0], em.inputs['Color'])
        nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs['Surface'])

        def escalar(saida, eixo, k):
            p = nt.nodes.new('ShaderNodeVectorMath')
            p.operation = 'DOT_PRODUCT'
            p.inputs[1].default_value = eixo
            nt.links.new(geo.outputs[saida], p.inputs[0])
            mm = nt.nodes.new('ShaderNodeMath')
            mm.operation, mm.inputs[1].default_value, mm.inputs[2].default_value = 'MULTIPLY_ADD', k, 0.5
            nt.links.new(p.outputs['Value'], mm.inputs[0])
            return mm.outputs[0]
        ligar(nt, co, escalar)
        return m
    CENA.cycles.samples, CENA.cycles.use_denoising = 1, False
    CENA.cycles.filter_width = 0.01
    CENA.view_settings.view_transform, CENA.view_settings.look, CENA.view_settings.exposure = 'Raw', 'None', 0
    CENA.render.image_settings.file_format, CENA.render.image_settings.color_depth = 'OPEN_EXR', '32'
    guardado = {}
    for k in ('normal', 'peca'):
        for o in objs:
            def ligar(nt, co, escalar, n=o['n']):
                if k == 'normal':
                    for i, e in enumerate((r, u, d)):
                        nt.links.new(escalar('Normal', e, 0.5), co.inputs[i])
                else:
                    co.inputs[0].default_value = n
                    nt.links.new(escalar('Position', d, 0.5), co.inputs[1])  # 0,5 + 0,5*p
            m = emissor(ligar)
            o.data.materials.clear()
            o.data.materials.append(m)
        arq = os.path.join(SAIDA, f'_{nome}_{k}.exr')
        CENA.render.filepath = arq
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(arq)
        im.colorspace_settings.name = 'Non-Color'
        w, h = im.size
        a = np.empty(w * h * 4, np.float32)
        im.pixels.foreach_get(a)
        guardado[k] = a.reshape(h, w, 4)[::-1]
        os.remove(arq)
    n = guardado['normal']
    peca = np.rint(guardado['peca'][..., 0] * (n[..., 3] > 0.5)).astype(np.uint8)
    prof = (guardado['peca'][..., 1] - 0.5) * 2 / S      # mm ao longo da direção de quem olha (positivo = mais perto)
    np.savez_compressed(os.path.join(SAIDA, nome + '.npz'), normal=np.clip(n[..., :3], 0, 1).astype(np.float32), peca=peca, prof=prof.astype(np.float32))


def vista():
    x0, x1, a0, a1 = QUADRO
    topo = VISTA in ('topo', 'base')
    alvo = Vector(((x0 + x1) / 2, (a0 + a1) / 2 if topo else 0, 0 if topo else (a0 + a1) / 2)) * S
    eixos = camera(alvo, (0, 0, 1) if topo else (0, -1, 0), (x1 - x0) * S)
    luzes(alvo, eixos, 1.0)
    objs = importar(lambda i: not (topo and i.endswith('.vidro')))
    w, h = int((x1 - x0) * PX), int((a1 - a0) * PX)
    configurar(w, h, AMOSTRAS)
    if VISTA in ('corte', 'miolo'):   # o vidro cortado não pode esconder o corpo atrás dele
        for o in objs:
            if o['id'].endswith('.vidro'):
                o.visible_shadow = False
    nome = f'{COMP}_{VISTA}'
    render(nome + '.png')
    passes(nome, objs, eixos, alvo)
    json.dump({'px_mm': PX, 'quadro': QUADRO, 'pecas': {o['n']: o['id'] for o in objs}}, open(os.path.join(SAIDA, nome + '.json'), 'w'))


def pecas():
    """Cada peça sozinha, na mesma câmera inclinada, para a vista explodida."""
    direcao = (-0.42, -1.0, 0.46)
    x0, x1 = QUADRO[:2]
    meio = Vector(((x0 + x1) / 2, 0, 0)) * S
    lado = (x1 - x0) * 1.02 * S
    eixos = camera(meio, direcao, lado)
    luzes(meio, eixos, 1.0)
    objs = importar()
    px = 9 if COMP == 'filtro' else 12
    n = int(lado / S * px)
    configurar(n, int(n * 0.62), AMOSTRAS)
    d, r, u = eixos
    lista = []
    for o in objs:
        for q in objs:
            q.hide_render = q is not o
        nome = f"peca_{o['id'].replace('.', '_')}"
        render(nome + '.png')
        c = sum((Vector(q) for q in o.bound_box), Vector()) / 8
        lista.append({'id': o['id'], 'arq': nome, 'prof': c.dot(d) / S})
    json.dump({'px_mm': px, 'w': n, 'h': int(n * 0.62), 'eixo_x': [r.x, u.x], 'eixo_z': [r.z, u.z], 'pecas': lista}, open(os.path.join(SAIDA, f'{COMP}_pecas.json'), 'w'))


pecas() if VISTA == 'pecas' else vista()
print('PRONTO', COMP, VISTA)
