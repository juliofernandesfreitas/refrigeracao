'use strict';
// Prévia da linha de líquido. Mundo em mm: x no sentido do fluxo, y para cima, tubo no eixo y = 0.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const XV = 218;                       // centro do visor
const C = window.CAMPO, V = window.VISTAS, P = window.PECAS;
const TF = C.filtro.tau, T1 = 20 + TF, T2 = T1 + (XV - 60 - 121.4), T3 = T2 + C.visor.tau;

const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D ac,ad,ai,cf,cv,ct,rot;   // atlas: cor, dados e peça; campos-guia; etiqueta
uniform vec2 cam,res; uniform float sobe,mmpx,t,transp,a0,a1,umid,sat,obs; uniform vec2 luz; uniform vec3 sel;
out vec4 sai;
const vec4 QF=vec4(-20.,121.4,-30.,30.), QV=vec4(-60.,60.,-10.5,16.5), QT=vec4(-60.,60.,-15.,15.);
${Object.entries({FC:'filtro_corte',FM:'filtro_miolo',FF:'filtro_fechado',VC:'visor_corte',VT:'visor_topo',VB:'visor_base'}).map(([k,n])=>{const a=V.atlas,q=a.vistas[n];return `const vec4 ${k}=vec4(${[q[0]/a.w,q[1]/a.h,q[2]/a.w,q[3]/a.h].map(v=>v.toFixed(7)).join()});`}).join('')}
vec4 RF;   // vista do filtro em uso: cortada embaixo, inteira por dentro da carcaça transparente em cima
const float XV=${XV.toFixed(1)},T1=${T1.toFixed(3)},T2=${T2.toFixed(3)},T3=${T3.toFixed(3)},TT=${C.visor_topo.tau.toFixed(3)};
const vec3 LIQ=vec3(.90,.07,.06),VAP=vec3(1.,.55,.20),FUNDO=vec3(.027,.039,.063);
float sorteio(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
float onda(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sorteio(i),sorteio(i+vec2(1,0)),f.x),mix(sorteio(i+vec2(0,1)),sorteio(i+vec2(1,1)),f.x),f.y);}
float ondas(vec2 p){return onda(p)*.55+onda(p*2.03+7.1)*.3+onda(p*4.1+3.7)*.15;}
vec2 uvde(vec2 p,vec4 q){return vec2((p.x-q.x)/(q.y-q.x),1.-(p.y-q.z)/(q.w-q.z));}
bool dentro(vec2 u){return u.x>.002&&u.x<.998&&u.y>.004&&u.y<.996;}
vec4 cor(vec4 v,vec2 u,float l){return textureLod(ac,v.xy+u*v.zw,l);}
vec3 dad(vec4 v,vec2 u,float l){return textureLod(ad,v.xy+u*v.zw,l).rgb;}
int id(vec4 v,vec2 u){return dentro(u)?int(textureLod(ai,v.xy+u*v.zw,0.).r*255./16.+.5):0;}
// brilho que acompanha a luz móvel, somado à luz fixa do render
float lodF,lodV,gX;
vec3 brilho(vec3 cor,vec3 d,float forca){vec2 n=(d.xy-.502)*2.;vec3 N=vec3(n,sqrt(max(0.,1.-dot(n,n))));
 vec3 H=normalize(normalize(vec3(luz.x*.9,.45+luz.y*.7,.8))+vec3(0,0,1));float e=max(dot(N,H),0.);
 float liso=smoothstep(.0,.10,dot(n,n));   // face plana de corte não brilha
 return cor*(1.+liso*forca*(.16*pow(e,9.)-.04))+liso*forca*(cor*.55*pow(e,60.)+.07*pow(e,220.));}
float contorno(vec4 s,vec2 u,vec4 q,int k){vec2 e=vec2(1./(q.y-q.x),1./(q.w-q.z))*mmpx*2.2;
 bool a=id(s,u)==k;int n=int(id(s,u+vec2(e.x,0))==k)+int(id(s,u-vec2(e.x,0))==k)+int(id(s,u+vec2(0,e.y))==k)+int(id(s,u-vec2(0,e.y))==k);
 return (a&&n<4)||(!a&&n>0)?1.:0.;}
// vazio local: bolsões irregulares que nascem do ruído esticado no sentido do fluxo, nunca bolhas redondas
float vazio(float a,float u){float n=ondas(vec2(u/26.,1.7));return a<.004?0.:a>.97?1.:clamp(a*(.15+1.75*smoothstep(.22,.78,n)),0.,.97);}
// fluido: u tempo de trânsito menos relógio; psi linha de corrente; y altura; fundo e topo da região; esp espessura (mm)
vec3 fluido(vec3 atras,float tau,float psi,float y,float bx,float tp,float esp,float a,float raio){
 float u=tau-t,al=raio>20.?a:vazio(a,u),h=(y-bx)/max(tp-bx,.1);
 float n=ondas(vec2(u/13.,psi*2.6)),fio=onda(vec2(u/19.+n*.7,psi*7.));
 float prof=clamp(esp/raio,0.,1.),som=.30+.62*prof;
 vec3 liq=mix(atras*vec3(1.05,.16,.12),LIQ*som,.62);
 liq*=.80+.55*n; liq+=vec3(1.,.28,.18)*pow(fio,4.)*.50*som+vec3(1.,.55,.45)*exp(-pow((h-.80)*13.,2.))*.13*(.5+n);
 float fv=ondas(vec2(u/8.,psi*3.4+n));
 vec3 vap=mix(atras*vec3(1.1,.72,.42),VAP*(.38+.50*prof),.46)+vec3(1.,.70,.36)*(fv-.45)*.40;
 if(al<=0.)return liq; if(al>=1.)return vap;
 float uc=raio>20.?gX-t*.35:u;   // na carcaça larga a superfície anda devagar e por igual
 float cresp=(ondas(vec2(uc/5.5,2.3))-.5)*.16+(onda(vec2(uc/2.1,8.1))-.5)*.05;
 float d=(h-(1.-al)+cresp*min(1.,al*5.))*max(tp-bx,.1);
 // pedaços de vapor arrastados logo abaixo da superfície
 float k=ondas(vec2(uc/3.4,h*5.+uc*.05)),arr=smoothstep(.60,.70,k+.22*smoothstep(-3.6,0.,d)-.13)*step(d,0.)*smoothstep(.02,.15,al)*step(raio,20.);
 float m=smoothstep(-.12,.12,d); vec3 c=mix(liq,vap,max(m,arr*.72));
 c+=vec3(1.,.86,.66)*(exp(-abs(d)*5.5)*.75+arr*(1.-smoothstep(.0,.09,abs(k+.22*smoothstep(-3.6,0.,d)-.13-.655)))*.45);
 return c;}
vec3 tubo(vec3 base,vec2 p,bool corte,float opac){float y=abs(p.y);if(y>4.76)return base;
 float n=p.y/4.76,z=sqrt(max(0.,1.-n*n));vec3 cu=vec3(.80,.40,.23);
 float faixa=pow(max(0.,1.-abs(n-.42-luz.y*.2)*3.2),3.)+.5*pow(max(0.,1.-abs(n+.55)*5.),3.);
 vec3 fora=cu*(.22+.55*z)+vec3(1.,.74,.58)*faixa*.55;
 if(!corte)return mix(base,fora,opac);
 if(y>3.95)return vec3(.93,.62,.47)*(.93+.07*onda(p*vec2(3.,9.)));
 return cu*(.30+.35*z)+vec3(1.,.6,.4)*pow(max(0.,1.-abs(n+.5)*3.),3.)*.25;}
