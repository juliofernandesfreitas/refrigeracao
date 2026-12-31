// Pressostatos de alta KP5 e ACB da tela "Fora de escala". De longe, a vista externa; ao aproximar, o corte. As imagens
// saem do modelo em CadQuery/Blender (modelagem/pressostatos). Desarme e rearme sao os do regulador de pressao; quem decide
// se o contato abre e a interface. Cursos, faisca e pontos da corrente sao ILUSTRATIVOS: sem forca, corrente ou tempo real.
// Milimetros da peca real: x para a direita, z para cima.
#include "pressostatos_atlas.glsl"

layout(set = 0, binding = 11) uniform sampler2D pressoCor;  // cor ja multiplicada pelo alfa

float prPonto;  // milimetros por pixel

vec4 prImagem(vec2 p, vec4 q, vec4 r, float px) {
    vec2 u = vetUv(p, q);
    return vetDentro(u) ? textureLod(pressoCor, r.xy + u * r.zw, max(0.0, log2(px * prPonto))) : vec4(0.0);
}
/** Desfaz o giro horario de `g` graus em torno de `c`. */
vec2 prGiro(vec2 p, vec2 c, float g) {
    float a = radians(g), co = cos(a), se = sin(a);
    vec2 d = p - c;
    return c + vec2(d.x * co - d.y * se, d.x * se + d.y * co);
}
/** Mola ou fole: o que ia de a ate b agora vai de na ate nb. */
vec2 prEstica(vec2 p, float a, float b, float na, float nb) { return vec2(p.x, a + (p.y - na) * (b - a) / (nb - na)); }

/** Gas parado sob pressao: so a cor muda. */
vec3 prGas(vec3 c, float dentro, float pressao) {
    float f = clamp(pressao / 35.0, 0.0, 1.0);
    return mix(c, vec3(1.0, 0.62 - 0.47 * f, 0.26 - 0.18 * f), dentro * (0.30 + 0.45 * f));
}
float prCaixa(vec2 p, float x0, float x1, float z0, float z1) {
    vec2 d = max(vec2(x0, z0) - p, p - vec2(x1, z1));
    return 1.0 - smoothstep(-prPonto, prPonto * 0.5, max(d.x, d.y));
}
vec3 prFaisca(vec3 c, vec2 d, float s) {
    float forca = 4.0 * s * (1.0 - s), r = length(d) / 4.0;
    return c + forca * (vec3(0.9, 0.97, 1.0) * exp(-r * r * 30.0) + vec3(0.35, 0.6, 1.0) * exp(-r * r * 5.0));
}
/** Pontos amarelos andando por um trecho reto; devolve o quanto acende. `l`: onde o trecho comeca. */
float prCorrente(vec2 p, vec2 a, vec2 b, float l, float t) {
    vec2 ab = b - a;
    float L = length(ab), k = clamp(dot(p - a, ab) / (L * L), 0.0, 1.0), d = distance(p, a + ab * k);
    float ao = abs(fract((l + k * L) / 4.0 - t) - 0.5) * 4.0;
    return smoothstep(0.75, 0.35, length(vec2(d, ao)));
}
const vec3 CORRENTE = vec3(1.0, 0.93, 0.25);

vec3 kp5Corte(vec2 p, vec3 c, float pressao, float desarme, float dif, float s, float t) {
    float sobe = 1.2 * s, porca = 3.0 - 8.0 * (desarme - 8.0) / 24.0, h = 4.0 * (dif - 1.8) / 4.2;
    vec2 sob = p - vec2(0.0, sobe), mola = prEstica(p, 13.05, 47.55, 13.0 + sobe, 47.6 + porca), molaDif = prEstica(p, 26.78, 43.22, 26.8, 43.4 + h);
    c = vetSobre(c, prImagem(p, Q_KP5_CORTE, U_KP5_CORTE, PX_KP5));
    c = vetSobre(c, prImagem(sob, Q_KP5_ESTRIBO, U_KP5_ESTRIBO, PX_KP5));
    if (p.y < 16.0) {
        c = vetSobre(c, prImagem(prEstica(p, -5.35, 11.4, -5.35, 11.4 + sobe), Q_KP5_FOLE, U_KP5_FOLE, PX_KP5));
        c = prGas(c, max(prCaixa(p, 22.2, 26.8, -28.6, -4.6), prCaixa(p, 20.0, 29.0, -4.8, 10.8 + sobe)), pressao);
    }
    c = vetSobre(c, prImagem(mola, Q_KP5_MOLA, U_KP5_MOLA, PX_KP5));
    c = vetSobre(c, prImagem(molaDif, Q_KP5_MOLA_DIF, U_KP5_MOLA_DIF, PX_KP5));
    c = vetSobre(c, prImagem(p - vec2(0.0, porca), Q_KP5_PORCA, U_KP5_PORCA, PX_KP5));
    c = vetSobre(c, prImagem(p - vec2(0.0, h), Q_KP5_PORCA_DIF, U_KP5_PORCA_DIF, PX_KP5));
    c = vetSobre(c, prImagem(prGiro(p, vec2(44.0, 58.4), 3.5214 * s), Q_KP5_BRACO, U_KP5_BRACO, PX_KP5));
    c = vetSobre(c, prImagem(p, Q_KP5_EIXOS, U_KP5_EIXOS, PX_KP5));
    c = vetSobre(c, prImagem(mola, Q_KP5_MOLA_F, U_KP5_MOLA_F, PX_KP5));
    c = vetSobre(c, prImagem(molaDif, Q_KP5_MOLA_DIF_F, U_KP5_MOLA_DIF_F, PX_KP5));
    if (p.x > 50.0) {
        c = vetSobre(c, prImagem(prGiro(p, vec2(74.0, 51.4), 14.0 * (2.0 * s - 1.0)), Q_KP5_GATILHO, U_KP5_GATILHO, PX_KP5));
        float g = 8.0 * (2.0 * s - 1.0);
        vec2 q = prGiro(p, vec2(77.4, 46.6), g);
        c = vetSobre(c, prImagem(q, Q_KP5_CONTATO, U_KP5_CONTATO, PX_KP5));
        // Corrente pela lamina: do comum (1) para o 2 (normal) ou para o 4 (desarmado)
        if (s < 0.02 || s > 0.98) c = mix(c, CORRENTE, prCorrente(q, vec2(77.4, 46.6), vec2(64.0, 46.6), 0.0, t) * 0.95);
        c = prFaisca(c, p - vec2(64.0, 43.6), s);
    }
    return c;
}

