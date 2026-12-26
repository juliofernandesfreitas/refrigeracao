'use strict';
// Prévia da VET. Mundo em mm: x para a direita (saída da válvula), y para cima (eixo da haste).
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), suave = (a, b, v) => { const k = lim((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const COPIA = -136;      // proposta C: deslocamento da vista externa

// ---------------------------------------------------------------- estado
const E = { prop: 'B', foco: 'conjunto', T: .5, E: .5, M: .5, pausa: false, nomes: false, setas: true, sel: null };
const S = { cx: 0, cy: 0, mm: 1, T: .5, E: .5, M: .5, ab: 0 };         // o que está na tela, sempre a caminho de E
let alvo = { cx: 0, cy: 0, mm: 1 }, relogio = 0, tempo = 0, V = null;
const PROPS = {
 A: ['A · Sempre em corte', 'A válvula, o bulbo e os tubos aparecem cortados o tempo todo. É a mais direta para estudar.'],
 B: ['B · Abre ao aproximar', 'De longe, o conjunto aparece fechado, como na instalação. Ao aproximar, a carcaça some e o corte aparece. É a mesma ideia já aprovada no visor e no filtro.'],
 C: ['C · Externa ao lado do corte', 'O corte funciona no circuito e a válvula fechada fica ao lado, na mesma escala.'] };
const FOCOS = { conjunto: ['Conjunto', [25, 20, 236, 176]], valvula: ['Válvula', [4, -4, 84, 104]], orificio: ['Orifício', [2, -5.5, 19, 25]], diafragma: ['Diafragma', [0, 17, 46, 34]], bulbo: ['Bulbo', [6, 84, 84, 52]] };
const CASOS = [
 ['Regime', { T: .5, E: .5, M: .5 }, 'As forças se equilibram com a agulha a meio curso. O refrigerante termina de evaporar antes da saída e o vapor sai um pouco superaquecido.'],
 ['Superaquecimento alto', { T: .82, E: .5, M: .5 }, 'Falta líquido no evaporador, então ele seca cedo e o bulbo esquenta. A carga empurra o diafragma e a válvula abre.'],
 ['Superaquecimento baixo', { T: .2, E: .5, M: .5 }, 'O líquido chega perto da saída e o bulbo esfria. A carga perde pressão e a mola fecha a válvula.'],
 ['Pressão de saída sobe', { T: .5, E: .9, M: .5 }, 'A linha de equalização leva a pressão da saída para baixo do diafragma. Com mais pressão ali, a válvula fecha. Nada circula nessa linha.'],
 ['Mola mais apertada', { T: .5, E: .5, M: .95 }, 'O parafuso avança e comprime a mola. A válvula só volta a abrir com o bulbo mais quente, ou seja, com mais superaquecimento.'],
 ['Mola mais solta', { T: .5, E: .5, M: .08 }, 'Com menos mola, a válvula abre mais cedo e trabalha com menos superaquecimento. Solta demais, pode mandar líquido para o compressor.'] ];
// equilíbrio qualitativo, sem unidade: só o sentido de cada termo tem fundamento
function forcas(s) {
 const carga = .575 + .45 * s.T, eq = .25 + .3 * s.E, mola = .2 + .2 * s.M, livre = (carga - eq - mola) / .2, h = lim(livre);
 const resto = carga - eq - mola - .2 * h;           // o que a sede (negativo) ou o batente (positivo) segura
 return { carga, eq, mola: mola + .2 * h, h, resto };
}
const seca = s => lim(1.0 - .75 * Math.max(0, (.575 + .45 * s.T) - (.25 + .3 * s.E) - .28), .3, 1.06);   // onde acaba o líquido no evaporador

const MED = 'Medidas: ', FICHA = {
 'expansao.corpo': ['Corpo', 'Une a entrada, a saída, a câmara da mola e a tomada de equalização.'],
 'expansao.guia_haste': ['Guia da haste', 'Mantém a haste centrada e separa a câmara da mola da saída.'],
 'expansao.tubo_saida': ['Conexão de saída', 'Leva a mistura de líquido e vapor para o evaporador. Solda de 1/2 pol.'],
 'expansao.anel_saida': ['Anel da saída', 'Reforça a solda do tubo no corpo.'],
 'expansao.tubo_entrada': ['Tubo de líquido', 'Traz líquido em alta pressão. 3/8 pol. com flange.'],
 'expansao.porca_entrada': ['Porca flange', 'Aperta o flange do tubo contra a entrada.'],
 'expansao.tubo_equalizacao': ['Tomada de equalização', 'Recebe a pressão da saída do evaporador. Solda de 1/4 pol.'],
 'expansao.equalizacao_linha': ['Linha de equalização', 'Transmite pressão para baixo do diafragma. O refrigerante não circula por ela.'],
 'expansao.tampa_ajuste': ['Tampa do ajuste', 'Protege e veda o parafuso.'],
 'expansao.parafuso_ajuste': ['Parafuso de ajuste', 'Comprime a mola e muda o superaquecimento estático.'],
 'expansao.vedacao_ajuste': ['Vedação do parafuso', 'Impede vazamento pelo ajuste.'],
 'expansao.elemento_superior': ['Elemento termostático', 'Fecha a câmara da carga, acima do diafragma.'],
 'expansao.elemento_inferior': ['Elemento termostático, parte de baixo', 'Prende o diafragma e fecha a câmara de equalização.'],
 'expansao.diafragma': ['Diafragma', 'Recebe a pressão da carga em cima, e a equalização e a mola embaixo. Transforma a diferença em movimento.'],
 'expansao.apoio_diafragma': ['Apoio do diafragma', 'Transmite o movimento do diafragma para a haste e a mola.'],
 'expansao.haste': ['Haste', 'Leva o movimento do diafragma até a agulha.'],
 'expansao.mola': ['Mola de regulagem', 'Empurra o diafragma para cima e tende a fechar a válvula.'],
 'expansao.apoio_mola': ['Apoio da mola', 'Sobe quando o parafuso avança.'],
 'expansao.agulha': ['Agulha', 'O cone regula a passagem. Descendo, afasta-se da sede e abre.'],
 'expansao.sede': ['Sede e orifício', 'Aqui a pressão cai de repente e parte do líquido vira vapor.'],
 'expansao.orificio': ['Conjunto do orifício', 'Cartucho trocável. O tamanho define a capacidade da válvula.'],
 'expansao.guia_agulha': ['Guia da agulha', 'Mantém o cone alinhado com a sede.'],
 'expansao.mola_orificio': ['Mola do orifício', 'Mantém a agulha encostada na haste.'],
 'expansao.apoio_mola_orificio': ['Apoio da mola do orifício', 'Sustenta a mola pequena.'],
 'expansao.filtro': ['Filtro de entrada', 'Segura a sujeira antes do orifício.'],
 'expansao.filtro_suporte': ['Suporte do filtro', 'Veda a entrada do cartucho.'],
 'expansao.capilar': ['Capilar', 'Leva a pressão do bulbo até o diafragma.'],
 'expansao.capilar_enrolado': ['Capilar enrolado', 'Sobra do capilar de 1,5 m.'],
 'expansao.capilar_linha': ['Capilar', 'Leva a pressão do bulbo até o diafragma.'],
 'expansao.bulbo': ['Bulbo', 'Mede a temperatura da sucção. A carga dentro dele é separada do refrigerante do sistema. Aqui está a 1 hora, em trecho horizontal.'],
 'expansao.bulbo.cinta': ['Cinta do bulbo', 'Prende o bulbo com bom contato térmico.'],
 'linha_succao.tubo': ['Linha de sucção', 'Leva o vapor para o compressor. 7/8 pol. neste desenho.'],
 'linha_succao.reducao': ['Redução', 'Liga o evaporador à sucção.'],
 'evaporador.tubo': ['Evaporador', 'O líquido recebe calor e vira vapor. Reduzido e fora de escala.'],
 'evaporador.aletas': ['Aletas', 'Aumentam a troca de calor com o ar.'] };
FICHA['expansao.bulbo.cinta_2'] = FICHA['expansao.bulbo.cinta'];
const PONTOS = { 'expansao.elemento_superior': [-13, 25], 'expansao.diafragma': [12, 23.2], 'expansao.mola': [-5.6, 15.5], 'expansao.haste': [.6, 12], 'expansao.apoio_mola': [6, 8], 'expansao.parafuso_ajuste': [-16, 4.5], 'expansao.agulha': [0, -6], 'expansao.sede': [2.6, -2.3],
 'expansao.orificio': [4.6, -13], 'expansao.mola_orificio': [-1.4, -11.5], 'expansao.filtro': [1, -28], 'expansao.tubo_entrada': [0, -55], 'expansao.tubo_saida': [38, 6], 'expansao.capilar_enrolado': [-18, 40], 'expansao.bulbo': [2, 98], 'expansao.capilar_linha': [50, 74], 'expansao.equalizacao_linha': [-62, 44], 'evaporador.tubo': [101, 32], 'linha_succao.tubo': [-30, 67.5] };

// ---------------------------------------------------------------- desenho em WebGL
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}`;
const FS = m => { const v4 = a => `vec4(${a.map(v => (+v).toFixed(5)).join(',')})`; const q = k => v4(m.moveis[k].mm), u = k => v4(m.moveis[k].uv), c = m.campo; return `#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D fundo,fora,det,ccorte,cfora,mov,fv,fc;
uniform vec2 cam,res;uniform float mmpx,t,ab,h,T,P,M,seca,prop;
out vec4 sai;
const vec4 QV=${v4(m.vet)},QC=${v4(m.circuito)},QD=${v4(m.det)},FV=${v4(c.vet.quadro)},FC=${v4(c.circuito.quadro)};
const float CURSO=.9;
float sorteio(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
float onda(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sorteio(i),sorteio(i+vec2(1,0)),f.x),mix(sorteio(i+vec2(0,1)),sorteio(i+vec2(1,1)),f.x),f.y);}
float ondas(vec2 p){return onda(p)*.55+onda(p*2.03+7.1)*.3+onda(p*4.1+3.7)*.15;}
vec2 uvde(vec2 p,vec4 q){return vec2((p.x-q.x)/(q.y-q.x),(q.w-p.y)/(q.w-q.z));}
bool dentro(vec2 u){return all(greaterThan(u,vec2(.0005)))&&all(lessThan(u,vec2(.9995)));}
vec4 img(sampler2D s,vec2 p,vec4 q,float px){vec2 u=uvde(p,q);if(!dentro(u))return vec4(0);return textureLod(s,u,max(0.,log2(mmpx*px)));}
vec3 sobre(vec3 f,vec4 c){return f*(1.-c.a)+c.rgb;}
vec4 peca(vec2 p,vec4 q,vec4 r,float px){vec2 u=uvde(p,q);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0);return textureLod(mov,r.xy+u*r.zw,max(0.,log2(mmpx*px)-.3));}
vec4 lerA(sampler2D s,vec2 p,vec4 q){vec2 u=clamp(uvde(p,q),.002,.998);return textureLod(s,vec2(u.x*.5,u.y),0.);}
vec4 lerB(sampler2D s,vec2 p,vec4 q){vec2 u=clamp(uvde(p,q),.002,.998);return textureLod(s,vec2(u.x*.5+.5,u.y),0.);}
vec2 vel(sampler2D s,vec2 p,vec4 q){return (lerA(s,p,q).rg*255.-128.)/127.;}
// ruído levado pelo campo: duas fases que se revezam; cada fase nasce com outro desenho, para não repetir
// e borrado ao longo da linha de corrente, para virar fio e não mancha
vec3 levado(sampler2D s,vec2 p,vec4 q,float passo,float esc,float ritmo,float fio){
 vec3 r=vec3(0);for(int k=0;k<2;k++){float f=t*ritmo+float(k)*.5,g=floor(f);f-=g;vec2 x=p,o=vec2(g*17.3+float(k)*41.,g*9.1);float d=passo*(f+.15)/4.;
  for(int i=0;i<4;i++)x-=vel(s,x,q)*d;
  vec3 n=vec3(0);for(int i=0;i<9;i++){n+=vec3(onda(x*esc+o),onda(x*esc*1.9+o+3.),onda(x*esc*.4+o+9.));vec2 v=vel(s,x,q);x-=v/max(length(v),.25)*fio;}
  r+=(1.-abs(2.*f-1.))*clamp((n/9.-.5)*vec3(1.9,2.5,1.5)+.5,0.,1.);}
 return r;}
