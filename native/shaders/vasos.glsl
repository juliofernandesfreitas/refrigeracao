// Separador de oleo (referencia OUB 4), acumulador de succao (referencia ACM) e tanque de liquido da tela em escala,
// sempre em corte. As imagens saem dos modelos em CadQuery/Blender (modelagem/vasos). O nivel do tanque e do
// acumulador e a parcela de vapor vem da cena. O ciclo da boia, o nivel de oleo e o caminho do fluido (campo-guia) sao
// ILUSTRATIVOS: sem unidade, vazao ou tempo real. Medidas em milimetros da peca: x para a direita, y para cima, zero na base.
#include "vasos_atlas.glsl"

layout(set = 0, binding = 9) uniform sampler2D vasoCor;     // cor ja multiplicada pelo alfa
layout(set = 0, binding = 10) uniform sampler2D vasoCampo;  // direcao x e y, distancia a parede, regiao

const int V_ESPACO = 1, V_TUBO = 2, V_CAMARA = 3, V_OLEO = 4;
const vec3 OLEO = vec3(1.0, 0.80, 0.05), QUENTE = vec3(1.0, 0.47, 0.10), FRIO = vec3(0.36, 0.85, 0.98), LIQ_BAIXA = vec3(0.09, 0.32, 0.94), LIQ_ALTA = vec3(0.90, 0.05, 0.05);
const vec2 PIVO_BOIA = vec2(42.0, 58.0);

struct Vaso {
    float antes, depois;   // parcela de vapor que chega e que sai
    float nivel;           // 0 a 1
    float t, ponto;        // relogio e milimetros por pixel
    vec2 ralo;             // onde a linha de oleo acaba e ate que altura sobe
};
Vaso vs;

vec4 vasoImagem(vec2 p, vec4 q, vec4 r, float px) {
    vec2 u = vetUv(p, q);
    return vetDentro(u) ? textureLod(vasoCor, r.xy + u * r.zw, max(0.0, log2(px * vs.ponto))) : vec4(0.0);
}
vec4 vasoGuia(vec2 p, vec4 q, vec4 r) { return textureLod(vasoCampo, r.xy + clamp(vetUv(p, q), 0.002, 0.998) * r.zw, 0.0); }
vec2 vasoDirecao(vec2 p, vec4 q, vec4 r) { return (vasoGuia(p, q, r).rg * 255.0 - 128.0) / 127.0; }

/** Ruido levado pelo campo-guia e esticado ao longo da linha de corrente; some onde quase nao ha movimento. */
vec3 vasoLevado(vec2 p, vec4 q, vec4 r, float passo, float fino, float ritmo, float fio) {
    vec3 s = vec3(0.0);
    for (int k = 0; k < 2; k++) {
        float f = vs.t * ritmo + float(k) * 0.5, volta = floor(f);
        f -= volta;
        vec2 x = p, o = vec2(volta * 17.3 + float(k) * 41.0, volta * 9.1);
        float d = passo * (f + 0.15) / 4.0;
        for (int i = 0; i < 4; i++) x -= vasoDirecao(x, q, r) * d;
        vec3 n = vec3(0.0);
        for (int i = 0; i < 9; i++) {
            n += vec3(onda(x * fino + o), onda(x * fino * 1.9 + o + 3.0), onda(x * fino * 0.4 + o + 9.0));
            vec2 v = vasoDirecao(x, q, r);
            x -= v / max(length(v), 0.25) * fio;
        }
        s += (1.0 - abs(2.0 * f - 1.0)) * clamp((n / 9.0 - 0.5) * vec3(1.9, 2.5, 1.5) + 0.5, 0.0, 1.0);
    }
    return mix(vec3(0.5, 0.35, 0.5), s, smoothstep(0.05, 0.42, length(vasoDirecao(p, q, r))));
}
vec3 vasoVapor(vec3 atras, vec3 cor, vec3 n, float d, float forca) {
    return vetVolume(atras, cor, d, 3.0, forca) * (0.62 + 0.76 * n.x) + cor * pow(n.y, 4.0) * 0.35;
}
vec3 vasoLiquido(vec3 atras, vec3 cor, vec3 n, float d) {
    return vetVolume(atras, cor, d, 3.0, 0.86) * (0.74 + 0.5 * n.x) + vec3(1.0) * pow(n.y, 5.0) * 0.16;
}

