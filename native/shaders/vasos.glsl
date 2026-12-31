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
/**
 * Ciclo da boia: com a agulha na sede, a pressao a segura fechada e o oleo sobe em volta da boia; no alto o empuxo vence, a
 * boia salta, abre a agulha e desce com o nivel ate fechar de novo. Tempos ilustrativos. x: oleo; y: agulha aberta; z: boia.
 */
vec3 vasoCiclo() {
    float f = fract(vs.t / 12.0 + 0.35), cheio = 0.55, u = clamp((f - cheio) / (1.0 - cheio), 0.0, 1.0);
    float oleo = f < cheio ? mix(0.06, 0.97, f / cheio) : mix(0.97, 0.06, smoothstep(0.0, 1.0, u));
    float solta = smoothstep(0.0, 0.07, u), boia = f < cheio ? 0.0 : solta * (max(oleo - 0.06, 0.0) / 0.91 + 0.10 * exp(-u * 14.0) * sin(u * 55.0));
    return vec3(oleo, smoothstep(cheio - 0.005, cheio + 0.02, f) * (1.0 - smoothstep(0.96, 1.0, f)), max(boia, 0.0));
}
vec3 vasoVapor(vec3 atras, vec3 cor, vec3 n, float d, float forca) {
    return vetVolume(atras, cor, d, 3.0, forca) * (0.62 + 0.76 * n.x) + cor * pow(n.y, 4.0) * 0.35;
}
vec3 vasoLiquido(vec3 atras, vec3 cor, vec3 n, float d) {
    return vetVolume(atras, cor, d, 3.0, 0.86) * (0.74 + 0.5 * n.x) + vec3(1.0) * pow(n.y, 5.0) * 0.16;
}