vec3 secao(vec2 p,vec3 base){ // meia seção com o fluido; p no mundo
 gX=p.x; vec3 col=base; vec2 pf=p,pv=vec2(p.x-XV,p.y); vec2 uf=uvde(pf,QF),uv=uvde(pv,QV);
 bool emT=p.x<-9.5||(p.x>111.9&&p.x<XV-51.5)||p.x>XV+51.5; float flu=0.;
 float tau=0.,psi=0.,bx=-3.95,tp=3.95,esp=0.,a=a1,raio=3.95;
 if(dentro(uf)){vec4 c=cor(RF,uf,lodF);int i=id(RF,uf);vec3 d=dad(RF,uf,lodF);vec4 k=texture(cf,vec2(uf.x,1.-uf.y));
  col=mix(col,brilho(c.rgb,d,i==6?0.:i==7?.15:.8),c.a);
  float q=k.b,lado=p.y<0.?-1.:1.;
  a=mix(a0,a1,smoothstep(.15,.95,q)); tau=k.r+20.;psi=k.g*lado;tp=k.a;bx=-k.a;esp=d.b*25.5;raio=25.;
  if(abs(p.y)<4.77&&(p.x<2.6||p.x>98.8))raio=3.95;
  if(p.x>98.8&&abs(p.y)<4.77)tau=T1+p.x-121.4;
  flu=smoothstep(.10,.32,esp)*step(abs(p.y),25.2);if(p.x<-7.||p.x>109.4)flu*=step(abs(p.y),4.8);
  if(i==6&&flu<.5){ // núcleo: molhado, com frente ilustrativa de água adsorvida e sujeira na entrada
   float g=ondas(p*1.7),nv=smoothstep(-1.,1.,p.y-mix(-23.,23.,1.-a));
   vec3 mol=mix(LIQ,VAP,nv*step(.004,a));
   float corre=ondas(vec2((k.r+20.-t)/12.,psi*9.));
   col*=mix(vec3(.92),mol*1.1+.16,.40); col+=mol*pow(corre,3.)*.42;
   float qf=sat*1.12-.04,agua=smoothstep(qf+.05,qf-.05,q+(g-.5)*.16);
   col=mix(col,vec3(.10,.38,.95)*(.45+.9*c.g),agua*.62);
   col+=vec3(.3,.6,1.)*exp(-abs(q+(g-.5)*.16-qf)*38.)*.28*step(.01,sat);
   float suj=smoothstep(.0,.05,obs*.16*(1.1-.2*g)-q-(ondas(p*3.1)-.5)*.05);
   col=mix(col,vec3(.085,.060,.045)*(.6+g),suj*.92);}
  else if(i==7&&flu<.5){float g=ondas(p*vec2(5.,1.4));vec3 mol=mix(LIQ,VAP,step(.004,a)*smoothstep(-2.,2.,p.y-mix(-23.,23.,1.-a)));
   col*=mix(vec3(1),mol+.25,.42);col=mix(col,vec3(.12,.09,.07),smoothstep(.62,.40,g)*obs*.55);}
 }
 if(dentro(uv)){vec4 c=cor(VC,uv,lodV);int i=id(VC,uv);vec3 d=dad(VC,uv,lodV);vec4 k=texture(cv,vec2(uv.x,1.-uv.y));
  vec3 b=brilho(c.rgb,d,i==6||i==7||i==10?.1:.9);
  if(i==7)b=mix(vec3(.16,.72,.20),vec3(.98,.80,.05),umid)*(.55+.5*c.g);
  if(i==11){float s=smoothstep(.55,0.,abs(fract((pv.x+pv.y*.7)/19.-luz.x*.35+.2)-.5));b=b*vec3(.86,.96,1.)*.80+vec3(.45,.62,.75)*s*.12;
   float hv=1.-smoothstep(6.6,9.4,pv.y);b+=mix(LIQ,VAP,a1)*hv*.14;}
  col=mix(col,b,c.a); tau=mix(T2+k.r,T3+pv.x-60.,smoothstep(16.,48.,pv.x));psi=k.g;bx=k.b;tp=k.a;esp=d.b*25.5;raio=abs(pv.x)<7.?7.:3.95;a=a1;
  flu=smoothstep(.08,.26,esp)*step(pv.y,6.6)*step(-7.1,pv.y)*(abs(pv.x)<7.?1.:smoothstep(.12,.02,abs(pv.y)-(abs(pv.x)<16.2?3.9:tp)));
 }
 if(emT){col=tubo(col,p,true,1.);esp=sqrt(max(0.,15.6-p.y*p.y));if(abs(p.y)<3.95){flu=1.;psi=p.y/3.95;bx=-3.95;tp=3.95;raio=3.95;
   tau=p.x<0.?p.x+40.:p.x<XV?T1+p.x-121.4:T3+p.x-XV-60.;a=p.x<50.?a0:a1;}
  else if(abs(p.y)<4.77)flu=0.;}
 else if(abs(pv.x)>16.2&&dentro(uv)&&p.x>140.||(dentro(uf)&&(p.x<0.||p.x>101.4)))if(flu>.5){float z=sqrt(max(0.,1.-p.y*p.y/22.7));col=vec3(.80,.40,.23)*(.30+.35*z)+vec3(1.,.6,.4)*pow(max(0.,1.-abs(p.y/4.76+.5)*3.),3.)*.25;}
 if(flu>0.)col=mix(col,fluido(col,tau,psi,p.y,bx,tp,max(esp,.4),a,raio),flu);
 return col;}
vec3 fechado(vec2 p,vec3 base,float op){ // por fora, com transparência seletiva
 vec3 col=base;vec2 uf=uvde(p,QF);
 float z=sqrt(max(0.,1.-p.y*p.y/22.7));bool peca=p.x>-19.&&p.x<120.4;
 if(!peca)return tubo(col,p,false,1.-op*(1.-.55*pow(1.-z,2.)));
 vec4 c=vec4(0);vec3 d=vec3(.5,.5,0);
 if(dentro(uf)){c=cor(FF,uf,lodF);d=dad(FF,uf,lodF);}
 vec2 n=(d.xy-.502)*2.;float nz=sqrt(max(0.,1.-dot(n,n)));
 vec3 b=brilho(c.rgb,d,.9);
 if(dentro(uf)&&p.x>17.&&p.x<43.){ // seta do sentido do fluxo
  vec2 s=vec2(p.x-30.,p.y);float g=max(abs(s.y)-1.1,abs(s.x+3.)-9.);float k=max(abs(s.y)*.9+(s.x-6.)*.75-4.2,-(s.x-6.));
  b=mix(b,vec3(.86,.89,.93)*(.55+.45*nz),smoothstep(.12,-.12,min(g,k)));}
 float al=c.a*(1.-op*(1.-.60*pow(1.-nz,1.6)));
 return mix(col,b,al);}