/** Linha de retorno de oleo, do separador ate o carter; passa por tras do compressor. `anda`: a agulha esta aberta. */
vec4 linhaDeOleo(vec2 p, float anda) {
    const float R = 6.4, X = 68.0, Y = -75.2;
    vec2 a = abs(p.x - X) < R && p.y < 9.0 ? vec2(p.x - X, max(Y - p.y, 0.0)) : vec2(1e3);
    float d = length(a), l = 9.0 - p.y;
    float d2 = length(vec2(p.x - clamp(p.x, vs.ralo.x, X), p.y - Y));
    if (d2 < d) { d = d2; l = 84.0 + X - p.x; }
    if (vs.ralo.y > Y) {
        d2 = length(vec2(p.x - vs.ralo.x, p.y - clamp(p.y, Y, vs.ralo.y)));
        if (d2 < d) { d = d2; l = 84.0 + X - vs.ralo.x + p.y - Y; }
    }
    if (d > R + vs.ponto) return vec4(0.0);
    float z = sqrt(max(0.0, 1.0 - d * d / (R * R))), n = onda(vec2((l - vs.t * 90.0 * anda) * 0.05, d * 0.3));
    vec3 c = mix(OLEO * (0.40 + 0.62 * z) * (0.72 + 0.5 * n), vec3(0.66, 0.33, 0.17) * (0.45 + 0.75 * z), smoothstep(R * 0.8 - vs.ponto, R * 0.8 + vs.ponto, d));
    return vec4(c, smoothstep(R + vs.ponto, R - vs.ponto, d));
}

vec4 separador(vec2 p, vec3 fundo) {
    // Ciclo da boia: enche com a agulha fechada, abre no alto, esvazia e fecha embaixo. Tempos ilustrativos.
    float f = fract(vs.t / 12.0 + 0.35), cheio = 0.70;
    float oleo = f < cheio ? mix(0.06, 0.97, f / cheio) : mix(0.97, 0.06, smoothstep(0.0, 1.0, (f - cheio) / (1.0 - cheio)));
    float aberta = smoothstep(cheio - 0.01, cheio + 0.03, f) * (1.0 - smoothstep(0.96, 1.0, f));
    vec4 q = vasoImagem(p, Q_SEP, U_SEP, PX_VASO);
    float r = li.raio + 1.0;
    bool tampa = p.x > -90.0 && p.x < -64.0 && (abs(p.y - 76.0) < r || abs(p.y - 202.0) < r);  // o tubo do circuito passa por baixo
    float alfa = tampa ? 1.0 : q.a;
    vec4 linha = linhaDeOleo(p, aberta);
    if (alfa <= 0.0) return linha;
    vec3 c = vetSobre(mix(fundo, linha.rgb, linha.a), q);
    alfa = max(alfa, linha.a);
    if (vetDentro(vetUv(p, Q_SEP))) {
        vec4 g = vasoGuia(p, Q_SEP, C_SEP);
        float d = (g.b * 255.0 - 128.0) / 127.0 * 3.0, onde = smoothstep(-0.15, 0.3, d);
        float nivel = 64.0 + 30.0 * oleo + 0.3 * sin(p.x * 0.13 + vs.t * 1.3);
        if (onde > 0.0) {
            int reg = int(g.a * 255.0 / 40.0 + 0.5);
            vec3 o = c;
            if (reg == V_ESPACO) {
                vec3 n = vasoLevado(p, Q_SEP, C_SEP, 26.0, 0.11, 0.40, 3.2);
                o = vasoVapor(c, QUENTE, n, d, 0.74);
                // O oleo vem no vapor; depois da malha quase nao sobra
                float resta = smoothstep(0.60, 0.80, n.z * 0.55 + n.y * 0.45) * mix(1.0, 0.10, smoothstep(17.0, -17.0, p.x) * step(150.0, p.y));
                if (abs(p.x) < 17.0 && p.y > 149.5) resta = mix(0.18, 0.95, smoothstep(-17.0, 17.0, p.x)) * (0.55 + 0.45 * onda(vec2(p.x * 0.35, p.y * 0.07 + vs.t * 0.9)));
                o = mix(o, OLEO * (0.55 + 0.6 * n.x), resta * 0.85);
                if (p.y > 149.5 && p.x > -30.0 && p.x < 48.0) o = mix(o, OLEO, (1.0 - smoothstep(151.5, 153.5, p.y)) * 0.9);  // sobre a divisoria, a caminho dos furos
            } else if (reg == V_CAMARA) {
                float w = onda(vec2(p.x * 0.05, p.y * 0.05 - vs.t * 0.15));
                o = p.y < nivel ? vasoLiquido(c, OLEO, vec3(w, 0.3, 0.3), d) : vetVolume(c, QUENTE, d, 3.0, 0.30) * (0.8 + 0.3 * w);
                o += vec3(1.0, 0.95, 0.6) * (1.0 - smoothstep(0.3, 1.3, abs(p.y - nivel))) * 0.5;
                float fio = smoothstep(2.1, 1.0, abs(abs(p.x) - 11.0 + 0.5 * sin(p.y * 0.09 + vs.t * 3.0))) * step(nivel, p.y);
                o = mix(o, OLEO * (0.8 + 0.3 * onda(vec2(p.x, p.y * 0.12 + vs.t * 4.0))), fio * 0.8);
            } else if (reg == V_OLEO) {
                float n = onda(vec2((p.x - p.y) * 0.22 - vs.t * 5.0 * aberta, (p.x + p.y) * 0.1));
                o = vetVolume(c, OLEO, d, 3.0, 0.9) * (0.92 + 0.5 * (n - 0.4) * step(0.02, aberta));
            }
            c = mix(c, o, onde);
        }
        c = vetSobre(c, vasoImagem(p, Q_MALHA, U_MALHA, PX_VASO) * 0.85);
        float a = 0.240741 * oleo, co = cos(a), se = sin(a);
        vec2 u = p - PIVO_BOIA;
        c = vetSobre(c, vasoImagem(p - vec2(0.0, 14.0 * a), Q_AGULHA, U_AGULHA, PX_VASO));
        vec4 boia = vasoImagem(vec2(co * u.x - se * u.y, se * u.x + co * u.y) + PIVO_BOIA, Q_BOIA, U_BOIA, PX_VASO);
        if (p.y < nivel) boia.rgb = mix(boia.rgb, OLEO * boia.a * 0.75, 0.38);
        c = vetSobre(c, boia);
    }
    return vec4(c, alfa);
}