/** Fundo de aco da peca cortada: a metade de tras do cilindro, vista por dentro. `n`: -1 a 1 de parede a parede. */
vec3 vasoAco(float n, float y, vec3 tom) {
    float z = sqrt(max(0.0, 1.0 - n * n)), foco = n - 0.40 - li.luz.x * 0.25;
    float risca = onda(vec2(n * 120.0, y * 0.010)) * 0.6 + onda(vec2(n * 41.0, y * 0.03 + 5.0)) * 0.4;
    float luz = 0.09 + 0.40 * z * z + 0.85 * exp(-pow(foco / 0.10, 2.0)) + 0.22 * exp(-pow(foco / 0.34, 2.0)) + 0.28 * exp(-pow((n + 0.70) / 0.06, 2.0));
    return tom * luz * (0.88 + 0.24 * risca);
}
/** Reflexo na frente do corte, como num vidro: da volume ao que esta dentro. */
vec3 vasoReflexo(vec3 c, float n) {
    return c + vec3(1.0) * (0.11 * smoothstep(0.035, 0.015, abs(n + 0.80)) + 0.05 * smoothstep(0.012, 0.004, abs(n + 0.73)) + 0.05 * smoothstep(0.05, 0.02, abs(n - 0.86)));
}
/** Liquido parado que deixa ver o fundo: escurece com a altura de liquido em cima e nas beiras, com luz ondulando dentro. */
vec3 vasoTransparente(vec3 tom, vec3 cor, float n, float abaixo, vec2 q) {
    // O fundo aparece torto pela ondulacao e tingido; a luz entra pela superficie em feixes e vai sumindo
    float w = ondas(q * vec2(0.035, 0.022) + vec2(vs.t * 0.16, -vs.t * 0.10)), z = sqrt(max(0.0, 1.0 - n * n));
    vec3 atras = vasoAco(clamp(n + (w - 0.5) * 0.16, -1.0, 1.0), q.y + 30.0 * w, tom);
    float some = exp(-abaixo / 170.0), feixe = onda(vec2(q.x * 0.050 + q.y * 0.016 + vs.t * 0.10, vs.t * 0.22)) * 0.6 + onda(vec2(q.x * 0.115 + q.y * 0.034 - vs.t * 0.14, 4.0 + vs.t * 0.3)) * 0.4;
    vec3 c = atras * (cor * 1.9 + 0.05) * (0.30 + 0.62 * some) + cor * (0.08 + 0.26 * z) * (0.55 + 0.60 * some) * (0.72 + 0.56 * w);
    c += mix(cor, vec3(1.0), 0.22) * smoothstep(0.48, 0.82, feixe) * some * z * 0.38;
    return c + mix(cor, vec3(1.0), 0.45) * exp(-abaixo / 5.0) * 0.16;
}
/** Superficie em perspectiva, com ondas e o menisco na beira. */
vec3 vasoSuperficie(vec3 c, vec2 p, float nivel, float n, float alto, vec3 cor, float agito) {
    float h = alto * sqrt(max(0.0, 1.0 - n * n)), u = (p.y - nivel) / max(h, 0.01);
    float onde = onda(vec2(p.x * 0.07 + vs.t * 0.9, u * 2.6 - vs.t * 0.8)) * 0.6 + onda(vec2(p.x * 0.16 - vs.t * 1.3, u * 4.0)) * 0.4;
    vec3 tampo = mix(c, cor, 0.62) * (0.62 + 0.40 * u) + mix(cor, vec3(1.0), 0.6) * smoothstep(0.62 - 0.12 * agito, 0.86, onde) * 0.55;
    c = mix(c, tampo, smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.88, u));
    return c + mix(cor, vec3(1.0), 0.65) * (exp(-pow((p.y - nivel) / 0.8, 2.0)) * 0.60 + exp(-pow((u - 1.0) * h / 0.6, 2.0)) * 0.22 * step(0.5, h));
}
/** Fio que escorre pela parede: grossura e contas que descem. `s`: distancia a parede. */
float vasoEscorre(float s, float y, float grosso) {
    float conta = smoothstep(0.62, 0.85, onda(vec2(3.0, y * 0.06 + vs.t * 1.5)));
    float g = grosso * (0.35 + 0.45 * onda(vec2(9.0, y * 0.10 + vs.t * 2.2)) + 1.1 * conta);
    return smoothstep(g + vs.ponto, g - vs.ponto, s);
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
    vec3 ciclo = vasoCiclo();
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
        const vec3 MEL = vec3(1.0, 0.68, 0.05);
        if (onde > 0.0) {
            int reg = int(g.a * 255.0 / 40.0 + 0.5);
            vec3 o = c;
            if (reg == V_ESPACO) {
                // Vapor quente transparente na frente do aco; os fios mostram por onde ele anda
                vec3 n = vasoLevado(p, Q_SEP, C_SEP, 26.0, 0.16, 0.55, 3.2);
                float x = p.x / 62.5, z = sqrt(max(0.0, 1.0 - x * x)), corre = smoothstep(0.08, 0.45, length(vasoDirecao(p, Q_SEP, C_SEP)));
                bool malha = abs(p.x) < 17.0 && p.y > 149.5;
                vec3 aco = vasoAco(x, p.y, vec3(0.80, 0.66, 0.56));
                o = mix(aco, QUENTE * (0.42 + 0.50 * z), 0.52) + QUENTE * smoothstep(0.42, 0.78, n.x) * corre * 0.42 + vec3(1.0, 0.80, 0.50) * smoothstep(0.62, 0.92, n.y) * corre * 0.30;
                // O oleo vem em gotinhas; a malha junta quase todas e o gas sai limpo
                float passou = smoothstep(17.0, -17.0, p.x) * smoothstep(146.0, 154.0, p.y);
                for (int k = 0; k < 2; k++) {
                    vec2 b = vasoGotas(p + float(k) * vec2(0.0, 0.01), Q_SEP, C_SEP, 34.0, 1.25, k == 0 ? 7.5 : 4.2, mix(k == 0 ? 0.42 : 0.55, 0.03, passou), k == 0 ? 1.5 : 0.75);
                    o = mix(o, MEL * 1.05 + b.y * 0.8, b.x * 0.95 * smoothstep(0.10, 0.30, length(vasoDirecao(p, Q_SEP, C_SEP))) * smoothstep(32.0, 46.0, p.y + (p.x < -58.0 ? 40.0 : 0.0)));
                }
                if (malha) {  // molhada do lado por onde o gas chega; as gotas juntam, crescem e escorrem
                    float lado = smoothstep(-15.0, 17.0, p.x);
                    o = mix(o, MEL * (0.55 + 0.6 * onda(vec2(p.x * 0.5, p.y * 0.10 + vs.t * 1.2))), lado * lado * (0.35 + 0.45 * onda(vec2(p.x * 0.35, p.y * 0.07 + vs.t * 0.9))));
                    o = mix(o, MEL * 1.12 + 0.05, max(vasoPingos(p, 258.0, 152.0, 5.6, 0.50, 1.6, 0.25 + 0.75 * lado), vasoPingos(p + vec2(2.8, 0.0), 220.0, 152.0, 5.6, 0.65, 1.2, 0.15 + 0.7 * lado)));
                }
                float escorre = p.x > 50.0 && p.y > 40.0 && p.y < 235.0 ? vasoEscorre(62.5 - p.x, p.y, 0.9) : 0.0;  // gotas que bateram na parede
                o = mix(o, MEL * 0.95, escorre);
                float poca = 151.6 + 1.6 * smoothstep(52.0, 10.0, abs(p.x - 4.0)) + 0.35 * sin(p.x * 0.35 + vs.t * 4.0);
                if (p.y > 149.5 && abs(p.x) < 58.0) {  // sobre a divisoria, a caminho dos furos
                    o = mix(o, MEL * (0.70 + 0.45 * onda(vec2(p.x * 0.15 + sign(p.x) * vs.t * 1.5, 2.0))), smoothstep(poca + vs.ponto, poca - vs.ponto, p.y) * 0.9);
                    o += vec3(1.0, 0.95, 0.7) * exp(-pow((p.y - poca) / 0.4, 2.0)) * 0.5;
                }
                if (p.y < 33.0) {  // um pouco de oleo que caiu no fundo
                    float fundo2 = 23.5 + 0.5 * sin(p.x * 0.12 + vs.t * 1.6);
                    o = mix(o, MEL * 0.75, smoothstep(fundo2 + 0.5, fundo2 - 0.5, p.y) * 0.85);
                }
                o = vasoReflexo(o, x);
            } else if (reg == V_CAMARA) {
                const vec3 TOM = vec3(0.78, 0.70, 0.62);
                float x = (p.x + 4.0) / 53.0, z = sqrt(max(0.0, 1.0 - x * x));
                if (p.y < nivel) {
                    o = vasoTransparente(TOM, MEL, x, (nivel - p.y) * 2.2, p * 1.3);
                    vec2 k = p - vec2(28.0, 45.0);  // com a agulha aberta o oleo corre para a sede
                    float l = length(k);
                    o += vec3(1.0, 0.90, 0.45) * exp(-l / 13.0) * smoothstep(0.45, 0.80, onda(vec2(atan(k.y, k.x) * 4.0, l * 0.16 + vs.t * 3.2))) * aberta * 0.65;
                    vec3 b = gota(vec2(p.x, p.y - vs.t * 9.0), 11.0, 0.30, 0.4, 1.3);
                    o += vec3(1.0, 0.95, 0.7) * smoothstep(vs.ponto, -vs.ponto, abs(b.x + 0.25) - 0.25) * 0.35;
                } else {
                    o = mix(vasoAco(x, p.y, TOM), QUENTE * (0.40 + 0.5 * z), 0.30 + 0.12 * ondas(vec2(p.x * 0.03, p.y * 0.03 - vs.t * 0.15)));
                    float lado = abs(abs(p.x) - 11.0 + 0.4 * sin(p.y * 0.09 + vs.t * 3.0)), conta = onda(vec2(sign(p.x) * 5.0, p.y * 0.075 + 0.00035 * (148.0 - p.y) * (148.0 - p.y) + vs.t * 4.0));
                    float fio = smoothstep(vs.ponto, -vs.ponto, lado - 0.55 - 1.5 * smoothstep(0.45, 0.85, conta));  // cai dos dois furos, em fio que vira gota
                    o = mix(o, MEL * (0.80 + 0.4 * conta) + 0.45 * exp(-pow((lado - 0.3) / 0.25, 2.0)) * conta, fio);
                    o = vasoSuperficie(o, p, nivel, x, 5.0, MEL, 0.2);
                }
                o = vasoReflexo(o, x);
            } else if (reg == V_OLEO) {
                float n = onda(vec2((p.x - p.y) * 0.22 - vs.t * 5.0 * aberta, (p.x + p.y) * 0.1));
                o = vetVolume(c, OLEO, d, 3.0, 0.9) * (0.92 + 0.5 * (n - 0.4) * step(0.02, aberta));
            }
            c = mix(c, o, onde);
        }
        c = vetSobre(c, vasoImagem(p, Q_MALHA, U_MALHA, PX_VASO) * 0.85);
        float a = 0.240741 * ciclo.z, co = cos(a), se = sin(a);
        vec2 u = p - PIVO_BOIA;
        c = vetSobre(c, vasoImagem(p - vec2(0.0, 14.0 * a), Q_AGULHA, U_AGULHA, PX_VASO));
        vec4 boia = vasoImagem(vec2(co * u.x - se * u.y, se * u.x + co * u.y) + PIVO_BOIA, Q_BOIA, U_BOIA, PX_VASO);
        if (p.y < nivel) boia.rgb = mix(boia.rgb * vec3(1.15, 0.80, 0.22), MEL * boia.a * 0.55, 0.30);
        boia.rgb += vec3(1.0, 0.9, 0.6) * boia.a * exp(-pow((p.y - nivel) / 0.7, 2.0)) * 0.45;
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
    if (abs(p.x) > 58.0 && p.y < 290.0 && q.a > 0.0) c *= mix(1.0, 0.30, smoothstep(61.4, 61.9, abs(p.x) - (p.y < 27.0 || p.y > 260.0 ? 1.5 : 0.0)));  // tinta por fora do aco
    vec4 g = vasoGuia(p, Q_ACU, C_ACU);
    float d = (g.b * 255.0 - 128.0) / 127.0 * 3.0, onde = smoothstep(-0.15, 0.3, d), molha = smoothstep(0.0, 0.25, 1.0 - vs.antes);
    if (onde > 0.0 && vetDentro(vetUv(p, Q_ACU))) {
        vec3 n = vasoLevado(p, Q_ACU, C_ACU, 24.0, 0.16, 0.55, 3.0), o;
        float x = p.x / 60.0, redondo = sqrt(max(0.0, 1.0 - x * x));
        float pingo = exp(-pow((p.x + 40.0) / 14.0, 2.0));  // onde caem as gotas a superficie bate mais
        float nivel = 6.0 + 225.0 * vs.nivel + (0.35 + 2.4 * molha) * (0.8 * sin(p.x * 0.11 + vs.t * 1.7) + 0.5 * sin(p.x * 0.23 - vs.t * 2.3) + 0.8 * pingo * sin(p.x * 0.42 - vs.t * 8.0));
        // No retorno o liquido chega em golpes: a bica engrossa, o nivel sobe e depois cede com o que ferve e o que o furo leva
        float golpe = smoothstep(0.30, 0.65, onda(vec2(vs.t * 0.55, 31.0)));
        nivel += molha * 7.0 * (onda(vec2(vs.t * 0.55 - 0.45, 31.0)) - 0.5) + (1.0 - molha) * 1.6 * sin(vs.t * 0.45);
        vec3 mel = vec3(1.0, 0.66, 0.05), liquido = mix(mel, vec3(0.10, 0.42, 1.0), smoothstep(0.10, 0.22, vs.nivel) * smoothstep(8.0, 30.0, p.y + 6.0 * ondas(p * 0.05 + vs.t * 0.1)));
        if (int(g.a * 255.0 / 40.0 + 0.5) == V_TUBO) {
            // Dentro do cobre: `s` anda com o gas, `a` atravessa o tubo (zero no eixo)
            float s, a, sobe = 0.0;
            if (p.x < -20.0) { s = 334.0 - p.y; a = p.x + 40.0; }
            else if (p.y > 38.0) { s = p.x < 18.0 ? 251.0 - p.y : 244.0 + p.y; a = p.x < 18.0 ? -4.0 - p.x : p.x - 40.0; }
            else { vec2 k = p - vec2(18.0, 38.0); s = 213.0 + 22.0 * atan(-k.y, -k.x); a = length(k) - 22.0; }
            if (p.x > -20.0) sobe = smoothstep(247.0, 266.0, s);  // depois do furo o oleo sobe em filme na parede e em gotinhas
            float z = sqrt(max(0.0, 1.0 - a * a / 100.0));
            float fio = onda(vec2(a * 0.55, s * 0.020 - vs.t * 2.6)) * 0.55 + onda(vec2(a * 1.10 + 7.0, s * 0.034 - vs.t * 4.1)) * 0.45;
            o = c * vec3(0.44, 0.50, 0.54) * (0.45 + 0.65 * z);
            o = mix(o, vec3(0.22, 0.82, 1.0) * (0.28 + 0.66 * z), 0.54) + FRIO * smoothstep(0.46, 0.80, fio) * z * 0.42 + vec3(0.8, 0.97, 1.0) * pow(max(0.0, fio - 0.30) / 0.70, 4.0) * z * 0.55;
            float filme = 0.5 + 1.5 * onda(vec2(s * 0.055 - vs.t * 1.5, a > 0.0 ? 1.0 : 6.0));
            o = mix(o, mel * (0.55 + 0.55 * fio) + 0.25 * exp(-pow((10.0 - abs(a) - filme) / 0.35, 2.0)), smoothstep(filme + 0.4, filme - 0.3, 10.0 - abs(a)) * sobe * 0.92);
            vec3 k = gota(vec2((s - vs.t * 62.0) * 0.55, a), 6.0, 0.26, 0.45, 1.15);
            o = mix(o, mel * (0.75 + 0.35 * z) + 0.7 * exp(-dot(k.yz + 0.3, k.yz + 0.3) * 6.0), smoothstep(vs.ponto, -vs.ponto, k.x) * sobe);
            if (vs.depois < 0.995) o = mix(o, vetMistura(c, n, d, 3.0, vs.depois, LIQ_BAIXA, FRIO), 0.50);
            vec2 f = p - vec2(18.0, 5.5);  // o furo puxa um fio de oleo
            fio = smoothstep(1.5 + 0.10 * f.y, 0.5, abs(f.x - f.y * f.y * 0.05 - 0.5 * sin(f.y * 0.6 - vs.t * 7.0))) * step(0.0, f.y) * smoothstep(14.0, 5.0, f.y);
            o = mix(o, mel * 1.1, fio);
        } else {
            const vec3 TOM = vec3(0.50, 0.66, 0.80);
            vec3 aco = vasoAco(x, p.y, TOM);
            aco *= 1.0 - 0.55 * exp(-pow((abs(p.x - 18.0) - 33.0) / 5.0, 2.0)) * step(-8.0, p.x) * step(p.y, 251.0);  // sombra do tubo em U no fundo
            if (p.y < nivel) {
                o = vasoTransparente(TOM, liquido, x, (nivel - p.y) * (vs.nivel > 0.15 ? 1.0 : 4.0), p);
                vec3 b = gota(vec2(p.x + 1.5 * sin(p.y * 0.15 + vs.t * 2.0), p.y - vs.t * 24.0), 9.0, 0.10 + 0.35 * molha, 0.4, 1.5);  // bolhas subindo
                o += vec3(0.95) * smoothstep(vs.ponto, -vs.ponto, abs(b.x + 0.25) - 0.25) * 0.40;
                float mexe = molha * exp(-(nivel - p.y) / 45.0) * exp(-pow((p.x + 42.0) / (12.0 + 0.3 * (nivel - p.y)), 2.0));  // a bica levanta espuma
                o = mix(o, vec3(0.75, 0.92, 1.0), mexe * smoothstep(0.35, 0.75, ondas(vec2(p.x * 0.22, p.y * 0.16 + vs.t * 3.0))) * 0.75);
            } else {
                // Vapor frio: quase transparente, com nevoa rala rodando na frente do aco
                float volta = asin(clamp(x, -1.0, 1.0));
                float nevoa = ondas(vec2(volta * 1.7 - vs.t * 0.55, p.y * 0.022 + volta * 0.7 + vs.t * 0.22)) * 0.6 + ondas(vec2(volta * 2.6 + vs.t * 0.40 + 20.0, p.y * 0.035 - volta * 0.6 + vs.t * 0.2)) * 0.4;
                float corre = smoothstep(0.25, 0.9, length(vasoDirecao(p, Q_ACU, C_ACU)));
                o = mix(aco, FRIO * (0.55 + 0.45 * redondo), 0.07 + 0.30 * smoothstep(0.38, 0.80, nevoa));
                o = mix(o, FRIO * (0.65 + 0.6 * n.x), corre * smoothstep(0.45, 0.80, n.x) * 0.45);
                // A mistura sai da entrada, bate no defletor e abre contra a parede: borrifo fino, nao um jato cheio
                float s = clamp((262.0 - p.y) / 120.0, 0.0, 1.0), meio = -40.0 - 8.0 * smoothstep(0.1, 0.5, s), largo = 9.0 + 7.0 * s;
                float leque = exp(-pow((p.x - meio) / largo, 2.0)) * step(p.y, 262.0) * smoothstep(1.0, 0.25, s) * step(p.x, -28.0 + 40.0 * smoothstep(0.32, 0.6, s));
                vec3 m = gota(vec2(p.x - 0.18 * (p.y - 262.0) * (p.x + 40.0) * 0.02, p.y * 0.42 + vs.t * 70.0), 3.4, 0.62, 0.25, 0.75);
                o += mix(FRIO, vec3(1.0), 0.6) * leque * (0.16 + 0.26 * onda(vec2(p.x * 0.45, p.y * 0.05 + vs.t * 5.0)));
                o = mix(o, mix(mix(vec3(0.85, 0.97, 1.0), mel, 0.55), vec3(0.45, 0.75, 1.0), molha), smoothstep(vs.ponto, -vs.ponto, m.x) * leque * 0.95);
                // Oleo na parede e pingando da ponta do defletor; liquido quando sobra na succao
                vec3 cor = mix(mel, vec3(0.15, 0.50, 1.0), molha);
                float parede = p.x + 60.0, desce = smoothstep(232.0, 205.0, p.y);
                o = mix(o, cor * (0.70 + 0.5 * onda(vec2(parede * 0.8, p.y * 0.08 + vs.t * 1.8))), vasoEscorre(parede, p.y, 0.9 + 2.6 * molha) * desce * step(p.x, 0.0));
                float gt = vasoPingos(p + vec2(38.6, 0.0) + vec2(3.0, 0.0), 224.0, nivel, 6.0, 0.95, 1.25 + 1.2 * molha, 1.0) * step(abs(p.x + 38.6), 3.0);
                o = mix(o, cor * 1.05, gt);
                if (molha > 0.0) {  // retorno de liquido: bica que cai da entrada e quebra em gotas
                    float cai = clamp((262.0 - p.y) / 60.0, 0.0, 1.0), centro = -40.0 - 3.0 * cai + 1.2 * sin(p.y * 0.12 + vs.t * 9.0) * cai, grosso = 0.45 + 0.55 * golpe, bica = smoothstep((9.5 - 2.0 * cai) * grosso, (7.5 - 3.0 * cai) * grosso, abs(p.x - centro)) * step(p.y, 262.0) * step(p.x, -28.4);
                    float risco = onda(vec2((p.x - centro) * 0.5, p.y * 0.05 + vs.t * 5.0));
                    o = mix(o, mix(aco, vec3(0.12, 0.45, 1.0), 0.72) * (0.6 + 0.7 * risco) + pow(risco, 5.0) * 0.8, bica * molha * 0.92);
                    vec2 k = vec2(p.x + 4.0, p.y - 251.0);  // respingos que o vapor leva para a boca do tubo em U
                    vec3 r = gota(vec2(p.x + vs.t * 9.0 * sign(k.x), p.y - vs.t * 26.0), 6.0, 0.55, 0.4, 1.3);
                    o = mix(o, vec3(0.30, 0.62, 1.0), smoothstep(vs.ponto, -vs.ponto, r.x) * exp(-pow(k.x / 17.0, 2.0)) * smoothstep(20.0, 6.0, k.y) * (0.35 + 0.65 * golpe));
                }
                o = vasoSuperficie(o, p, nivel, x, 7.0, liquido, molha);
            }
            o = vasoReflexo(o, x);
        }
        c = mix(c, o, onde);
    }
    vec4 luva = vetLuva(p.y, p.x < 0.0 ? p.x + 40.0 : p.x - 40.0, 312.0, 334.0, 11.2, c);
    return vec4(mix(c, luva.rgb, luva.a), alfa);
}

