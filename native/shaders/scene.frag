#version 460
#extension GL_GOOGLE_include_directive : require

// Formas por distancia assinada (nitidas em qualquer zoom) e texto por atlas SDF.
// Compilado uma vez por FAMILIA de forma (cmake/CompileShaders.cmake): com tudo num programa so, o driver Adreno 830
// recusa a montagem (VK_ERROR_UNKNOWN). Peca nova = familia nova, aqui e em programOf (scene_renderer.cpp).
#define BASICA 0      // tubos simples, caixas, letras, imagens, contorno e setas de calor
#define COMPRESSOR 1
#define REFRIGERANTE 2
#define LINHA 3       // filtro secador e visor
#define VALVULA 4     // valvula de expansao e bulbo
#define VASO 5        // separador, acumulador e tanque de liquido
#define SOLENOIDE 6
#define PRESSOSTATO 7   // KP5 e ACB
layout(location = 0) in vec2 inWorld;
layout(location = 1) in vec2 inUv;
layout(location = 2) flat in vec4 inGeom;
layout(location = 3) flat in vec4 inMeta;
layout(location = 4) flat in vec4 inColor;
layout(location = 5) flat in vec4 inColor2;
layout(location = 6) flat in vec4 inExtra;
layout(location = 7) flat in vec4 inShape;
layout(location = 8) flat in vec4 inStyle;
// So nas formas ESCOAMENTO: os oito canais em cada ponta do pedaco e (inicio, fim em mm, esquadria das pontas)
layout(location = 9) flat in vec4 inInicioA;
layout(location = 10) flat in vec4 inInicioB;
layout(location = 11) flat in vec4 inFimA;
layout(location = 12) flat in vec4 inFimB;
layout(location = 13) flat in vec4 inTrecho;

layout(push_constant) uniform Push {
    vec4 preRot;
    vec4 view;
    vec4 camera;
    vec4 halo;
    vec4 hunt;
    vec4 extra;  // grossura dos tubos, setas de calor (0 a 1), ponto acompanhado
    vec4 press;  // regulador de pressao (pressostatos.glsl); w = quanto o ventilador da evaporadora esta a frente do relogio
} pc;

layout(set = 0, binding = 0) uniform sampler2D atlas;
layout(set = 0, binding = 2) uniform sampler2D imagens;  // cor ja multiplicada pelo alfa
layout(set = 0, binding = 3) uniform sampler2D partes;   // 1 + indice da peca (texelFetch), ou os recortes do compressor

layout(location = 0) out vec4 outColor;

const float PI = 3.14159265359;
const float TAU = 6.28318530718;
// Acabamentos (MATERIAL em pintorCena.ts): so aparencia.
const int PADRAO = 0, HACHURA = 2, HACHURA_INVERSA = 3, HACHURA_CRUZADA = 4, METAL = 5, DEGRADE = 6;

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

float acaso(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y);
}
float nuvem(vec2 p) { return ruido(p) * 0.55 + ruido(p * 2.1 + 7.0) * 0.3 + ruido(p * 4.3 + 3.0) * 0.15; }

/** Bolhas no liquido, gotas no vapor e tracos no sentido do fluxo, presos ao tempo de transito do fluido: ficam mais
 *  juntos onde ele anda devagar. Ilustrativos. vapor = (parcela, continuo?); color2 = cor das gotas. */
vec3 fluido(vec3 color, float along, float lado, float raio, float comprimento, vec2 vaporEm) {
    float tau = mix(inExtra.x, inExtra.y, along) - pc.view.w;
    float anda = comprimento / max(abs(inExtra.y - inExtra.x), 1e-5);  // unidades do mundo por segundo
    float passo = clamp(raio * 4.2 / anda, 0.008, 0.4);  // segundos entre um e outro
    vec3 saida = color;
    for (int faixa = 0; faixa < 2; faixa++) {
        float u = tau / passo + float(faixa) * 0.5, celula = floor(u);
        vec2 semente = vec2(mod(celula, 509.0), float(faixa) * 17.0);
        float sorte = acaso(semente), tamanho = acaso(semente + 5.3);
        if (acaso(semente + 11.7) > 0.72) continue;  // falhas: sem cara de esteira
        vec2 q = vec2((u - celula - 0.5) * passo * anda, lado * raio - (acaso(semente + 2.1) * 1.1 - 0.55) * raio);
        bool vapor = sorte * 0.92 + 0.04 < vaporEm.x, continuo = vaporEm.y > 0.5;
        float r, alfa;
        vec3 tinta = vec3(1.0);
        if (vapor != continuo) {
            r = raio * (0.22 + 0.24 * tamanho);
            alfa = 0.86;
            if (continuo && (int(inMeta.w) & 2) == 0) tinta = inColor2.rgb;
        } else {
            r = raio * 0.16;
            alfa = 0.72;
            q.x = max(abs(q.x) - raio * (continuo ? 1.0 : 0.55), 0.0);
        }
        float pixel = 1.0 / pc.view.z;
        saida = mix(saida, tinta, alfa * clamp(0.5 - (length(q) - r) / pixel, 0.0, 1.0));
    }
    return saida;
}

