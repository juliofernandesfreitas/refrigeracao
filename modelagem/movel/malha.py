"""Malha da previa revisada: corte composto, conexoes rebatidas para o plano do desenho, envelope de revolucao."""
import sys,math,json,pathlib; sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1])); sys.dont_write_bytecode=True
import cadquery as cq, nucleo
from compressor import mtz80 as z
from nucleo import V,Corte,cilindro,pol,poligono_regular,caixa_girada,revolucao,prisma
def _suave(p):
    for _ in range(2):
        o=[]
        for i,b in enumerate(p):
            a,c=p[i-1],p[(i+1)%len(p)]; g=abs((math.atan2(c[1]-b[1],c[0]-b[0])-math.atan2(b[1]-a[1],b[0]-a[0])+math.pi)%(2*math.pi)-math.pi)
            if b[0]==0 or not .02<g<math.radians(50): o.append(b)
            else: o+=[tuple(b[k]+.25*(a[k]-b[k]) for k in(0,1)),tuple(b[k]+.25*(c[k]-b[k]) for k in(0,1))]
        p=o
    return p
_r=z.revolucao; z.revolucao=lambda p,centro=(0,0),angulo=360:_r(_suave(p) if len(p)>=14 else p,centro,angulo)
_v=z.varrer
def varrer(pts,r):   # so a saida do tubo de descarga muda: termina no plano do desenho (az 135)
    if len(pts)==15 and r==6.4: pts=pts[:12]+[pol(84,-165,58),pol(102,-205,66),pol(130,-225,74),pol(150,-225,74)]
    return _v(pts,r)
z.varrer=varrer
m=z.montar(); P=m.pecas
AZS,AZD=-45,135
for k in('conexao_succao','conexao_descarga'): del P['compressor.carcaca.'+k]
for k,a,h in(('conexao_succao',AZS,265),('conexao_descarga',AZD,74)):
    r0=143.9 if h>150 else 140.9
    m.juntar('compressor.carcaca.'+k,cilindro(pol(r0-4,a,h),pol(158,a,h),17,11),'latao','M')
    m.juntar('compressor.carcaca.'+k,poligono_regular(pol(155,a,h),pol(172,a,h),21).cut(cilindro(pol(150,a,h),pol(180,a,h),11)),'latao','M')
    furo=cilindro(pol(120,a,h),pol(170,a,h),17)
    for c in('superior','inferior'): P['compressor.carcaca.'+c].solido=P['compressor.carcaca.'+c].solido.cut(furo)
i_t='compressor.descarga_interna.tubo_descarga'; pc=P[i_t]; sol=pc.solido.Solids(); print(len(sol),[round(x.BoundingBox().zmin) for x in sol])
def tubo(pts,r):   # tubo por trechos curtos: curva suave de Catmull-Rom, sem falha de varredura
    q=[pts[0]]+pts+[pts[-1]]; c=[]
    for i in range(1,len(q)-2):
        for k in range(8):
            t=k/8; c.append(q[i]*(1-t)**1*0+(q[i]*2+(q[i+1]-q[i-1])*t+(q[i-1]*2-q[i]*5+q[i+1]*4-q[i+2])*t*t+(q[i]*3-q[i-1]-q[i+1]*3+q[i+2])*t**3)*.5)
    return c+[pts[-1]]