const vec3 LA=vec3(.88,.06,.05),LB=vec3(.09,.32,.94),VB=vec3(.42,.86,.98),CG=vec3(.86,.16,.68);
vec3 volume(vec3 a,vec3 c,float d,float r,float f){float z=clamp(d/r,0.,1.);z=sqrt(1.-(1.-z)*(1.-z));return mix(a*(c*1.15+.10),c*(.42+.62*z),f*(.55+.45*z));}
vec3 liquido(vec3 a,vec3 n,float d,float r,vec3 c){vec3 o=volume(a,c,d,r,.70);return o*(.70+.60*n.x)+vec3(1.,.50,.42)*pow(n.y,4.)*.40;}
// v: quanto já é vapor. Os fios de líquido afinam e somem; não há bolhas soltas
vec3 mistura(vec3 a,vec3 n,float d,float r,float v){
 vec3 vp=volume(a,VB,d,r,.46)*(.80+.40*n.z),lq=volume(a,LB,d,r,.80)*(.72+.65*n.y);
 float parede=.22*(1.-smoothstep(0.,.5*r,d))*(1.-v),k=n.x*.62+n.y*.14+n.z*.24+parede,lm=mix(.22,.92,v);
 float m=smoothstep(lm-.13,lm+.10,k);vec3 o=mix(vp,lq,m);
 return o+vec3(.70,.90,1.)*exp(-pow((k-lm)*17.,2.))*.24*smoothstep(1.,.88,v);}
