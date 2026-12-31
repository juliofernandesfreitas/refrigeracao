/**
 * Sombreadores WebGL2 do compressor hermético. Medidas em milímetros no plano do desenho, com a origem no eixo
 * e na base: x para a direita, altura para cima. As imagens já vêm com a luz pronta; aqui fica o que muda a cada
 * quadro: o giro, o gás na câmara, o óleo, os tubos e as partículas. Gás e óleo são ilustrativos.
 */
const CABECALHO = `#version 300 es
precision highp float; uniform vec4 uV; `;   // uV: escala e origem mm → clip
export const V_QUADRO = CABECALHO + `layout(location=0) in vec2 q; uniform vec4 uR; out vec2 m; out vec2 t; void main(){ t=q; m=mix(uR.xy,uR.zw,q); gl_Position=vec4(m.x*uV.x+uV.z,m.y*uV.y+uV.w,0.,1.); }`;
const F_COMUM = `#version 300 es
precision highp float; in vec2 m; in vec2 t; out vec4 o; uniform sampler2D a,b,m1,m2; uniform vec4 uM; uniform float uT;
vec2 qm(vec2 p){ return vec2((p.x+190.)/380.,(427.-p.y)/440.); }
float masc(){ if(uM.x+uM.y+uM.z+uM.w==0.) return 1.; return min(1.,dot(texture(m1,qm(m)).rgb,uM.xyz)); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ru(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ru(p)*.55+ru(p*2.1+7.)*.3+ru(p*4.3+3.)*.15; }
`;
export const F_QUADRO: Readonly<Record<string, string>> = {
  // imagem com luz pronta, mistura entre duas posições
  img: F_COMUM + `uniform float k; uniform float luz; void main(){ vec2 u=vec2(t.x,1.-t.y); o=mix(texture(a,u),texture(b,u),k)*masc(); o.rgb*=luz; }`,
  // corpo de revolução: a luz fica parada e as marcas giram com o ângulo
  giro: F_COMUM + `uniform float ang,bor,uO; uniform vec2 hh; void main(){
    vec2 u=vec2((m.x+47.)/94.,(304.-m.y)/288.); vec4 c=texture(a,u); float hl=m.y;
    if(hl>197.&&hl<288.){ float x=clamp(m.x/35.,-1.,1.); float f=asin(x)-ang+(hl-242.)*.0062; float s=sin(f*20.); float w=fwidth(f*20.)*.7+.12;
      float barra=smoothstep(.55-w,.55+w,s); barra=mix(barra,.30,bor); vec4 c2=texture(b,vec2((m.x+36.)/72.,(299.-m.y)/113.)); c.rgb=mix(c.rgb*.82,c2.rgb*.92,barra); 
      float ch=smoothstep(.985,1.,sin(f*2.))*(1.-bor); c.rgb*=1.-.55*ch; }
    if(hl>288.||(hl>188.&&hl<197.)){ float x=clamp(m.x/33.,-1.,1.); float f=asin(x)-ang; float s=smoothstep(.80,.9,sin(f*10.)); c.rgb*=1.-.42*mix(s,.2,bor); }
    if((hl>36.&&hl<79.)||(hl>143.&&hl<193.)){ float r=hl<81.?12.6:12.5; float x=m.x/r; if(abs(x)<1.){ float f=asin(x)-ang+(hl-36.)/19.5*6.28318; float g=abs(fract(f/6.28318+.5)-.5)*6.28318; float l=.20;
      float e=1.-smoothstep(l*.75,l,g); float bd=1.-smoothstep(l,l*1.5,g); c.rgb=mix(c.rgb,c.rgb*.35,bd*.8); c.rgb=mix(c.rgb,vec3(.95,.70,.05)*(.45+.9*c.rgb.g),e*uO); } }
    o=c*masc(); }`,
  // gás na câmara: espessura real atravessada pela linha de visada dentro do cilindro
  camara: F_COMUM + `uniform float s,cro,fac,hc,dens; uniform vec3 cg; void main(){ float y=m.y-hc; float w2=24.4*24.4-y*y; if(w2<0.) discard; float w=sqrt(w2); float X=m.x*s;
    float a0=(cro-.70711*X)/.70711, a1=(fac-.70711*X)/.70711; float b0=(-w-.70711*-X)/.70711, b1=(w+.70711*X)/.70711;
    b0=(-w+.70711*X)/.70711; float e=max(0.,min(a1,b1)-max(a0,b0));
    float n=fb(m*.16+vec2(uT*.7,-uT*.5)); float al=1.-exp(-e*dens*(.65+.7*n)); float bd=smoothstep(3.,0.,24.4-abs(y)); al*=.9; vec3 c=cg*(.72+.5*n)+bd*.05; o=vec4(c,1.)*al*masc(); }`,
  // óleo do cárter com superfície viva
  oleo: F_COMUM + `uniform float amp; void main(){ float ms=texture(m2,qm(m)).r; float on=63.+amp*(sin(m.x*.09+uT*2.1)*.5+sin(m.x*.21-uT*3.3)*.3+sin(m.x*.047+uT*1.3)*.6);
    float d=on-m.y; float dentro=smoothstep(-.25,.25,d); float n=fb(vec2(m.x*.05+uT*.05,m.y*.12-uT*.08));
    vec3 c=mix(vec3(.96,.72,.10),vec3(.50,.29,.01),clamp(d/42.,0.,1.)); c*=.82+.34*n; float al=mix(.70,.90,clamp(d/38.,0.,1.));
    float sup=exp(-d*d*1.4); c=mix(c,vec3(1.,.93,.55),sup*.85); al=max(al,sup*.95); o=vec4(c,1.)*al*ms*dentro; }`,
  // gás de sucção que ocupa a carcaça
  nevoa: F_COMUM + `uniform vec3 cg; void main(){ float ms=texture(m2,qm(m)).b; float n=fb(m*.022+vec2(uT*.10,-uT*.06)); float n2=fb(m*.05-vec2(uT*.13,uT*.05)); float e=exp(-pow(length((m-vec2(-141.,262.))*vec2(.022,.03)),2.));
    float al=ms*(.10+.20*n*n2*2.+.38*e); al*=smoothstep(60.,80.,m.y); o=vec4(cg*.88,1.)*al; }`,
  // interior de silenciosos e plenos
  bolsa: F_COMUM + `uniform vec3 cg; uniform float al,rr; void main(){ vec2 d=(t-.5)*uR2; vec2 q=abs(d)-uR2*.5+rr; float s=length(max(q,0.))+min(max(q.x,q.y),0.)-rr; float n=fb(m*.07+vec2(0.,-uT*.8)); float A=al*(.7+.6*n)*smoothstep(.4,-.8,s); o=vec4(cg*(.8+.4*n),1.)*A; }`.replace('uniform vec3 cg;', 'uniform vec3 cg; uniform vec2 uR2;'),
};
export const V_FACE = CABECALHO + `layout(location=0) in vec4 p; layout(location=1) in vec4 c; out vec4 v; out vec2 m; void main(){ v=c; m=p.xy; gl_Position=vec4(p.x*uV.x+uV.z,p.y*uV.y+uV.w,0.,1.); }`;
// facetas: a cor vem da faixa já iluminada, consultada pela normal da face
export const F_FACE = `#version 300 es
precision highp float; in vec4 v; in vec2 m; out vec4 o; uniform sampler2D a,m1; uniform vec4 uM; void main(){ vec2 q=vec2((m.x+190.)/380.,(427.-m.y)/440.);
 o=texture(a,vec2((v.x+47.)/94.,(304.-v.y)/288.)); o.rgb*=v.z; o=vec4(o.rgb/max(o.a,.01),1.)*min(1.,dot(texture(m1,q).rgb,uM.xyz)); }`;