vec4 acumulador(vec2 p, vec3 fundo) {
    vec4 q = vasoImagem(p, Q_ACU, U_ACU, PX_VASO);
    float lado = abs(abs(p.x) - 40.0);
    bool tampa = lado < li.raio + 1.0 && p.y > 284.0 && p.y < 334.0;  // o tubo do circuito passa por baixo do tubo da peca
    float alfa = tampa ? 1.0 : q.a;
    if (alfa <= 0.0) return vec4(0.0);
    vec3 c = vetSobre(fundo, q);
    vec4 g = vasoGuia(p, Q_ACU, C_ACU);
    float d = (g.b * 255.0 - 128.0) / 127.0 * 3.0, onde = smoothstep(-0.15, 0.3, d), molha = smoothstep(0.0, 0.25, 1.0 - vs.antes);
    if (onde > 0.0 && vetDentro(vetUv(p, Q_ACU))) {
        vec3 n = vasoLevado(p, Q_ACU, C_ACU, 24.0, 0.12, 0.42, 3.0), o;
        float nivel = 6.0 + 225.0 * vs.nivel + (0.5 + molha) * (1.1 * sin(p.x * 0.11 + vs.t * 1.7) + 0.7 * sin(p.x * 0.23 - vs.t * 2.3));
        if (int(g.a * 255.0 / 40.0 + 0.5) == V_TUBO) {
            o = vasoVapor(c, FRIO, n, d, 0.60);
            float sobe = smoothstep(16.0, 22.0, p.x) * (1.0 - smoothstep(150.0, 300.0, p.y) * 0.35);  // depois do furo de oleo
            o = mix(o, OLEO * (0.6 + 0.5 * n.x), smoothstep(0.62, 0.80, n.y * 0.6 + n.z * 0.4) * sobe * 0.75);
            if (vs.depois < 0.995) o = mix(o, vetMistura(c, n, d, 3.0, vs.depois, LIQ_BAIXA, FRIO), 0.85);
        } else if (p.y < nivel) {
            float w = onda(vec2(p.x * 0.045 + vs.t * 0.12, p.y * 0.045));
            vec3 cor = mix(OLEO, LIQ_BAIXA, smoothstep(0.10, 0.22, vs.nivel) * smoothstep(7.0, 26.0 + 6.0 * w, p.y));
            o = vasoLiquido(c, cor, vec3(w, 0.3, 0.3), d) + vec3(0.8, 0.95, 1.0) * (1.0 - smoothstep(0.4, 1.8, nivel - p.y)) * 0.4;
        } else {
            o = vasoVapor(c, FRIO, n, d, 0.66);
            float cai = max(step(248.0, p.y) * step(p.x, -28.0), smoothstep(-14.0, -34.0, p.x) * step(p.x, -20.0) * (0.55 + 0.45 * smoothstep(nivel + 40.0, nivel, p.y)));
            o = mix(o, LIQ_BAIXA * (0.65 + 0.6 * n.y) + vec3(0.1, 0.12, 0.12), smoothstep(0.50, 0.66, n.x * 0.5 + n.z * 0.5) * molha * cai * 0.9);
        }
        c = mix(c, o, onde);
    }
    vec4 luva = vetLuva(p.y, p.x < 0.0 ? p.x + 40.0 : p.x - 40.0, 312.0, 334.0, 11.2, c);
    return vec4(mix(c, luva.rgb, luva.a), alfa);
}