vec3 parado(vec3 a,vec3 c,float d,float r,float nivel){return volume(a,c,d,r,.50+.34*nivel)*(.72+.5*nivel);}
vec3 circuito(vec3 f,vec2 p){
 vec4 q=img(ccorte,p,QC,16.);vec3 c=f*(1.-q.a)+q.rgb;
 vec4 A=lerA(fc,p,FC);float d=(A.b*255.-128.)/127.*3.,al=smoothstep(-.06,.10,d);
 if(al>0.&&dentro(uvde(p,FC))){vec4 B=lerB(fc,p,FC);int r=int(B.r*255./40.+.5);vec3 o=c;
  if(r==2){vec3 n=levado(fc,p,FC,9.,.75,.42,.62);float s=B.g/${c.circuito.fim_evaporador},v=mix(mix(.22,.86,clamp(s/seca,0.,1.)),1.,smoothstep(seca-.07,seca+.02,s));o=mistura(c,n,d,p.x<66.&&p.y>60.?9.:5.,v);}
  else if(r==4){float nv=92.6+3.6*(1.-T)+.12*sin(p.x*.5+t*.6);vec3 g=mix(c,vec3(1.,.62,.93),.38+.22*T)*(.78+.3*T);o=mix(parado(c,CG*.80,d,6.,.75),g,smoothstep(-.05,.05,p.y-nv));o+=vec3(1.,.7,.95)*(1.-smoothstep(0.,.16,abs(p.y-nv)))*.45;}
  else if(r==5)o=parado(c,mix(VB,LB,.45),d,2.3,P);
  c=mix(c,o,al);}
 return mix(f*(1.-img(cfora,p,QC,16.).a)+img(cfora,p,QC,16.).rgb,c,ab);}
