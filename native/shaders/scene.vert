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

void main() {
    const vec2 corners[6] = vec2[](vec2(0, 0), vec2(1, 0), vec2(1, 1), vec2(0, 0), vec2(1, 1), vec2(0, 1));
    vec2 corner = corners[gl_VertexIndex];
    int kind = int(inMeta.x);
    vec4 geom = inGeom;
    float margin = 2.0 / pc.view.z;
    vec2 lo;
    vec2 hi;
    if (kind == 0) {
        if ((int(inMeta.w) & 4) != 0) {  // gira em torno de (f0, f1) a tau0 rad/s
            float a = pc.view.w * inExtra.x;
            mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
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
    outColor = inColor;
    outColor2 = inColor2;
    outExtra = inExtra;
}
