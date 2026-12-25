#version 460

// Formas por distancia assinada (nitidas em qualquer zoom) e texto por atlas SDF.
layout(location = 0) in vec2 inWorld;
layout(location = 1) in vec2 inUv;
layout(location = 2) flat in vec4 inGeom;
layout(location = 3) flat in vec4 inMeta;
layout(location = 4) flat in vec4 inColor;
layout(location = 5) flat in vec4 inColor2;
layout(location = 6) flat in vec4 inExtra;

layout(push_constant) uniform Push {
    vec4 preRot;
    vec4 view;
    vec4 camera;
    vec4 halo;
    vec4 hunt;
} pc;

layout(set = 0, binding = 0) uniform sampler2D atlas;

layout(location = 0) out vec4 outColor;

const float TAU = 6.28318530718;

void main() {
    int kind = int(inMeta.x);
    int marks = int(inMeta.w);
    float pixel = 1.0 / pc.view.z;

    if (kind == 2) {
        float sd = texture(atlas, inUv).r;
        float aa = clamp(fwidth(sd) * 0.75, 1e-4, 0.25);
        float edge = inMeta.y > 0.5 ? 0.30 : 0.5;  // o halo engorda a letra
        float alpha = smoothstep(edge - aa, edge + aa, sd);
        vec3 color = inMeta.y > 0.5 ? pc.halo.rgb : inColor.rgb;
        if (alpha <= 0.0) discard;
        outColor = vec4(color, alpha * inColor.a);
        return;
    }

    vec3 color = inColor.rgb;
    float opacity = inColor.a;
    float d;
    if (kind == 0) {
        vec2 ab = inGeom.zw - inGeom.xy;
        float len2 = dot(ab, ab);
        float along = len2 > 0.0 ? dot(inWorld - inGeom.xy, ab) / len2 : 0.0;
        float h = clamp(along, 0.0, 1.0);
        vec2 off = inWorld - inGeom.xy - ab * h;
        float radius = max(inMeta.y, 1e-6);
        d = length(off) - radius;
        // Sombra e pulsos pela distancia ao eixo (nao a ponta): os pedacos de tubo emendam sem gomos.
        vec2 rel = inWorld - inGeom.xy;
        float across = len2 > 0.0 ? (ab.x * rel.y - ab.y * rel.x) / (sqrt(len2) * radius) : length(off) / radius;
        float side = across >= 0.0 ? 1.0 : -1.0;
        across = clamp(abs(across), 0.0, 1.0);

        if ((marks & 2) != 0) {  // hunting: a frente de evaporacao vai e volta
            float front = pc.hunt.x + pc.hunt.y * sin(TAU * pc.view.w / pc.hunt.z);
            color = mix(inColor.rgb, inColor2.rgb, smoothstep(front - 0.015, front + 0.015, inExtra.z));
        }
        // Volume de cilindro e brilho: o tubo parece redondo.
        float round_ = sqrt(max(0.0, 1.0 - across * across));
        float gloss = pow(max(0.0, 1.0 - abs(across * side + 0.45) * 2.6), 2.0);
        color = color * (0.68 + 0.37 * round_) + vec3(0.20) * gloss;
        if ((marks & 1) != 0) {  // pulsos no sentido do fluxo, na velocidade de cada fase
            float phase = (mix(inExtra.x, inExtra.y, along) - pc.view.w) / pc.camera.z + across * 0.3;
            float wave = fract(phase);
            float edge = clamp(1.5 * fwidth(phase), 1e-4, 0.3);
            float pulse = smoothstep(0.50, 1.0 - edge, wave) * (1.0 - smoothstep(1.0 - edge, 1.0, wave));
            color += vec3(0.28) * pulse;
        }
    } else {
        float radius = inMeta.y;
        vec2 q = abs(inWorld - inGeom.xy) - (inGeom.zw - radius);
        d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
        if (inMeta.z > 0.0) {
            d = abs(d + inMeta.z * 0.5) - inMeta.z * 0.5;  // contorno por dentro
        } else {
            float height = clamp((inWorld.y - inGeom.y) / max(inGeom.w, 1e-6), -1.0, 1.0);
            color *= 1.0 - 0.08 * height;  // luz de cima
        }
    }
    float aa = max(fwidth(d), pixel * 0.5);
    float alpha = clamp(0.5 - d / aa, 0.0, 1.0);
    if (alpha <= 0.0) discard;
    outColor = vec4(color, alpha * opacity);
}