vec3 corte(vec3 f,vec2 p){
 vec4 q=img(fundo,p,QV,24.);float zd=smoothstep(.055,.03,mmpx);
 if(zd>0.)q=mix(q,img(det,p,QD,72.),zd*step(-8.9,p.x)*step(p.x,8.9)*step(-16.9,p.y)*step(p.y,5.9));
 vec3 c=sobre(f,q);float aj=(M-.5)*1.4,dz=h*CURSO;
 vec4 A=lerA(fv,p,FV);float d=(A.b*255.-128.)/127.*3.,al=smoothstep(-.04,.07,d);
 if(al>0.&&dentro(uvde(p,FV))){vec4 B=lerB(fv,p,FV);int r=int(B.r*255./40.+.5);vec3 o=c;
  if(r==1){vec3 n=levado(fv,p,FV,3.6,1.3,.55,.36);o=liquido(c,n,d,4.,LA);}
  else if(r==2){float ds=length(p-vec2(0,-3.));vec3 n=levado(fv,p,FV,9.,.75,.42,.62);float jato=1.-smoothstep(.5,8.,ds);
   o=mistura(c,n,d,5.,mix(.22,.13,jato));o+=vec3(.8,.93,1.)*jato*(.26+1.1*n.y*n.y)*smoothstep(.01,.1,h);}
  else if(r==3)o=parado(c,mix(VB,LB,.45),d,5.,P);
  else if(r==4)o=parado(c,CG,d,3.,T);
  c=mix(c,o,al);}
 c=sobre(c,peca(p,${q('filtro')},${u('filtro')},24.));
 // peças móveis: a posição de cada uma é função da abertura h e do ajuste M
 float ang=${(30 * Math.PI / 180).toFixed(6)};
 c=sobre(c,peca(p-vec2(cos(ang),sin(ang))*aj*1.1,${q('parafuso_ajuste')},${u('parafuso_ajuste')},24.));
 c=sobre(c,peca(p-vec2(0,aj),${q('apoio_mola')},${u('apoio_mola')},24.));
 c=sobre(c,peca(p+vec2(0,dz),${q('apoio_diafragma')},${u('apoio_diafragma')},24.));
 c=sobre(c,peca(p+vec2(0,dz*(1.-smoothstep(8.5,15.8,abs(p.x)))),${q('diafragma')},${u('diafragma')},24.));
 vec4 hs=peca(p+vec2(0,dz),${q('haste')},${u('haste')},24.);if(p.y+dz<5.6)hs=peca(p+vec2(0,dz),${q('d_haste')},${u('d_haste')},72.);
 c=sobre(c,peca(p+vec2(0,dz),${q('d_agulha')},${u('d_agulha')},72.));c=sobre(c,hs);
 {float a=8.62,b=22.55,k=(p.y-(a+aj))/((b-dz)-(a+aj));c=sobre(c,peca(vec2(p.x,mix(a,b,k)),${q('mola')},${u('mola')},24.));}
 {float a=-14.17,b=-9.03,k=(p.y-a)/((b-dz)-a);c=sobre(c,peca(vec2(p.x,mix(a,b,k)),${q('d_mola_orificio')},${u('d_mola_orificio')},72.));}
 return c;}
