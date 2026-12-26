"""Acabamento visual no Blender (bpy/Cycles) sobre as malhas geradas pelo OCCT (gerar.py).

uso: python blender.py <prefixo_das_malhas> <saida.png> <realista|hibrido|planta|valvulas> [amostras] [largura]
Só aparência: materiais, luz, câmera e anotações visuais (fios finos do enrolamento, setas, gotas).
A geometria mecânica vem toda do manifesto; aqui não se cria nem se move peça.
Com a variável SO_ANCORAS=1 grava apenas o .json dos pontos de rótulo, sem renderizar de novo.
"""
import json
import math
import os
import random
import sys

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

PREFIXO, SAIDA, ESTILO = sys.argv[1:4]
AMOSTRAS = int(sys.argv[4]) if len(sys.argv) > 4 else 64
LARGURA = int(sys.argv[5]) if len(sys.argv) > 5 else 1600
S = 0.01                       # mm -> unidade do Blender
HIBRIDO = ESTILO in ('hibrido', 'planta')

MANIFESTO = json.load(open(PREFIXO + '.json'))
MALHAS = np.load(PREFIXO + '.npz')
bpy.ops.wm.read_factory_settings(use_empty=True)
CENA = bpy.context.scene


def pol(r, a, h):
    a = math.radians(a)
    return Vector((r * math.cos(a), r * math.sin(a), h)) * S