#include "escoamento.glsl"
#include "linha_liquido.glsl"

#if FAMILIA == REFRIGERANTE
/** O ponto do tubo em `u` (0 a 1 ao longo do pedaco) e `s` (lado). */
vec4 trecho(float u, float s, float raio, float baixo, int marcas) {
    float mm = mix(inTrecho.x, inTrecho.y, u);
    return escoamento(mix(inExtra.x, inExtra.y, u), s, raio * 1000.0, baixo, mm, mm - inStyle.w * 1000.0,
                      (marcas & 262144) != 0, mix(inInicioA, inFimA, u), mix(inInicioB, inFimB, u));
}

#endif

/** Hunting: a frente de evaporacao vai e volta. */
vec3 hunting() {
    float front = pc.hunt.x + pc.hunt.y * sin(TAU * pc.view.w / pc.hunt.z);
    return mix(inColor.rgb, inColor2.rgb, smoothstep(front - 0.015, front + 0.015, inExtra.z));
}

/** Cristais de gelo sobre o tubo: poucos no meio, muitos na borda. Devolve a opacidade. */
float geada(vec2 p, float raio, float lado) {
    float grao = nuvem(p / raio * 3.2), fino = acaso(floor(p / raio * 9.0));
    float borda = smoothstep(0.15, 0.95, abs(lado));
    return clamp(0.24 + 0.32 * grao + 0.6 * borda * smoothstep(0.35, 0.8, grao) + (fino > 0.93 - 0.12 * borda ? 0.45 : 0.0), 0.0, 0.92);
}

vec4 reta(vec4 cor) { return cor.a > 0.0 ? vec4(cor.rgb / cor.a, cor.a) : vec4(0.0); }
#include "valvula.glsl"
#include "vasos.glsl"
#include "solenoide.glsl"
#include "pressostatos.glsl"
vec4 doAtlas(vec4 recorte, vec2 uv) { return texture(imagens, mix(recorte.xy, recorte.zw, uv)); }

#if FAMILIA == COMPRESSOR
/** Pecas do compressor hermetico animado: o mesmo desenho de escala/mtz80/sombreadores.ts, em milimetros. As imagens
 *  vem com a luz pronta; o giro, o gas na camara, o oleo e as particulas mudam a cada quadro. Gas e oleo ilustrativos. */