void main(){
 vec2 p=cam+(gl_FragCoord.xy-.5*res)*mmpx;vec2 s=gl_FragCoord.xy/res;
 vec3 c=mix(vec3(.030,.042,.066),vec3(.085,.115,.165),smoothstep(1.1,.1,length(s-vec2(.5,.55))));
 c=circuito(c,p);
 vec3 f=sobre(c,img(fora,p,QV,24.));
 c=ab<.004?f:ab>.996?corte(c,p):mix(f,corte(c,p),ab);
 if(prop>1.5)c=sobre(c,img(fora,p-vec2(${COPIA.toFixed(1)},0),QV,24.));
 sai=vec4(c+(sorteio(gl_FragCoord.xy)-.5)/255.,1);}`; };

const glc = $('#gl'), cv = $('#sobre'), g2 = cv.getContext('2d');
const gl = glc.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const aviso = m => { const e = $('#erro'); e.textContent = m; e.style.display = m ? 'grid' : 'none'; };
const U = {}, TEX = [], TOQUE = {}, LISTA = ['fundo.webp', 'fora.webp', 'det_fundo.webp', 'circuito_corte.webp', 'circuito_fora.webp', 'moveis.webp', 'campo_vet.png', 'campo_circuito.png'];
async function imagem(nome) { const im = new Image(); im.src = nome; await im.decode(); return im; }
async function preparar() {
 if (!gl) throw Error('este navegador não oferece WebGL 2');
 V = await (await fetch('vista.json')).json();
 const pr = gl.createProgram(), sh = (tipo, txt) => { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); };
 sh(gl.VERTEX_SHADER, VS); sh(gl.FRAGMENT_SHADER, FS(V)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
 gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
 for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(pr, i).name; U[a] = gl.getUniformLocation(pr, a); }
 ['fundo', 'fora', 'det', 'ccorte', 'cfora', 'mov', 'fv', 'fc'].forEach((n, i) => gl.uniform1i(U[n], i));
 let prontas = 0; const ims = await Promise.all(LISTA.map(n => imagem(n).then(i => { aviso(`Carregando as imagens… ${++prontas} de ${LISTA.length}`); return i; })));
 ims.forEach((im, i) => { const dado = i > 5; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !dado); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
  if (!dado) gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, dado ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); });
 await Promise.all(Object.keys(V.toque).map(async n => { const im = await imagem(`ids_${n}.png`), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; TOQUE[n] = { w: c.width, h: c.height, a: Uint8Array.from({ length: c.width * c.height }, (_, i) => d[i * 4]) }; }));
 aviso('');
}
function pintar() {
 const f = forcas(S); gl.viewport(0, 0, glc.width, glc.height);
 gl.uniform2f(U.cam, S.cx, S.cy); gl.uniform2f(U.res, glc.width, glc.height); gl.uniform1f(U.mmpx, S.mm * cv.clientWidth / glc.width);
 for (const [k, v] of Object.entries({ t: relogio % 9000, ab: S.ab, h: f.h, T: S.T, P: S.E, M: S.M, seca: seca(S), prop: 'ABC'.indexOf(E.prop) })) gl.uniform1f(U[k], v);
 gl.drawArrays(gl.TRIANGLES, 0, 3); return f;
}

// ---------------------------------------------------------------- setas e nomes
const naTela = (x, y) => [cv.clientWidth / 2 + (x - S.cx) / S.mm, cv.clientHeight / 2 - (y - S.cy) / S.mm];
function seta(x, y, comp, sentido, cor, txt) { // comp em mm; a ponta fica em y
 const [px, py] = naTela(x, y), L = comp / S.mm, e = lim(1.5 / S.mm, 4, 16), s = sentido; if (L < 3) return;
 const L2 = Math.max(L, e * 1.8); g2.beginPath(); g2.moveTo(px, py); g2.lineTo(px - e, py - s * e * 1.2); g2.lineTo(px - e * .42, py - s * e * 1.2); g2.lineTo(px - e * .42, py - s * L2); g2.lineTo(px + e * .42, py - s * L2); g2.lineTo(px + e * .42, py - s * e * 1.2); g2.lineTo(px + e, py - s * e * 1.2); g2.closePath();
 g2.fillStyle = cor; g2.strokeStyle = 'rgba(6,10,16,.9)'; g2.lineWidth = 2; g2.stroke(); g2.fill();
 if (S.mm < .11) { g2.font = '600 13px system-ui,sans-serif'; const w = g2.measureText(txt).width + 12, X = lim(px + e + 6, 4, cv.clientWidth - w - 4), Y = py - s * L2 * .55; g2.fillStyle = 'rgba(8,12,20,.86)'; g2.beginPath(); g2.roundRect(X, Y - 12, w, 24, 6); g2.fill(); g2.fillStyle = '#fff'; g2.textBaseline = 'middle'; g2.fillText(txt, X + 6, Y + 1); }
}
function setas(f) {
 if (!E.setas || S.ab < .5 || S.mm > .42) return; g2.globalAlpha = suave(.5, .95, S.ab) * suave(.42, .34, S.mm); const d = -f.h * .9;
 seta(-11.5, 24.1 + d, f.carga * 11, 1, '#f04fc4', 'Carga do bulbo');
 seta(-11.5, 22.6 + d, f.eq * 11, -1, '#4aa3ff', 'Equalização'); seta(8.1, 21.9 + d, f.mola * 11, -1, '#c6d0e2', 'Mola'); g2.globalAlpha = 1;
}
function nomes() {
 const W = cv.clientWidth, H = cv.clientHeight, l = [[], []];
 for (const k of E.nomes ? Object.keys(PONTOS) : E.sel && PONTOS[E.sel] ? [E.sel] : []) { if (S.ab < .5 && !/tubo|linha|enrolado|bulbo|superior/.test(k)) continue; const [x, y] = naTela(...PONTOS[k]); if (x < 0 || x > W || y < 0 || y > H - 50) continue; l[x < W / 2 ? 0 : 1].push([FICHA[k][0], x, y, k]); }
 g2.font = '600 13px system-ui,sans-serif'; g2.textBaseline = 'middle';
 l.forEach((c, lado) => { c.sort((a, b) => a[2] - b[2]); let y = lado ? 172 : 16; const fim = H - 74 - 27 * (c.length - 1);
  c.forEach(([t, ax, ay, k], i) => { y = Math.max(y, Math.min(ay, fim + 27 * i)); const w = g2.measureText(t).width + 14, x = lado ? W - w - 8 : 8, bx = lado ? x : x + w;
   g2.strokeStyle = k == E.sel ? '#5affef' : 'rgba(238,242,248,.7)'; g2.lineWidth = 1.2; g2.beginPath(); g2.moveTo(bx, y); g2.lineTo(ax, ay); g2.stroke(); g2.fillStyle = g2.strokeStyle; g2.beginPath(); g2.arc(ax, ay, 2.6, 0, 7); g2.fill();
   g2.fillStyle = 'rgba(8,12,20,.9)'; g2.beginPath(); g2.roundRect(x, y - 12, w, 24, 6); g2.fill(); g2.fillStyle = '#eef2f8'; g2.fillText(t, x + 7, y + 1); y += 27; }); });
}

// ---------------------------------------------------------------- câmera e toque
function moldura(f) { let q = FOCOS[f][1]; if (E.prop == 'C') q = f == 'conjunto' ? [-18, 20, 322, 176] : f == 'valvula' ? [-60, -4, 232, 106] : q; const mm = Math.max(q[2] / cv.clientWidth, q[3] / (cv.clientHeight - 60)); return { cx: q[0], cy: q[1] - 28 * mm, mm }; }
function enquadrar(f, ja) { E.foco = f; alvo = moldura(f); if (ja) Object.assign(S, alvo, { ab: abertura() }); botoes(); }
function abertura() { if (E.prop != 'B') return 1; const a = moldura('conjunto').mm, b = moldura('valvula').mm; return 1 - suave(b * 1.12, Math.max(b * 1.5, a * .92), S.mm); }
function zoom(f, x = cv.clientWidth / 2, y = cv.clientHeight / 2) { const m = lim(alvo.mm * f, .012, 1.8), d = alvo.mm - m; alvo.cx += (x - cv.clientWidth / 2) * d; alvo.cy -= (y - cv.clientHeight / 2) * d; alvo.mm = m; }
function mover(dx, dy) { alvo.cx = S.cx = lim(alvo.cx - dx * S.mm, -180, 140); alvo.cy = S.cy = lim(alvo.cy + dy * S.mm, -70, 110); alvo.mm = S.mm; }
function tocar(x, y) {
 let mx = S.cx + (x - cv.clientWidth / 2) * S.mm; const my = S.cy - (y - cv.clientHeight / 2) * S.mm, k = S.ab > .5 ? ['fundo', 'circuito_corte'] : ['fora', 'circuito_fora']; let achou = null;
 if (E.prop == 'C' && mx < -76 && my < 60) { mx -= COPIA; k[0] = k[1] = 'fora'; }
 for (const n of k) { const q = V.toque[n].mm, I = TOQUE[n], i = Math.floor((mx - q[0]) / (q[1] - q[0]) * I.w), j = Math.floor((q[3] - my) / (q[3] - q[2]) * I.h); if (i < 0 || j < 0 || i >= I.w || j >= I.h) continue; achou = V.toque[n].nomes[I.a[j * I.w + i]]; if (achou) break; }
 escolher(achou == E.sel ? null : achou || null);
}
const DE = { F: 'cota ou corte da ficha', I: 'medidas no corte da ficha', E: 'estimadas', P: 'propostas, a confirmar' };
const ORIGEM = { sede: 'P', agulha: 'P', guia_agulha: 'P', apoio_mola_orificio: 'P', mola_orificio: 'E', mola: 'E', bulbo: 'F', porca_entrada: 'E', tubo_entrada: 'E', capilar_linha: 'P', equalizacao_linha: 'P', tubo: 'P', aletas: 'P', reducao: 'P', cinta: 'P', cinta_2: 'P' };
function escolher(k) { E.sel = k; const f = FICHA[k]; $('#ficha').innerHTML = f ? `<h2>${f[0]}</h2><p>${f[1]}</p><dl><dt>Medidas</dt><dd>${DE[ORIGEM[k.split('.').pop()] || 'I']}</dd><dt>Identificador</dt><dd>${k}</dd></dl>` : '<h2>Peça</h2><p>Toque numa peça do desenho para saber o nome, a função e de onde vieram as medidas.</p>'; }
const dedos = new Map(); let andou = 0, par = 0; const onde = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, onde(e)); if (dedos.size == 1) andou = 0; par = 0; });
cv.addEventListener('pointermove', e => { const v = dedos.get(e.pointerId); if (!v) return; const q = onde(e), d = [q[0] - v[0], q[1] - v[1]]; dedos.set(e.pointerId, q); andou += Math.hypot(...d);
 if (dedos.size == 1) { if (andou > 6) mover(...d); } else { const [a, b] = [...dedos.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (par) { zoom(par / n, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); S.mm = alvo.mm; } mover(d[0] / 2, d[1] / 2); par = n; andou = 99; } });
const solta = e => { if (dedos.delete(e.pointerId) && !dedos.size && andou <= 6 && e.type == 'pointerup' && V) tocar(...onde(e)); par = 0; };
cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0014), ...onde(e)); }, { passive: false });
cv.addEventListener('keydown', e => { const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (k) { e.preventDefault(); mover(...k); } else if (e.key == '+' || e.key == '=') zoom(.8); else if (e.key == '-') zoom(1.25); });

// ---------------------------------------------------------------- controles
$('#props').innerHTML = Object.entries(PROPS).map(([k, v]) => `<button id="p-${k}" data-k="${k}">${v[0]}</button>`).join('');
$('#vista').innerHTML = Object.entries(FOCOS).map(([k, v]) => `<button data-k="${k}">${v[0]}</button>`).join('');
$('#casos').innerHTML = CASOS.map((c, i) => `<button data-i="${i}">${c[0]}</button>`).join('');
const nivel = (v, n) => n[v < .2 ? 0 : v < .42 ? 1 : v < .58 ? 2 : v < .8 ? 3 : 4];
function botoes() {
 const marca = (s, f) => $$(s).forEach(b => b.setAttribute('aria-pressed', !!f(b))); marca('#props button', b => b.dataset.k == E.prop); marca('#vista button', b => b.dataset.k == E.foco);
 const c = CASOS.findIndex(q => Object.entries(q[1]).every(([k, v]) => Math.abs(v - E[k]) < .012)); marca('#casos button', b => b.dataset.i == c); $('#caso').textContent = c < 0 ? 'Ajuste livre. Veja a agulha, as setas e as barras.' : CASOS[c][2]; $('#oque').textContent = PROPS[E.prop][1];
 for (const k of 'TEM') $('#' + k).value = E[k] * 100; $('#o-T').value = nivel(E.T, ['muito frio', 'frio', 'em regime', 'quente', 'muito quente']); $('#o-E').value = nivel(E.E, ['muito baixa', 'baixa', 'em regime', 'alta', 'muito alta']); $('#o-M').value = nivel(E.M, ['bem solta', 'solta', 'ajuste médio', 'apertada', 'bem apertada']);
 marca('#nomes', () => E.nomes); marca('#setas', () => E.setas); const p = $('#pausa'); p.textContent = E.pausa ? '▶' : '❚❚'; p.setAttribute('aria-label', E.pausa ? 'Continuar' : 'Pausar');
}
let ultima = '';
function barras(f) {
 const l = v => v / 1.15 * 100 + '%', b = (v, c) => `<i style="width:${l(v)};background:var(--${c})"></i>`, a = f.h < .03 ? 'Fechada' : f.h < .35 ? 'Pouco aberta' : f.h < .68 ? 'A meio curso' : f.h < .97 ? 'Bem aberta' : 'Toda aberta';
 const novo = b(f.carga, 'carga') + b(Math.max(0, -f.resto), 'tx') + '|' + b(f.eq, 'eq') + b(f.mola, 'mola') + b(Math.max(0, f.resto), 'tx'); if (novo == ultima) return; ultima = novo;
 [$('#f-abre').innerHTML, $('#f-fecha').innerHTML] = novo.split('|'); if ($('#abre').textContent != a) $('#abre').textContent = a;
}
$('#props').onclick = e => { const k = e.target.dataset.k; if (k) { E.prop = k; enquadrar(E.foco); } };
$('#vista').onclick = e => { const k = e.target.dataset.k; if (k) enquadrar(k); };
$('#casos').onclick = e => { const i = e.target.dataset.i; if (i) { Object.assign(E, CASOS[i][1]); botoes(); } };
for (const k of 'TEM') $('#' + k).oninput = e => { E[k] = e.target.value / 100; botoes(); };
$('#nomes').onclick = () => { E.nomes = !E.nomes; botoes(); }; $('#setas').onclick = () => { E.setas = !E.setas; botoes(); };
$('#mais').onclick = () => zoom(.7); $('#menos').onclick = () => zoom(1.43); $('#pausa').onclick = () => { E.pausa = !E.pausa; botoes(); };

// ---------------------------------------------------------------- laço
let escala = 1, lento = 0, visivel = true;
function medir() { const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; cv.width = w * d; cv.height = h * d; glc.width = w * d * escala; glc.height = h * d * escala; g2.setTransform(d, 0, 0, d, 0, 0); }
new ResizeObserver(() => { medir(); enquadrar(E.foco, true); }).observe($('#palco'));
new IntersectionObserver(e => visivel = e[0].isIntersecting).observe($('#palco'));
function quadro(agora) {
 requestAnimationFrame(quadro); const bruto = agora - tempo, dt = Math.min(.05, bruto / 1000); tempo = agora; if (!visivel) return;
 if (bruto > 24 && bruto < 200) lento++; else lento = Math.max(0, lento - 1); if (lento > 50 && escala > .5) { escala *= .8; lento = 0; medir(); }      // aparelho lento: menos pixels, mesmo movimento
 const s = 1 - Math.exp(-dt * 6); for (const k of ['cx', 'cy', 'mm']) S[k] += (alvo[k] - S[k]) * s; S.ab += (abertura() - S.ab) * (1 - Math.exp(-dt * 5));
 S.T += (E.T - S.T) * (1 - Math.exp(-dt / 1.6)); S.E += (E.E - S.E) * (1 - Math.exp(-dt / .35)); S.M += (E.M - S.M) * (1 - Math.exp(-dt / .35));   // a pressão chega logo, o calor demora
 const f = pintar(); if (!E.pausa) relogio += dt * (f.h < .01 ? 0 : .35 + 1.1 * Math.sqrt(f.h));
 g2.clearRect(0, 0, cv.clientWidth, cv.clientHeight); setas(f); if (E.nomes || E.sel) nomes(); barras(f);
}
const guarda = window.claude?.hot; guarda?.snapshot?.(() => ({ ...E })); guarda?.ready?.(d => { if (d && 'prop' in d) { Object.assign(E, d); enquadrar(E.foco, true); escolher(E.sel); } });
if (matchMedia('(prefers-reduced-motion:reduce)').matches) E.pausa = true;
medir(); enquadrar('conjunto', true); preparar().then(() => requestAnimationFrame(quadro)).catch(e => { console.error(e); aviso('Não consegui abrir a animação neste aparelho: ' + e.message); });
window.__previa = { E, S, enquadrar, botoes };