vec4 tanqueVertical(vec2 p, vec3 fundo) {
    vec4 q = vasoImagem(p, Q_TAN, U_TAN, PX_TAN);
    if (q.a <= 0.0) return vec4(0.0);
    vec3 c = vetSobre(fundo, q);
    vec4 g = vasoGuia(p, Q_TAN, C_TAN);
    float d = (g.b * 255.0 - 128.0) / 127.0 * 3.0, onde = smoothstep(-0.3, 0.5, d);
    if (onde > 0.0) {
        float nivel = 12.0 + 440.0 * vs.nivel + 0.9 * sin(p.x * 0.05 + vs.t * 1.4) + 0.6 * sin(p.x * 0.11 - vs.t * 2.0);
        vec3 o;
        if (int(g.a * 255.0 / 40.0 + 0.5) == V_TUBO) {  // pescador: sobe
            vec2 u = vec2(p.x * 0.09, (p.y - vs.t * 95.0) * 0.02);
            float n = onda(u) * 0.6 + onda(u * 2.3) * 0.4;
            vec3 cor = mix(LIQ_ALTA, QUENTE, smoothstep(0.0, 0.06, vs.depois) * smoothstep(0.42, 0.60, onda(u * vec2(1.0, 1.6) + 7.0)));
            o = vetVolume(c, cor, d, 3.0, 0.9) * (0.65 + 0.65 * n);
        } else if (p.x < -95.0 && abs(p.y - 100.0) < 18.5) {  // entrada lateral
            vec2 u = vec2((p.x - vs.t * 80.0) * 0.03, p.y * 0.1);
            o = vasoLiquido(c, mix(LIQ_ALTA, QUENTE, smoothstep(0.0, 0.06, vs.antes) * smoothstep(0.42, 0.60, onda(u + 7.0))), vec3(onda(u), onda(u * 2.0), 0.0), d);
        } else if (p.y < nivel) {
            float w = onda(vec2(p.x * 0.030 - vs.t * 0.22, p.y * 0.022 + vs.t * 0.10)) * 0.6 + onda(vec2(p.x * 0.07 - vs.t * 0.35, p.y * 0.05)) * 0.4;
            o = vasoLiquido(c, LIQ_ALTA, vec3(w, w * 0.7, 0.0), d) + vec3(1.0, 0.6, 0.5) * (1.0 - smoothstep(0.6, 2.6, nivel - p.y)) * 0.5;
        } else {
            o = vetVolume(c, QUENTE, d, 3.0, 0.24) * (0.85 + 0.3 * onda(vec2(p.x * 0.02 - vs.t * 0.1, p.y * 0.03)));
            // Nivel abaixo da entrada: o liquido que chega cai junto da parede
            float fio = smoothstep(9.0, 4.0, abs(p.x + 88.0 + 2.0 * sin(p.y * 0.05 + vs.t * 4.0))) * step(p.y, 98.0);
            o = mix(o, LIQ_ALTA * (0.75 + 0.5 * onda(vec2(p.x * 0.2, p.y * 0.04 + vs.t * 3.0))), fio * 0.85);
        }
        c = mix(c, o, onde);
    }
    return vec4(c, q.a);
}

vec4 vaso(int qual, vec2 p, vec3 fundo) {
    if (textureSize(vasoCor, 0).x < 2) return vec4(0.0);
    return qual == 0 ? separador(p, fundo) : qual == 1 ? acumulador(p, fundo) : tanqueVertical(p, fundo);
}
