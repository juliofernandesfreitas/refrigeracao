#version 460

// Formas por distancia assinada (nitidas em qualquer zoom) e texto por atlas SDF.
layout(location = 0) in vec2 inWorld;
layout(location = 1) in vec2 inUv;
layout(location = 2) flat in vec4 inGeom;
layout(location = 3) flat in vec4 inMeta;
layout(location = 4) flat in vec4 inColor;
layout(location = 5) flat in vec4 inColor2;
layout(location = 6) flat in vec4 inExtra;
layout(location = 7) flat in vec4 inShape;
layout(location = 8) flat in vec4 inStyle;

layout(push_constant) uniform Push {
    vec4 preRot;
    vec4 view;
    vec4 camera;
    vec4 halo;
    vec4 hunt;
} pc;

layout(set = 0, binding = 0) uniform sampler2D atlas;
layout(set = 0, binding = 2) uniform sampler2D imagens;  // cor ja multiplicada pelo alfa
layout(set = 0, binding = 3) uniform sampler2D partes;   // 1 + indice da peca em cada pixel (texelFetch)

layout(location = 0) out vec4 outColor;

const float TAU = 6.28318530718;
// Acabamentos (MATERIAL em pintorCena.ts): so aparencia.
const int PADRAO = 0, HACHURA = 2, HACHURA_INVERSA = 3, HACHURA_CRUZADA = 4, METAL = 5;

/** Distancia ao quadrilatero simples (tambem concavo); vertice repetido faz um triangulo. */
float distQuad(vec2 p, vec2 v[4]) {
    float d = dot(p - v[0], p - v[0]);
    float sinal = 1.0;
    for (int i = 0, j = 3; i < 4; j = i, i++) {
        vec2 e = v[j] - v[i];
        vec2 w = p - v[i];
        vec2 b = w - e * clamp(dot(w, e) / max(dot(e, e), 1e-12), 0.0, 1.0);
        d = min(d, dot(b, b));
        bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x);
        if (all(c) || all(not(c))) sinal = -sinal;
    }
    return sinal * sqrt(d);
}

/** Distancia ao arco (centro na origem, raio r), do angulo inicio por `varredura`, de pontas redondas. */
float distArco(vec2 q, float r, float inicio, float varredura) {
    float a = mod(atan(q.y, q.x) - inicio, TAU);
    if (a <= varredura) return abs(length(q) - r);
    float fim = inicio + varredura;
    return min(length(q - r * vec2(cos(inicio), sin(inicio))), length(q - r * vec2(cos(fim), sin(fim))));
}

/** Cobertura das linhas de hachura em `u`, com borda suave. */
float linhas(float u, float passo, float pixel) {
    float d = abs(fract(u / passo) - 0.5) * passo;  // distancia ao eixo da linha
    return clamp(0.5 - (d - passo * 0.12) / pixel, 0.0, 1.0);
}

vec3 hachurar(vec3 base, int material, vec2 local, float pixel) {
    float passo = max(inStyle.y, 4.0 * pixel);
    float u = (local.x + local.y) * 0.70710678;
    float v = (local.x - local.y) * 0.70710678;
    float tinta = material == HACHURA_INVERSA ? linhas(v, passo, pixel) : linhas(u, passo, pixel);
    if (material == HACHURA_CRUZADA) tinta = max(tinta, linhas(v, passo, pixel));
    return mix(base, inColor2.rgb, tinta * inColor2.a);
}

/** O pixel do recorte e da peca? Fora do recorte nao e. */
bool daPeca(vec2 texel, int peca, vec4 recorte) {
    if (any(lessThan(texel, recorte.xy)) || any(greaterThanEqual(texel, recorte.zw))) return false;
    return int(texelFetch(partes, ivec2(texel), 0).r * 255.0 + 0.5) == peca;
}

