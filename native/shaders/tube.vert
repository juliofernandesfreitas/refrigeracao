#version 460

// Um quadrado instanciado por trecho do circuito (reta ou arco).
layout(location = 0) in vec4 inGeom;   // reta: x0,y0,x1,y1 | arco: cx,cy,raio,0
layout(location = 1) in vec4 inParam;  // angulo inicial, sweep, s0, s1
layout(location = 2) in float inKind;  // 0 reta, 1 arco

layout(push_constant) uniform Push {
    vec4 preRot;  // matriz 2x2 por linhas
    vec4 view;    // largura logica, altura logica, escala (px por unidade), tempo
    vec4 camera;  // centro x, centro y, meia largura do tubo, 0
} pc;

layout(location = 0) out vec2 outWorld;
layout(location = 1) flat out vec4 outGeom;
layout(location = 2) flat out vec4 outParam;
layout(location = 3) flat out float outKind;

void main() {
    const vec2 corners[6] = vec2[](vec2(0, 0), vec2(1, 0), vec2(1, 1), vec2(0, 0), vec2(1, 1), vec2(0, 1));
    float margin = pc.camera.z + 2.0 / pc.view.z;
    vec2 lo;
    vec2 hi;
    if (inKind < 0.5) {
        lo = min(inGeom.xy, inGeom.zw) - margin;
        hi = max(inGeom.xy, inGeom.zw) + margin;
    } else {
        lo = inGeom.xy - inGeom.z - margin;
        hi = inGeom.xy + inGeom.z + margin;
    }
    vec2 world = mix(lo, hi, corners[gl_VertexIndex]);
    vec2 screen = (world - pc.camera.xy) * pc.view.z + pc.view.xy * 0.5;
    vec2 ndc = screen / pc.view.xy * 2.0 - 1.0;
    // Pre-rotation so no clip space: camera e toques continuam em coordenadas logicas.
    gl_Position = vec4(dot(pc.preRot.xy, ndc), dot(pc.preRot.zw, ndc), 0.0, 1.0);
    outWorld = world;
    outGeom = inGeom;
    outParam = inParam;
    outKind = inKind;
}