# ---------------------------------------------------------------- materiais
def material(nome, cor, metal=0.0, rug=0.5, transm=0.0, emis=0.0, ior=1.45, verniz=0.0, bump=0.0, escala=40.0, faixas=0.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rug
    b.inputs['IOR'].default_value = ior
    b.inputs['Transmission Weight'].default_value = transm
    b.inputs['Coat Weight'].default_value = verniz
    if emis:
        b.inputs['Emission Color'].default_value = (*cor, 1)
        b.inputs['Emission Strength'].default_value = emis
    if bump or faixas:
        co = nt.nodes.new('ShaderNodeNewGeometry')
        bp = nt.nodes.new('ShaderNodeBump')
        if faixas:  # chapas empilhadas: listras finas ao longo de Z
            tx = nt.nodes.new('ShaderNodeTexWave')
            tx.wave_type, tx.bands_direction = 'BANDS', 'Z'
            tx.inputs['Scale'].default_value = faixas
            bp.inputs['Strength'].default_value = 0.5
        else:       # textura de fundido ou jateado
            tx = nt.nodes.new('ShaderNodeTexNoise')
            tx.inputs['Scale'].default_value = escala
            tx.inputs['Detail'].default_value = 6
            bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = 0.02
        nt.links.new(co.outputs['Position'], tx.inputs['Vector'])
        nt.links.new(tx.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


ALU = dict(metal=1.0, rug=0.42, bump=0.35, escala=35)
M = {
    'pintura': material('pintura', (0.010, 0.085, 0.34), 0.35, 0.26, verniz=0.6),
    'interior': material('interior', (0.55, 0.60, 0.68), 0.45, 0.46, bump=0.12, escala=25),
    'corte': material('corte', (0.62, 0.012, 0.008), 0.0, 0.35, verniz=0.3),
    'bloco': material('bloco', (0.62, 0.65, 0.69), **ALU),
    'biela': material('biela', (0.72, 0.73, 0.76), 1.0, 0.34, bump=0.2),
    'pistao': material('pistao', (0.82, 0.84, 0.86), 1.0, 0.22),
    'alu_usinado': material('alu_usinado', (0.80, 0.82, 0.84), 1.0, 0.22),
    'eixo': material('eixo', (0.55, 0.57, 0.60), 1.0, 0.16),
    'moente': material('moente', (0.70, 0.70, 0.72), 1.0, 0.12),
    'aco': material('aco', (0.55, 0.57, 0.60), 1.0, 0.20),
    'aco_escuro': material('aco_escuro', (0.085, 0.09, 0.10), 1.0, 0.35),
    'contrapeso': material('contrapeso', (0.11, 0.12, 0.14), 1.0, 0.33, bump=0.2),
    'silencioso': material('silencioso', (0.07, 0.075, 0.085), 1.0, 0.30, verniz=0.3),
    'chapas': material('chapas', (0.22, 0.24, 0.27), 1.0, 0.38, faixas=9.0),
    'cobre': material('cobre', (0.85, 0.30, 0.09), 1.0, 0.26),
    'envoltoria_cobre': material('envoltoria_cobre', (0.70, 0.24, 0.07), 1.0, 0.40),
    'latao': material('latao', (0.85, 0.60, 0.20), 1.0, 0.24),
    'valvula': material('valvula', (0.90, 0.66, 0.22), 1.0, 0.18),
    'tubo': material('tubo', (0.78, 0.42, 0.22), 1.0, 0.28),
    'isolante': material('isolante', (0.85, 0.82, 0.62), 0.0, 0.6),
    'borracha': material('borracha', (0.012, 0.012, 0.014), 0.0, 0.7),
    'mola': material('mola', (0.05, 0.055, 0.065), 1.0, 0.22, verniz=0.5),
    'preto': material('preto', (0.02, 0.022, 0.026), 0.2, 0.35),
    'oleo': material('oleo', (1.0, 0.55, 0.05), 0.0, 0.03, transm=0.92, ior=1.47),
    'oleo_fio': material('oleo_fio', (1.0, 0.50, 0.02), 0.0, 0.12, emis=0.55),
    'vidro': material('vidro', (0.80, 0.95, 1.0), 0.0, 0.02, transm=1.0, ior=1.5),
    'linha_succao': material('linha_succao', (0.0, 0.62, 1.0), 0.0, 0.3, emis=1.4 if HIBRIDO else 0.55),
    'linha_descarga': material('linha_descarga', (1.0, 0.13, 0.015), 0.0, 0.3, emis=1.6 if HIBRIDO else 0.6),
}

# Visão híbrida: uma cor viva por conjunto, mantendo o acabamento metálico.
GRUPOS = [  # (prefixos do identificador, material)
    (('compressor.virabrequim_conjunto', 'compressor.biela', 'compressor.pistao'), material('g_mec', (1.0, 0.42, 0.02), 0.85, 0.28)),
    (('compressor.cabecote_1.valvula', 'compressor.cabecote_2.valvula', 'compressor.descarga_interna.valvula'), material('g_valv', (0.85, 0.04, 0.42), 0.8, 0.25)),
    (('compressor.suspensao',), material('g_susp', (0.02, 0.60, 0.16), 0.8, 0.28)),
    (('compressor.bloco',), material('g_bloco', (0.50, 0.58, 0.68), 1.0, 0.40, bump=0.3, escala=35)),
]


def fantasma():
    """Carcaça em transparência seletiva: quase invisível de frente, azul vivo nas bordas."""
    m = bpy.data.materials.new('fantasma')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    mix, tr, em = nt.nodes.new('ShaderNodeMixShader'), nt.nodes.new('ShaderNodeBsdfTransparent'), nt.nodes.new('ShaderNodeEmission')
    lw, rampa = nt.nodes.new('ShaderNodeLayerWeight'), nt.nodes.new('ShaderNodeMapRange')
    lw.inputs['Blend'].default_value = 0.25
    em.inputs['Color'].default_value = (0.04, 0.32, 0.95, 1)
    em.inputs['Strength'].default_value = 0.9
    rampa.inputs['To Min'].default_value, rampa.inputs['To Max'].default_value = 0.035, 0.50
    nt.links.new(lw.outputs['Facing'], rampa.inputs['Value'])
    nt.links.new(rampa.outputs['Result'], mix.inputs['Fac'])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    return m


if HIBRIDO:
    M['fantasma'] = fantasma()


def material_de(peca):
    ident = peca['id']
    if HIBRIDO:
        if ident.startswith(('compressor.carcaca.inferior', 'compressor.carcaca.superior')) and ESTILO == 'hibrido':
            return M['fantasma']
        for prefixos, mat in GRUPOS:
            if ident.startswith(prefixos) and not ident.endswith('canal_oleo'):
                return mat
    return M[peca['material']]


# ---------------------------------------------------------------- malhas do OCCT
OBJETOS = []


def importar(filtro=lambda ident: True):
    for p in MANIFESTO['pecas']:
        ident = p['id']
        # o enrolamento é desenhado fio a fio; o sólido de envoltória fica só para o CAD
        if not filtro(ident) or p['material'] == 'envoltoria_cobre':
            continue
        v, t, marca = MALHAS[f"v{p['i']}"] * S, MALHAS[f"t{p['i']}"], MALHAS[f"m{p['i']}"]
        me = bpy.data.meshes.new(ident)
        me.from_pydata(v.tolist(), [], t.tolist())
        me.update()
        o = bpy.data.objects.new(ident, me)
        CENA.collection.objects.link(o)
        mat = material_de(p)
        me.materials.append(mat)
        me.materials.append(mat if mat.name in ('fantasma', 'oleo') else M['corte'])
        me.materials.append(M['interior'])
        casca = p['material'] == 'pintura' and mat.name != 'fantasma'
        indice = marca.astype(np.int32)
        if casca:  # face de dentro da chapa recebe o primer
            n = np.empty(len(me.polygons) * 3, np.float32)
            c = np.empty(len(me.polygons) * 3, np.float32)
            me.polygons.foreach_get('normal', n)
            me.polygons.foreach_get('center', c)
            c = c.reshape(-1, 3) - np.array([0, 0, 200 * S], np.float32)
            dentro = (n.reshape(-1, 3) * c).sum(axis=1) < 0
            indice = np.where((indice == 0) & dentro[:len(indice)], 2, indice)
        me.polygons.foreach_set('material_index', indice)
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), dtype=bool))
        o['id'] = ident
        OBJETOS.append(o)