vec3 acbCorte(vec2 p, vec3 c, float pressao, float s, float t) {
    float k = 1.0 - 2.0 * s, x = abs(p.x);
    c = vetSobre(c, prImagem(p, Q_ACB_CORTE, U_ACB_CORTE, PX_ACB));
    float arco = 20.6 - 0.9 * (1.0 - (x / 9.3) * (x / 9.3)) * k;  // face de baixo do disco
    float meia = p.y < 9.0 ? 4.9 : p.y < 12.0 ? mix(4.9, 1.6, (p.y - 9.0) / 3.0) : p.y < 16.8 ? 1.6 : 8.2;
    c = prGas(c, smoothstep(prPonto * 0.5, -prPonto, max(x - meia, max(-p.y, p.y - arco))), pressao);
    float kd = abs(k) < 0.02 ? 0.02 : k;
    c = vetSobre(c, prImagem(vec2(p.x, 20.6 + (p.y - 20.6) / kd), Q_ACB_DISCO, U_ACB_DISCO, PX_ACB));
    vec2 mola = prEstica(p, 32.3, 38.0, 32.3 + 1.2 * s, 38.0), q = prGiro(p, vec2(5.4, 31.9), 13.0 * s);
    c = vetSobre(c, prImagem(mola, Q_ACB_MOLA, U_ACB_MOLA, PX_ACB));
    c = vetSobre(c, prImagem(q, Q_ACB_CONTATO, U_ACB_CONTATO, PX_ACB));
    c = vetSobre(c, prImagem(p - vec2(0.0, 1.8 * s), Q_ACB_EIXO, U_ACB_EIXO, PX_ACB));
    c = vetSobre(c, prImagem(mola, Q_ACB_MOLA_F, U_ACB_MOLA_F, PX_ACB));
    if (s < 0.02) c = mix(c, CORRENTE, prCorrente(q, vec2(5.4, 31.9), vec2(-4.0, 31.9), 0.0, t) * 0.95);
    return prFaisca(c, (p - vec2(-4.0, 31.2)) * 1.6, s);
}

/** Ponteiros vermelhos das duas escalas da tampa (as escalas estao na imagem). */
vec3 kp5Ponteiros(vec2 p, vec3 c, float desarme, float dif) {
    float a = prCaixa(p, 14.0, 27.0, 18.55 + 1.125 * (desarme - 8.0), 19.45 + 1.125 * (desarme - 8.0));
    float b = prCaixa(p, 39.0, 45.8, 18.55 + 27.0 * (dif - 1.8) / 4.2, 19.45 + 27.0 * (dif - 1.8) / 4.2);
    return mix(c, vec3(0.84, 0.18, 0.05), max(a, b));
}

vec4 pressostato(vec2 p, vec3 fundo, bool acb) {
    if (textureSize(pressoCor, 0).x < 2) return vec4(0.0);
    // Regulador: pressao; desarme x 10 x 100 + diferencial x 10 do KP5; estalo do KP5 x 1001 + estalo do ACB, em milesimos
    float decimos = floor(pc.press.y / 100.0), desarme = decimos * 0.1, dif = (pc.press.y - decimos * 100.0) * 0.1;
    float sk = floor(pc.press.z / 1001.0), s = (acb ? pc.press.z - sk * 1001.0 : sk) * 0.001;
    float perto = smoothstep(1.8, 3.0, pc.camera.w), t = mod((pc.view.w + pc.press.w) * 0.8, 4096.0);
    vec4 fora = perto < 1.0 ? (acb ? prImagem(p, Q_ACB_FORA, U_ACB_FORA, PX_ACB * 0.5) : prImagem(p, Q_KP5_FORA, U_KP5_FORA, PX_KP5 * 0.5)) : vec4(0.0);
    vec4 dentro = perto > 0.0 ? (acb ? prImagem(p, Q_ACB_CORTE, U_ACB_CORTE, PX_ACB) : prImagem(p, Q_KP5_CORTE, U_KP5_CORTE, PX_KP5)) : fora;
    vec4 eixos = acb || perto <= 0.0 ? vec4(0.0) : prImagem(p, Q_KP5_EIXOS, U_KP5_EIXOS, PX_KP5);
    float alfa = max(max(fora.a, dentro.a), eixos.a);
    if (alfa <= 0.0) return vec4(0.0);
    vec3 a = vetSobre(fundo, fora), b = a;
    if (!acb && perto < 1.0) a = kp5Ponteiros(p, a, desarme, dif);
    if (perto > 0.0) b = acb ? acbCorte(p, fundo, pc.press.x, s, t) : kp5Corte(p, fundo, pc.press.x, desarme, dif, s, t);
    return vec4(mix(a, b, perto), alfa);
}