export const F_COR = `#version 300 es
precision highp float; in vec4 v; in vec2 m; out vec4 o; void main(){ o=vec4(v.rgb*v.a,v.a); }`;
// tubo com janela: núcleo colorido com ondulação que corre no sentido do fluxo
export const F_TUBO = `#version 300 es
precision highp float; in vec4 v; in vec2 m; out vec4 o; uniform sampler2D m2; uniform vec3 cg; uniform float av; uniform float usa; void main(){ vec2 q=vec2((m.x+190.)/380.,(427.-m.y)/440.); float ms=mix(1.,texture(m2,q).g,usa);
 float e=abs(v.x); float cz=sqrt(max(0.,1.-e*e)); float on=.5+.5*sin(v.y*.16-av*.16); vec3 c=cg*(.62+.42*cz+.16*on); c=mix(c,vec3(.16,.07,.02)*(1.),smoothstep(.72,.98,e)*.75); if(usa<.5) c=mix(c,cg,smoothstep(140.,164.,abs(m.x))); float al=smoothstep(1.,.92,e)*v.z*smoothstep(60.,66.,m.y+100.*(1.-usa)); o=vec4(c,1.)*al*ms; }`;
export const V_PONTO = CABECALHO + `layout(location=0) in vec2 q; layout(location=1) in vec4 p; layout(location=2) in vec4 g; layout(location=3) in vec4 c; out vec2 t; out vec4 v; void main(){ t=q*2.-1.; vec2 d=vec2(cos(g.x),sin(g.x)); vec2 l=vec2(t.x*g.y,t.y*g.z); vec2 m=p.xy+d*l.x+vec2(-d.y,d.x)*l.y; v=c; gl_Position=vec4(m.x*uV.x+uV.z,m.y*uV.y+uV.w,0.,1.); }`;
export const F_PONTO = `#version 300 es
precision highp float; in vec2 t; in vec4 v; out vec4 o; void main(){ float r=length(t); float a=1.-smoothstep(.55,1.,r); float hl=exp(-dot(t-vec2(0.,.25),t-vec2(0.,.25))*7.); vec3 c=mix(v.rgb*.55,v.rgb,1.-smoothstep(.25,.75,r)); c=mix(c,vec3(1.),hl*.75); o=vec4(c,1.)*a*v.a; }`;

