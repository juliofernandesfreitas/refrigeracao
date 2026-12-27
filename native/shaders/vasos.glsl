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
/** Gotas levadas pelo campo-guia (em duas fases que se revezam, como vasoLevado): quanto cobre e o brilho. */
vec2 vasoGotas(vec2 p, vec4 q, vec4 r, float passo, float ritmo, float celula, float densidade, float maior) {
    vec2 s = vec2(0.0);
    for (int k = 0; k < 2; k++) {
        float f = vs.t * ritmo + float(k) * 0.5, volta = floor(f);
        f -= volta;
        vec2 x = p;
        for (int i = 0; i < 4; i++) x -= vasoDirecao(x, q, r) * passo * f / 4.0;
        vec3 g = gota(x + vec2(mod(volta, 211.0) * 17.3 + float(k) * 41.0, 0.0), celula, densidade, maior * 0.35, maior);
        vec2 z = g.yz + vec2(0.3, -0.35);
        s += smoothstep(0.0, 0.22, 0.5 - abs(f - 0.5)) * smoothstep(vs.ponto * 0.7, -vs.ponto * 0.7, g.x) * vec2(1.0, exp(-dot(z, z) * 6.0));
    }
    return min(s, 1.0);
}
/** Gotas que se soltam em `topo` e caem acelerando ate `base`. */
float vasoPingos(vec2 p, float topo, float base, float passo, float ritmo, float raio, float chance) {
    float i = floor(p.x / passo), s = sorteio(vec2(i, 7.0)), f = vs.t * ritmo * (0.7 + 0.6 * s) + s * 13.0, volta = floor(f);
    if (sorteio(vec2(i, volta)) > chance) return 0.0;
    f -= volta;
    vec2 u = vec2(p.x - (i + 0.5 + 0.4 * (sorteio(vec2(i, volta + 0.5)) - 0.5)) * passo, (p.y - mix(topo, base, f * f)) / (1.0 + 1.3 * f));
    return smoothstep(raio + vs.ponto, raio - vs.ponto, length(u)) * step(base, p.y);
}
/** A superficie do liquido vista um pouco de cima: 0 na beira da frente, 1 na de tras. */
vec3 vasoEspelho(vec3 c, vec2 p, float nivel, float meio, float raio, float alto, vec3 cor) {
    float x = (p.x - meio) / raio, h = alto * sqrt(max(0.0, 1.0 - x * x)), u = (p.y - nivel) / max(h, 0.01);
    float brilho = smoothstep(0.55, 0.85, onda(vec2(p.x * 0.10 + vs.t * 0.8, u * 2.0 - vs.t * 1.1)));
    c = mix(c, mix(cor, vec3(1.0), 0.22 + 0.35 * brilho) * (0.80 + 0.25 * u), smoothstep(0.0, 0.1, u) * smoothstep(1.0, 0.9, u) * 0.90);
    return c + vec3(1.0, 0.98, 0.85) * (1.0 - smoothstep(0.3, 1.2, abs(p.y - nivel))) * 0.45;
}
/** Ciclo da boia: enche com a agulha fechada, abre no alto, esvazia e fecha embaixo. Tempos ilustrativos. x: oleo; y: agulha aberta. */
vec2 vasoCiclo() {
    float f = fract(vs.t / 12.0 + 0.35), cheio = 0.55;
    return vec2(f < cheio ? mix(0.06, 0.97, f / cheio) : mix(0.97, 0.06, smoothstep(0.0, 1.0, (f - cheio) / (1.0 - cheio))),
                smoothstep(cheio - 0.01, cheio + 0.03, f) * (1.0 - smoothstep(0.96, 1.0, f)));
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
    float z = sqrt(max(0.0, 1.0 - d * d / (R * R))), corre = l - fract(vs.t / 12.0 + 0.35) * 660.0 * step(0.02, anda), n = onda(vec2(corre * 0.05, d * 0.3));
    vec3 g = gota(vec2(corre * 0.55, d * sign(p.y - Y + p.x - X)), 6.0, 0.55, 0.6, 1.9);  // bolhas de gas que vao junto
    vec3 oleo = OLEO * (0.40 + 0.62 * z) * (0.62 + 0.75 * n) + vec3(1.0, 0.95, 0.7) * smoothstep(vs.ponto, -vs.ponto, abs(g.x + 0.3) - 0.3) * 0.55;
    vec3 c = mix(oleo + vec3(1.0) * 0.30 * smoothstep(0.85, 1.0, z), vec3(0.66, 0.33, 0.17) * (0.45 + 0.75 * z), smoothstep(R * 0.8 - vs.ponto, R * 0.8 + vs.ponto, d));
    return vec4(c, smoothstep(R + vs.ponto, R - vs.ponto, d));
}

