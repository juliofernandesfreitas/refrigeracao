#version 460

// Um quadrado instanciado por forma da cena: capsula (tubo), caixa (peca) ou letra.
layout(location = 0) in vec4 inGeom;    // capsula: a, b | caixa e letra: centro, meia largura e altura
layout(location = 1) in vec4 inMeta;    // tipo, raio (letra: 1 = halo), borda, marcas
layout(location = 2) in vec4 inColor;
layout(location = 3) in vec4 inColor2;  // letra: retangulo no atlas
layout(location = 4) in vec4 inExtra;   // tau0, tau1, f0, f1

layout(push_constant) uniform Push {
    vec4 preRot;  // matriz 2x2 por linhas
    vec4 view;    // largura logica, altura logica, escala (px por unidade), tempo
    vec4 camera;  // centro x, centro y, periodo dos pulsos, 0
    vec4 halo;
    vec4 hunt;    // fim, amplitude, periodo, 0
} pc;

layout(location = 0) out vec2 outWorld;
layout(location = 1) out vec2 outUv;
layout(location = 2) flat out vec4 outGeom;
layout(location = 3) flat out vec4 outMeta;
layout(location = 4) flat out vec4 outColor;
layout(location = 5) flat out vec4 outColor2;
layout(location = 6) flat out vec4 outExtra;

const float VOLTA = 6.28318530718;
// Marcas de movimento (MARCA em pintorCena.ts).
const int GIRA = 4, PISTAO = 8, MANIVELA = 16, BIELA = 32, GAS = 64, VALVULA = 128, PERCURSO = 256;

mat2 rotacao(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }

/**
 * Movimento ciclico: tau = (rad/s, fase em ciclos). Pecas do compressor usam f = (manivela, biela) e a
 * geometria em repouso no ponto morto superior; valvula e percurso usam f = ponto e color2 = janela do ciclo.
 */
void mover(int marcas, int kind, inout vec4 geom, inout vec4 cor, out bool oculto) {
    float ciclo = fract(pc.view.w * inExtra.x / VOLTA + inExtra.y);
    float th = ciclo * VOLTA;
    float r = inExtra.z, L = inExtra.w;
    float manivela = r * (1.0 - cos(th));
    float pistao = manivela + L - sqrt(max(L * L - r * r * sin(th) * sin(th), 0.0));
    float janela = (ciclo - inColor2.x) / max(inColor2.y - inColor2.x, 1e-4);
    oculto = false;
    if ((marcas & PISTAO) != 0) {
        geom.y += pistao;
        if (kind == 0) geom.w += pistao;
    }
    if ((marcas & MANIVELA) != 0) {
        geom.y += manivela;
        if (kind == 0) geom.w += manivela;
    }
    if ((marcas & BIELA) != 0) {  // uma ponta na manivela, a outra no pistao
        geom.y += manivela;
        geom.w += pistao;
    }
    if ((marcas & GAS) != 0) {  // o fundo acompanha o pistao; a cor vai a da descarga na compressao
        geom.y += pistao * 0.5;
        geom.w += pistao * 0.5;
        float k = ciclo < 0.5 ? 1.0 - smoothstep(0.0, 0.12, ciclo) : smoothstep(0.55, 0.95, ciclo);
        cor = mix(inColor, inColor2, k);
    }
    if ((marcas & VALVULA) != 0) {  // lamina que abre em torno de f ate o angulo color2.z
        float aberta = janela > 0.0 && janela < 1.0 ? smoothstep(0.0, 0.2, janela) * (1.0 - smoothstep(0.8, 1.0, janela)) : 0.0;
        mat2 giro = rotacao(inColor2.z * aberta);
        geom.xy = inExtra.zw + giro * (inGeom.xy - inExtra.zw);
        geom.zw = inExtra.zw + giro * (inGeom.zw - inExtra.zw);
    }
    if ((marcas & PERCURSO) != 0) {  // vai do repouso ate f, surgindo e sumindo
        oculto = janela < 0.0 || janela > 1.0;
        vec2 passo = (inExtra.zw - inGeom.xy) * clamp(janela, 0.0, 1.0);
        geom.xy += passo;
        if (kind == 0) geom.zw += passo;
        cor.a *= smoothstep(0.0, 0.18, janela) * (1.0 - smoothstep(0.75, 1.0, janela));
    }
}

void main() {
    const vec2 corners[6] = vec2[](vec2(0, 0), vec2(1, 0), vec2(1, 1), vec2(0, 0), vec2(1, 1), vec2(0, 1));
    vec2 corner = corners[gl_VertexIndex];
    int kind = int(inMeta.x);
    int marcas = int(inMeta.w);
    vec4 geom = inGeom;
    vec4 cor = inColor;
    bool oculto = false;
    if (kind != 2 && marcas >= PISTAO) mover(marcas, kind, geom, cor, oculto);
    float margin = 2.0 / pc.view.z;
    vec2 lo;
    vec2 hi;
    if (kind == 0) {
        if ((marcas & GIRA) != 0) {  // gira em torno de (f0, f1) a tau0 rad/s
            mat2 turn = rotacao(pc.view.w * inExtra.x);
            geom.xy = inExtra.zw + turn * (inGeom.xy - inExtra.zw);
            geom.zw = inExtra.zw + turn * (inGeom.zw - inExtra.zw);
        }
        lo = min(geom.xy, geom.zw) - inMeta.y - margin;
        hi = max(geom.xy, geom.zw) + inMeta.y + margin;
    } else {
        float pad = kind == 1 ? margin : 0.0;
        lo = geom.xy - geom.zw - pad;
        hi = geom.xy + geom.zw + pad;
    }
    vec2 world = mix(lo, hi, corner);
    vec2 screen = (world - pc.camera.xy) * pc.view.z + pc.view.xy * 0.5;
    vec2 ndc = screen / pc.view.xy * 2.0 - 1.0;
    // Pre-rotation so no clip space: camera e toques continuam em coordenadas logicas.
    gl_Position = vec4(dot(pc.preRot.xy, ndc), dot(pc.preRot.zw, ndc), 0.0, 1.0);
    outWorld = world;
    outUv = mix(inColor2.xy, inColor2.zw, corner);
    outGeom = geom;
    outMeta = inMeta;
    outColor = cor;
    outColor2 = inColor2;
    if (oculto) gl_Position = vec4(3.0, 3.0, 0.0, 1.0);  // fora do quadro
    outExtra = inExtra;
}