vec4 compressor(int kind) {
    vec2 m = inWorld;
    float tempo = pc.hunt.w;
    vec2 q = vec2((m.x + 190.0) / 760.0, (427.0 - m.y) / 440.0);  // recorte 1 na metade esquerda, 2 na direita
    int recorte = int(inMeta.w);
    float dentro = 1.0;
    if (recorte != 0) {
        vec3 a = texture(partes, q).rgb;
        dentro = recorte == 1 ? a.r : recorte == 2 ? min(1.0, a.r + a.g) : a.b;
    }
    vec3 parte2 = kind == 9 || kind == 10 || kind == 14 ? texture(partes, q + vec2(0.5, 0.0)).rgb : vec3(0.0);  // oleo, tubos, nevoa
    vec3 gas = inColor.rgb;

    if (kind == 6) {  // imagem, com mistura entre duas posicoes
        vec2 uv = vec2(inUv.x, 1.0 - inUv.y);
        vec4 c = reta(mix(doAtlas(inColor2, uv), doAtlas(inShape, uv), inExtra.x));
        return vec4(c.rgb, c.a * dentro);
    }
    if (kind == 7) {  // corpo de revolucao: a luz fica parada e as marcas giram
        float ang = inExtra.x, borrado = inExtra.y, h = m.y;
        vec4 c = reta(doAtlas(inColor2, vec2((m.x + 47.0) / 94.0, (304.0 - h) / 288.0)));
        if (h > 197.0 && h < 288.0) {
            float f = asin(clamp(m.x / 35.0, -1.0, 1.0)) - ang + (h - 242.0) * 0.0062;
            float w = fwidth(f * 20.0) * 0.7 + 0.12;
            float barra = mix(smoothstep(0.55 - w, 0.55 + w, sin(f * 20.0)), 0.30, borrado);
            vec4 b = reta(doAtlas(inShape, vec2((m.x + 36.0) / 72.0, (299.0 - h) / 113.0)));
            c.rgb = mix(c.rgb * 0.82, b.rgb * 0.92, barra);
            c.rgb *= 1.0 - 0.55 * smoothstep(0.985, 1.0, sin(f * 2.0)) * (1.0 - borrado);
        }
        if (h > 288.0 || (h > 188.0 && h < 197.0)) {
            float f = asin(clamp(m.x / 33.0, -1.0, 1.0)) - ang;
            c.rgb *= 1.0 - 0.42 * mix(smoothstep(0.80, 0.9, sin(f * 10.0)), 0.2, borrado);
        }
        if ((h > 36.0 && h < 79.0) || (h > 143.0 && h < 193.0)) {  // ranhura do oleo no eixo
            float x = m.x / (h < 81.0 ? 12.6 : 12.5);
            if (abs(x) < 1.0) {
                float f = asin(x) - ang + (h - 36.0) / 19.5 * TAU;
                float g = abs(fract(f / TAU + 0.5) - 0.5) * TAU;
                c.rgb = mix(c.rgb, c.rgb * 0.35, (1.0 - smoothstep(0.20, 0.30, g)) * 0.8);
                c.rgb = mix(c.rgb, vec3(0.95, 0.70, 0.05) * (0.45 + 0.9 * c.g), (1.0 - smoothstep(0.15, 0.20, g)) * inExtra.z);
            }
        }
        return vec4(c.rgb, c.a * dentro);
    }
    if (kind == 8) {  // gas na camara: espessura real atravessada pela linha de visada
        float y = m.y - inExtra.w, w2 = 24.4 * 24.4 - y * y;
        if (w2 < 0.0) return vec4(0.0);
        const float D = 0.70710678;
        float w = sqrt(w2), x = m.x * inExtra.x;
        float a0 = (inExtra.y - D * x) / D, a1 = (inExtra.z - D * x) / D, b0 = (D * x - w) / D, b1 = (D * x + w) / D;
        float n = nuvem(m * 0.16 + vec2(tempo * 0.7, -tempo * 0.5));
        float al = 1.0 - exp(-max(0.0, min(a1, b1) - max(a0, b0)) * inStyle.x * (0.65 + 0.7 * n));
        return vec4(gas * (0.72 + 0.5 * n) + smoothstep(3.0, 0.0, 24.4 - abs(y)) * 0.05, al * 0.9 * dentro);
    }
    if (kind == 9) {  // oleo do carter, com a superficie viva
        float nivel = 63.0 + inExtra.x * (sin(m.x * 0.09 + tempo * 2.1) * 0.5 + sin(m.x * 0.21 - tempo * 3.3) * 0.3
                                          + sin(m.x * 0.047 + tempo * 1.3) * 0.6);
        float d = nivel - m.y, n = nuvem(vec2(m.x * 0.05 + tempo * 0.05, m.y * 0.12 - tempo * 0.08));
        vec3 c = mix(vec3(0.96, 0.72, 0.10), vec3(0.50, 0.29, 0.01), clamp(d / 42.0, 0.0, 1.0)) * (0.82 + 0.34 * n);
        float topo = exp(-d * d * 1.4), al = max(mix(0.70, 0.90, clamp(d / 38.0, 0.0, 1.0)), topo * 0.95);
        return vec4(mix(c, vec3(1.0, 0.93, 0.55), topo * 0.85), al * parte2.r * smoothstep(-0.25, 0.25, d));
    }
    if (kind == 10) {  // vapor de succao que ocupa a carcaca
        float n = nuvem(m * 0.022 + vec2(tempo * 0.10, -tempo * 0.06)), n2 = nuvem(m * 0.05 - vec2(tempo * 0.13, -tempo * 0.05));
        float entrada = length((m - vec2(-141.0, 262.0)) * vec2(0.022, 0.03));
        float al = parte2.b * (0.10 + 0.40 * n * n2 + 0.38 * exp(-entrada * entrada));
        return vec4(gas * 0.88, al * smoothstep(60.0, 80.0, m.y));
    }
    if (kind == 11) {  // interior de silenciosos e plenos
        vec2 medida = inGeom.zw - inGeom.xy, c = abs((inUv - 0.5) * medida) - medida * 0.5 + inExtra.y;
        float s = length(max(c, 0.0)) + min(max(c.x, c.y), 0.0) - inExtra.y;
        float n = nuvem(m * 0.07 + vec2(0.0, -tempo * 0.8));
        return vec4(gas * (0.8 + 0.4 * n), inExtra.x * (0.7 + 0.6 * n) * smoothstep(0.4, -0.8, s));
    }
    if (kind == 12) {  // faceta: a cor da faixa ja iluminada, consultada pela normal da face
        float t = clamp((m.x - inGeom.x) / max(inGeom.z - inGeom.x, 1e-4), 0.0, 1.0);
        float h = inExtra.x < 0.0 ? m.y : inExtra.x;
        vec4 c = reta(doAtlas(inColor2, vec2((mix(inShape.x, inShape.y, t) + 47.0) / 94.0, (304.0 - h) / 288.0)));
        float ponto = max(fwidth(m.x), 1e-4), borda = 1.0;
        int lados = int(inMeta.y);
        if ((lados & 1) != 0) borda = min(borda, 0.5 + (m.x - inGeom.x) / ponto);
        if ((lados & 2) != 0) borda = min(borda, 0.5 + (inGeom.z - m.x) / ponto);
        return vec4(c.rgb * mix(inShape.z, inShape.w, t), dentro * clamp(borda, 0.0, 1.0));
    }
    if (kind == 13) return mix(inColor, inColor2, inUv.y);  // placa das valvulas
    if (kind == 14) {  // tubo com janela: a ondulacao corre no sentido do fluxo
        float e = abs(inUv.x), s = inUv.y, usa = inStyle.y;
        float al = mix(inExtra.z, inExtra.w, clamp((s - inExtra.x) / max(inExtra.y - inExtra.x, 1e-4), 0.0, 1.0));
        vec3 c = gas * (0.62 + 0.42 * sqrt(max(0.0, 1.0 - e * e)) + 0.16 * (0.5 + 0.5 * sin(s * 0.16 - inStyle.x * 0.16)));
        c = mix(c, vec3(0.16, 0.07, 0.02), smoothstep(0.72, 0.98, e) * 0.75);
        if (usa < 0.5) c = mix(c, gas, smoothstep(140.0, 164.0, abs(m.x)));
        al *= smoothstep(1.0, 0.92, e) * smoothstep(60.0, 66.0, m.y + 100.0 * (1.0 - usa));
        return vec4(c, al * mix(1.0, parte2.g, usa));
    }
    // particula ou gota
    float r = length(inUv);
    vec2 brilho = inUv - vec2(0.0, 0.25);
    vec3 c = mix(inColor.rgb * 0.55, inColor.rgb, 1.0 - smoothstep(0.25, 0.75, r));
    return vec4(mix(c, vec3(1.0), exp(-dot(brilho, brilho) * 7.0) * 0.75), (1.0 - smoothstep(0.55, 1.0, r)) * inColor.a);
}