vec4 separador(vec2 p, vec3 fundo) {
    vec2 ciclo = vasoCiclo();
    float oleo = ciclo.x, aberta = ciclo.y;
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
                // Gotas que chegam com o gas; a malha segura quase todas
                float passou = smoothstep(17.0, -17.0, p.x) * smoothstep(146.0, 154.0, p.y);
                vec2 g = vasoGotas(p, Q_SEP, C_SEP, 60.0, 0.75, 9.0, mix(0.62, 0.05, passou), 2.3);
                o = mix(o, OLEO * 1.05 + g.y * 0.8, g.x * 0.95);
                if (abs(p.x) < 17.0 && p.y > 149.5) o = mix(o, OLEO * 1.1, vasoPingos(p + vec2(0.0, 0.0), 255.0, 151.0, 5.6, 0.55, 1.7, 0.8));  // juntam na malha e escorrem
                float poca = 153.5 + 0.9 * sin(p.x * 0.35 + vs.t * 4.0);
                if (p.y > 149.5 && p.x > -34.0 && p.x < 50.0) o = mix(o, OLEO * (0.9 + 0.35 * n.x), smoothstep(poca + 0.4, poca - 0.4, p.y) * smoothstep(-34.0, -28.0, p.x) * smoothstep(50.0, 44.0, p.x));  // sobre a divisoria, a caminho dos furos
            } else if (reg == V_CAMARA) {
                float w = onda(vec2(p.x * 0.05, p.y * 0.05 - vs.t * 0.15));
                o = p.y < nivel ? vasoLiquido(c, OLEO, vec3(w, 0.3, 0.3), d) : vetVolume(c, QUENTE, d, 3.0, 0.30) * (0.8 + 0.3 * w);
                o = vasoEspelho(o, p, nivel, 1.0, 50.0, 5.0, OLEO);
                float fio = smoothstep(2.1, 1.0, abs(abs(p.x) - 11.0 + 0.5 * sin(p.y * 0.09 + vs.t * 3.0))) * step(nivel, p.y);
                o = mix(o, OLEO * (0.8 + 0.3 * onda(vec2(p.x, p.y * 0.12 + vs.t * 4.0))), fio * 0.8);
                vec3 b = gota(vec2(p.x, p.y - vs.t * 9.0), 11.0, 0.35, 0.5, 1.5);
                if (p.y < nivel) o += vec3(1.0, 0.95, 0.7) * smoothstep(vs.ponto, -vs.ponto, abs(b.x + 0.3) - 0.3) * 0.35;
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
    bool tampa = lado < li.raio + 1.0 && p.y > 0.0 && p.y < 334.0;  // o tubo do circuito passa por baixo do tubo e do corpo da peca
    float alfa = tampa ? 1.0 : q.a;
    if (alfa <= 0.0) return vec4(0.0);
    vec3 c = vetSobre(fundo, q);
    vec4 g = vasoGuia(p, Q_ACU, C_ACU);
    float d = (g.b * 255.0 - 128.0) / 127.0 * 3.0, onde = smoothstep(-0.15, 0.3, d), molha = smoothstep(0.0, 0.25, 1.0 - vs.antes);
    if (onde > 0.0 && vetDentro(vetUv(p, Q_ACU))) {
        vec3 n = vasoLevado(p, Q_ACU, C_ACU, 24.0, 0.12, 0.42, 3.0), o;
        float pingo = exp(-pow((p.x + 40.0) / 16.0, 2.0));  // onde caem as gotas a superficie bate mais
        float nivel = 6.0 + 225.0 * vs.nivel + (0.7 + 2.2 * molha) * (0.8 * sin(p.x * 0.11 + vs.t * 1.7) + 0.5 * sin(p.x * 0.23 - vs.t * 2.3) + 0.8 * pingo * sin(p.x * 0.42 - vs.t * 8.0));
        float redondo = sqrt(max(0.0, 1.0 - p.x * p.x / 3600.0));
        if (int(g.a * 255.0 / 40.0 + 0.5) == V_TUBO) {
            o = vasoVapor(c, FRIO, n, d, 0.60);
            float sobe = smoothstep(16.0, 22.0, p.x);  // depois do furo de oleo
            vec2 k = vasoGotas(p, Q_ACU, C_ACU, 70.0, 0.75, 7.5, 0.60, 1.9);
            o = mix(o, OLEO * (0.7 + 0.5 * n.x), smoothstep(0.66, 0.82, n.y * 0.6 + n.z * 0.4) * sobe * 0.45);
            o = mix(o, OLEO * 1.05 + k.y * 0.8, k.x * sobe);
            if (vs.depois < 0.995) o = mix(o, vetMistura(c, n, d, 3.0, vs.depois, LIQ_BAIXA, FRIO), 0.85);
            float furo = length((p - vec2(18.0, 8.5 + 3.0 * fract(vs.t * 1.6))) * vec2(1.0, 0.6));  // o furo puxa um fio de oleo
            o = mix(o, OLEO * 1.1, smoothstep(2.4, 1.4, furo));
        } else if (p.y < nivel) {
            float w = ondas(vec2(p.x * 0.05 + vs.t * 0.25, p.y * 0.06 - vs.t * 0.12));
            vec3 cor = mix(OLEO, LIQ_BAIXA, smoothstep(0.10, 0.22, vs.nivel) * smoothstep(7.0, 26.0 + 14.0 * w, p.y));
            o = vasoLiquido(c, cor, vec3(w, 0.3, 0.3), d) * (0.70 + 0.35 * redondo);
            vec3 b = gota(vec2(p.x + 1.5 * sin(p.y * 0.15 + vs.t * 2.0), p.y - vs.t * 26.0), 9.0, 0.30 + 0.35 * molha, 0.5, 2.0);  // bolhas subindo
            o += vec3(0.95) * smoothstep(vs.ponto, -vs.ponto, abs(b.x + 0.35) - 0.35) * 0.45;
        } else {
            // O gas entra rodando e desce pela parede: uma camada na frente, outra atras, em sentidos opostos
            float volta = asin(clamp(p.x / 60.0, -1.0, 1.0)), calmo = smoothstep(nivel - 10.0, 260.0, p.y);
            float frente = ondas(vec2(volta * 1.5 - vs.t * 0.75, p.y * 0.026 + volta * 0.8 + vs.t * 0.35)), atras = ondas(vec2(volta * 1.5 + vs.t * 0.6 + 20.0, p.y * 0.026 - volta * 0.8 + vs.t * 0.3));
            float fumo = smoothstep(0.34, 0.74, 0.62 * frente + 0.38 * atras);
            o = mix(c * vec3(0.30, 0.52, 0.62) + vec3(0.00, 0.05, 0.08), FRIO * (0.72 + 0.5 * frente), 0.30 + 0.60 * fumo * mix(0.70, 1.0, calmo)) * (0.45 + 0.70 * redondo);
            o = mix(o, vasoVapor(c, FRIO, n, d, 0.66), smoothstep(0.30, 1.0, length(vasoDirecao(p, Q_ACU, C_ACU))) * 0.55);
            // Jato da entrada: bate no defletor, vai para a parede e desce abrindo
            float cai = clamp((262.0 - p.y) / 170.0, 0.0, 1.0), meio = -40.0 - 9.0 * smoothstep(0.05, 0.35, cai) + 7.0 * cai, largo = 8.0 + 16.0 * cai;
            float jato = exp(-pow((p.x - meio) / largo, 2.0)) * step(p.x, -28.0 + 30.0 * smoothstep(0.2, 0.5, cai)) * step(p.y, 262.0) * (1.0 - smoothstep(0.55, 1.0, cai));
            float risco = onda(vec2(p.x * 0.22, p.y * 0.030 + vs.t * 3.6)) * 0.6 + onda(vec2(p.x * 0.5, p.y * 0.055 + vs.t * 5.5)) * 0.4;
            o = mix(o, mix(FRIO, vec3(1.0), 0.45) * (0.65 + 0.6 * risco), jato * smoothstep(0.10, 0.65, risco));
            // O que veio junto e mais pesado cai: oleo sempre, liquido quando sobra na succao
            vec3 cor = mix(OLEO * 1.05, LIQ_BAIXA * 1.2 + 0.08, molha);
            if (p.x < -20.0) {
                o = mix(o, cor, max(vasoPingos(p, 228.0, nivel, 5.5, 0.95, 1.3 + 1.6 * molha, 0.8 + 0.2 * molha), vasoPingos(p + vec2(2.7, 0.0), 236.0, nivel, 7.5, 1.25, 0.8 + 1.4 * molha, 0.8)));
                float filete = -57.5 + 1.2 * onda(vec2(p.y * 0.06 + vs.t * 1.8, 2.0)) + 5.0 * molha;
                o = mix(o, cor * (0.75 + 0.5 * risco), smoothstep(filete + 0.9, filete - 0.4, p.x) * smoothstep(240.0, 200.0, p.y) * smoothstep(0.25, 0.55, onda(vec2(2.0, p.y * 0.045 + vs.t * 1.6)) + 0.35 * molha) * 0.9);  // escorre pela parede
            }
            if (molha > 0.0) {
                float bica = smoothstep(9.0, 5.0, abs(p.x - meio + 3.0 * (risco - 0.5))) * step(p.x, -28.0 + 30.0 * cai);
                o = mix(o, LIQ_BAIXA * (0.8 + 0.6 * risco) + pow(risco, 4.0) * 0.8, bica * molha * 0.9);
            }
            o = vasoEspelho(o, p, nivel, 0.0, 59.0, 7.0, vs.nivel > 0.15 ? LIQ_BAIXA : OLEO);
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

/** Retorno de oleo chegando ao carter: o bico passa pela casca e o oleo entra quando a boia abre. Zero na boca do bico. */
vec4 chegadaDeOleo(vec2 p) {
    float anda = vasoCiclo().y, risco = onda(vec2(p.x * 0.10 + vs.t * 6.0, p.y * 0.30));
    if (p.x > 0.0) {  // bico e porca de latao, em corte: ligam a linha a casca
        float r = abs(p.y), fora = p.x > 18.0 && p.x < 33.0 ? 11.0 : p.x > 14.0 ? 7.6 : 5.6;
        vec3 latao = vec3(0.90, 0.68, 0.32) * (0.40 + 0.75 * sqrt(max(0.0, 1.0 - r * r / (fora * fora)))) + vec3(1.0, 0.9, 0.6) * 0.35 * exp(-pow((p.y / fora - 0.55) / 0.12, 2.0));
        return vec4(mix(OLEO * (0.70 + 0.55 * onda(vec2(p.x * 0.10 + vs.t * 6.0 * step(0.02, anda), 1.0))), latao, smoothstep(3.6, 4.1, r)), smoothstep(fora, fora - vs.ponto, r));
    }
    float s = -p.x, y = p.y + 0.004 * s * s, largo = 3.6 + s * 0.13;
    float jato = smoothstep(1.0, 0.35, abs(y) / largo + (risco - 0.5) * 0.6) * exp(-s / 34.0) * anda;
    vec3 b = gota(vec2(p.x + vs.t * 40.0, y), 6.0, 0.5, 0.5, 1.7);
    float bolha = smoothstep(vs.ponto, -vs.ponto, abs(b.x + 0.3) - 0.35) * smoothstep(60.0, 20.0, s) * smoothstep(1.6, 0.8, abs(y) / largo) * anda;
    return vec4(mix(mix(OLEO, vec3(1.0, 0.95, 0.55), 0.35 + 0.5 * risco), vec3(1.0, 0.98, 0.85), bolha * 0.7), max(jato, bolha * 0.85));
}

vec4 vaso(int qual, vec2 p, vec3 fundo) {
    if (textureSize(vasoCor, 0).x < 2) return vec4(0.0);
    if (qual == 3) return chegadaDeOleo(p);
    return qual == 0 ? separador(p, fundo) : qual == 1 ? acumulador(p, fundo) : tanqueVertical(p, fundo);
}