vec3 decima(vec3 fundo,float tr,float psi,vec2 q,float lz){ // fluido olhado de cima: o vapor aparece em manchas
 float us=T2+tr-t,n=ondas(vec2(us/10.,psi*2.6)),fio=onda(vec2(us/15.+n,psi*6.));
 vec3 liq=(fundo*vec3(1.05,.20,.13)+LIQ*.24)*(.62+.62*n)*lz+vec3(1.,.42,.30)*pow(fio,4.)*.55*lz;
 if(a1<=.004)return liq;
 vec3 vap=fundo*vec3(1.08,.74,.44)*lz+VAP*.16+vec3(1.,.72,.40)*(ondas(vec2(us/7.,psi*3.+n))-.48)*.40;
 float al=min(1.,vazio(a1,us)*.75+a1*.55);
 vec2 w=vec2(us/6.2,q.y/3.1);w+=(vec2(ondas(w*1.3+3.),ondas(w*1.3+9.))-.5)*1.1;
 float g=ondas(w)+(al-.50)*.62,m=smoothstep(.50,.54,g);if(a1>.97){m=1.;g=2.;}
 vec3 col=mix(liq,vap,m);float bd=exp(-abs(g-.52)*30.),lado=onda(w+vec2(.18,.22))-onda(w-vec2(.18,.22));
 return (col+vec3(1.,.90,.74)*bd*(.45+.9*clamp(lado*2.,0.,1.)))*(1.-.35*exp(-abs(g-.47)*26.)*step(a1,.97));}
vec3 porbaixo(vec2 q,vec3 base){ // dentro do corpo, com a metade de cima retirada
 float z=sqrt(max(0.,1.-q.y*q.y/15.6)),flu,tr,psi=q.y/3.95;vec3 col;
 if(abs(q.x)>59.5){col=tubo(base,q,true,1.);flu=step(abs(q.y),3.95);tr=q.x<0.?q.x+60.:TT+q.x-60.;}
 else{vec2 u=uvde(q,QT);vec4 c=cor(VB,u,lodV);vec3 d=dad(VB,u,lodV);col=mix(base,brilho(c.rgb,d,.8),c.a);
  vec4 k=texture(ct,vec2(.5+q.x/120.,.5+q.y/30.));tr=mix(k.r,TT+q.x-60.,smoothstep(16.,48.,q.x));psi=k.g;flu=smoothstep(.02,.10,d.b*25.5)*c.a;}
 return mix(col,decima(col*.9+.05,tr,psi,q,.62+.42*z),flu);}
vec3 pelovidro(vec2 p,vec3 base,float op){ // o que o técnico vê, olhando de cima pelo vidro
 vec2 q=vec2(p.x-XV,p.y);float r=length(q);vec2 inc=luz*vec2(1.,.8);vec3 den=base;
 if(abs(q.y)>14.8)return base;
 if(op>.01&&r>8.)den=porbaixo(q,base);
 if(abs(q.x)>59.5){float z=sqrt(max(0.,1.-q.y*q.y/22.7));return tubo(den,p,false,1.-op*(1.-.55*pow(1.-z,2.)));}
 vec2 u=uvde(q,QT);vec4 c=cor(VT,u,lodV);vec3 d=dad(VT,u,lodV);vec2 nn=(d.xy-.502)*2.;
 float al=c.a*(1.-op*(1.-.60*pow(1.-sqrt(max(0.,1.-dot(nn,nn))),1.6))*smoothstep(8.8,10.6,r));   // o aro que segura o vidro fica
 vec3 col=mix(den,brilho(c.rgb,d,.9),al);
 if(r>8.86)return col;
 // refração simplificada: cada profundidade desliza conforme o ângulo de visada (deslocamento ilustrativo)
 vec2 qi=q+inc*.55,qf=q+inc*1.9;float ri=length(qi),rf=length(qf);
 if(ri>7.02){vec4 e=texture(rot,qi/20.4*vec2(1,-1)+.5);col=e.rgb*(.80+.25*smoothstep(10.,7.,ri));}
 else{
  vec3 fundo=cor(VT,uvde(normalize(qf+1e-5)*clamp(rf,3.7,6.9),QT),lodV).rgb;
  vec4 k=texture(ct,vec2(.5+qf.x/120.,.5+qf.y/30.));
  // canal do tubo: mais fundo no centro, mais claro onde o fluido passa
  fundo*=.55+.45*smoothstep(5.2,3.2,abs(qf.y));
  float lz=.55+.6*smoothstep(-6.,6.,qi.y+qi.x*-.4);
  col=decima(fundo,k.r,k.g,qi,lz);
  col*=mix(.45,1.,smoothstep(7.,5.7,ri));                       // sombra da borda da câmara
  if(ri<3.37){vec3 s=cor(VT,uvde(qi,QT),lodV).rgb;if(ri<2.5){float g=ondas(qi*7.);s=mix(vec3(.10,.66,.20),vec3(.99,.80,.04),umid)*(.82+.28*g)*(.82+.18*smoothstep(2.5,1.4,ri));}else s*=.92;
   col=s;}
  else col*=1.-.45*exp(-(ri-3.37)*2.2);}
 // vidro: reflexos de janela que andam, aro escuro e brilho na borda
 vec2 g=q-luz*vec2(3.2,2.4);float j=smoothstep(.35,0.,max(abs(g.x+3.6+g.y*.25)-1.5,abs(g.y-4.6)-1.0));
 float arco=smoothstep(.5,0.,abs(length(q-luz*.8)-7.9))*smoothstep(-.1,.9,dot(normalize(q+1e-5),normalize(vec2(-.55-luz.x,.85-luz.y))));
 col=col*vec3(.95,.99,.98)+vec3(.80,.90,1.)*(j*.26+arco*.42);
 col*=mix(1.,.35,smoothstep(8.45,8.86,r));
 return col;}