/** Sobre a divisa da peca, a ate inMeta.y para cada lado: a mesma largura em qualquer zoom (marca TELA). */
bool naDivisa(int peca) {
    vec2 tamanho = vec2(textureSize(partes, 0));
    vec4 recorte = floor(inColor2 * tamanho.xyxy + 0.5);
    vec2 texel = inUv * tamanho;
    vec2 passo = fwidth(inUv) * tamanho * max(inMeta.y * pc.view.z, 1.0);
    bool dentro = daPeca(texel, peca, recorte);
    for (int i = 0; i < 8; i++) {
        float a = float(i) * TAU / 8.0;
        if (daPeca(texel + vec2(cos(a), sin(a)) * passo, peca, recorte) != dentro) return true;
    }
    return false;
}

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

    if (kind == 5) {
        if ((marks & 1024) != 0) {  // contorno da peca escolhida (selecao.hpp)
            if (!naDivisa(int(inStyle.z))) discard;
            outColor = inColor;
            return;
        }
        vec4 pixelDaImagem = texture(imagens, inUv);
        float alpha = pixelDaImagem.a * inColor.a;
        if (alpha <= 0.0) discard;
        // Amostrada ja multiplicada (sem franja nas bordas) e devolvida reta, como a mistura espera.
        outColor = vec4(pixelDaImagem.rgb / pixelDaImagem.a * inColor.rgb, alpha);
        return;
    }

    vec3 color = inColor.rgb;
    float opacity = inColor.a;
    int material = int(inStyle.x);
    vec2 local = inWorld - inGeom.xy;  // presa a peca: a hachura anda junto com ela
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
        if (material == PADRAO || material == METAL) color = color * (0.68 + 0.37 * round_) + vec3(0.20) * gloss;
        if ((marks & 1) != 0) {  // pulsos no sentido do fluxo, na velocidade de cada fase
            float phase = (mix(inExtra.x, inExtra.y, along) - pc.view.w) / pc.camera.z + across * 0.3;
            float wave = fract(phase);
            float edge = clamp(1.5 * fwidth(phase), 1e-4, 0.3);
            float pulse = smoothstep(0.50, 1.0 - edge, wave) * (1.0 - smoothstep(1.0 - edge, 1.0, wave));
            color += vec3(0.28) * pulse;
        }
    } else {
        if (kind == 1) {
            float radius = inMeta.y;
            if (inShape.x != 0.0) local = mat2(cos(inShape.x), -sin(inShape.x), sin(inShape.x), cos(inShape.x)) * local;
            vec2 q = abs(local) - (inGeom.zw - radius);
            d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
        } else if (kind == 3) {
            d = distArco(local, inGeom.z, inShape.x, inShape.y) - inMeta.y;
        } else {
            vec2 v[4] = vec2[](inGeom.xy, inGeom.zw, inShape.xy, inShape.zw);
            d = distQuad(inWorld, v);
        }
        if (inMeta.z > 0.0) {
            d = abs(d + inMeta.z * 0.5) - inMeta.z * 0.5;  // contorno por dentro
        } else if (kind == 1) {
            if (material == PADRAO) {
                float height = clamp(local.y / max(inGeom.w, 1e-6), -1.0, 1.0);
                color *= 1.0 - 0.08 * height;  // luz de cima
            } else if (material == METAL) {  // brilho no meio da largura menor
                float across = inGeom.z < inGeom.w ? local.x / max(inGeom.z, 1e-6) : local.y / max(inGeom.w, 1e-6);
                color = color * (0.68 + 0.5 * sqrt(max(0.0, 1.0 - across * across)));
            }
        }
    }
    if (material >= HACHURA && material <= HACHURA_CRUZADA && inMeta.z <= 0.0) color = hachurar(color, material, local, pixel);
    float aa = max(fwidth(d), pixel * 0.5);
    float alpha = clamp(0.5 - d / aa, 0.0, 1.0);
    if (alpha <= 0.0) discard;
    outColor = vec4(color, alpha * opacity);
}
