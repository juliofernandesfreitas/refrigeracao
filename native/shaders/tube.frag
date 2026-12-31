#version 460

// Tubo desenhado por distancia assinada (SDF), com antialiasing analitico em qualquer zoom.
layout(location = 0) in vec2 inWorld;
layout(location = 1) flat in vec4 inGeom;
layout(location = 2) flat in vec4 inParam;
layout(location = 3) flat in float inKind;

layout(push_constant) uniform Push {
    vec4 preRot;
    vec4 view;
    vec4 camera;
} pc;

layout(set = 0, binding = 0) uniform sampler1D colorMap;

layout(location = 0) out vec4 outColor;

const float TAU = 6.28318530718;

void main() {
    float t;      // posicao ao longo do trecho (0..1)
    float side;   // distancia ao eixo, com sinal (lado direito do fluxo positivo)
    float slack;  // sobreposicao minima entre trechos vizinhos para nao abrir fresta
    float pixel = 1.0 / pc.view.z;
    if (inKind < 0.5) {
        vec2 d = inGeom.zw - inGeom.xy;
        float len = length(d);
        vec2 dir = d / len;
        vec2 v = inWorld - inGeom.xy;
        t = dot(v, dir) / len;
        side = dir.x * v.y - dir.y * v.x;
        slack = 0.5 * pixel / len;
    } else {
        vec2 v = inWorld - inGeom.xy;
        float turn = sign(inParam.y);
        float rel = mod((atan(v.y, v.x) - inParam.x) * turn, TAU);
        float sweep = abs(inParam.y);
        if (rel > 0.5 * (TAU + sweep)) rel -= TAU;
        t = rel / sweep;
        side = (inGeom.z - length(v)) * turn;
        slack = 0.5 * pixel / (inGeom.z * sweep);
    }
    if (t < -slack || t > 1.0 + slack) discard;

    float halfWidth = pc.camera.z;
    float d = abs(side);
    float aa = max(fwidth(side), 1e-6);
    float alpha = clamp(0.5 - (d - halfWidth) / aa, 0.0, 1.0);
    if (alpha <= 0.0) discard;

    float s = mix(inParam.z, inParam.w, clamp(t, 0.0, 1.0));
    float across = clamp(side / halfWidth, -1.0, 1.0);
    float round_ = sqrt(1.0 - across * across);
    float gloss = pow(max(0.0, 1.0 - abs(across + 0.45) * 2.6), 2.0);

    // Parede metalica (cobre) com volume de cilindro.
    vec3 wall = vec3(0.72, 0.42, 0.22) * (0.45 + 0.65 * round_) + vec3(0.35) * gloss;

    // Fluido: cor do mapa continuo com pulsos que mostram o sentido do fluxo.
    float inner = halfWidth * 0.68;
    float phase = s * 70.0 - pc.view.w * 1.2 + abs(across) * 0.35;
    float wave = fract(phase);
    // A volta de fract() e um degrau: a ponta da seta se apaga em 1,5 pixel em vez de serrilhar.
    float edge = clamp(1.5 * fwidth(phase), 1e-4, 0.3);
    float pulse = smoothstep(0.55, 1.0 - edge, wave) * (1.0 - smoothstep(1.0 - edge, 1.0, wave));
    vec3 fluid = texture(colorMap, s).rgb * (0.72 + 0.28 * round_) + vec3(0.22) * pulse + vec3(0.18) * gloss;

    float inside = clamp(0.5 - (d - inner) / aa, 0.0, 1.0);
    outColor = vec4(mix(wall, fluid, inside), alpha);
}