# ---------------------------------------------------------------- anotações visuais
def fio(pontos, r, mat, suave=True):
    cv = bpy.data.curves.new('fio', 'CURVE')
    cv.dimensions = '3D'
    cv.bevel_depth = r * S
    cv.bevel_resolution = 6
    cv.use_fill_caps = True
    sp = cv.splines.new('NURBS' if suave else 'POLY')
    sp.points.add(len(pontos) - 1)
    for i, p in enumerate(pontos):
        sp.points[i].co = (*p, 1)
    if suave:
        sp.order_u, sp.use_endpoint_u = 3, True
    o = bpy.data.objects.new('fio', cv)
    CENA.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def cone(p0, p1, r0, mat):
    d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=r0 * S, radius2=0, depth=d.length, location=(p0 + p1) / 2)
    o = bpy.context.object
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    o.data.materials.append(mat)


def setas():
    r = 2.6 if HIBRIDO else 2.0
    for k, t in enumerate(MANIFESTO['trajetos']):
        pts = [Vector(p) * S for p in t['pontos']]
        raio = r * (1.5 if k == 0 or k == len(MANIFESTO['trajetos']) - 1 else 1.0)
        mat = M[t['linha']]
        fio(pts, raio, mat)
        d = (pts[-1] - pts[-2]).normalized()
        cone(pts[-1], pts[-1] + d * raio * 6 * S, raio * 2.6, mat)


