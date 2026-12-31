'use strict';
// Prévia das três peças. Mundo: o da tela em escala do app, em mm, com y para baixo.
const $ = s => document.querySelector(s), lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = (a, b, v) => { const k = lim((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const param = new URLSearchParams(location.search);
const E = { prop: 'A', foco: 'circuito', caso: 0, sep: true, acu: true };
const S = { x: 1750, y: 806, l: 3500, acu: .06, mist: 0, res: .55, sai: 1, oleo: .35, sobe: true, abre: 0, corte: 1 };
let alvo = { x: 1750, y: 806, l: 3500 }, t = 0;
const PROPS = {
 A: ['A · Sempre em corte', 'O interior aparece o tempo todo, como já é no compressor e no tanque.'],
 B: ['B · Abre ao aproximar', 'De longe as peças aparecem fechadas, como na instalação. Ao aproximar, abrem em corte, como a válvula e o filtro.'] };
const FOCOS = {
 circuito: ['Circuito', 1750, 806, 3500, 1613, ''],
 baixo: ['Compressor e as duas peças', 720, 1210, 1500, 760, 'O acumulador fica na sucção, antes do compressor. O separador fica na descarga, antes do condensador, e devolve o óleo ao compressor.'],
 sep: ['Separador', 1225, 1255, 460, 480, 'O vapor quente entra por baixo, contorna a câmara de óleo e atravessa a malha, que segura o óleo. O óleo desce para a câmara. Quando a boia sobe, a agulha abre e a pressão empurra o óleo de volta ao compressor. Depois a agulha fecha.'],
 acu: ['Acumulador', 205, 1285, 420, 540, 'A mistura entra e bate no defletor. O líquido fica no fundo e o vapor sai pelo alto do tubo em U. O óleo volta aos poucos pelo furo na curva de baixo.'],
 res: ['Reservatório', 2945, 1400, 700, 330, 'Guarda o líquido que sai do condensador. O tubo pescador puxa o líquido perto do fundo, para não levar vapor.'] };
const CASOS = [
 ['Normal', { acu: .06, mist: 0, res: .55, sai: 1 }, 'No acumulador fica só um pouco de óleo no fundo. O reservatório trabalha com nível médio.'],
 ['Retorno de líquido', { acu: .5, mist: 1, res: .5, sai: 1 }, 'O acumulador segura o líquido que voltaria ao compressor. Pelo furo passa só um pouco, junto com o óleo.'],
 ['Falta de gás', { acu: .06, mist: 0, res: .07, sai: 1 }, 'O nível do reservatório cai até a ponta do pescador e ele começa a puxar vapor.'],
 ['Solenoide fechada', { acu: .06, mist: 0, res: .88, sai: 0 }, 'A saída para, o compressor continua recolhendo e o reservatório enche.'] ];

// lugar de cada peça: x do eixo, y da base e escala
const LUG = { sep: [1233, 1420, 1.25], acu: [190, 1500, 1.25], res: [2680, 1529, 1] };
const Q = { sep: [-100, 92, -6, 270], acu: [-72, 72, -24, 336], res: [-24, 552, -16, 258] };
const PIVO = [42, 58];
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}`;
const v4 = a => `vec4(${a.map(v => v.toFixed(3)).join(',')})`, v3 = a => `vec3(${a.map(v => v.toFixed(3)).join(',')})`;
const FS = `#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D bg,sF,sC,sB,sN,sM,aF,aC,rF,rC,cs,ca,cr;
uniform vec4 cam;uniform vec2 res;uniform float t,cut,oleo,abre,nAcu,mist,nRes,sai,temS,temA;
out vec4 o_;
const vec4 QS=${v4(Q.sep)},QA=${v4(Q.acu)},QR=${v4(Q.res)};const vec3 LS=${v3(LUG.sep)},LA_=${v3(LUG.acu)},LR=${v3(LUG.res)};
float mmpx;
float sorteio(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
float onda(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sorteio(i),sorteio(i+vec2(1,0)),f.x),mix(sorteio(i+vec2(0,1)),sorteio(i+vec2(1,1)),f.x),f.y);}
vec2 uvde(vec2 p,vec4 q){return vec2((p.x-q.x)/(q.y-q.x),(q.w-p.y)/(q.w-q.z));}
bool dentro(vec2 u){return all(greaterThan(u,vec2(.001)))&&all(lessThan(u,vec2(.999)));}
vec4 img(sampler2D s,vec2 p,vec4 q,float px){vec2 u=uvde(p,q);if(!dentro(u))return vec4(0);return textureLod(s,u,max(0.,log2(px)));}
vec3 sobre(vec3 f,vec4 c){return f*(1.-c.a)+c.rgb;}
vec4 lerA(sampler2D s,vec2 p,vec4 q){vec2 u=clamp(uvde(p,q),.002,.998);return textureLod(s,vec2(u.x*.5,u.y),0.);}
vec4 lerB(sampler2D s,vec2 p,vec4 q){vec2 u=clamp(uvde(p,q),.002,.998);return textureLod(s,vec2(u.x*.5+.5,u.y),0.);}
vec2 vel(sampler2D s,vec2 p,vec4 q){return (lerA(s,p,q).rg*255.-128.)/127.;}
// ruído levado pelo campo-guia e esticado ao longo da linha de corrente
vec3 levado(sampler2D s,vec2 p,vec4 q,float passo,float esc,float ritmo,float fio){
 vec3 r=vec3(0);for(int k=0;k<2;k++){float f=t*ritmo+float(k)*.5,g=floor(f);f-=g;vec2 x=p,o=vec2(g*17.3+float(k)*41.,g*9.1);float d=passo*(f+.15)/4.;
  for(int i=0;i<4;i++)x-=vel(s,x,q)*d;
  vec3 n=vec3(0);for(int i=0;i<9;i++){n+=vec3(onda(x*esc+o),onda(x*esc*1.9+o+3.),onda(x*esc*.4+o+9.));vec2 v=vel(s,x,q);x-=v/max(length(v),.25)*fio;}
  r+=(1.-abs(2.*f-1.))*clamp((n/9.-.5)*vec3(1.9,2.5,1.5)+.5,0.,1.);}
 return mix(vec3(.5,.35,.5),r,smoothstep(.05,.42,length(vel(s,p,q))));}
const vec3 LQ=vec3(.90,.05,.05),VQ=vec3(1.,.47,.10),LB=vec3(.09,.32,.94),VB=vec3(.36,.85,.98),OL=vec3(1.,.80,.05),TB=vec3(.45,.97,1.),TQ=vec3(1.,.57,.21);
vec3 volume(vec3 a,vec3 c,float d,float r,float f){float z=clamp(d/r,0.,1.);z=sqrt(1.-(1.-z)*(1.-z));return mix(a*(c*1.15+.10),c*(.42+.62*z),f*(.55+.45*z));}
vec3 vapor(vec3 a,vec3 c,vec3 n,float d,float r,float f){return volume(a,c,d,r,f)*(.62+.76*n.x)+c*pow(n.y,4.)*.35;}
vec3 liq(vec3 a,vec3 c,vec3 n,float d,float r){return volume(a,c,d,r,.86)*(.74+.5*n.x)+vec3(1)*pow(n.y,5.)*.16;}
// cobre: corredor de tubo com escoamento. l: comprimento percorrido, d: distância ao eixo
struct Tubo{float d,l;};
void corta(inout Tubo b,vec2 p,vec2 a,vec2 dentro_){if(dot(p-a,dentro_)<0.)b.d=1e4;}
vec3 miolo(float l,float d,float R,vec3 c,vec3 c2,float m,float v){
 vec2 q=vec2((l-t*v)*.012,d*.16);float n=onda(q)*.6+onda(q*vec2(2.1,1.7)+5.)*.4,z=sqrt(max(0.,1.-d*d/(R*R)));
 vec3 b=mix(c,c2,smoothstep(1.-m*.75,1.12-m*.75,onda(q*vec2(.8,1.2)+19.)));return b*(.40+.62*z)*(.62+.72*n)+vec3(1)*pow(n,6.)*.3;}
void seg(inout Tubo b,vec2 p,vec2 a,vec2 c,float l0){vec2 u=c-a;float L=length(u);u/=L;float k=clamp(dot(p-a,u),0.,L);vec2 q=p-a-u*k;float d=length(q);if(d<abs(b.d)){b.d=(u.x*q.y-u.y*q.x)<0.?-d:d;b.l=l0+k;}}
vec3 tubo(vec3 f,Tubo b,float R,vec3 c,vec3 c2,float m,float v){float d=abs(b.d),aa=mmpx*.7;if(d>R+aa)return f;
 float e=R*.80,z=sqrt(max(0.,1.-d*d/(R*R)));vec3 w=vec3(.66,.33,.17)*(.45+.75*z);vec3 i=miolo(b.l,b.d,e,c,c2,m,v);
 vec3 o=mix(i,w,smoothstep(e-aa,e+aa,d));return mix(o,f,smoothstep(R-aa,R+aa,d));}
vec3 separador(vec3 f,vec2 p,float px){
 vec4 q=img(sC,p,QS,px*6.);vec3 c=sobre(f,q);vec4 A=lerA(cs,p,QS);float d=(A.b*255.-128.)/127.*3.,al=smoothstep(-.15,.3,d);
 bool dn=dentro(uvde(p,QS));int r=int(lerB(cs,p,QS).r*255./40.+.5);float nv=64.+30.*oleo+.5*sin(p.x*.13+t*1.3)*.6,malha=step(abs(p.x),17.)*step(149.5,p.y);
 if(al>0.&&dn){vec3 o=c;
  if(r==1){vec3 n=levado(cs,p,QS,26.,.11,.40,3.2);o=vapor(c,VQ,n,d,3.,.74);
   float cheio=mix(1.,.10,smoothstep(17.,-17.,p.x)*step(150.,p.y)),g=smoothstep(.60,.80,n.z*.55+n.y*.45)*cheio;
   if(malha>0.)g=mix(.18,.95,smoothstep(-17.,17.,p.x))*(.55+.45*onda(vec2(p.x*.35,p.y*.07+t*.9)));
   o=mix(o,OL*(.55+.6*n.x),g*.85);
   if(p.y>149.5&&p.x>-30.&&p.x<48.)o=mix(o,OL,(1.-smoothstep(151.5,153.5,p.y))*.9);}   // óleo sobre a divisória, a caminho dos furos
  else if(r==3){float w=onda(vec2(p.x*.05,p.y*.05-t*.15));o=p.y<nv?liq(c,OL,vec3(w,.3,.3),d,3.):volume(c,VQ,d,3.,.30)*(.8+.3*w);
   o+=vec3(1.,.95,.6)*(1.-smoothstep(.3,1.3,abs(p.y-nv)))*.5;
   float fio=smoothstep(2.1,1.0,abs(abs(p.x)-11.+.5*sin(p.y*.09+t*3.)))*step(nv,p.y);if(abs(p.x+12.)>0.)o=mix(o,OL*(.8+.3*onda(vec2(p.x,p.y*.12+t*4.))),fio*.8);}
  else if(r==4){float g=lerB(cs,p,QS).g*60.;float n=onda(vec2(g*.6-t*5.*abre,p.x*.1+p.y*.1));o=volume(c,OL,d,3.,.9)*(.72+.5*n*step(.02,abre)+.2);}
  c=mix(c,o,al);}
 c=sobre(c,img(sM,p,QS,px*6.)*.85);
 vec4 bo;float a=${(13 / 54).toFixed(4)}*clamp(oleo,0.,1.);{vec2 u=p-vec2(${PIVO.map(v => v.toFixed(1)).join(',')});float C=cos(a),Z=sin(a);bo=img(sB,vec2(C*u.x-Z*u.y,Z*u.x+C*u.y)+vec2(${PIVO.map(v => v.toFixed(1)).join(',')}),QS,px*6.);}
 c=sobre(c,img(sN,p-vec2(0,14.*a),QS,px*6.));
 if(p.y<nv)bo.rgb=mix(bo.rgb,OL*bo.a*.75,.38);c=sobre(c,bo);
 return cut>.996?c:mix(sobre(f,img(sF,p,QS,px*6.)),c,cut);}
vec3 acumulador(vec3 f,vec2 p,float px){
 vec4 q=img(aC,p,QA,px*6.);vec3 c=sobre(f,q);vec4 A=lerA(ca,p,QA);float d=(A.b*255.-128.)/127.*3.,al=smoothstep(-.15,.3,d);
 int r=int(lerB(ca,p,QA).r*255./40.+.5);float agita=.5+mist,nv=6.+225.*nAcu+agita*(1.1*sin(p.x*.11+t*1.7)+.7*sin(p.x*.23-t*2.3));
 if(al>0.&&dentro(uvde(p,QA))){vec3 n=levado(ca,p,QA,24.,.12,.42,3.);vec3 o;
  if(r==2){o=vapor(c,VB,n,d,3.,.60);float dep=smoothstep(16.,22.,p.x)*(1.-smoothstep(150.,300.,p.y)*.35);
   float fio=smoothstep(.62,.80,n.y*.6+n.z*.4)*dep;o=mix(o,OL*(.6+.5*n.x),fio*.75);
   o=mix(o,LB*(.7+.5*n.x),smoothstep(.66,.82,n.z)*dep*mist*.55);}
  else if(p.y<nv){float w=onda(vec2(p.x*.045+t*.12,p.y*.045));vec3 l=liq(c,mix(OL,LB,smoothstep(.10,.22,nAcu)*smoothstep(7.,26.+6.*w,p.y)),vec3(w,.3,.3),d,3.);o=l+vec3(.8,.95,1.)*(1.-smoothstep(.4,1.8,nv-p.y))*.4;}
  else{o=vapor(c,VB,n,d,3.,.66);float cai=smoothstep(-14.,-34.,p.x)*step(p.x,-20.);
   float g=smoothstep(.50,.66,n.x*.5+n.z*.5)*mist;float ent=max(step(248.,p.y)*step(p.x,-28.),cai*(.55+.45*smoothstep(nv+40.,nv,p.y)));o=mix(o,LB*(.65+.6*n.y)+vec3(.1,.12,.12),g*ent*.9);}
  c=mix(c,o,al);}
 return cut>.996?c:mix(sobre(f,img(aF,p,QA,px*6.)),c,cut);}
vec3 reservatorio(vec3 f,vec2 p,float px){
 vec4 q=img(rC,p,QR,px*4.);vec3 c=sobre(f,q);vec4 A=lerA(cr,p,QR);float d=(A.b*255.-128.)/127.*3.,al=smoothstep(-.3,.5,d);
 int r=int(lerB(cr,p,QR).r*255./40.+.5);float nv=6.+186.*nRes+.9*sin(p.x*.035+t*1.4)+.6*sin(p.x*.08-t*2.);
 if(al>0.&&dentro(uvde(p,QR))){vec3 o;float falta=1.-smoothstep(24.,34.,6.+186.*nRes);
  if(r==2){vec2 u=vec2(p.x*.09,(p.y-t*95.*sai)*.02);float n=onda(u)*.6+onda(u*2.3)*.4;vec3 b=mix(LQ,VQ,falta*smoothstep(.42,.6,onda(u*vec2(1.,1.6)+7.)));o=volume(c,b,d,3.,.9)*(.65+.65*n);}
  else if(p.x<16.&&p.y>70.&&p.y<106.){vec2 u=vec2((p.x-t*80.)*.03,p.y*.1);o=liq(c,LQ,vec3(onda(u),onda(u*2.),0.),d,3.);}
  else if(p.y<nv){float w=onda(vec2(p.x*.018-t*.25,p.y*.03))*.6+onda(vec2(p.x*.05-t*.4,p.y*.07))*.4;o=liq(c,LQ,vec3(w,w*.7,0.),d,3.);o+=vec3(1.,.6,.5)*(1.-smoothstep(.6,2.6,nv-p.y))*.5;}
  else o=volume(c,VQ,d,3.,.24)*(.85+.3*onda(vec2(p.x*.02-t*.1,p.y*.03)));
  c=mix(c,o,al);}
 return cut>.996?c:mix(sobre(f,img(rF,p,QR,px*4.)),c,cut);}
bool cx(vec2 p,float a,float b,float c,float d){return p.x>a&&p.x<b&&p.y>c&&p.y<d;}
void main(){
 mmpx=cam.z/res.x;vec2 p=cam.xy+(gl_FragCoord.xy-.5*res)*vec2(mmpx,-mmpx);
 vec3 f=vec3(0);vec2 u=p/vec2(3500.,1613.);if(all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1))))f=textureLod(bg,u,max(0.,log2(mmpx*.509))).rgb;
 if(cx(p,2664.,3240.,1255.,1541.))f=vec3(0);
 Tubo b;
 if(temA>.5){if(cx(p,100.,172.,870.,1500.)||cx(p,100.,704.,934.,1500.))f=vec3(0);
  b=Tubo(1e4,0.);seg(b,p,vec2(140,860),vec2(140,1100),0.);corta(b,p,vec2(140,870),vec2(0,1));corta(b,p,vec2(140,1094),vec2(0,-1));f=tubo(f,b,22.,TB,LB,mist*.9,150.);
  b=Tubo(1e4,0.);seg(b,p,vec2(240,1100),vec2(240,985),0.);corta(b,p,vec2(240,1094),vec2(0,-1));f=tubo(f,b,22.,TB,TB,0.,150.);b=Tubo(1e4,0.);seg(b,p,vec2(240,985),vec2(600,985),115.);seg(b,p,vec2(600,985),vec2(600,1276),475.);seg(b,p,vec2(600,1276),vec2(745,1276),766.);corta(b,p,vec2(704,0),vec2(-1,0));f=tubo(f,b,22.,TB,TB,0.,150.);}
 if(temS>.5){if(cx(p,1086.,1329.,930.,1500.)||cx(p,640.,1130.,930.,1112.))f=vec3(0);
  b=Tubo(1e4,0.);seg(b,p,vec2(1084,1467),vec2(1106,1467),0.);seg(b,p,vec2(1106,1467),vec2(1106,1325),22.);seg(b,p,vec2(1106,1325),vec2(1120,1325),164.);corta(b,p,vec2(1086,0),vec2(1,0));f=tubo(f,b,22.,TQ,OL,.55,150.);
  b=Tubo(1e4,0.);seg(b,p,vec2(1120,1167.5),vec2(1106,1167.5),0.);seg(b,p,vec2(1106,1167.5),vec2(1106,969),14.);seg(b,p,vec2(1106,969),vec2(1334,969),213.);corta(b,p,vec2(1329,0),vec2(-1,0));f=tubo(f,b,22.,TQ,OL,.06,150.);
  b=Tubo(1e4,0.);seg(b,p,vec2(1318,1409),vec2(1318,1514),0.);seg(b,p,vec2(1318,1514),vec2(1036,1514),105.);f=tubo(f,b,8.,OL,OL,0.,110.*step(.03,abre));}
 b=Tubo(1e4,0.);seg(b,p,vec2(2752,1285),vec2(2752,1250),0.);corta(b,p,vec2(0,1255),vec2(0,1));f=tubo(f,b,22.,LQ,VQ,1.-smoothstep(24.,34.,6.+186.*nRes),120.*sai);
 vec2 k=vec2(p.x-LR.x,LR.y-p.y)/LR.z;f=reservatorio(f,k,mmpx/LR.z);
 if(temA>.5){k=vec2(p.x-LA_.x,LA_.y-p.y)/LA_.z;f=acumulador(f,k,mmpx/LA_.z);}
 if(temS>.5){k=vec2(p.x-LS.x,LS.y-p.y)/LS.z;f=separador(f,k,mmpx/LS.z);}
 o_=vec4(f,1);}`;

const glc = $('#gl'), cv = $('#sobre'), g = cv.getContext('2d'), gl = glc.getContext('webgl2', { antialias: false, alpha: false });
const TEX = ['bg:circuito.webp', 'sF:separador_fora.webp', 'sC:separador_corte.webp', 'sB:separador_boia.webp', 'sN:separador_agulha.webp', 'sM:separador_malha.webp', 'aF:acumulador_fora.webp', 'aC:acumulador_corte.webp',
 'rF:reservatorio_fora.webp', 'rC:reservatorio_corte.webp', 'cs:campo_separador.png', 'ca:campo_acumulador.png', 'cr:campo_reservatorio.png'].map(x => x.split(':'));
const U = {};
async function preparar() {
 if (!gl) throw Error('este navegador não oferece WebGL 2');
 const pr = gl.createProgram();
 for (const [tipo, txt] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); }
 gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
 gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
 for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; U[n] = gl.getUniformLocation(pr, n); }
 const ims = await Promise.all(TEX.map(async ([, n]) => { const im = new Image(); im.src = n; await im.decode(); return im; }));
 ims.forEach((im, i) => { const campo = TEX[i][1].startsWith('campo');
  gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !campo); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, campo ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); if (!campo) gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(U[TEX[i][0]], i); });
}
function enquadrar(k) { const [, x, y, w, h] = FOCOS[k], a = cv.clientWidth / cv.clientHeight; alvo = { x, y, l: Math.max(w, h * a) }; }

const escala = () => cv.clientWidth / S.l, tela = (x, y) => [(x - S.x) * escala() + cv.clientWidth / 2, (y - S.y) * escala() + cv.clientHeight / 2];
function rotulo(txt, x, y, mm = 48) { const [a, b] = tela(x, y), px = lim(mm * escala(), 0, 36); if (px < 6) return; g.font = `600 ${px}px system-ui,sans-serif`; g.textAlign = 'center'; g.lineWidth = px * .28; g.strokeStyle = '#000'; g.strokeText(txt, a, b); g.fillStyle = '#eef2f8'; g.fillText(txt, a, b); }
function chamada(txt, x, y, dx, dy) { const [a, b] = tela(x, y), [c, d] = tela(x + dx, y + dy); g.font = '600 14px system-ui,sans-serif'; const w = g.measureText(txt).width + 14;
 g.strokeStyle = '#eef2f8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.beginPath(); g.arc(a, b, 3, 0, 7); g.fillStyle = '#eef2f8'; g.fill();
 g.beginPath(); g.roundRect(c - w / 2, d - 13, w, 26, 7); g.fill(); g.fillStyle = '#10151e'; g.textAlign = 'center'; g.fillText(txt, c, d + 5); }
function sonda(txt, x, y, dx, dy) { const e = Math.min(.75, escala()), [a, b] = tela(x, y), [c, d] = tela(x + dx, y + dy); g.strokeStyle = '#eef2f8'; g.lineWidth = 5 * e; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
 g.beginPath(); g.arc(a, b, 15 * e, 0, 7); g.fillStyle = '#eef2f8'; g.fill(); g.beginPath(); g.arc(a, b, 9 * e, 0, 7); g.fillStyle = '#10151e'; g.fill();
 g.font = `600 ${44 * e}px system-ui,sans-serif`; const w = g.measureText(txt).width + 40 * e; g.fillStyle = '#e3e8f1'; g.beginPath(); g.roundRect(c - w / 2, d - 34 * e, w, 68 * e, 34 * e); g.fill(); g.fillStyle = '#10151e'; g.textAlign = 'center'; g.fillText(txt, c, d + 15 * e); }
function press(txt, x, y, px, py) { const e = Math.min(.75, escala()), [a, b] = tela(x, y), [c, d] = tela(px, py); g.strokeStyle = '#c3cbd6'; g.lineWidth = 5 * e; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.fillStyle = '#a9b8cf'; g.beginPath(); g.roundRect(c - 28 * e, d - 34 * e, 56 * e, 68 * e, 8 * e); g.fill(); g.fillStyle = '#10151e'; g.font = `600 ${40 * e}px system-ui`; g.textAlign = 'center'; g.fillText(txt, c, d + 14 * e); }
function seta(x, y, ang) { const e = Math.min(.75, escala()), [a, b] = tela(x, y); g.save(); g.translate(a, b); g.rotate(ang); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(13 * e, 0); g.lineTo(-11 * e, -10 * e); g.lineTo(-11 * e, 10 * e); g.fill(); g.restore(); }
const np = (k, x, z) => [LUG[k][0] + x * LUG[k][2], LUG[k][1] - z * LUG[k][2]];
function anotar() {
 const dpr = Math.min(2, devicePixelRatio || 1); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
 const perto = S.l < 900 && S.corte > .5;
 if (!perto) { rotulo('Reservatório', 2938, 1306, 42);
  if (E.sep) { rotulo('Separador', 1233, 1066, 42); rotulo('Compressor 41 cm', 838, 1100); } }
 if (E.acu) { if (!perto) rotulo('Acumulador', 395, 1330, 42); sonda('SH', 140, 930, -78, 0); sonda('Baixa', 600, 1120, -130, 0); press('B', 340, 985, 340, 1080); seta(450, 985, 0); seta(600, 1210, Math.PI / 2); seta(140, 1010, Math.PI / 2); }
 if (E.sep) { sonda('Alta', 1106, 1010, -130, 0); press('A', 1235, 969, 1235, 895); seta(1106, 1390, -Math.PI / 2); seta(1290, 969, 0); }
 if (!perto) return;
 const c = (k, txt, x, z, dx, dy) => chamada(txt, ...np(k, x, z), dx, dy);
 if (E.foco === 'sep' && E.sep) { c('sep', 'Malha', 8, 215, 95, -75); c('sep', 'Boia', -12, 82, 0, 0.1); c('sep', 'Óleo', 40, 53, 78, -30); c('sep', 'Agulha', 28, 47, 95, 12); c('sep', S.abre > .3 ? 'Óleo voltando' : 'Retorno fechado', 60, 9, -20, 62); c('sep', 'Sai vapor', -75, 202, -75, -48); c('sep', 'Entra vapor com óleo', -75, 76, -45, 75); }
 if (E.foco === 'acu' && E.acu) { c('acu', 'Defletor', -29, 240, -72, 42); c('acu', 'Tubo em U', 40, 140, 90, 0); c('acu', 'Entra vapor', 0, 238, 135, -40); c('acu', 'Furo de óleo', 18, 6, 110, 6); c('acu', S.acu > .15 ? 'Líquido retido' : 'Óleo', -36, S.acu > .15 ? 60 : 9, -72, 0); }
 if (E.foco === 'res') { c('res', 'Tubo pescador', 72, 110, 118, -20); c('res', 'Entrada', 4, 88, -20, 75); c('res', 'Válvula de segurança', 400, 235, 70, -30); c('res', 'Válvula de serviço', 100, 232, 95, -28); }
}
function passo(dt) {
 const k = 1 - Math.exp(-dt * 5), c = CASOS[E.caso][1], n = 1 - Math.exp(-dt * .9); t += dt;
 for (const q of ['x', 'y', 'l']) S[q] += (alvo[q] - S[q]) * k; for (const q of ['acu', 'mist', 'res', 'sai']) S[q] += (c[q] - S[q]) * n;
 // ciclo da boia: enche com a agulha fechada, abre no alto, esvazia, fecha embaixo. Tempos só ilustrativos
 if (S.oleo > .97) S.sobe = false; if (S.oleo < .06) S.sobe = true; S.abre += ((S.sobe ? 0 : 1) - S.abre) * (1 - Math.exp(-dt * 4)); S.oleo = lim(S.oleo + dt * (.11 - .36 * S.abre));
 S.corte = E.prop === 'A' ? 1 : suave(1900, 1100, S.l);
}
function desenhar() {
 const dpr = Math.min(2, devicePixelRatio || 1); for (const q of [glc, cv]) { const w = Math.round(q.clientWidth * dpr), h = Math.round(q.clientHeight * dpr); if (q.width !== w || q.height !== h) { q.width = w; q.height = h; } }
 gl.viewport(0, 0, glc.width, glc.height); gl.uniform4f(U.cam, S.x, S.y, S.l, 0); gl.uniform2f(U.res, glc.width, glc.height);
 // o óleo do desenho acompanha a posição da boia
 for (const [n, v] of Object.entries({ t, cut: S.corte, oleo: S.oleo, abre: S.abre, nAcu: S.acu, mist: S.mist, nRes: S.res, sai: S.sai, temS: +E.sep, temA: +E.acu })) gl.uniform1f(U[n], v);
 gl.drawArrays(gl.TRIANGLES, 0, 3); anotar();
}
function botoes(id, itens, ativo, escolher) { const el = $(id); el.replaceChildren(...itens.map(([k, nome]) => { const b = document.createElement('button'); b.textContent = nome; b.setAttribute('aria-pressed', ativo(k)); b.onclick = () => { escolher(k); painel(); }; return b; })); }
function painel() {
 botoes('#props', Object.entries(PROPS).map(([k, v]) => [k, v[0]]), k => k === E.prop, k => { E.prop = k; });
 botoes('#focos', Object.entries(FOCOS).filter(([k]) => E[k] !== false).map(([k, v]) => [k, v[0]]), k => k === E.foco, k => { E.foco = k; enquadrar(k); });
 botoes('#casos', CASOS.map((c, i) => [i, c[0]]), k => k === E.caso, k => { E.caso = k; });
 botoes('#pecas', [['acu', 'Acumulador'], ['sep', 'Separador de óleo']], k => E[k], k => { E[k] = !E[k]; if (E.foco === k) { E.foco = 'circuito'; enquadrar('circuito'); } });
 $('#texto').textContent = FOCOS[E.foco][5] || PROPS[E.prop][1]; $('#caso').textContent = CASOS[E.caso][2];
}
const dedos = new Map(); let sep0 = 0;
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.offsetX, e.offsetY]); };
cv.onpointerup = cv.onpointercancel = e => { dedos.delete(e.pointerId); sep0 = 0; };
cv.onpointermove = e => { if (!dedos.has(e.pointerId)) return; const [x, y] = dedos.get(e.pointerId), n = dedos.size; alvo.x -= (e.offsetX - x) / escala() / n; alvo.y -= (e.offsetY - y) / escala() / n; dedos.set(e.pointerId, [e.offsetX, e.offsetY]);
 if (n === 2) { const [a, b] = [...dedos.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (sep0) alvo.l = lim(alvo.l * sep0 / s, 160, 4200); sep0 = s; } };
cv.addEventListener('wheel', e => { e.preventDefault(); alvo.l = lim(alvo.l * Math.exp(e.deltaY * .0012), 160, 4200); }, { passive: false });
cv.onkeydown = e => { const d = alvo.l * .08, m = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key]; if (m) { alvo.x += m[0]; alvo.y += m[1]; e.preventDefault(); } if (e.key === '+') alvo.l = lim(alvo.l / 1.25, 160, 4200); if (e.key === '-') alvo.l = lim(alvo.l * 1.25, 160, 4200); };
addEventListener('resize', () => enquadrar(E.foco));
preparar().then(() => {
 $('#erro').remove(); for (const k of ['prop', 'foco']) if (param.has(k)) E[k] = param.get(k); if (param.has('caso')) E.caso = +param.get('caso');
 painel(); enquadrar(E.foco); Object.assign(S, alvo);
 if (param.has('t')) { for (let i = 0; i < +param.get('t') * 30; i++) passo(1 / 30); desenhar(); document.title = 'pronto'; return; }   // quadro parado, para imagem
 const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; let antes = 0;
 const quadro = a => { const dt = Math.min(.05, (a - antes) / 1000); antes = a; if (!document.hidden) { passo(dt); if (calmo) t -= dt * .8; desenhar(); } requestAnimationFrame(quadro); }; requestAnimationFrame(quadro);
}).catch(e => { $('#erro').textContent = 'Não foi possível abrir a prévia: ' + e.message; console.error(e); });
