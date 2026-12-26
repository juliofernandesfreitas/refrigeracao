// Prévia da solenoide. Mundo: o da tela em escala do app, em mm, com y para baixo.
'use strict';
const $ = s => document.querySelector(s), lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = (a, b, v) => { const k = lim((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const param = new URLSearchParams(location.search);
const E = { prop: 'B', foco: 'circuito', caso: 0 };
const S = { x: 1750, y: 806, l: 3500, en: 1, nuc: 1, dia: 1, vaz: 0, passa: 1, corte: 0 };
let alvo = { x: 1750, y: 806, l: 3500 }, t = 0, tf = 0;
const X = 3390, Y = 680, K = 1.8, CN = 2.1, CD = 1.5;   // lugar, escala e cursos (evr.py)
const PROPS = {
 A: ['A · Sempre em corte', 'O interior aparece o tempo todo.'],
 B: ['B · Abre ao aproximar', 'De longe a válvula aparece fechada, como na instalação. Ao aproximar, abre em corte, como a válvula de expansão e o filtro. É a recomendada.'] };
const FOCOS = {
 circuito: ['Circuito', 1750, 806, 3500, 1613, ''],
 peca: ['Solenoide', 3335, 662, 300, 260, 'O líquido entra por baixo. Com a bobina ligada, o campo magnético puxa o núcleo e abre o furo piloto, que é pequeno. A pressão em cima do diafragma escapa para a saída, e a pressão da entrada levanta o diafragma.'],
 sede: ['Diafragma e piloto', 3371, 680, 62, 52, 'A bobina só abre o furo piloto. Quem abre a passagem grande é a diferença de pressão entre a entrada e a saída. Na ficha da EVR 6, ela precisa de pelo menos 0,03 bar.'] };
const CASOS = [
 ['Ligada', { en: 1, nuc: 1, dia: 1, vaz: 0 }, 'Bobina com energia: o núcleo sobe, o piloto abre e o diafragma libera a passagem.'],
 ['Desligada', { en: 0, nuc: 0, dia: 0, vaz: 1 }, 'Sem energia, a mola fecha o piloto. A pressão da entrada passa pelo furo de equilíbrio, enche a parte de cima do diafragma e fecha a passagem. O compressor continua puxando e a linha depois da válvula fica com vapor (recolhimento).'],
 ['Pouca diferença de pressão', { en: 1, nuc: 1, dia: .16, vaz: .35 }, 'A bobina funciona e o piloto abre, mas falta pressão para levantar o diafragma por completo. Passa pouco líquido, mesmo com a bobina ligada.'] ];
const Q = [-60, 76, -18, 82];
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D bg,pF,pC,pN,pD,pM,cs;
uniform vec4 cam;uniform vec2 res;uniform float t,tf,cut,en,nuc,dia,vaz,passa;
out vec4 o_;
const vec4 QS=vec4(-60.,76.,-18.,82.);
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
 vec3 r=vec3(0);for(int k=0;k<2;k++){float f=tf*ritmo+float(k)*.5,g=floor(f);f-=g;vec2 x=p,o=vec2(g*17.3+float(k)*41.,g*9.1);float d=passo*(f+.15)/4.;
  for(int i=0;i<4;i++)x-=vel(s,x,q)*d;
  vec3 n=vec3(0);for(int i=0;i<9;i++){n+=vec3(onda(x*esc+o),onda(x*esc*1.9+o+3.),onda(x*esc*.4+o+9.));vec2 v=vel(s,x,q);x-=v/max(length(v),.25)*fio;}
  r+=(1.-abs(2.*f-1.))*clamp((n/9.-.5)*vec3(1.9,2.5,1.5)+.5,0.,1.);}
 return mix(vec3(.5,.35,.5),r,smoothstep(.05,.42,length(vel(s,p,q))));}
const vec3 LQ=vec3(.90,.05,.05),VB=vec3(.36,.85,.98);
float membrana(float x,float s){float k=clamp((abs(x)-7.6)/3.7,0.,1.);k=k*k*(3.-2.*k);return mix(8.15+s,8.3,k);}
vec3 liq(vec3 a,vec3 n,float d,float r){float z=clamp(d/r,0.,1.);z=sqrt(1.-(1.-z)*(1.-z));vec3 v=mix(a*(LQ*1.15+.1),LQ*(.42+.62*z),.86*(.55+.45*z));return v*(.74+.5*n.x)+vec3(1)*pow(n.y,5.)*.16;}
vec3 vap(vec3 a,vec3 n,float d,float r){float z=clamp(d/r,0.,1.);z=sqrt(1.-(1.-z)*(1.-z));return mix(a*(VB*1.1+.1),VB*(.38+.55*z),.88)*(.65+.6*n.x);}
// linhas do campo: laços em volta do enrolamento, nos dois lados
float campo(vec2 p){vec2 q=vec2(abs(p.x)-13.4,p.y-42.3);float r=length(q*vec2(1.,.52)),a=0.;
 for(int i=0;i<4;i++){float R=5.2+float(i)*2.6;float g=exp(-pow((r-R)/.28,2.));a+=g*(.35+.65*smoothstep(.35,1.,sin(atan(q.y*.52,q.x)*5.+t*4.+float(i)))) ;}
 return a*step(.6,abs(p.x));}
vec3 peca(vec3 f,vec2 p,float px){
 float dl=dia*1.5,nl=nuc*2.1;vec3 c=sobre(f,img(pC,p,QS,px*14.));
 vec4 A=lerA(cs,p,QS);float d=(A.b*255.-128.)/127.*3.,al=smoothstep(-.06,.12,d),zm=membrana(p.x,dl);
 bool saida=(abs(p.x)<3.05&&p.y<7.7)||(p.x>-3.05&&p.y<4.15);
 if(al>0.&&dentro(uvde(p,QS))){vec3 n=levado(cs,p,QS,7.,.42,.55,.8);
  if(p.y>zm){float w=onda(p*.35+vec2(0,t*.1));n=vec3(.35+.3*w,.3,.3);}
  vec3 l=liq(c,n,d,3.2),g=l;
  if(saida){g=vap(c,n,d,3.2);float m=smoothstep(vaz*1.25-.25,vaz*1.25,onda(p*vec2(.16,.5)-vec2(tf*.6,0.)+7.)*.9+.05);g=mix(g,l,m);}
  c=mix(c,g,al);
  // mola do núcleo e folga em volta ficam no líquido da câmara
 }
 // diafragma flexível, com o furo de equilíbrio
 float e=abs(p.y-zm),x=abs(p.x);
 if(x>7.3&&x<11.4){float m=1.-smoothstep(.2,.2+px,e);float furo=smoothstep(.22,.3,abs(p.x+9.6));c=mix(c,vec3(.70,.76,.86)*(.75+.25*sin(e*9.)),m*mix(.0,1.,furo));}
 vec2 q=p-vec2(0,dl);c=sobre(c,img(pD,q,QS,px*14.));
 if(abs(p.x)<.6&&q.y>6.9&&q.y<12.3){float w=onda(vec2(p.x*2.,p.y*.8+tf*5.));c=mix(LQ*(.5+.6*w),vec3(.10,.03,.03),1.-passa);}
 c=sobre(c,img(pN,p-vec2(0,nl),QS,px*14.));
 // a mola encurta quando o núcleo sobe
 float k=22.8/(22.8-nl);if(p.y>25.9+nl&&p.y<48.9)c=sobre(c,img(pM,vec2(p.x,48.9-(48.9-p.y)*k),QS,px*14.));
 if(p.x>-22.&&p.x<27.&&p.y>19.6&&p.y<76.){c+=vec3(.25,.62,1.)*campo(p)*en*.75;
  if(abs(p.x)>10.3&&abs(p.x)<16.5&&p.y>29.7&&p.y<54.8){vec2 v=abs(fract(vec2(p.x,p.y)/1.24)-.5);c*=.72+.45*(1.-smoothstep(.2,.5,length(v)));c+=vec3(1.,.45,.1)*en*.10;}}
 return cut>.996?c:mix(sobre(f,img(pF,p,QS,px*14.)),c,cut);}
void main(){
 mmpx=cam.z/res.x;vec2 p=cam.xy+(gl_FragCoord.xy-.5*res)*vec2(mmpx,-mmpx);
 vec3 f=vec3(0);vec2 u=p/vec2(3500.,1613.);if(all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1))))f=textureLod(bg,u,max(0.,log2(mmpx*.509))).rgb;
 if(p.x>3030.&&p.x<3470.&&p.y>520.&&p.y<850.)f=vec3(0);
 // tubo do circuito até a peça, com redução nas pontas; a escala do tubo é o dobro da real
 float s=(680.-p.y),as=abs(s),R=mix(22.,10.2,smoothstep(150.,112.,as)),d=abs(p.x-3390.),aa=mmpx*.7;
 if(as>96.&&p.y>519.&&p.y<851.&&d<R+aa){float z=sqrt(max(0.,1.-d*d/(R*R)));vec2 q=vec2((s-tf*60.)*.02,(p.x-3390.)*.2);float n=onda(q)*.6+onda(q*2.+5.)*.4;
  vec3 l=LQ*(.4+.62*z)*(.62+.72*n)+vec3(1)*pow(n,6.)*.3,v=VB*(.35+.45*z)*(.7+.5*n);if(s>0.)l=mix(l,v,smoothstep(vaz*1.25,vaz*1.25-.25,n));
  l=mix(l,vec3(.66,.33,.17)*(.45+.75*z),smoothstep(R*.8-aa,R*.8+aa,d));f=mix(l,f,smoothstep(R-aa,R+aa,d));}
 vec2 k=vec2(680.-p.y,3390.-p.x)/1.8;f=peca(f,k,mmpx/1.8);
 o_=vec4(f,1);}`;

const glc = $('#gl'), cv = $('#sobre'), g = cv.getContext('2d'), gl = glc.getContext('webgl2', { antialias: false, alpha: false });
const TEX = ['bg:circuito.webp', 'pF:solenoide_fora.webp', 'pC:solenoide_corte.webp', 'pN:solenoide_nucleo.webp', 'pD:solenoide_diafragma.webp', 'pM:solenoide_mola.webp', 'cs:campo_solenoide.png'].map(x => x.split(':'));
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
const np = (x, z) => [X - z * K, Y - x * K];
function rotulo(txt, x, y, mm) { const [a, b] = tela(x, y), px = lim(mm * escala(), 0, 30); if (px < 6) return; g.font = `600 ${px}px system-ui,sans-serif`; g.textAlign = 'right'; g.lineWidth = px * .28; g.strokeStyle = '#000'; g.strokeText(txt, a, b); g.fillStyle = '#eef2f8'; g.fillText(txt, a, b); }
// chamada em pixels da tela, para não encostar uma na outra em nenhum zoom
function chamada(txt, x, z, dx, dy) { const [a, b] = tela(...np(x, z)); g.font = '600 14px system-ui,sans-serif'; const w = g.measureText(txt).width + 14, c = lim(a + dx, w / 2 + 6, cv.clientWidth - w / 2 - 6), d = lim(b + dy, 20, cv.clientHeight - 20);
 g.strokeStyle = '#eef2f8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.beginPath(); g.arc(a, b, 3, 0, 7); g.fillStyle = '#eef2f8'; g.fill();
 g.beginPath(); g.roundRect(c - w / 2, d - 13, w, 26, 7); g.fill(); g.fillStyle = '#10151e'; g.textAlign = 'center'; g.fillText(txt, c, d + 5); }
function anotar() {
 const dpr = Math.min(2, devicePixelRatio || 1); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
 if (S.l > 900 || S.corte < .5) { rotulo('Solenoide', 3225, 695, 48); return; }
 const e = cv.clientWidth < 700 ? .55 : 1, c = (txt, x, z, dx, dy) => chamada(txt, x, z, dx * e, dy * e);
 if (E.foco === 'sede') {
  c('Diafragma', -6.5, 8.4 + 1.5 * S.dia, -150, 60); c('Furo de equilíbrio', -9.6, 8.4, -40, 95); c('Núcleo móvel', 4.8, 20 + 2.1 * S.nuc, -60, -120); c(S.nuc > .5 ? 'Piloto aberto' : 'Piloto fechado', .4, 12.3 + 1.7 * S.nuc, -190, -40);
  c('Sede', 3.6, 7.3, 90, -130); c('Entrada', -9, 1, 130, 50); c('Saída', 9, 0, 130, -40); return; }
 c('Bobina', -13.5, 45, -40, 110); c(S.en > .5 ? 'Campo magnético' : 'Sem campo', 13.4, 58, -110, -130); c('Núcleo móvel', -3.5, 33 + 2 * S.nuc, 60, 200); c('Mola', 0, 45, -260, -10); c('Diafragma', 7, 8.4 + 1.5 * S.dia, 90, -120); c('Entrada dos fios', 53, 34, 40, -40);
 c('Entra líquido', -45, 0, 110, 0); c(S.vaz > .6 ? 'Vapor' : 'Sai líquido', 45, 0, 110, cv.clientWidth < 700 ? -60 : 0);
}
function passo(dt) {
 const k = 1 - Math.exp(-dt * 5), c = CASOS[E.caso][1]; t += dt; tf += dt * S.passa;
 for (const q of ['x', 'y', 'l']) S[q] += (alvo[q] - S[q]) * k;
 // ordem de cada manobra: bobina, núcleo, diafragma e, por fim, a linha depois da válvula
 const ir = (q, v, r) => { S[q] += lim(v - S[q], -dt * r, dt * r); };
 ir('en', c.en, 6); if (Math.abs(S.en - c.en) < .1) ir('nuc', c.nuc, 3.5); if (Math.abs(S.nuc - c.nuc) < .05) ir('dia', c.dia + (c.dia > .1 && c.dia < .5 ? .05 * Math.sin(t * 5) : 0), 1.3);
 if (Math.abs(S.dia - c.dia) < .1) ir('vaz', c.vaz, .35); S.passa = S.dia > .5 ? 1 : S.dia * 2;
 S.corte = E.prop === 'A' ? 1 : suave(1500, 800, S.l);
}
function desenhar() {
 const dpr = Math.min(2, devicePixelRatio || 1); for (const q of [glc, cv]) { const w = Math.round(q.clientWidth * dpr), h = Math.round(q.clientHeight * dpr); if (q.width !== w || q.height !== h) { q.width = w; q.height = h; } }
 gl.viewport(0, 0, glc.width, glc.height); gl.uniform4f(U.cam, S.x, S.y, S.l, 0); gl.uniform2f(U.res, glc.width, glc.height);
 for (const [n, v] of Object.entries({ t, tf, cut: S.corte, en: S.en, nuc: S.nuc, dia: S.dia, vaz: S.vaz, passa: S.passa })) gl.uniform1f(U[n], v);
 gl.drawArrays(gl.TRIANGLES, 0, 3); anotar();
}
function botoes(id, itens, ativo, escolher) { const el = $(id); el.replaceChildren(...itens.map(([k, nome]) => { const b = document.createElement('button'); b.textContent = nome; b.setAttribute('aria-pressed', ativo(k)); b.onclick = () => { escolher(k); painel(); }; return b; })); }
function painel() {
 botoes('#props', Object.entries(PROPS).map(([k, v]) => [k, v[0]]), k => k === E.prop, k => { E.prop = k; });
 botoes('#focos', Object.entries(FOCOS).map(([k, v]) => [k, v[0]]), k => k === E.foco, k => { E.foco = k; enquadrar(k); });
 botoes('#casos', CASOS.map((c, i) => [i, c[0]]), k => k === E.caso, k => { E.caso = k; });
 $('#texto').textContent = FOCOS[E.foco][5] || PROPS[E.prop][1]; $('#caso').textContent = CASOS[E.caso][2];
}
const dedos = new Map(); let sep0 = 0;
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.offsetX, e.offsetY]); };
cv.onpointerup = cv.onpointercancel = e => { dedos.delete(e.pointerId); sep0 = 0; };
cv.onpointermove = e => { if (!dedos.has(e.pointerId)) return; const [x, y] = dedos.get(e.pointerId), n = dedos.size; alvo.x -= (e.offsetX - x) / escala() / n; alvo.y -= (e.offsetY - y) / escala() / n; dedos.set(e.pointerId, [e.offsetX, e.offsetY]);
 if (n === 2) { const [a, b] = [...dedos.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (sep0) alvo.l = lim(alvo.l * sep0 / s, 40, 4200); sep0 = s; } };
cv.addEventListener('wheel', e => { e.preventDefault(); alvo.l = lim(alvo.l * Math.exp(e.deltaY * .0012), 40, 4200); }, { passive: false });
cv.onkeydown = e => { const d = alvo.l * .08, m = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key]; if (m) { alvo.x += m[0]; alvo.y += m[1]; e.preventDefault(); } if (e.key === '+') alvo.l = lim(alvo.l / 1.25, 40, 4200); if (e.key === '-') alvo.l = lim(alvo.l * 1.25, 40, 4200); };
addEventListener('resize', () => enquadrar(E.foco));
preparar().then(() => {
 $('#erro').remove(); for (const k of ['prop', 'foco']) if (param.has(k)) E[k] = param.get(k); if (param.has('caso')) E.caso = +param.get('caso');
 painel(); enquadrar(E.foco); Object.assign(S, alvo);
 if (param.has('t')) { for (let i = 0; i < +param.get('t') * 30; i++) passo(1 / 30); desenhar(); document.title = 'pronto'; return; }   // quadro parado, para imagem
 const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; let antes = 0;
 const quadro = a => { const dt = Math.min(.05, (a - antes) / 1000); antes = a; if (!document.hidden) { passo(dt); if (calmo) t -= dt * .8; desenhar(); } requestAnimationFrame(quadro); }; requestAnimationFrame(quadro);
}).catch(e => { $('#erro').textContent = 'Não foi possível abrir a prévia: ' + e.message; console.error(e); });