def enrolamento_e_gotas():
    """Fios finos sobre a envoltória do CAD, interrompidos no mesmo setor do corte."""
    a0c, a1c = MANIFESTO['setores']['estator']
    fora_do_corte = lambda a: not (a0c < (a + 180) % 360 - 180 < a1c)
    rnd = random.Random(7)
    for topo, base_h, sentido in ((True, 290, 1), (False, 195, -1)):
        for k in range(230):
            a0 = 360 / 230 * k + rnd.uniform(-0.6, 0.6)
            passo = 62 + rnd.uniform(-4, 4)
            alt = rnd.uniform(27, 36 if topo else 32)
            r0, rm = rnd.uniform(41, 56), rnd.uniform(46, 66)
            trecho = []
            for j in range(19):
                t = j / 18
                a = a0 + passo * t
                if fora_do_corte(a):
                    trecho.append(pol(r0 + (rm - r0) * math.sin(math.pi * t), a, base_h + sentido * alt * math.sin(math.pi * t) ** 0.6))
                    continue
                if len(trecho) > 2:
                    fio(trecho, 1.6, M['cobre'])
                trecho = []
            if len(trecho) > 2:
                fio(trecho, 1.6, M['cobre'])
        for hh, r in ((base_h + sentido * 14, 67), (base_h + sentido * 24, 62)):
            fio([pol(r, a, hh) for a in range(int(a1c) + 2, int(a0c) + 355, 6)], 1.2, M['isolante'])
    for a in (25, 100, 170, 250, 320):  # gotas que caem do topo do eixo
        for k, h in enumerate((300, 286)):
            fio([pol(17 + 7 * k, a, h), pol(17 + 7 * k, a, h - 6)], 1.8 - 0.3 * k, M['oleo_fio'], suave=False)


# ---------------------------------------------------------------- cena
def luzes(alvo, energia=1.0):
    w = bpy.data.worlds.new('mundo')
    CENA.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.55, 0.62, 0.75, 1)
    bg.inputs['Strength'].default_value = 0.6
    for az, el, dist, forca, tam, cor in ((68, 42, 11, 900, 3.5, (1.0, 0.95, 0.88)), (-12, 18, 11, 330, 5, (0.80, 0.88, 1.0)),
                                          (215, 35, 9, 700, 2.0, (0.70, 0.82, 1.0)), (40, 82, 8, 280, 4, (1, 1, 1)), (45, 24, 6, 230, 2.5, (1.0, 0.93, 0.85))):
        l = bpy.data.lights.new('area', 'AREA')
        l.energy, l.size, l.color = forca * energia, tam, cor
        o = bpy.data.objects.new('area', l)
        CENA.collection.objects.link(o)
        a, e = math.radians(az), math.radians(el)
        o.location = alvo + Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e))) * dist
        o.rotation_euler = (alvo - o.location).to_track_quat('-Z', 'Y').to_euler()


def camera(alvo, az, el, dist, lente, orto=None):
    cam = bpy.data.cameras.new('cam')
    o = bpy.data.objects.new('cam', cam)
    CENA.collection.objects.link(o)
    a, e = math.radians(az), math.radians(el)
    o.location = alvo + Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e))) * dist
    o.rotation_euler = (alvo - o.location).to_track_quat('-Z', 'Y').to_euler()
    cam.lens = lente
    if orto:
        cam.type, cam.ortho_scale = 'ORTHO', orto
    CENA.camera = o


# rótulo -> objetos (prefixos do identificador) ou índices de trajeto de gás
ALVOS = {
    'succao': [0], 'gas_succao': [1, 2], 'gas_motor': [4, 5, 3], 'descarga': [7, 8, 6],
    'estator': ['compressor.motor.estator.pacote'], 'rotor': ['compressor.motor.rotor'],
    'eixo': ['compressor.virabrequim_conjunto.virabrequim'], 'canal_oleo': ['compressor.virabrequim_conjunto.virabrequim.canal_oleo'],
    'silencioso_1': ['compressor.descarga_interna.silencioso_1'], 'silencioso_2': ['compressor.descarga_interna.silencioso_2'],
    'valvula_alivio': ['compressor.descarga_interna.valvula_alivio'], 'coletor': ['compressor.descarga_interna.coletor'],
    'suporte': ['compressor.motor.suporte'], 'cabecote_1': ['compressor.cabecote_1.tampa'], 'cabecote_2': ['compressor.cabecote_2.tampa'],
    'valvulas_1': ['compressor.cabecote_1.placa_valvulas', 'compressor.cabecote_1.valvula'], 'cilindro_1': ['compressor.bloco.cilindro_1'],
    'pistao_1': ['compressor.pistao_1'], 'pistao_2': ['compressor.pistao_2'], 'moente': ['compressor.biela_', 'compressor.virabrequim_conjunto.virabrequim.moente'],
    'mola_2': ['compressor.suspensao.mola_'], 'oleo': ['compressor.carter.oleo'], 'mancal_inferior': ['compressor.bloco.mancal_superior'],
}