TOPO={1:[pol(105,0,299),pol(105,0,335),pol(100,4,362),pol(84,28,379),pol(76,62,383),pol(84,100,380),pol(100,140,372)],2:[pol(105,90,299),pol(105,90,340),pol(103,100,362),pol(100,118,372),pol(100,140,370)]}
del P[i_t]
CURVAS={k:[tuple(p.toTuple()) for p in tubo(v,6.4)] for k,v in TOPO.items()}
CURVAS['entrada1']=[tuple(p.toTuple()) for p in tubo([pol(120,0,98)+V(0,-34,0),pol(120,0,102)+V(0,-46,0),pol(117,0,138)+V(0,-42,0),pol(108,0,150)+V(0,-16,0),pol(105,0,159)],6.5)]
CURVAS['desce']=[tuple(p.toTuple()) for p in tubo([pol(100,140,358),pol(108,142,330),pol(115,144,290),pol(115,144,200),pol(115,144,135),pol(110,145,98),pol(94,138,64),pol(76,112,53),pol(65,91,52)],6.4)]
CURVAS['sai']=[tuple(p.toTuple()) for p in tubo([pol(63,-1,52),pol(64,-45,52),pol(68,-90,52),pol(84,-135,54),pol(98,-185,60),pol(110,-212,69),pol(130,-225,74),pol(152,-225,74)],6.4)]
json.dump({str(k):v for k,v in CURVAS.items()},open('n/tubos.json','w'))
Q=Corte.setor(0,90); CAR=[Corte.setor(-18,108),Corte.setor(-46,-17,236,294),Corte.setor(107,136,45,103)]; MEIO=[Corte.setor(-45,135)]
FORA=('compressor.carcaca.pe_1','compressor.carcaca.coxim_1','compressor.suspensao.pino_1','compressor.suspensao.mola_1','compressor.bloco.assento_mola_1','compressor.carcaca.olhal','compressor.carcaca.poco_aquecedor_ptc')
mov={p.id for p in P.values() if p.movel}
def f(i):
    if i in FORA or '.valvula_succao' in i or ('.valvula_descarga' in i and 'cabecote' in i and not i.endswith('alojamento')): return None
    if i in mov: return [] if 'pistao' in i else None
    if i.startswith('compressor.carcaca.conexao_') and 'equal' not in i: return MEIO
    if i.startswith(('compressor.carcaca.inferior','compressor.carcaca.superior','compressor.carcaca.solda','compressor.carcaca.base')): return CAR
    if i.endswith('tubo_descarga'): return [Corte.setor(0,90,-60,150)]
    if i=='compressor.carter.oleo': return [Q]
    return [Q]
nucleo.exportar_malhas(m,z.poses(m,0),f,'n/est',{'theta':0,'setores':{**z.SETORES,'estator':(0,90)},'trajetos':[],'ancoras':{}},tol=.05)
# envelope de revolucao do conjunto girante, bielas em partes e varredura dos pistoes (para mascara)
n=nucleo.Montagem('env',m.parametros); c=lambda r,a,b,ri=0:cilindro(V(0,0,a),V(0,0,b),r,ri)
for k,s,mat in(('eixo',c(12.6,18,81),'eixo'),('eixo2',c(14,126,141),'eixo'),('eixo3',c(12.5,141,302),'eixo'),('pescador',c(17,20,34),'contrapeso'),
  ('web1',c(35,81,88.5),'aco'),('web2',c(35,119.5,126),'aco'),('moente',c(13.5,88.5,119.5),'moente'),('contrapeso',c(45,144,157),'contrapeso'),
  ('rotor',c(35,197,288),'rotor'),('anel1',c(33,188,197),'alu_usinado'),('anel2',c(33,288,297),'alu_usinado')): n.juntar('e.'+k,s,mat)
L=62
for i in(1,2):
    n.juntar(f'b{i}.cabeca',cilindro(V(0,0,-6.8),V(0,0,6.8),20,13.6),'biela')
    n.juntar(f'b{i}.haste',prisma([(18,9.5),(28,6),(48,5),(L-8.5,7),(L-8.5,-7),(48,-5),(28,-6),(18,-9.5)],-4.5,4.5),'biela')
    a,h=(0,112) if i==1 else (90,96)
    n.juntar(f'v{i}.pistao',cilindro(pol(26,a,h),pol(104.6,a,h),24.9),'pistao')
    n.juntar(f'v{i}.biela',caixa_girada(a,0,60,-22,22,h-7,h+7),'pistao')
nucleo.exportar_malhas(n,{},lambda i:[],'n/mov',{'theta':0,'setores':z.SETORES,'trajetos':[],'ancoras':{}},tol=.03)
print('ok')