void main(){
 lodF=max(0.,log2(12.*mmpx));lodV=max(0.,log2(19.*mmpx));   // nível explícito: a emenda das vistas não borra
 vec2 p=cam+(gl_FragCoord.xy-res*.5)*mmpx;vec2 e=(gl_FragCoord.xy/res-.5);
 vec3 base=FUNDO*(1.5-dot(e,e)*1.6)+vec3(.02,.03,.05)*smoothstep(.6,0.,length(e-vec2(-.2,.3)));vec3 col;
 vec2 q=p;bool alto=p.y>sobe*.5+1.;RF=FC;
 if(alto){q.y-=sobe;RF=FM;float op=transp*smoothstep(3.,14.,abs(q.x-XV+75.));   // o cobre fica opaco onde a vista gira de lado para cima
  if(q.x<XV-75.)col=fechado(q,op>.01?secao(q,base):base,op);else col=pelovidro(q,base,op);}
 else col=secao(q,base);
 if(sel.y>.5){vec2 lv=vec2(q.x-XV,q.y);float k=0.;int n=int(sel.y);bool f=alto&&transp<.5;
  if(sel.x<.5)k=contorno(f?FF:RF,uvde(q,QF),QF,n);
  else k=alto?contorno(f||length(lv)<8.86?VT:VB,uvde(lv,QT),QT,n):contorno(VC,uvde(lv,QV),QV,n);
  col=mix(col,vec3(.35,1.,.95),k);}
 sai=vec4(col,1.);}`;

// ---------------------------------------------------------------- estado
const E = { p: 2, foco: 'visor', a0: 0, a1: 0, umid: .04, sat: .15, obs: .05, transp: .85, auto: true, expl: .75, vel: 1, sel: null, nomes: false, pausa: matchMedia('(prefers-reduced-motion:reduce)').matches };
const S = { ...E, sobe: 62, cx: XV, cy: 0, mm: .1 };          // valores mostrados, que perseguem os pedidos
let alvo = { cx: XV, cy: 0, mm: .1, sobe: 62 }, relogio = 0, tempo = 0;
const CASOS = [
 ['Normal', { a0: 0, a1: 0, umid: .04, sat: .15, obs: .05 }, 'Só líquido antes e depois do filtro. O núcleo prende a umidade e a sujeira; o disco do visor fica verde.'],
 ['Filtro obstruído', { a0: 0, a1: .42, umid: .08, sat: .4, obs: 1 }, 'O líquido chega inteiro e perde pressão ao atravessar o filtro sujo. Parte dele vira vapor e aparece no visor, mesmo com a carga correta. Diferença de temperatura acima de 2 K entre entrada e saída indica obstrução (regra da BCCT).'],
 ['Pouco sub-resfriamento', { a0: .28, a1: .36, umid: .04, sat: .15, obs: .05 }, 'O vapor já existe antes do filtro. O visor mostra bolhas, mas o filtro está limpo. A causa está antes dele.'],
 ['Umidade alta', { a0: 0, a1: 0, umid: 1, sat: .55, obs: .05 }, 'Disco amarelo e nenhuma bolha: há umidade, e a fase é líquida. Uma coisa não depende da outra.'],
 ['Dessecante saturado', { a0: 0, a1: 0, umid: 1, sat: 1, obs: .3 }, 'O núcleo não prende mais água, e ela segue até o visor. É hora de trocar o filtro e achar por onde a umidade entrou.'],
 ['Só vapor', { a0: 1, a1: 1, umid: .04, sat: .15, obs: .05 }, 'Não há líquido na linha. O visor parece vazio, e isso pode ser confundido com líquido limpo: confira pressão e temperatura.'],
];
const OQUE = { 2: 'Em cima, o que o técnico vê em campo: o filtro por fora e o visor pelo vidro. Embaixo, no mesmo alinhamento, o corte que explica o que ele vê. Em "Linha", toque num componente para aproximar: a carcaça fica transparente sozinha.',
 3: 'Todas as peças separadas. Arraste o controle para montar e desmontar; toque numa peça para identificá-la.' };
const PPM = { R134a: '30 100 45 170', R22: '30 120 50 200', R32: '64 289 116 459', R404A: '20 70 25 100', R407C: '30 140 60 225', R410A: '66 266 135 540', R448A: '28 110 70 227', R449A: '29 105 53 200', R507: '15 60 30 110', R1234yf: '20 43 20 63', R744: '80 195 – –' };
const M = 'medido no CAD', I = 'inferido do corte do catálogo', EE = 'estimado';
const FICHA = {
 'visor_liquido.corpo': ['Corpo', 'Forma a câmara e segura o vidro com a borda rebatida.', 'Latão', M + '; câmara interna, ' + I],
 'visor_liquido.tubo_entrada': ['Tubo de entrada', 'Recebe o líquido que vem do filtro. Bolsa de solda de 3/8 pol.', 'Cobre', M],
 'visor_liquido.tubo_saida': ['Tubo de saída', 'Leva o líquido ao dispositivo de expansão.', 'Cobre', M],
 'visor_liquido.solda_entrada': ['Anel de solda', 'Une o tubo ao corpo.', 'Liga de prata', I],
 'visor_liquido.solda_saida': ['Anel de solda', 'Une o tubo ao corpo.', 'Liga de prata', I],
 'visor_liquido.suporte_indicador': ['Suporte do indicador', 'Mantém o papel encostado no vidro, no meio do fluxo.', 'Plástico branco (tipo N)', I],
 'visor_liquido.papel_indicador': ['Papel indicador', 'Muda de verde para amarelo conforme a umidade. Não indica fase nem carga.', 'Papel com sal de cobalto', M],
 'visor_liquido.guia_mola': ['Guia da mola', 'Pino do fundo que centra a mola e o suporte.', 'Latão', I],
 'visor_liquido.mola': ['Mola', 'Empurra o suporte contra o vidro.', 'Aço inoxidável', EE],
 'visor_liquido.etiqueta': ['Etiqueta de referência', 'Anel com as cores de comparação: verde seco (DRY), amarelo úmido (WET) e limite de 80 °C.', 'Papel', M],
 'visor_liquido.vidro': ['Vidro', 'Janela de inspeção. Desvia a luz: o fundo parece mais perto do que está.', 'Vidro', M],
 'visor_liquido.anel_ptfe': ['Anel de vedação', 'Veda entre o vidro e a borda rebatida do corpo.', 'PTFE', M],
 'filtro_secador.carcaca_entrada': ['Carcaça, lado da entrada', 'Metade soldada na linha central.', 'Aço com pintura a pó', M + ' por fora; espessura, ' + I],
 'filtro_secador.carcaca_saida': ['Carcaça, lado da saída', 'Metade soldada na linha central.', 'Aço com pintura a pó', M + ' por fora; espessura, ' + I],
 'filtro_secador.cordao': ['Cordão de solda', 'Fecha as duas metades da carcaça.', 'Aço', M],
 'filtro_secador.conexao_entrada': ['Conexão de entrada', 'Solda de 3/8 pol. A seta da carcaça aponta daqui para a saída.', 'Cobre', M],
 'filtro_secador.conexao_saida': ['Conexão de saída', 'Solda de 3/8 pol.', 'Cobre', M],
 'filtro_secador.nucleo': ['Núcleo sólido', 'Prende a água e segura as partículas maiores. O refrigerante entra pela frente e pela lateral e sai pela cavidade.', 'Peneira molecular 3Å, 100%, grãos ligados', I],
 'filtro_secador.manta': ['Manta de poliéster', 'Segura as partículas menores que passam pelo núcleo (filtro de 25 µm).', 'Poliéster', I],
 'filtro_secador.placa': ['Placa perfurada', 'Apoia a manta e o núcleo contra o fluxo.', 'Aço', I + '; tamanho dos furos, ' + EE],
 'filtro_secador.mola': ['Mola', 'Aperta o núcleo contra a manta.', 'Aço', 'perfil ' + I + '; forma em cruz proposta'],
};

// ---------------------------------------------------------------- WebGL
const glc = $('#gl'), cv = $('#sobre'), g2 = cv.getContext('2d');
const gl = glc.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const falha = m => { const e = $('#erro'); e.textContent = m; e.style.display = 'grid'; };
let U = {}, prog, TEX = {}, IDS = {}, ANC = {}, pronto = false;
function sombra(tipo, txt) { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; }
function filtroTex(f, mip) { for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : f]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (mip) gl.generateMipmap(gl.TEXTURE_2D); }
async function imagem(nome) { const im = new Image(); im.src = nome; await im.decode(); return im; }
async function texImagem(nome, perto) {
 const im = await imagem(nome), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
 gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); filtroTex(perto ? gl.NEAREST : gl.LINEAR, !perto); return [t, im];
}
function texCampo(c) {
 const b = Uint8Array.from(atob(c.dados), q => q.charCodeAt(0)), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
 gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, c.w, c.h, 0, gl.RGBA, gl.HALF_FLOAT, new Uint16Array(b.buffer)); filtroTex(gl.LINEAR); return t;
}
function rotulo() { // etiqueta: anel branco, arcos verde e amarelo e textos em volta
 const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), k = n / 20.4; x.translate(n / 2, n / 2);
 x.fillStyle = '#eceee9'; x.fillRect(-n / 2, -n / 2, n, n);
 const arco = (a, b, cor) => { x.strokeStyle = cor; x.lineWidth = 2.6 * k; x.beginPath(); x.arc(0, 0, 8.45 * k, a, b); x.stroke(); };
 arco(-Math.PI * .5 - .78, -Math.PI * .5 + .78, '#17963a'); arco(Math.PI * .5 - .78, Math.PI * .5 + .78, '#f2cf12');
 const curvo = (txt, ang, cor, tam, dentro) => { x.fillStyle = cor; x.font = `700 ${tam * k}px system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const passo = tam * .66 / 7.95 * (dentro ? -1 : 1);
  [...txt].forEach((l, i) => { x.save(); x.rotate(ang + (i - (txt.length - 1) / 2) * passo); x.translate(0, -7.95 * k); if (dentro) x.rotate(Math.PI); x.fillText(l, 0, 0); x.restore(); }); };
 curvo('DRY', 0, '#fff', 1.35); curvo('WET', Math.PI, '#3b3200', 1.35, true); curvo('max. 80 °C', -Math.PI / 2, '#20262e', .95); curvo('175 °F', Math.PI / 2, '#20262e', .95);
 const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); filtroTex(gl.LINEAR, true); return t;
}
function guardarIds(nome, im, q) { // para reconhecer o toque e ancorar os nomes
 const w = q[2] >> 1, h = q[3] >> 1, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(im, ...q, 0, 0, w, h);
 const d = x.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h), s = {};
 for (let i = 0; i < a.length; i++) { const n = a[i] = Math.round(d[i * 4] / 16); if (n && i % 3 == 0) { const q = s[n] ??= [0, 0, 0]; q[0] += i % w; q[1] += i / w | 0; q[2]++; } }
 IDS[nome] = { w, h, a };
 const perto = {}; for (let i = 0; i < a.length; i += 2) { const n = a[i]; if (!n) continue; const q = s[n], dx = i % w - q[0] / q[2], dy = (i / w | 0) - q[1] / q[2], r = dx * dx + dy * dy; if (!perto[n] || r < perto[n][0]) perto[n] = [r, (i % w) / w, (i / w | 0) / h]; }
 ANC[nome] = perto;
}
async function preparar() {
 if (!gl) return falha('Este navegador não oferece WebGL 2, necessário para a animação.');
 prog = gl.createProgram(); gl.attachShader(prog, sombra(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sombra(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
 if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
 const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(prog, i); U[a.name] = gl.getUniformLocation(prog, a.name); }
 ['ac', 'ad', 'ai', 'cf', 'cv', 'ct', 'rot'].forEach((s, i) => gl.uniform1i(U[s], i));
 const [c, d, i] = await Promise.all([texImagem('atlas_cor.webp'), texImagem('atlas_dados.webp'), texImagem('atlas_pecas.png', true)]);
 [TEX.ac, TEX.ad, TEX.ai] = [c[0], d[0], i[0]]; for (const [n, q] of Object.entries(V.atlas.vistas)) guardarIds(n, i[1], q);
 TEX.cf = texCampo(C.filtro); TEX.cv = texCampo(C.visor); TEX.ct = texCampo(C.visor_topo); TEX.rot = rotulo(); pronto = true;
}
// vista em uso num ponto: em cima, por fora ou por dentro da carcaça; embaixo, o corte
const vista = (visor, alto, r) => visor ? (!alto ? 'visor_corte' : S.transp < .5 || r < 8.86 ? 'visor_topo' : 'visor_base') : !alto ? 'filtro_corte' : S.transp < .5 ? 'filtro_fechado' : 'filtro_miolo';
function pintarGL() {
 gl.viewport(0, 0, glc.width, glc.height); let k = 0;
 for (const t of [TEX.ac, TEX.ad, TEX.ai, TEX.cf, TEX.cv, TEX.ct, TEX.rot]) { gl.activeTexture(gl.TEXTURE0 + k++); gl.bindTexture(gl.TEXTURE_2D, t); }
 gl.uniform2f(U.cam, S.cx, S.cy); gl.uniform2f(U.res, glc.width, glc.height); gl.uniform1f(U.mmpx, S.mm * cv.clientWidth / glc.width);
 gl.uniform1f(U.sobe, S.sobe); gl.uniform1f(U.t, relogio % 26000); gl.uniform1f(U.transp, S.transp);
 for (const q of ['a0', 'a1', 'umid', 'sat', 'obs']) gl.uniform1f(U[q], S[q]);
 gl.uniform2f(U.luz, luz.x, luz.y); let s = [0, 0, 0]; if (E.sel) { const [c] = E.sel.split('_'); s = [c == 'visor' ? 1 : 0, numero(E.sel), 0]; } gl.uniform3f(U.sel, ...s);
 gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const numero = ident => +(Object.entries(V[ident.startsWith('visor') ? 'visor_corte' : 'filtro_corte'].pecas).find(([, v]) => v == ident) || [0])[0];

// ---------------------------------------------------------------- partículas: posição só depende do relógio, sem estado
const sorte = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function naLinha(l, t) { let a = 0, b = l.length - 1; if (t >= l[b][2]) return l[b]; while (b - a > 1) { const m = a + b >> 1; l[m][2] > t ? b = m : a = m; } const f = (t - l[a][2]) / (l[b][2] - l[a][2] || 1); return [l[a][0] + (l[b][0] - l[a][0]) * f, l[a][1] + (l[b][1] - l[a][1]) * f]; }
const naTela = (x, y) => [cv.clientWidth / 2 + (x - S.cx) / S.mm, cv.clientHeight / 2 - (y - S.cy) / S.mm];
function particulas() { serie(0, 1); if (S.transp > .3) serie(S.sobe, S.transp); }
function serie(alto, forca) {
 const F = C.filtro, esc = 1 / S.mm, tela = (x, y) => naTela(x, y + alto); g2.save(); g2.globalAlpha = forca;
 for (let n = 0; n < 130; n++) {
  const l = Math.floor(sorte(n) * F.linhas.length), L = F.linhas[l], m = F.marcos[l], sinal = n % 2 ? 1 : -1, agua = n % 5 < 3;
  if (!agua && sorte(n + 900) > .25 + S.obs) continue;
  const ciclo = TF + 420, u = relogio * .8 + sorte(n + 50) * ciclo, volta = Math.floor(u / ciclo); let tt = u % ciclo - 50, al = 1;
  if (tt < 0) { const [x, y] = tela(-20 + tt, L[0][1] * sinal * .85); ponto(x, y, n, agua, 1, esc); continue; }
  if (agua) { const passa = sorte(n + volta * 13.7) < S.umid * .8;
   if (!passa && m[0] != null && tt > m[0]) { al = 1 - (tt - m[0]) / (20 + 120 * S.sat + 50 * sorte(n + 7)); if (al <= 0) continue; }
   if (tt > TF) { const x = 121.4 + tt - TF; if (x > (alto ? XV - 90 : XV - 24)) continue; const [a, b] = tela(x, L[0][1] * sinal * .8); ponto(a, b, n, true, Math.min(1, (XV - 24 - x) / 8), esc); continue; }
  } else { const fina = n % 5 == 4, para = fina ? m[2] : m[0]; if (para != null && tt > para + (fina ? 2 : 1.5) * sorte(n + 3)) { al = 1 - (tt - para) / 300; tt = para + (fina ? 2 : 1.5) * sorte(n + 3); if (al <= 0) continue; } }
  const [x, y] = naLinha(L, tt), [a, b] = tela(x, y * sinal); ponto(a, b, n, agua, al, esc);
 } g2.restore();
}
function ponto(x, y, n, agua, al, esc) {
 if (x < -9 || x > cv.clientWidth + 9 || y < -9 || y > cv.clientHeight + 9) return; const g0 = g2.globalAlpha; g2.globalAlpha = g0 * Math.min(1, al);
 if (agua) { const r = Math.max(1.3, .34 * esc); g2.fillStyle = '#58b4ff'; g2.beginPath(); g2.arc(x, y, r, 0, 7); g2.fill(); g2.fillStyle = '#e4f4ff'; g2.beginPath(); g2.arc(x - r * .3, y - r * .35, r * .32, 0, 7); g2.fill(); }
 else { const r = Math.max(1.4, (n % 5 == 4 ? .3 : .55) * esc); g2.fillStyle = '#1c120c'; g2.strokeStyle = '#c99763'; g2.lineWidth = Math.max(.6, r * .16); g2.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.047 + n, q = r * (.65 + .5 * sorte(n * 7 + k)); g2.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g2.closePath(); g2.fill(); g2.stroke(); }
 g2.globalAlpha = g0;
}
// ---------------------------------------------------------------- nomes
function texto(t, x, y, ax, ay, forte) {
 g2.font = '600 13px system-ui,sans-serif'; const w = g2.measureText(t).width + 14; x = Math.max(6, Math.min(cv.clientWidth - w - 6, x - w / 2));
 g2.strokeStyle = forte ? '#5affef' : 'rgba(238,242,248,.75)'; g2.lineWidth = 1.2; g2.beginPath(); g2.moveTo(x + w / 2, y); g2.lineTo(ax, ay); g2.stroke(); g2.beginPath(); g2.fillStyle = g2.strokeStyle; g2.arc(ax, ay, 2.6, 0, 7); g2.fill();
 g2.fillStyle = 'rgba(10,15,24,.9)'; g2.beginPath(); g2.roundRect(x, y - 12, w, 24, 6); g2.fill(); if (forte) g2.stroke(); g2.fillStyle = '#eef2f8'; g2.textBaseline = 'middle'; g2.fillText(t, x + 7, y + 1);
}
function nomes() {
 const lista = []; const todos = E.nomes ? Object.keys(FICHA).filter(k => !/solda_|tubo_|conexao_|cordao/.test(k)) : E.sel ? [E.sel] : [];
 for (const k of todos) { const c = k.startsWith('visor') ? 'visor' : 'filtro', q = V[c + '_corte'].quadro, a = ANC[c + '_corte']?.[numero(k)]; if (!a) continue;
  const [x, y] = naTela(q[0] + a[1] * (q[1] - q[0]) + (c == 'visor' ? XV : 0), q[3] - a[2] * (q[3] - q[2])); if (x < 0 || x > cv.clientWidth || y < 0 || y > cv.clientHeight) continue; lista.push([k, x, y]); }
 lista.sort((a, b) => a[1] - b[1]); const linhas = [[], []];
 for (const [k, x, y] of lista) { const t = FICHA[k][0]; g2.font = '600 13px system-ui,sans-serif'; const w = g2.measureText(t).width + 20; let lado = lista.length == 1 ? 0 : -1, nivel = 0;
  const cabe = (s, n) => !(linhas[s][n] || []).some(([a, b]) => x - w / 2 < b && x + w / 2 > a);
  for (nivel = 0; nivel < 6 && lado < 0; nivel++) for (const s of y < cv.clientHeight / 2 ? [0, 1] : [1, 0]) if (cabe(s, nivel)) { lado = s; break; } if (lado < 0) continue; if (lista.length > 1) nivel--;
  (linhas[lado][nivel] ??= []).push([x - w / 2, x + w / 2]); texto(t, x, lista.length == 1 ? Math.max(20, y - 46) : lado ? cv.clientHeight - 74 - nivel * 28 : 20 + nivel * 28, x, y, k == E.sel); }
}
// ---------------------------------------------------------------- vista das peças
const DES = { // afastamento em mm (x do tubo, z do vidro)
 visor: { guia_mola: [0, 24], mola: [0, 30], suporte_indicador: [0, 39], papel_indicador: [0, 43], etiqueta: [0, 49], vidro: [0, 60], anel_ptfe: [0, 74], tubo_entrada: [-26, 0], solda_entrada: [-12, 0], tubo_saida: [26, 0], solda_saida: [12, 0] },
 filtro: { conexao_entrada: [-172, 0], carcaca_entrada: [-140, 0], mola: [-58, 0], nucleo: [-14, 0], manta: [22, 0], placa: [36, 0], cordao: [-62, 0], carcaca_saida: [92, 0], conexao_saida: [122, 0] } };
let sprites = null;
function colorir(q, im) { // cores de referência nas peças de papel, na mesma projeção da câmera
 const e = /etiqueta$/.test(q.id); if (!e && !/papel_indicador$/.test(q.id)) return im; const c = document.createElement('canvas'), w = c.width = im.naturalWidth, h = c.height = im.naturalHeight, x = c.getContext('2d'); x.drawImage(im, 0, 0);
 x.globalCompositeOperation = 'source-atop'; if (!e) { x.fillStyle = '#1f9d3a'; x.globalAlpha = .85; x.fillRect(0, 0, w, h); return c; }
 const k = P.visor.px_mm; x.setTransform(.922 * k, -P.visor.eixo_x[1] * k, -.387 * k, -.36 * k, w / 2, h / 2); x.lineWidth = 3;
 for (const [a, cor] of [[Math.PI / 2, '#17963a'], [-Math.PI / 2, '#f2cf12']]) { x.strokeStyle = cor; x.beginPath(); x.arc(0, 0, 8.45, a - .78, a + .78); x.stroke(); } return c; }
async function carregarPecas() { if (sprites) return; sprites = {}; for (const c of ['visor', 'filtro']) sprites[c] = await Promise.all(P[c].pecas.map(async q => { const im = await imagem(q.arq + '.webp'), k = document.createElement('canvas'); k.width = q.caixa[2] >> 2 || 1; k.height = q.caixa[3] >> 2 || 1; const x = k.getContext('2d'); x.drawImage(im, 0, 0, k.width, k.height); return { ...q, im: colorir(q, im), al: x.getImageData(0, 0, k.width, k.height) }; })); }
const VP = { x: 0, y: 0, z: 1 }; let postas = [];
function pintarPecas() {
 g2.fillStyle = '#080c13'; g2.fillRect(0, 0, cv.clientWidth, cv.clientHeight); if (!sprites?.filtro) return; const c = E.foco == 'filtro' ? 'filtro' : 'visor', J = P[c], W = cv.clientWidth, H = cv.clientHeight;
 const pos = q => { const [dx, dz] = DES[c][q.id.split('.')[1]] || [0, 0], e = S.expl * J.px_mm; return [q.caixa[0] + (dx * J.eixo_x[0] + dz * J.eixo_z[0]) * e, q.caixa[1] - (dx * J.eixo_x[1] + dz * J.eixo_z[1]) * e]; };
 let a = [1e9, 1e9, -1e9, -1e9]; for (const q of sprites[c]) { const [x, y] = pos(q); a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x + q.caixa[2]), Math.max(a[3], y + q.caixa[3])]; }
 const k = Math.min((W - 24) / (a[2] - a[0]), (H - 90) / (a[3] - a[1])) * VP.z, ox = W / 2 + VP.x - (a[0] + a[2]) / 2 * k, oy = (H - 50) / 2 + VP.y - (a[1] + a[3]) / 2 * k; postas = [];
 // montagem ao longo do eixo: desenha da mais distante para a mais próxima de quem olha
 const ordem = [...sprites[c]].sort((m, n) => prof(m) - prof(n)); function prof(q) { const [dx, dz] = DES[c][q.id.split('.')[1]] || [0, 0]; return q.prof + (-.36 * dx + .39 * dz) * (.05 + S.expl); }
 for (const q of ordem) { const [x, y] = pos(q), r = [ox + x * k, oy + y * k, q.caixa[2] * k, q.caixa[3] * k]; g2.save(); if (E.sel == q.id) { g2.shadowColor = '#5affef'; g2.shadowBlur = 14; } else if (E.sel?.startsWith(c)) g2.globalAlpha = .45; g2.drawImage(q.im, ...r); g2.restore(); postas.push([q, r]); }
 if (E.sel || E.nomes) { const us = []; for (const [q, r] of postas) { if (E.sel != q.id && (!E.nomes || W < 560 && /tubo_|solda_|conexao_/.test(q.id))) continue; const t = FICHA[q.id][0], x = r[0] + r[2] / 2; g2.font = '600 13px system-ui,sans-serif'; const w = g2.measureText(t).width + 20; if (c == 'visor' && !(DES.visor[q.id.split('.')[1]] || [0])[0]) { const lado = us.length % 2 ? -1 : 1, yy = r[1] + r[3] * (/corpo$/.test(q.id) ? .75 : .5), bx = W / 2 + VP.x + lado * Math.min(W * .3, 130); us.push([-1e4, yy, w]); texto(t, bx, yy, x + lado * r[2] * (/corpo$/.test(q.id) ? .18 : .4), yy, E.sel == q.id); continue; }
  let y = Math.max(16, r[1] - 16), n = 0; while (us.some(u => Math.abs(u[1] - y) < 26 && Math.abs(u[0] - x) < (u[2] + w) / 2) && n++ < 14) y = n % 2 ? r[1] + r[3] + 16 + 13 * (n - 1) : Math.max(16, r[1] - 16 - 13 * n); if (n > 14 || y > H - 66) continue; us.push([x, y, w]); texto(t, x, y, x, r[1] + r[3] / 2, E.sel == q.id); } }
}
// ---------------------------------------------------------------- câmera, toque e luz
const luz = { x: 0, y: 0 }; let dedoLuz = null;
function moldura(f) { // centro e tamanho em mm, separação entre as vistas e escala da câmera
 const W = cv.clientWidth, H = cv.clientHeight - 56, sobe = f == 'visor' ? 30 : 62;
 const q = f == 'visor' ? [XV, 17, 44, 56] : f == 'filtro' ? [50.7, 31, 146, 122] : [(XV + 36) / 2, 31, XV + 88, 122], mm = Math.max(q[2] / W, q[3] / H);
 return { sobe, cx: q[0], cy: q[1] - 26 * mm, mm };
}
function enquadrar(f, ja) { E.foco = f; alvo = moldura(f); VP.x = VP.y = 0; VP.z = 1; if (ja) Object.assign(S, alvo); botoes(); }
// a carcaça abre sozinha quando a peça é aproximada e fecha na linha inteira
const abertura = () => { if (!E.auto) return E.transp; if (E.foco != 'linha') return .85; const k = Math.max(0, Math.min(1, (moldura('linha').mm / S.mm - 1.25) / .9)); return .85 * k * k * (3 - 2 * k); };
const zoom = (f, x = cv.clientWidth / 2, y = cv.clientHeight / 2) => { if (E.p == 3) { VP.z = Math.max(.5, Math.min(8, VP.z / f)); return; } const m = Math.max(.012, Math.min(1.2, alvo.mm * f)), d = alvo.mm - m; alvo.cx += (x - cv.clientWidth / 2) * d; alvo.cy -= (y - cv.clientHeight / 2) * d; alvo.mm = m; };
const mover = (dx, dy) => { if (E.p == 3) { VP.x += dx; VP.y += dy; return; } alvo.cx = S.cx = Math.max(-60, Math.min(XV + 100, alvo.cx - dx * S.mm)); alvo.cy = S.cy = Math.max(-40, Math.min(100, alvo.cy + dy * S.mm)); alvo.mm = S.mm; };
function tocar(x, y) {
 let achou = null;
 if (E.p == 3) { for (const [q, r] of [...postas].reverse()) { const i = Math.floor((x - r[0]) / r[2] * q.al.width), j = Math.floor((y - r[1]) / r[3] * q.al.height); if (i >= 0 && j >= 0 && i < q.al.width && j < q.al.height && q.al.data[(j * q.al.width + i) * 4 + 3] > 90) { achou = q.id; break; } } }
 else if (pronto) { let mx = S.cx + (x - cv.clientWidth / 2) * S.mm, my = S.cy - (y - cv.clientHeight / 2) * S.mm; const alto = my > S.sobe / 2 + 1; if (alto) my -= S.sobe; const vis = mx > 140; if (vis) mx -= XV;
  const b = vista(vis, alto, Math.hypot(mx, my)), q = V[b == 'visor_corte' ? b : vis ? 'visor_topo' : 'filtro_corte'].quadro, I2 = IDS[b], i = Math.floor((mx - q[0]) / (q[1] - q[0]) * I2.w), j = Math.floor((q[3] - my) / (q[3] - q[2]) * I2.h);
  if (i >= 0 && j >= 0 && i < I2.w && j < I2.h) { let n = I2.a[j * I2.w + i]; if (b == 'visor_topo' && Math.hypot(mx, my) < 8.8 && !n) n = numero('visor_liquido.vidro'); achou = V[vis ? 'visor_corte' : 'filtro_corte'].pecas[n] || null; }
  if (E.foco == 'linha' && achou && abertura() < .4) return enquadrar(vis ? 'visor' : 'filtro'); }
 escolher(achou == E.sel ? null : achou);
}
function escolher(k) { E.sel = k; const f = $('#ficha'); f.innerHTML = k ? `<h2>${FICHA[k][0]}</h2><p>${FICHA[k][1]}</p><dl><dt>Material</dt><dd>${FICHA[k][2]}</dd><dt>Medidas</dt><dd>${FICHA[k][3]}</dd><dt>Id no modelo</dt><dd><code style="overflow-wrap:anywhere">${k}</code></dd></dl>` : '<h2>Peça</h2><p>Toque numa peça do desenho para saber o nome, a função, o material e de onde vieram as medidas.</p>'; }
const dedos = new Map(); let andou = 0, par = 0;
const onde = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, onde(e)); if (dedos.size == 1) andou = 0; par = 0; });
cv.addEventListener('pointermove', e => { const q = onde(e); if (e.pointerType == 'mouse') dedoLuz = [q[0] / cv.clientWidth * 2 - 1, 1 - q[1] / cv.clientHeight * 2]; const v = dedos.get(e.pointerId); if (!v) return; const d = [q[0] - v[0], q[1] - v[1]]; dedos.set(e.pointerId, q); andou += Math.hypot(...d);
 if (dedos.size == 1) { if (andou > 6) mover(...d); } else { const [a, b] = [...dedos.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (par) { zoom(par / n, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); S.mm = alvo.mm; } mover(d[0] / 2, d[1] / 2); par = n; } });
const solta = e => { if (dedos.delete(e.pointerId) && !dedos.size && andou <= 6 && e.type == 'pointerup') tocar(...onde(e)); par = 0; };
cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta); cv.addEventListener('pointerleave', () => dedoLuz = null);
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0014), ...onde(e)); }, { passive: false });
cv.addEventListener('keydown', e => { const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (k) { e.preventDefault(); mover(...k); } else if (e.key == '+' || e.key == '=') zoom(.8); else if (e.key == '-') zoom(1.25); });