#endif

void main() {
    int kind = int(inMeta.x);
    int marks = int(inMeta.w);
    float pixel = 1.0 / pc.view.z;

    if ((marks & 4194304) != 0 && textureSize(vetCor, 0).x > 1) discard;  // desenho simples, para o APK antigo ou sem as imagens

    if ((marks & (8388608 | 16777216 | 33554432)) != 0 && kind != 5 && textureSize(vasoCor, 0).x > 1) discard;
    if ((marks & 67108864) != 0 && kind != 5 && textureSize(pressoCor, 0).x > 1) discard;

#if FAMILIA == COMPRESSOR
    outColor = compressor(kind);
    if (outColor.a <= 0.0) discard;
#elif FAMILIA == LINHA
    // filtro secador e visor (linha_liquido.glsl); a cor e o recorte levam o estado
    float escala = inGeom.z * 1000.0 / 160.0;  // a forma cobre 320 mm da peca
    li = Linha(inColor.r, inColor.g, inColor.b, inColor2.x, inColor2.y, inShape.z, inColor2.z > 0.5, inColor2.w > 0.5,
               clamp((pc.camera.xy - inGeom.xy) * vec2(2.5, -2.5), -0.7, 0.7), 0.0, 1.0, 0.0, 0.0,
               (inExtra.x > 0.0 ? inExtra.x : 16.2) * pc.extra.x / escala);
    vec2 q = (inWorld - inGeom.xy) * vec2(1000.0, -1000.0) / escala + vec2(128.0, 0.0);
    outColor = linhaLiquido(q, escala, inShape.y > 0.5, pc.halo.rgb);
    if (outColor.a <= 0.0) discard;
#elif FAMILIA == VALVULA
    // valvula de expansao ou bulbo (valvula.glsl)
    bool noBulbo = inColor2.w > 0.5;
    float escala = inShape.y;
    vec2 q = (inWorld - inGeom.xy) * vec2(noBulbo ? 1000.0 : -1000.0, -1000.0) / escala + inShape.zw;  // a saida da valvula vai para a esquerda
    // Regulando, a valvula nunca para de todo: um ajuste pequeno e lento, ilustrativo e bem menor que a oscilacao de defeito
    float ajuste = inColor2.z > 0.5 && abs(inColor2.y) < 0.001 ? 0.045 * sin(mod(pc.view.w, 3600.0) * TAU / 7.2) : 0.0;
    float h = clamp(inColor2.x + ajuste + inColor2.y * cos(TAU * pc.view.w / pc.hunt.z), 0.05, 1.0);
    li.luz = clamp((pc.camera.xy - inGeom.xy) * vec2(2.5, -2.5), -0.7, 0.7);
    li.raio = inExtra.x * pc.extra.x / escala;
    vt = Vet(inColor.r, inColor.g, h, inColor.b + (h - inColor2.x) * 0.45, mod(pc.view.w * (0.35 + 1.1 * sqrt(inColor2.x)), 3600.0),
             1000.0 / (pc.view.z * escala), inColor2.z > 0.5);
    outColor = noBulbo ? bulbo(q) : valvula(q, pc.halo.rgb);
    if (outColor.a <= 0.0) discard;
#elif FAMILIA == VASO
    // separador, acumulador ou tanque de liquido (vasos.glsl)
    float escala = inShape.y;
    vec2 q = (inWorld - inGeom.xy) * vec2(1000.0, -1000.0) / escala + inShape.zw;
    li.luz = clamp((pc.camera.xy - inGeom.xy) * vec2(2.5, -2.5), -0.7, 0.7);
    li.raio = inExtra.x * pc.extra.x / escala;
    vt.ponto = 1000.0 / (pc.view.z * escala);
    vs = Vaso(inColor.r, inColor.g, inColor.b, mod(pc.view.w, 3600.0), vt.ponto, inColor2.yz);
    outColor = vaso(int(inColor2.x + 0.5), q, pc.halo.rgb);
    if (outColor.a <= 0.0) discard;
#elif FAMILIA == SOLENOIDE
    // valvula solenoide (solenoide.glsl): em pe, com a bobina para a esquerda
    float escala = inShape.y;
    vec2 q = (inGeom.yx - inWorld.yx) * 1000.0 / escala + inShape.zw;
    li.luz = clamp((pc.camera.xy - inGeom.xy) * vec2(2.5, -2.5), -0.7, 0.7);
    li.raio = inExtra.x * pc.extra.x / escala;
    vt.ponto = 1000.0 / (pc.view.z * escala);
    vs = Vaso(inColor.r, inColor.g, 0.0, mod(pc.view.w, 3600.0), vt.ponto, vec2(0.0));
    outColor = solenoide(q, pc.halo.rgb, inColor2.x, inColor2.y);
    if (outColor.a <= 0.0) discard;
#elif FAMILIA == PRESSOSTATO
    // pressostato KP5 ou ACB (pressostatos.glsl)
    float escala = inShape.y;
    prPonto = 1000.0 / (pc.view.z * escala);
    outColor = pressostato((inWorld - inGeom.xy) * vec2(1000.0, -1000.0) / escala + inShape.zw, pc.halo.rgb, inColor2.x > 0.5);
    if (outColor.a <= 0.0) discard;
#elif FAMILIA == REFRIGERANTE
    // refrigerante de perto (escoamento.glsl)
    vec2 rel = inWorld - inGeom.xy;
    vec4 cor;
    if (kind == 1) {
        cor = tanque(rel * 1000.0, inGeom.zw * 1000.0, inMeta.y * 1000.0, inShape.y * 1000.0);
    } else if (kind == 0) {
        vec2 ab = inGeom.zw - inGeom.xy;
        float comprimento = max(length(ab), 1e-6);
        vec2 dir = ab / comprimento;
        float x = dot(rel, dir), lado = dir.x * rel.y - dir.y * rel.x;
        if (abs(lado) > inMeta.y + pixel) discard;
        // Cada ponta e cortada na esquadria: os pedacos emendam sem gomo nem degrau no canto.
        float x0 = inTrecho.z * lado, x1 = comprimento + inTrecho.w * lado, folga = 0.6 * pixel;
        if (x < x0 - folga || x > x1 + folga) discard;
        cor = trecho(clamp((x - x0) / max(x1 - x0, 1e-6), 0.0, 1.0), lado / inMeta.y, inMeta.y, dir.x, marks);
    } else {
        float raio = length(rel), vai = inExtra.y < inExtra.x ? -1.0 : 1.0;
        if (abs(raio - inGeom.z) > inMeta.y + pixel) discard;
        float a = mod(atan(rel.y, rel.x) - inShape.x - inShape.y * 0.5 + PI, TAU) - PI;
        float u = a / inShape.y + 0.5, folga = 0.6 * pixel / (inShape.y * raio);
        if (u < -folga || u > 1.0 + folga) discard;
        cor = trecho(clamp(u, 0.0, 1.0), (inGeom.z - raio) / inMeta.y * vai, inMeta.y, -rel.y / raio * vai, marks);
    }
    if (cor.a <= 0.0) discard;
    outColor = cor;
#else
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

    if ((marks & 65536) != 0) {  // calor: seta que sai do tubo ou entra nele; inShape.y = sentido
        vec2 ab = inGeom.zw - inGeom.xy, dir = normalize(ab), rel = inWorld - inGeom.xy;
        float fim = length(ab);
        vec2 q = vec2(dot(rel, dir), abs(dir.x * rel.y - dir.y * rel.x));
        float ponta = inShape.y > 0.0 ? fim : 0.0;
        float d = length(q - vec2(clamp(q.x, 0.0, fim), 0.0));
        vec2 cabeca = vec2(-inShape.y, 1.0) * 0.0034, v = q - vec2(ponta, 0.0);
        d = min(d, length(v - cabeca * clamp(dot(v, cabeca) / dot(cabeca, cabeca), 0.0, 1.0)));
        float alfa = clamp(0.5 - (d - max(0.00085, 0.75 * pixel)) / pixel, 0.0, 1.0) * inColor.a;
        if (alfa <= 0.0) discard;
        outColor = vec4(inColor.rgb, alfa);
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

        if ((marks & 2) != 0) color = hunting();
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
        if ((marks & 4096) != 0) color = fluido(color, along, across * side, radius, sqrt(len2), inShape.xy);
        if ((marks & 16384) != 0) opacity *= geada(inWorld, radius, across);
    } else {
        if (kind == 1) {
            float radius = inMeta.y;
            if (inShape.x != 0.0) local = mat2(cos(inShape.x), -sin(inShape.x), sin(inShape.x), cos(inShape.x)) * local;
            vec2 q = abs(local) - (inGeom.zw - radius);
            d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
        } else if (kind == 3) {
            d = distArco(local, inGeom.z, inShape.x, inShape.y) - inMeta.y;
            if ((marks & 2) != 0) color = hunting();
            if ((marks & 4096) != 0) {  // curva do tubo; tau1 < tau0 = o fluido vai contra o angulo
                float a = mod(atan(local.y, local.x) - inShape.x - inShape.y * 0.5 + PI, TAU) - PI;
                float lado = (length(local) - inGeom.z) / inMeta.y * (inExtra.y < inExtra.x ? 1.0 : -1.0);
                color = fluido(color, a / inShape.y + 0.5, lado, inMeta.y, inShape.y * inGeom.z, inShape.zw);
            }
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
    if (material == DEGRADE) color = mix(inColor.rgb, inColor2.rgb, clamp(local.y / max(inGeom.w, 1e-6) * 0.5 + 0.5, 0.0, 1.0));
    if (material >= HACHURA && material <= HACHURA_CRUZADA && inMeta.z <= 0.0) color = hachurar(color, material, local, pixel);
    float aa = max(fwidth(d), pixel * 0.5);
    float alpha = clamp(0.5 - d / aa, 0.0, 1.0);
    if (alpha <= 0.0) discard;
    outColor = vec4(color, alpha * opacity);
#endif
}
