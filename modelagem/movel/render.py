"""python modelagem/movel/render.py <parte> <escala> <amostras> : pecas da previa revisada. Quadro: X +-190 mm, h -13..427; 6 px/mm na escala 1"""
import sys,os,math,pathlib
PARTE,ESC,AM=sys.argv[1],float(sys.argv[2]),int(sys.argv[3])
sys.dont_write_bytecode=True
sys.argv=['','n/est','n/x.png','realista']; sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'render'))
import bpy, numpy as np, json, blender as b
from mathutils import Vector, Matrix
C=b.CENA; W,H=380,440
b.MANIFESTO['setores']={**b.MANIFESTO['setores'],'estator':(0,90)}
alvo=Vector((0,0,207))*b.S
def mat(nome,cor,metal,rug,ruido=0,esc=60,estria=None,forca=.12,verniz=0,chanfro=.45,faixas=0,sujo=0):
    """metal com quinas chanfradas, textura fina e variacao de rugosidade"""
    m=b.material(nome,cor,metal,rug,verniz=verniz); nt=m.node_tree; p=nt.nodes['Principled BSDF']; N=nt.nodes.new; L=nt.links.new
    g=N('ShaderNodeNewGeometry'); nor=None
    if chanfro:
        bv=N('ShaderNodeBevel'); bv.samples=6; bv.inputs['Radius'].default_value=chanfro*b.S; nor=bv.outputs[0]
    def bump(alt,f,dist):
        nonlocal nor
        q=N('ShaderNodeBump'); q.inputs['Strength'].default_value=f; q.inputs['Distance'].default_value=dist*b.S; L(alt,q.inputs['Height'])
        if nor: L(nor,q.inputs['Normal'])
        nor=q.outputs[0]
    if ruido:
        t=N('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=esc; t.inputs['Detail'].default_value=8; L(g.outputs['Position'],t.inputs['Vector']); bump(t.outputs[0],ruido,.6)
    if estria:   # marcas de usinagem: ruido esticado
        mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=estria; t=N('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=3
        L(g.outputs['Position'],mp.inputs[0]); L(mp.outputs[0],t.inputs['Vector']); bump(t.outputs[0],forca,.5)
    if faixas:
        t=N('ShaderNodeTexWave'); t.bands_direction='Z'; t.inputs['Scale'].default_value=faixas; L(g.outputs['Position'],t.inputs['Vector']); bump(t.outputs[0],.7,1)
    if nor: L(nor,p.inputs['Normal'])
    t=N('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=9; t.inputs['Detail'].default_value=6; L(g.outputs['Position'],t.inputs['Vector'])
    r=N('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7
    r.inputs['To Min'].default_value=max(rug-.07,.05); r.inputs['To Max'].default_value=rug+.10; L(t.outputs[0],r.inputs[0]); L(r.outputs[0],p.inputs['Roughness'])
    # oclusao: encardido leve nos cantos (profundidade)
    ao=N('ShaderNodeAmbientOcclusion'); ao.samples=6; ao.inputs['Distance'].default_value=14*b.S; ao.inputs['Color'].default_value=(*cor,1)
    mx=N('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(*[c*.42 for c in cor],1); mx.inputs[7].default_value=(*cor,1)
    L(ao.outputs['AO'],mx.inputs[0]); L(mx.outputs[2],p.inputs['Base Color'])
    return m
FERRO=(.30,.32,.35); ACO=(.58,.60,.64)
S={'pintura':mat('pint',(.004,.062,.30),.2,.30,ruido=.05,esc=90,verniz=.35),
 'interior':mat('inte',(.15,.195,.27),.35,.55,ruido=.25,esc=45),
 'bloco':mat('blo',(.20,.22,.25),.6,.56,ruido=.55,esc=38),'aco':mat('aco2',ACO,1,.27,estria=(4,4,260)),'aco_escuro':mat('ace',(.10,.105,.12),.9,.42,ruido=.15),
 'biela':mat('bie',(.50,.51,.54),1,.36,ruido=.3,esc=50),'eixo':mat('eix',(.62,.63,.66),1,.24,estria=(2,2,420),forca=.10),'moente':mat('moe',(.74,.74,.76),1,.16,estria=(2,2,420),forca=.06),
 'contrapeso':mat('con',(.23,.24,.27),1,.42,ruido=.35,esc=50),'silencioso':mat('sil',(.055,.06,.07),.8,.38,ruido=.08,verniz=.15),
 'chapas':mat('cha',(.20,.215,.24),1,.40,faixas=9.0,chanfro=0),'rotor':mat('rot',(.15,.16,.185),1,.38,faixas=9.0,chanfro=0),'barra':mat('bar',(.82,.84,.88),1,.30,faixas=9.0,chanfro=0),
 'alu_usinado':mat('alu',(.80,.82,.85),1,.28,estria=(2,2,300)),'cobre':mat('cob',(.72,.23,.065),1,.27,chanfro=0),'latao':mat('lat',(.72,.50,.17),1,.28,estria=(90,90,90),forca=.05),
 'tubo':mat('tub',(.46,.20,.11),1,.36,chanfro=0),'mola':mat('mol',(.06,.065,.075),1,.3,chanfro=0),'borracha':mat('bor',(.012,.012,.014),0,.7),'preto':mat('pre',(.02,.022,.026),.1,.45),
 'isolante':mat('iso',(.62,.58,.42),0,.65,chanfro=0),'vidro':b.M['vidro'],'oleo':mat('ole',(.8,.4,.03),0,.3,chanfro=0),'oleo_fio':mat('olf',(.9,.5,.03),0,.3,chanfro=0),'valvula':mat('val',(.8,.8,.82),1,.2)}
fr=(26,26,230)   # fresado: riscos finos quase horizontais na face
CT={'pintura':mat('k_car',(.66,.68,.72),1,.30,estria=fr),'bloco':mat('k_blo',(.46,.485,.52),1,.38,estria=fr,forca=.22),'aco':mat('k_aco',ACO,1,.26,estria=fr),'aco_escuro':mat('k_ace',(.34,.355,.39),1,.34,estria=fr),
 'silencioso':mat('k_sil',(.66,.68,.72),1,.28,estria=fr),'tubo':mat('k_tub',(.62,.28,.15),1,.32,estria=fr),'cobre':mat('k_cob',(.72,.25,.08),1,.3,estria=fr),'latao':mat('k_lat',(.78,.56,.21),1,.26,estria=fr),
 'chapas':mat('k_cha',(.36,.38,.42),1,.36,faixas=9.0,chanfro=.3),'preto':S['preto'],'borracha':S['borracha']}
def torneado(i):  # pistao de aluminio torneado: riscos finos ao longo do eixo do cilindro
    return mat(f'pis{i}',(.66,.675,.70),1,.34,estria=(330,5,5) if i==1 else (5,330,5),forca=.16,ruido=.08,esc=80)
PIS={1:torneado(1),2:torneado(2)}
def carregar(pre,novo):
    man=json.load(open(pre+'.json')); mal=np.load(pre+'.npz'); r=[]
    a0,a1=b.MANIFESTO,b.MALHAS; b.MANIFESTO,b.MALHAS=man,mal; b.OBJETOS=[]; b.importar(); r=b.OBJETOS; b.MANIFESTO,b.MALHAS=a0,a1
    for o,p in zip(r,[p for p in man['pecas'] if p['material']!='envoltoria_cobre']):
        ms=o.data.materials; ms[0]=S.get(p['material'],S['aco']); ms[1]=CT.get(p['material'],CT['aco']); ms[2]=S['interior']
        if p['id'].startswith('compressor.pistao'): 
            i=int(p['id'][18]); 
            if p['id'].endswith(f'pistao_{i}'): ms[0]=PIS[i]
    return r
import blender
_M0=dict(b.M)
for k in('rotor',): b.M[k]=b.M['chapas']
b.M['biela']=b.M['biela']; b.M['cobre']=S['cobre']; b.M['isolante']=S['isolante']; b.M['oleo_fio']=S['oleo_fio']
EST=carregar('n/est',0); antes=set(C.collection.objects); b.enrolamento_e_gotas(); FIOS=[o for o in C.collection.objects if o not in antes]
for o in list(FIOS):
    if o.data.materials[0]==S['oleo_fio']: FIOS.remove(o); bpy.data.objects.remove(o)
MOV=carregar('n/mov',0); mv={o['id']:o for o in MOV}
PST={i:[o for o in EST if o['id'].startswith(f'compressor.pistao_{i}')] for i in(1,2)}
TUB=[]
for k,v in json.load(open('n/tubos.json')).items():
    if k in('1','2','desce','sai'): TUB.append(b.fio([Vector(p)*b.S for p in v],6.4,S['tubo'],suave=False)); TUB[-1].data.bevel_resolution=12
OLEO=[o for o in EST if o['id']=='compressor.carter.oleo']
FIX=[o for o in EST if o not in PST[1]+PST[2]+OLEO]+FIOS+TUB
ENV=[o for k,o in mv.items() if k.startswith('e.')]
b.luzes(alvo,0.8)
def luz(az,el,d,e,t,cor,ty=None):
    l=bpy.data.lights.new('a','AREA'); l.energy,l.size,l.color=e,t,cor
    if ty: l.shape='RECTANGLE'; l.size_y=ty
    o=bpy.data.objects.new('a',l); C.collection.objects.link(o); a,q=math.radians(az),math.radians(el)
    o.location=alvo+Vector((math.cos(q)*math.cos(a),math.cos(q)*math.sin(a),math.sin(q)))*d; o.rotation_euler=(alvo-o.location).to_track_quat('-Z','Y').to_euler()
for o in C.collection.objects:
    if o.type=='LIGHT': o.data.energy*=.8
luz(88,20,10,520,.7,(1,.97,.92),7); luz(-6,12,10,300,.5,(.82,.90,1),7)   # duas faixas altas: brilho vertical nos cilindros
C.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
b.camera(alvo,45,0,20,100,orto=4.4)
r=C.render; r.engine='CYCLES'; r.resolution_x=round(W*6*ESC); r.resolution_y=round(H*6*ESC); r.film_transparent=True
r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; C.cycles.samples=AM; C.cycles.use_denoising=True; C.cycles.max_bounces=6; C.cycles.adaptive_threshold=.02
C.view_settings.view_transform='AgX'; C.view_settings.look='AgX - Medium High Contrast'; r.use_persistent_data=True
def ver(cam,cena=(),recorte=()):
    """cam aparece; cena so ilumina e faz sombra; recorte tampa (holdout); o resto some"""
    for o in C.collection.objects:
        if o.type not in('MESH','CURVE'): continue
        o.hide_render=not(o in cam or o in cena or o in recorte); o.visible_camera=o in cam or o in recorte; o.is_holdout=o in recorte
def faixa(x0,x1,h0,h1):
    r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x=.5+x0/W,.5+x1/W; r.border_min_y,r.border_max_y=(h0-207)/H+.5,(h1-207)/H+.5
def sai(n): r.filepath=os.path.abspath(f'n/o/{n}.png'); bpy.ops.render.render(write_still=True)
def pistao(i,x):
    a=math.radians(0 if i==1 else 90); d=(x-79.29) if i==1 else x-PX90
    for o in PST[i]: o.matrix_world=Matrix.Translation((d*math.cos(a)*b.S,d*math.sin(a)*b.S,0))
PX90=math.sqrt(62*62-17.29**2)
if PARTE=='fundo': ver(FIX,[o for o in ENV if 'rotor' not in o['id'] and 'anel' not in o['id']]); sai('fundo')
if PARTE=='giro':
    faixa(-47,47,16,304); ver(ENV,FIX); sai('giro')
    mv['e.rotor'].data.materials[0]=S['barra']; faixa(-36,36,186,299); sai('barra')
if PARTE=='pistoes':
    for i,h in((1,112),(2,96)):
        for n,x in(('a',79.29),('b',44.71)):   # perto e longe da valvula
            pistao(i,x); X=.7071*(x+3.75)*(-1 if i==1 else 1); faixa(X-34,X+34,h-26.5,h+26.5); ver(PST[i],FIX+ENV); sai(f'p{i}{n}')
if PARTE=='bielas':
    for i,h in((1,112),(2,96)):
        a=0 if i==1 else 90; s=-1 if i==1 else 1
        M=Matrix.Translation((0,0,h*b.S))@Matrix.Rotation(math.radians(a),4,'Z')
        for k,x0,x1 in(('cabeca',-21,21),('haste',*sorted((s*11,s*42)))):
            o=mv[f'b{i}.{k}']; o.matrix_world=M; faixa(x0,x1,h-9,h+9); ver([o],FIX); sai(f'b{i}{k}')
if PARTE=='masc':
    C.cycles.use_denoising=False; C.cycles.samples=16; r.resolution_x=round(W*3*ESC*2/2); r.resolution_y=round(H*3*ESC)
    for n,k in(('mg',ENV),('mb',[mv['v1.biela'],mv['v2.biela']]),('mp1',[mv['v1.pistao']]),('mp2',[mv['v2.pistao']]),('mo',OLEO)): ver(k,(),FIX); sai(n)
if PARTE=='masc2':
    C.cycles.use_denoising=False; C.cycles.samples=16; r.resolution_x=round(W*3*ESC); r.resolution_y=round(H*3*ESC)
    CA=[o for o in EST if o['id'] in('compressor.carcaca.inferior','compressor.carcaca.superior')]
    TP=TUB+[o for o in EST if o['id'].endswith('.entrada')]
    for n,k in(('mt',TP),('mi',CA)): ver(k,(),[o for o in FIX if o not in k]); sai(n)