def primeiro_opaco(origem, direcao, ignorar_oleo):
    grafo = bpy.context.evaluated_depsgraph_get()
    for _ in range(24):
        acertou, local, _n, _i, obj, _m = CENA.ray_cast(grafo, origem, direcao)
        if not acertou:
            return None, None
        mats = [m.name for m in obj.data.materials if m] if hasattr(obj.data, 'materials') else []
        if 'fantasma' in mats or (ignorar_oleo and mats[:1] == ['oleo']):
            origem = local + direcao * 1e-4
            continue
        return local, obj
    return None, None


def ponto_visivel(alvos, preferido):
    """Ponto da peça que a câmera enxerga, o mais perto da âncora; None se estiver toda encoberta."""
    cam = CENA.camera.location
    oleo = alvos == ['compressor.carter.oleo']
    vistos = []
    if isinstance(alvos[0], int):
        for k in alvos:
            pts = [Vector(p) * S for p in MANIFESTO['trajetos'][k]['pontos']]
            for a, b in zip(pts, pts[1:]):
                for j in range(8):
                    p = a.lerp(b, (j + 0.5) / 8)
                    d = (p - cam).normalized()
                    hit, _ = primeiro_opaco(cam, d, True)
                    if hit is None or (hit - cam).length > (p - cam).length - 0.08:
                        vistos.append(p)
            if vistos:
                return vistos[len(vistos) // 2]
        return None
    for o in OBJETOS:
        if not any(o['id'] == a or o['id'].startswith(a + ('' if a.endswith('_') else '.')) for a in alvos):
            continue
        faces = o.data.polygons
        for i in range(0, len(faces), max(1, len(faces) // 500)):
            p = o.matrix_world @ faces[i].center
            d = (p - cam).normalized()
            hit, quem = primeiro_opaco(cam, d, not oleo)
            if quem is not None and quem.name == o.name and (hit - p).length < 0.04:
                vistos.append(p)
    if not vistos:
        return None
    centro = sum(vistos, Vector()) / len(vistos)
    ref = preferido.lerp(centro, 0.5) if preferido is not None else centro
    return min(vistos, key=lambda p: (p - ref).length)


def limpar_veu(caminho):
    """Tira o véu quase transparente que o plano de sombra deixa em toda a imagem."""
    im = bpy.data.images.load(caminho)
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)
    a0 = float(np.percentile(np.concatenate([a[:, :6, 3].ravel(), a[:, -6:, 3].ravel(), a[-6:, :, 3].ravel()]), 90))
    sombra = a[..., :3].max(axis=2) < 0.02
    yy, xx = np.mgrid[0:h, 0:w]
    pena = np.clip(np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / 90, 0, 1)
    a[..., 3] = np.where(sombra, np.clip((a[..., 3] - a0) / (1 - a0), 0, 1) * pena, a[..., 3])
    im.pixels.foreach_set(a.ravel())
    im.filepath_raw, im.file_format = caminho, 'PNG'
    im.save()


def renderizar(w, h, ancoras):
    r = CENA.render
    r.engine = 'CYCLES'
    r.resolution_x, r.resolution_y = w, h
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.filepath = SAIDA
    CENA.cycles.samples = AMOSTRAS
    CENA.cycles.use_denoising = True
    CENA.cycles.transparent_max_bounces = 32
    CENA.view_settings.view_transform = 'AgX'
    CENA.view_settings.look = 'AgX - Medium High Contrast'
    bpy.context.view_layer.update()
    pontos = {}
    for k, p in ancoras.items():
        v = world_to_camera_view(CENA, CENA.camera, p)
        pontos[k] = [round(v.x * w, 1), round((1 - v.y) * h, 1)]
    visiveis = {}
    if ESTILO == 'hibrido':
        for chave, prefixos in ALVOS.items():
            p = ponto_visivel(prefixos, ancoras.get(chave))
            if p is not None:
                v = world_to_camera_view(CENA, CENA.camera, p)
                visiveis[chave] = [round(v.x * w, 1), round((1 - v.y) * h, 1)]
    with open(SAIDA.replace('.png', '.json'), 'w') as f:
        json.dump({'w': w, 'h': h, 'theta': MANIFESTO['theta'], 'pontos': pontos, 'visiveis': visiveis}, f)
    if not os.environ.get('SO_ANCORAS'):
        bpy.ops.render.render(write_still=True)
        if ESTILO == 'realista':
            limpar_veu(SAIDA)


def principal():
    ANC = {k: Vector(v) * S for k, v in MANIFESTO['ancoras'].items()}
    if ESTILO == 'valvulas':
        # explode a pilha do cabeçote 1 ao longo do eixo do cilindro, sem alterar a geometria
        ordem = ['junta', 'espacador_succao', 'valvula_succao', 'placa_valvulas', 'valvula_descarga', 'valvula_descarga.mola', 'valvula_descarga.alojamento', 'junta_tampa', 'tampa', 'parafuso']
        importar(lambda i: i.startswith(('compressor.cabecote_1.', 'compressor.pistao_1', 'compressor.bloco.cilindro_1')))
        passo, pontos = 17.0, {}
        for o in OBJETOS:
            ident = o['id']
            if ident.startswith('compressor.cabecote_1.'):
                resto = ident.split('cabecote_1.')[1]
                chaves = [k for k, n in enumerate(ordem) if resto == n or resto.startswith(n + '.') or resto.startswith(n + '_')]
                exatas = [k for k, n in enumerate(ordem) if resto == n]
                k = exatas[0] if exatas else max(chaves)
                o.location.x = passo * (k + 1) * S
                c = sum((o.matrix_basis @ Vector(b) for b in o.bound_box), Vector()) / 8  # já inclui o afastamento
                z = max((o.matrix_basis @ Vector(b)).z for b in o.bound_box)
                borda = max((o.matrix_basis @ Vector(b)).y for b in o.bound_box)
                pontos.setdefault(f'c{k}', Vector((c.x, borda - 0.03, z)))
        pontos['pistao'] = Vector((76, 0, 137)) * S
        alvo = Vector((190, 0, 112)) * S
        luzes(alvo, 0.7)
        camera(alvo, 60, 22, 14, 85, orto=3.35)
        renderizar(LARGURA, int(LARGURA * 0.5), pontos)
    else:
        importar()
        if ESTILO == 'planta':
            alvo = Vector((0, 0, 90)) * S
            luzes(alvo, 0.55)
            camera(alvo, -90, 89.9, 20, 100, orto=3.75)
            renderizar(LARGURA, LARGURA, ANC)
        else:
            enrolamento_e_gotas()
            setas()
            alvo = Vector((0, 0, 200)) * S
            luzes(alvo)
            camera(alvo, 41, 31, 20, 130)
            if ESTILO == 'realista':
                bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -0.002))
                bpy.context.object.is_shadow_catcher = True
            renderizar(LARGURA, int(LARGURA * 1.22), ANC)
    print('PRONTO', SAIDA)


if __name__ == '__main__':
    principal()