/** Os tubos do tanque foram modelados no dobro; aqui eles ficam com a bitola do tubo do circuito (raio `r`). */
float vasoBitola(float x, float r) {
    float a = abs(x);
    return a >= 27.0 ? x : sign(x) * (a < r ? a / r * 20.0 : 20.0 + (a - r) / (27.0 - r) * 7.0);
}
vec4 tanqueVertical(vec2 p, vec3 fundo) {
    float r = min(li.raio, 20.0), livre = r * 0.90;
    vec2 m = p;
    if (p.y < 484.0) m.x = vasoBitola(p.x, r);
    if (p.x < -95.0) m.y = 100.0 + vasoBitola(p.y - 100.0, r);
    vec4 q = vasoImagem(m, Q_TAN, U_TAN, PX_TAN);
    if (q.a <= 0.0) return vec4(0.0);
    vec3 c = vetSobre(fundo, q);
    vec4 g = vasoGuia(m, Q_TAN, C_TAN);
    float d = (g.b * 255.0 - 128.0) / 127.0 * 3.0, onde = smoothstep(-0.3, 0.5, d);
    if (onde > 0.0) {
        float x = p.x / 106.5, baixo = smoothstep(0.10, 0.05, vs.nivel), gas = smoothstep(0.0, 0.06, vs.antes), puxa = smoothstep(0.0, 0.06, vs.depois);
        float nivel = 12.0 + 440.0 * vs.nivel + 0.8 * sin(p.x * 0.05 + vs.t * 1.4) + 0.5 * sin(p.x * 0.11 - vs.t * 2.0) + 1.5 * baixo * sin(p.x * 0.16 - vs.t * 6.0) * smoothstep(40.0, -70.0, p.x);
        // Na falta de gas o nivel sobe e desce em volta da ponta do pescador: quando ela descobre, entra vapor, e o golpe sobe pelo tubo
        nivel += baixo * 5.0 * sin(vs.t * 1.1) + (1.0 - baixo) * 2.0 * sin(vs.t * 0.35) - baixo * 5.0 * exp(-pow(p.x / 17.0, 2.0));
        vec3 rubi = vec3(1.0, 0.07, 0.05), o;
        if (int(g.a * 255.0 / 40.0 + 0.5) == V_TUBO) {  // pescador, em corte: o liquido sobe com o cobre atras
            vec2 u = vec2(p.x * 0.16, (p.y - vs.t * 95.0) * 0.022);
            float n = onda(u) * 0.6 + onda(u * 2.3) * 0.4, z = sqrt(max(0.0, 1.0 - p.x * p.x / (r * r)));
            o = mix(c * (rubi * 1.2 + 0.10), rubi * (0.38 + 0.55 * z), 0.62) * (0.70 + 0.55 * n) + vec3(1.0, 0.6, 0.5) * smoothstep(0.66, 0.90, n) * 0.35;
            vec3 b = gota(vec2(p.x, p.y - vs.t * 95.0), 9.0, 0.75, 1.0, 3.6);  // vapor puxado junto quando o nivel chega na ponta
            float leva = mix(1.0, smoothstep(0.45, -0.35, sin((vs.t - (p.y + 0.16 * p.x * p.x - 16.0) / 95.0) * 1.1)), baixo);
            o = mix(o, QUENTE * 0.9 + vec3(0.45, 0.35, 0.25) * smoothstep(-0.2, -0.9, b.z), smoothstep(vs.ponto, -vs.ponto, b.x) * puxa * leva * 0.90);
            o = mix(o, mix(c, QUENTE, 0.55) * (0.7 + 0.5 * z), puxa * baixo * leva * smoothstep(0.50, 0.60, onda(vec2(4.0, (p.y + 0.16 * p.x * p.x - vs.t * 95.0) * 0.035))) * 0.75);  // e bolsoes maiores
        } else if (p.x < -95.0 && abs(p.y - 100.0) < r) {  // entrada lateral
            vec2 u = vec2((p.x - vs.t * 80.0) * 0.03, p.y * 0.2);
            o = mix(c * (rubi * 1.2 + 0.1), rubi * 0.8, 0.62) * (0.65 + 0.6 * onda(u));
            o = mix(o, QUENTE, gas * smoothstep(0.45, 0.62, onda(u + 7.0)) * 0.7);
        } else {
            const vec3 TOM = vec3(0.62, 0.61, 0.62);
            vec3 aco = vasoAco(x, p.y, TOM);
            aco *= 1.0 - 0.55 * exp(-pow((p.x + 26.0) / 11.0, 2.0)) * step(16.0, p.y);  // sombra do pescador
            float s = p.x + 97.0;
            if (p.y < nivel) {
                o = vasoTransparente(TOM, rubi, x, (nivel - p.y) * 0.65, p * 0.72);
                // O que chega entra em jato por baixo da superficie, abre e se perde no liquido
                float meia = 9.0 + 0.24 * s, y = p.y - 100.0 + 0.0012 * s * s, jato = exp(-pow(y / meia, 2.0)) * smoothstep(0.0, 6.0, s) * exp(-s / 60.0) * (1.0 - baixo);
                float n = ondas(vec2(s * 0.040 - vs.t * 2.4, y / meia * 2.2 + 0.6 * ondas(vec2(s * 0.03 - vs.t, 3.0))));
                o += vec3(1.0, 0.45, 0.35) * jato * smoothstep(0.38, 0.75, n) * 0.75;
                // e e puxado para a ponta do pescador
                vec2 k = p - vec2(0.0, 14.0);
                float l = length(k), roda = atan(k.y, k.x);
                o += vec3(1.0, 0.45, 0.35) * exp(-l / 17.0) * smoothstep(0.45, 0.80, onda(vec2(roda * 4.0, l * 0.10 + vs.t * 2.8))) * 0.60;
                vec3 b = gota(vec2(p.x + 2.0 * sin(p.y * 0.06 + vs.t * 1.5), p.y - vs.t * 34.0), 15.0, 0.07 + 0.45 * baixo + 0.25 * gas * smoothstep(80.0, 0.0, s), 0.5, 2.0);
                o += vec3(1.0, 0.85, 0.8) * smoothstep(vs.ponto, -vs.ponto, abs(b.x + 0.35) - 0.35) * 0.40;
            } else {
                // Vapor quente parado em cima: quase nao se ve; o que condensa no aco escorre
                float nevoa = ondas(vec2(p.x * 0.012 - vs.t * 0.07, p.y * 0.016 + vs.t * 0.04));
                o = aco * vec3(1.06, 0.97, 0.90) + QUENTE * (0.06 + 0.06 * smoothstep(0.2, 0.9, nevoa)) * (0.4 + 0.6 * sqrt(max(0.0, 1.0 - x * x)));
                float col = floor(p.x / 9.0), sorte = sorteio(vec2(col, 5.0)), desce = fract(vs.t * (0.03 + 0.05 * sorte) + sorte * 7.0), topo = mix(446.0, nivel, desce * desce);
                vec2 u = vec2(p.x - (col + 0.3 + 0.4 * sorteio(vec2(col, 8.0))) * 9.0, p.y - topo);
                float gt = step(sorte, 0.45) * max(smoothstep(1.5 + vs.ponto, 1.5 - vs.ponto, length(u * vec2(1.0, 0.7))), 0.35 * smoothstep(0.8, 0.2, abs(u.x)) * step(0.0, u.y) * smoothstep(60.0, 0.0, u.y));
                o = mix(o, vec3(1.0, 0.42, 0.34), gt * 0.75);
                // Nivel abaixo da entrada: o liquido cai em arco, quebra e respinga
                float arco = 100.0 - 0.040 * s * s, incl = 1.0 / sqrt(1.0 + 0.0064 * s * s), a = abs(p.y - arco) * incl, fio = livre * (0.92 - 0.0065 * s) * (0.85 + 0.3 * onda(vec2(s * 0.08 - vs.t * 5.0, 2.0)));
                float cai = onda(vec2((p.y - arco) * 0.25, s * 0.06 - vs.t * 4.5));
                o = mix(o, mix(aco * rubi * 1.6, rubi, 0.65) * (0.60 + 0.70 * cai) + pow(cai, 5.0) * 0.7, smoothstep(fio + vs.ponto, fio - vs.ponto, a) * step(0.0, s) * step(s, 54.0) * 0.95);
                vec3 b = gota(vec2(p.x * 0.9, p.y - 10.0 * abs(sin(vs.t * 3.0 + floor(p.x / 7.0)))), 7.0, 0.6, 0.5, 1.5);
                o = mix(o, rubi * 1.1 + 0.1, smoothstep(vs.ponto, -vs.ponto, b.x) * baixo * exp(-pow((s - 48.0) / 20.0, 2.0)) * smoothstep(nivel + 30.0, nivel, p.y));
                o = vasoSuperficie(o, p, nivel, x, 11.0, rubi, baixo);
            }
            o = vasoReflexo(o, x);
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