// ---------------------------------------------------------------- controles
const mostrarTransp = () => { const v = E.auto ? S.transp : E.transp; $('#transp').value = v * 100; $('#o-transp').value = pct(v); };
const pct = v => Math.round(v * 100) + '%', L3 = (v, a, b, c) => v < .34 ? a : v < .67 ? b : c;
function botoes() {
 $$('#abas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p == E.p)); $$('#vista button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.v == E.foco); b.hidden = E.p == 3 && b.dataset.v == 'linha'; });
 const f = E.a1 > .97 ? 2 : E.a1 > .004 ? 1 : 0; $$('#fase button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f == f));
 for (const k of ['umid', 'sat', 'obs', 'expl']) $('#' + k).value = E[k] * 100; mostrarTransp(); $('#vel').value = E.vel * 100;
 $('#o-umid').value = L3(E.umid, 'seco (verde)', 'intermediário', 'úmido (amarelo)'); $('#o-sat').value = L3(E.sat, 'pouco', 'parte', E.sat > .97 ? 'todo' : 'quase todo'); $('#o-obs').value = L3(E.obs, 'pouca', 'média', 'muita');
 $('#o-vel').value = E.vel.toFixed(1).replace('.', ',') + '×'; $('#o-expl').value = pct(E.expl);
 $('#c-transp').hidden = E.p == 3; $('#auto').setAttribute('aria-pressed', E.auto); $('#c-expl').hidden = E.p != 3; $('#oque').textContent = OQUE[E.p]; $('#nomes').setAttribute('aria-pressed', E.nomes);
 const p = $('#pausa'); p.textContent = E.pausa ? '▶' : '❚❚'; p.setAttribute('aria-label', E.pausa ? 'Continuar' : 'Pausar');
 const c = CASOS.findIndex(([, v]) => Object.keys(v).every(k => Math.abs(v[k] - E[k]) < .011)); $$('#casos button').forEach((b, i) => b.setAttribute('aria-pressed', i == c)); $('#caso').textContent = c < 0 ? 'Ajuste livre: a fase e a umidade não dependem uma da outra.' : CASOS[c][2];
}
CASOS.forEach(([n, v]) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { Object.assign(E, v); botoes(); }; $('#casos').append(b); });
$$('#abas button').forEach(b => b.onclick = () => { E.p = +b.dataset.p; if (E.p == 3) { carregarPecas(); if (E.foco == 'linha') E.foco = 'visor'; } enquadrar(E.foco); });
$$('#vista button').forEach(b => b.onclick = () => enquadrar(b.dataset.v));
$$('#fase button').forEach(b => b.onclick = () => { const f = +b.dataset.f; E.a1 = [0, .42, 1][f]; E.a0 = f == 2 ? 1 : f == 0 ? 0 : E.a0 > .97 ? .28 : E.a0; botoes(); });
for (const k of ['umid', 'sat', 'obs', 'transp', 'expl', 'vel']) $('#' + k).oninput = e => { E[k] = e.target.value / 100; if (k == 'transp') E.auto = false; botoes(); };
$('#auto').onclick = () => { E.auto = !E.auto; if (!E.auto) E.transp = S.transp; botoes(); };
$('#nomes').onclick = () => { E.nomes = !E.nomes; botoes(); }; $('#mais').onclick = () => zoom(.7); $('#menos').onclick = () => zoom(1.43); $('#pausa').onclick = () => { E.pausa = !E.pausa; botoes(); };
$('#ppm').innerHTML = Object.entries(PPM).map(([k, v]) => { const n = v.split(' '); return `<tr><td>${k}</td>${[0, 1, 2, 3].map(i => `<td>${n[i] == '–' ? '–' : (i % 2 ? '&gt; ' : '&lt; ') + n[i]}</td>`).join('')}</tr>`; }).join('');

// ---------------------------------------------------------------- laço
let escala = 1, lento = 0, visivel = true;
function medir() { const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; cv.width = w * d; cv.height = h * d; glc.width = w * d * escala; glc.height = h * d * escala; g2.setTransform(d, 0, 0, d, 0, 0); }
new ResizeObserver(() => { medir(); enquadrar(E.foco, true); }).observe($('#palco'));
new IntersectionObserver(e => visivel = e[0].isIntersecting).observe($('#palco'));
function quadro(agora) {
 requestAnimationFrame(quadro); const bruto = agora - tempo, dt = Math.min(.05, bruto / 1000); tempo = agora; if (!visivel || !pronto) return;
 if (bruto > 24 && bruto < 200) lento++; else lento = Math.max(0, lento - 1); if (lento > 50 && escala > .5) { escala *= .8; lento = 0; medir(); }   // aparelho lento: menos pixels, mesmo movimento
 if (!E.pausa) relogio += dt * 34 * E.vel; const s = 1 - Math.exp(-dt * 7), l = 1 - Math.exp(-dt * 1.6);
 for (const k of ['cx', 'cy', 'mm', 'sobe']) S[k] += (alvo[k] - S[k]) * s; const ab = abertura(), muda = Math.abs(ab - S.transp) > .004; S.transp = muda ? S.transp + (ab - S.transp) * (1 - Math.exp(-dt * 3.5)) : ab; if (E.auto && muda) mostrarTransp(); S.expl += (E.expl - S.expl) * s; for (const k of ['a0', 'a1', 'umid', 'sat', 'obs']) { S[k] += (E[k] - S[k]) * l; if (Math.abs(E[k] - S[k]) < .003) S[k] = E[k]; }
 const at = dedoLuz || (E.pausa ? [luz.x, luz.y] : [Math.sin(agora / 3100) * .55, Math.sin(agora / 4300 + 1) * .4]); luz.x += (at[0] - luz.x) * l; luz.y += (at[1] - luz.y) * l;
 g2.clearRect(0, 0, cv.clientWidth, cv.clientHeight); if (E.p == 3) return pintarPecas(); pintarGL(); particulas(); if (E.nomes || E.sel) nomes();
}
const guarda = window.claude?.hot; guarda?.snapshot?.(() => ({ ...E })); guarda?.ready?.(d => { if (d && 'p' in d) { Object.assign(E, d); if (E.p != 3) E.p = 2; if (E.p == 3) carregarPecas(); enquadrar(E.foco, true); } });
medir(); enquadrar('visor', true); botoes(); preparar().then(() => requestAnimationFrame(quadro)).catch(e => { console.error(e); falha('Não consegui abrir a animação neste aparelho: ' + e.message); });
window.__previa = { E, S, enquadrar, botoes, escolher, carregarPecas, ir: v => relogio = v };
