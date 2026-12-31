"""Trocador com ventiladores, de frente e em escala, para a tela cheia do simulador (docs 26 §13).

    python trocador.py <nome> <largura mm> <altura mm> <ventiladores> <diametro mm> <amostras> <saida>

Grava tres imagens: <nome>-corpo (gabinete e aletas), <nome>-helice (uma helice, que o app gira) e
<nome>-grade (grades e motores). 1,25 px/mm no corpo e na grade; a helice sai em 1,5 px/mm.
Largura, altura e ventiladores vem do fabricante; o resto (moldura, aletas, pas, grade) e ilustrativo.
Requer bpy (requisitos.txt).
"""
import bpy,math,os,sys
nome,W,H,NF,DF,AM,SAIDA=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),int(sys.argv[4]),float(sys.argv[5]),int(sys.argv[6]),sys.argv[7]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;U=.01
def mat(n,c,m,r,em=0):
    x=bpy.data.materials.new(n);x.use_nodes=True;b=x.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=m;b.inputs['Roughness'].default_value=r;return x
evap=nome=='evaporadora'
casco=mat('c',(.62,.68,.74) if evap else (.30,.34,.40),.35,.38);alu=mat('a',(.42,.48,.55),.9,.42);esc=mat('e',(.012,.016,.024),.2,.6);pa=mat('p',(.20,.25,.32) if evap else (.10,.12,.15),.35,.35);aro=mat('g',(.72,.76,.80),.9,.28);par=mat('s',(.5,.52,.55),1,.3);mot=mat('m',(.07,.08,.10),.5,.4)
def cx(x0,x1,z0,z1,y0,y1,m,bev=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2*U,(y0+y1)/2*U,(z0+z1)/2*U));o=bpy.context.object;o.scale=((x1-x0)*U,(y1-y0)*U,(z1-z0)*U);bpy.ops.object.transform_apply(scale=True);o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL');b.width=bev*U;b.segments=4
    return o
t=34
cx(0,W,0,H,150,160,esc)
f=cx(t+58,t+61.5,t,H-t,40,150,alu);a=f.modifiers.new('a','ARRAY');a.use_relative_offset=False;a.use_constant_offset=True;a.constant_offset_displace=(9*U,0,0);a.count=int((W-2*t-116)/9)
for x in(t+48,W-t-58): cx(x,x+10,t,H-t,20,150,aro,1)
cx(0,W,0,t,-40,160,casco,7);cx(0,W,H-t,H,-40,160,casco,7);cx(0,t,t-3,H-t+3,-38,160,casco,5);cx(W-t,W,t-3,H-t+3,-38,160,casco,5)
for x in(17,W-17):
    for z in(H*.2,H*.8,H/2):
        bpy.ops.mesh.primitive_cylinder_add(radius=6*U,depth=5*U,vertices=6,location=(x*U,-42*U,z*U),rotation=(math.pi/2,0,0));bpy.context.object.data.materials.append(par)
def toro(x,z,y,R,r,m):
    bpy.ops.mesh.primitive_torus_add(major_radius=R*U,minor_radius=r*U,major_segments=128,minor_segments=10,location=(x*U,y*U,z*U),rotation=(math.pi/2,0,0));bpy.context.object.data.materials.append(m);bpy.ops.object.shade_smooth()
PAS,GRADE=[],[]
passo=(W-2*t-116)/NF
for i in range(NF):
    x=t+58+passo*(i+.5);z=H/2;R=DF/2
    bpy.ops.mesh.primitive_cylinder_add(radius=(R+12)*U,depth=8*U,vertices=128,location=(x*U,36*U,z*U),rotation=(math.pi/2,0,0));bpy.context.object.data.materials.append(esc)
    toro(x,z,26,R+10,9,casco)
    base=set(S.collection.objects)
    for k in range(5):
        A=k*2*math.pi/5+i*.5;v=[];N=14;M=8
        for a in range(N+1):
            q=a/N;r=R*(.20+.76*q)
            for b in range(M+1):
                w=b/M-.5;an=A+w*(1.02-.28*q)+q*.38;y=14+w*46*(1-.25*q)-6*math.cos(w*3)
                v.append(((x+r*math.cos(an))*U,y*U,(z+r*math.sin(an))*U))
        F=[(a*(M+1)+b,a*(M+1)+b+1,(a+1)*(M+1)+b+1,(a+1)*(M+1)+b) for a in range(N) for b in range(M)]
        me=bpy.data.meshes.new('p');me.from_pydata(v,[],F);o=bpy.data.objects.new('p',me);S.collection.objects.link(o);me.materials.append(pa);[setattr(q,'use_smooth',True) for q in me.polygons];o.modifiers.new('s','SOLIDIFY').thickness=2.5*U
    pas=set(S.collection.objects)-base
    bpy.ops.mesh.primitive_cylinder_add(radius=R*.23*U,depth=50*U,vertices=96,location=(x*U,4*U,z*U),rotation=(math.pi/2,0,0));o=bpy.context.object;o.data.materials.append(mot);b=o.modifiers.new('b','BEVEL');b.width=9*U;b.segments=5
    for q in(.34,.50,.66,.82,.98): toro(x,z,-24,R*q,1.7,aro)
    for k in range(4):
        A=k*math.pi/4+.39;bpy.ops.mesh.primitive_cylinder_add(radius=2*U,depth=2*R*U,location=(x*U,-22*U,z*U),rotation=(0,math.pi/2-A,0));bpy.context.object.data.materials.append(aro)
    for o in pas: PAS.append((i,o))
    for o in set(S.collection.objects)-base-pas: GRADE.append(o)
def luz(x,y,z,e,sx,sy,rx,ry=0,c=(1,1,1)):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.color=c;o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler=(rx,ry,0)
k=W*U
luz(k*.4,-14,H*U+9,2600*k/12,k*1.3,3,math.radians(48));luz(k*.5,-16,-3,500*k/12,k,3,math.radians(105),0,(.75,.86,1))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.42,.55,1);w.node_tree.nodes['Background'].inputs[1].default_value=.45
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=W*U;o=bpy.data.objects.new('c',c);S.collection.objects.link(o);o.location=(W*U/2,-40,H*U/2);o.rotation_euler=(math.pi/2,0,0);S.camera=o
S.render.engine='CYCLES';S.cycles.samples=AM;S.cycles.use_denoising=True;S.render.film_transparent=True;S.render.resolution_x=int(W*1.25);S.render.resolution_y=int(H*1.25);S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
def gravar(sufixo,ver):
    for q in S.collection.objects:
        if q.type=='MESH': q.hide_render=not ver(q)
    S.render.filepath=os.path.abspath(os.path.join(SAIDA,f'{nome}-{sufixo}.png'));bpy.ops.render.render(write_still=True)
moveis=[q for _,q in PAS]
gravar('corpo',lambda q:q not in moveis and q not in GRADE)
gravar('grade',lambda q:q in GRADE)
lado=DF*1.02;o.location=((t+58+passo*.5)*U,-40,H/2*U);c.ortho_scale=lado*U
S.render.resolution_x=S.render.resolution_y=int(lado*1.5)
gravar('helice',lambda q:any(i==0 and q is p for i,p in PAS))
