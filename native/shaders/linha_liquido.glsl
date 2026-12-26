// Filtro secador e visor de liquido da tela em escala: a vista do tecnico e, embaixo, o corte. Uma forma so cobre as
// duas pecas e o tubo entre elas, 1,8 vez maiores que o resto. As imagens saem dos modelos em CadQuery/Blender
// (modelagem/linha_liquido); fase, umidade e obstrucao vem da cena (BCCT). Manchas, veios, frente de agua no nucleo e
// o caminho dentro das pecas (campo-guia) sao ILUSTRATIVOS: nao e simulacao de escoamento nem de adsorcao.
// Medidas em milimetros da peca real: x no sentido do fluxo, zero na face de entrada do filtro; y para cima.
#include "linha_liquido_atlas.glsl"

layout(set = 0, binding = 4) uniform sampler2D linhaCor;    // cor ja multiplicada pelo alfa
layout(set = 0, binding = 5) uniform sampler2D linhaDados;  // normal x, normal z, espessura livre, grupo da peca
layout(set = 0, binding = 6) uniform sampler2D linhaCampo;  // tempo de transito, linha de corrente, avanco no nucleo ou fundo, topo

const vec4 QF = vec4(-20.0, 121.4, -30.0, 30.0), QV = vec4(-60.0, 60.0, -10.5, 16.5), QT = vec4(-60.0, 60.0, -15.0, 15.0);
const float XV = 218.0;  // centro do visor
const float FIM_FILTRO = 121.4, T1 = 20.0 + TAU_FILTRO, T2 = T1 + XV - 60.0 - FIM_FILTRO, T3 = T2 + TAU_VISOR;
const vec3 LIQUIDO = vec3(0.90, 0.07, 0.06), VAPOR = vec3(1.0, 0.55, 0.20), COBRE = vec3(0.80, 0.40, 0.23);
const float R_TUBO = 4.77, R_LIVRE = 3.95;  // tubo de 3/8 pol. entre as pecas
const int NUCLEO = 3, MANTA = 2, FOSCA = 1;  // grupo: nucleo ou papel, manta ou vidro, suporte ou etiqueta

/** O que a cena diz das pecas, e a camera. */
struct Linha {
    float antes, depois;       // parcela de vapor antes e depois do filtro
    float umido, saturado, obstruido, gelo;
    bool filtro, visor;        // pecas presentes
    vec2 luz;                  // muda com a camera: os brilhos andam
    float t, ponto;            // relogio (mm) e milimetros por pixel
    float lodF, lodV;
    float raio;                // do tubo do circuito, na escala da peca
};
Linha li;

vec2 uvDe(vec2 p, vec4 q) { return vec2((p.x - q.x) / (q.y - q.x), 1.0 - (p.y - q.z) / (q.w - q.z)); }
bool naVista(vec2 u) { return u.x > 0.002 && u.x < 0.998 && u.y > 0.004 && u.y < 0.996; }
vec4 corDe(vec4 v, vec2 u, float lod) {
    vec4 c = textureLod(linhaCor, v.xy + u * v.zw, lod);
    return vec4(c.rgb / max(c.a, 1e-3), c.a);
}
vec3 dadosDe(vec4 v, vec2 u, float lod) { return textureLod(linhaDados, v.xy + u * v.zw, max(lod - 1.0, 0.0)).rgb; }
int grupoDe(vec4 v, vec2 u) {
    float g = texelFetch(linhaDados, ivec2((v.xy + u * v.zw) * vec2(textureSize(linhaDados, 0))), 0).a;
    return g > 0.8 ? NUCLEO : g > 0.45 ? MANTA : g > 0.15 ? FOSCA : 0;
}
vec4 campoDe(vec4 v, vec2 u) { return textureLod(linhaCampo, v.xy + u * v.zw, 0.0); }

/** Brilho que acompanha a luz movel, somado a luz fixa da imagem. */
vec3 brilho(vec3 c, vec3 d, float forca) {
    vec2 n = (d.xy - 0.502) * 2.0;
    vec3 N = vec3(n, sqrt(max(0.0, 1.0 - dot(n, n))));
    vec3 H = normalize(normalize(vec3(li.luz.x * 0.9, 0.45 + li.luz.y * 0.7, 0.8)) + vec3(0, 0, 1));
    float e = max(dot(N, H), 0.0), liso = smoothstep(0.0, 0.10, dot(n, n));  // face plana de corte nao brilha
    return c * (1.0 + liso * forca * (0.16 * pow(e, 9.0) - 0.04)) + liso * forca * (c * 0.55 * pow(e, 60.0) + 0.07 * pow(e, 220.0));
}

/** Parcela de vapor local: bolsoes irregulares esticados no sentido do fluxo, nunca bolhas redondas. */
float vazio(float a, float u) {
    if (a < 0.004) return 0.0;
    if (a > 0.97) return 1.0;
    return clamp(a * (0.15 + 1.75 * smoothstep(0.22, 0.78, ondas(vec2(u / 26.0, 1.7)))), 0.0, 0.97);
}

/** Fluido visto de lado. tau: transito; psi: linha de corrente; base e topo da regiao; espessura em mm. */
vec3 fluidoDeLado(vec3 atras, vec2 p, float tau, float psi, float base, float topo, float espessura, float a, float raio) {
    bool larga = raio > 20.0;  // dentro da carcaca
    float u = tau - li.t, al = larga ? a : vazio(a, u), alto = max(topo - base, 0.1), h = (p.y - base) / alto;
    float n = ondas(vec2(u / 13.0, psi * 2.6)), fio = onda(vec2(u / 19.0 + n * 0.7, psi * 7.0));
    float prof = clamp(espessura / raio, 0.0, 1.0), som = 0.30 + 0.62 * prof;
    vec3 liq = mix(atras * vec3(1.05, 0.16, 0.12), LIQUIDO * som, 0.62) * (0.80 + 0.55 * n);
    liq += vec3(1.0, 0.28, 0.18) * pow(fio, 4.0) * 0.50 * som + vec3(1.0, 0.55, 0.45) * sino(h - 0.80, 0.077) * 0.13 * (0.5 + n);
    if (al <= 0.0) return liq;
    vec3 vap = mix(atras * vec3(1.1, 0.72, 0.42), VAPOR * (0.38 + 0.50 * prof), 0.46)
             + vec3(1.0, 0.70, 0.36) * (ondas(vec2(u / 8.0, psi * 3.4 + n)) - 0.45) * 0.40;
    if (al >= 1.0) return vap;
    float uc = larga ? p.x - li.t * 0.35 : u;  // na carcaca larga a superficie anda devagar e por igual
    float crespo = (ondas(vec2(uc / 5.5, 2.3)) - 0.5) * 0.16 + (onda(vec2(uc / 2.1, 8.1)) - 0.5) * 0.05;
    float d = (h - (1.0 - al) + crespo * min(1.0, al * 5.0)) * alto;
    // Pedacos de vapor arrastados logo abaixo da superficie
    float k = ondas(vec2(uc / 3.4, h * 5.0 + uc * 0.05)) + 0.22 * smoothstep(-3.6, 0.0, d) - 0.13;
    float arrasto = larga ? 0.0 : smoothstep(0.60, 0.70, k) * step(d, 0.0) * smoothstep(0.02, 0.15, al);
    vec3 c = mix(liq, vap, max(smoothstep(-0.12, 0.12, d), arrasto * 0.72));
    return c + vec3(1.0, 0.86, 0.66) * (exp(-abs(d) * 5.5) * 0.75 + arrasto * (1.0 - smoothstep(0.0, 0.09, abs(k - 0.655))) * 0.45);
}

vec3 cobrePorDentro(float n) {
    return COBRE * (0.30 + 0.35 * sqrt(max(0.0, 1.0 - n * n))) + vec3(1.0, 0.6, 0.4) * pow(max(0.0, 1.0 - abs(n + 0.5) * 3.0), 3.0) * 0.25;
}
/** Cobre por fora, com `opaco` de 0 a 1; `raio` cresce na luva de reducao. */
vec3 cobrePorFora(vec3 fundo, float y, float raio, float opaco) {
    float n = y / raio;
    if (abs(n) > 1.0) return fundo;
    float faixa = pow(max(0.0, 1.0 - abs(n - 0.42 - li.luz.y * 0.2) * 3.2), 3.0) + 0.5 * pow(max(0.0, 1.0 - abs(n + 0.55) * 5.0), 3.0);
    return mix(fundo, COBRE * (0.22 + 0.55 * sqrt(1.0 - n * n)) + vec3(1.0, 0.74, 0.58) * faixa * 0.55, opaco);
}
/** Opacidade de uma parede redonda que fica transparente: a borda segura mais. */
float parede(float n, float abre) { return 1.0 - abre * (1.0 - 0.55 * pow(1.0 - sqrt(max(0.0, 1.0 - n * n)), 2.0)); }

/** Meia secao com o fluido. `vf`: vista do filtro em uso (cortada, ou inteira dentro da carcaca transparente). */
vec3 secao(vec2 p, vec3 base, vec4 vf) {
    vec3 col = base;
    vec2 pv = vec2(p.x - XV, p.y), uf = uvDe(p, QF), uv = uvDe(pv, QV);
    bool noFiltro = li.filtro && naVista(uf), noVisor = li.visor && naVista(uv);
    bool noTubo = li.filtro ? p.x < -9.5 || p.x > 111.9 : true;
    if (li.visor) noTubo = noTubo && abs(pv.x) > 51.5;
    float a = p.x < 50.0 ? li.antes : li.depois;
    float parte = 0.0, tau = 0.0, psi = 0.0, fundo = -R_LIVRE, topo = R_LIVRE, espessura = 0.0, raio = R_LIVRE;
    if (noFiltro) {
        vec4 c = corDe(vf, uf, li.lodF), k = campoDe(CF, vec2(uf.x, abs(p.y) / 30.0));
        vec3 d = dadosDe(vf, uf, li.lodF);
        int g = grupoDe(vf, uf);
        col = mix(col, brilho(c.rgb, d, g == NUCLEO ? 0.0 : g == MANTA ? 0.15 : 0.8), c.a);
        a = mix(li.antes, li.depois, smoothstep(0.15, 0.95, k.b));
        tau = k.r + 20.0;
        psi = k.g * (p.y < 0.0 ? -1.0 : 1.0);
        topo = k.a;
        fundo = -k.a;
        espessura = d.b * 25.5;
        raio = 25.0;
        bool naConexao = abs(p.y) < R_TUBO;
        if (naConexao && (p.x < 2.6 || p.x > 98.8)) raio = R_LIVRE;
        if (naConexao && p.x > 98.8) tau = T1 + p.x - FIM_FILTRO;
        parte = smoothstep(0.10, 0.32, espessura) * step(abs(p.y), 25.2);
        if (p.x < -7.0 || p.x > 109.4) parte *= step(abs(p.y), 4.8);
        if (g >= MANTA && parte < 0.5) {
            float nivel = smoothstep(-2.0, 2.0, p.y - mix(-23.0, 23.0, 1.0 - a)) * step(0.004, a);
            vec3 molhado = mix(LIQUIDO, VAPOR, nivel);
            if (g == NUCLEO) {  // molhado, com a frente de agua adsorvida e a sujeira na entrada
                float grao = ondas(p * 1.7), corre = ondas(vec2((k.r + 20.0 - li.t) / 12.0, psi * 9.0));
                col = col * mix(vec3(0.92), molhado * 1.1 + 0.16, 0.40) + molhado * pow(corre, 3.0) * 0.42;
                float ate = li.saturado * 1.12 - 0.04, onde = k.b + (grao - 0.5) * 0.16;
                col = mix(col, vec3(0.10, 0.38, 0.95) * (0.45 + 0.9 * c.g), smoothstep(ate + 0.05, ate - 0.05, onde) * 0.62);
                col += vec3(0.3, 0.6, 1.0) * exp(-abs(onde - ate) * 38.0) * 0.28 * step(0.01, li.saturado);
                float suja = smoothstep(0.0, 0.05, li.obstruido * 0.16 * (1.1 - 0.2 * grao) - k.b - (ondas(p * 3.1) - 0.5) * 0.05);
                col = mix(col, vec3(0.085, 0.060, 0.045) * (0.6 + grao), suja * 0.92);
            } else {
                col *= mix(vec3(1.0), molhado + 0.25, 0.42);
                col = mix(col, vec3(0.12, 0.09, 0.07), smoothstep(0.62, 0.40, ondas(p * vec2(5.0, 1.4))) * li.obstruido * 0.55);
            }
        }
    }
    if (noVisor) {
        vec4 c = corDe(VC, uv, li.lodV), k = campoDe(CV, vec2(uv.x, 1.0 - uv.y));
        vec3 d = dadosDe(VC, uv, li.lodV);
        int g = grupoDe(VC, uv);
        vec3 b = brilho(c.rgb, d, g == NUCLEO || g == FOSCA ? 0.1 : 0.9);
        if (g == NUCLEO) b = mix(vec3(0.16, 0.72, 0.20), vec3(0.98, 0.80, 0.05), li.umido) * (0.55 + 0.5 * c.g);
        if (g == MANTA) {  // vidro
            float faixa = smoothstep(0.55, 0.0, abs(fract((pv.x + pv.y * 0.7) / 19.0 - li.luz.x * 0.35 + 0.2) - 0.5));
            b = b * vec3(0.86, 0.96, 1.0) * 0.80 + vec3(0.45, 0.62, 0.75) * faixa * 0.12;
            b += mix(LIQUIDO, VAPOR, li.depois) * (1.0 - smoothstep(6.6, 9.4, pv.y)) * 0.14;
        }
        col = mix(col, b, c.a);
        tau = mix(T2 + k.r, T3 + pv.x - 60.0, smoothstep(16.0, 48.0, pv.x));
        psi = k.g;
        fundo = k.b;
        topo = k.a;
        espessura = d.b * 25.5;
        raio = abs(pv.x) < 7.0 ? 7.0 : R_LIVRE;
        parte = smoothstep(0.08, 0.26, espessura) * step(pv.y, 6.6) * step(-7.1, pv.y)
              * (abs(pv.x) < 7.0 ? 1.0 : smoothstep(0.12, 0.02, abs(pv.y) - (abs(pv.x) < 16.2 ? 3.9 : topo)));
    }
    if (noTubo) {
        parte = 0.0;
        if (abs(p.y) < R_LIVRE) {
            col = cobrePorDentro(p.y / R_TUBO);
            espessura = sqrt(max(0.0, 15.6 - p.y * p.y));
            parte = 1.0;
            psi = p.y / R_LIVRE;
            fundo = -R_LIVRE;
            topo = R_LIVRE;
            raio = R_LIVRE;
            tau = p.x < 0.0 ? p.x + 40.0 : p.x < XV ? T1 + p.x - FIM_FILTRO : T3 + p.x - XV - 60.0;
        } else if (abs(p.y) < R_TUBO) col = vec3(0.93, 0.62, 0.47) * (0.93 + 0.07 * onda(p * vec2(3.0, 9.0)));
    } else if (parte > 0.5 && ((noVisor && abs(pv.x) > 16.2) || (noFiltro && (p.x < 0.0 || p.x > 101.4)))) col = cobrePorDentro(p.y / R_TUBO);
    if (parte <= 0.0) return col;
    return mix(col, fluidoDeLado(col, p, tau, psi, fundo, topo, max(espessura, 0.4), a, raio), parte);
}

/** O filtro e o tubo por fora; `abre` de 0 a 1 deixa a parede transparente. */
vec3 porFora(vec2 p, vec3 base, float abre) {
    if (!li.filtro || p.x < -19.0 || p.x > 120.4) return cobrePorFora(base, p.y, R_TUBO, parede(p.y / R_TUBO, abre));
    vec2 u = uvDe(p, QF);
    if (!naVista(u)) return base;
    vec4 c = corDe(FF, u, li.lodF);
    vec3 d = dadosDe(FF, u, li.lodF);
    vec2 n = (d.xy - 0.502) * 2.0;
    float nz = sqrt(max(0.0, 1.0 - dot(n, n)));
    vec3 b = brilho(c.rgb, d, 0.9);
    if (abs(p.x - 30.0) < 13.0) {  // seta do sentido do fluxo
        vec2 s = vec2(p.x - 30.0, p.y);
        float haste = max(abs(s.y) - 1.1, abs(s.x + 3.0) - 9.0), ponta = max(abs(s.y) * 0.9 + (s.x - 6.0) * 0.75 - 4.2, 6.0 - s.x);
        b = mix(b, vec3(0.86, 0.89, 0.93) * (0.55 + 0.45 * nz), smoothstep(li.ponto, -li.ponto, min(haste, ponta)));
    }
    if (li.gelo > 0.0) {  // geada: mais grossa na saida, onde a queda de pressao esfria
        float g = nuvem(p * 0.21) * 0.6 + ondas(p * 1.4) * 0.4, onde = smoothstep(15.0, 95.0, p.x) * 0.55 + 0.45 * (1.0 - nz);
        b = mix(b, vec3(0.86, 0.94, 1.0) * (0.62 + 0.5 * g), li.gelo * clamp(smoothstep(0.75, 0.30, g - onde * 0.55 + 0.12), 0.0, 1.0) * 0.86);
    }
    return mix(base, b, c.a * (1.0 - abre * (1.0 - 0.60 * pow(1.0 - nz, 1.6))));
}

/** Fluido olhado de cima: o vapor aparece em manchas. */
vec3 deCima(vec3 fundo, float transito, float psi, float y, float luz) {
    float u = T2 + transito - li.t, n = ondas(vec2(u / 10.0, psi * 2.6)), fio = onda(vec2(u / 15.0 + n, psi * 6.0)), a = li.depois;
    vec3 liq = (fundo * vec3(1.05, 0.20, 0.13) + LIQUIDO * 0.24) * (0.62 + 0.62 * n) * luz + vec3(1.0, 0.42, 0.30) * pow(fio, 4.0) * 0.55 * luz;
    if (a <= 0.004) return liq;
    vec3 vap = fundo * vec3(1.08, 0.74, 0.44) * luz + VAPOR * 0.16 + vec3(1.0, 0.72, 0.40) * (ondas(vec2(u / 7.0, psi * 3.0 + n)) - 0.48) * 0.40;
    if (a > 0.97) return vap;
    float al = min(1.0, vazio(a, u) * 0.75 + a * 0.55);
    vec2 w = vec2(u / 6.2, y / 3.1);
    w += (vec2(ondas(w * 1.3 + 3.0), ondas(w * 1.3 + 9.0)) - 0.5) * 1.1;
    float g = ondas(w) + (al - 0.50) * 0.62, lado = onda(w + vec2(0.18, 0.22)) - onda(w - vec2(0.18, 0.22));
    vec3 c = mix(liq, vap, smoothstep(0.50, 0.54, g));
    return (c + vec3(1.0, 0.90, 0.74) * exp(-abs(g - 0.52) * 30.0) * (0.45 + 0.9 * clamp(lado * 2.0, 0.0, 1.0))) * (1.0 - 0.35 * exp(-abs(g - 0.47) * 26.0));
}

/** Dentro do corpo do visor, com a metade de cima retirada. */
vec3 dentroDoVisor(vec2 q, vec3 base) {
    float parte, transito, psi = q.y / R_LIVRE;
    vec3 col;
    if (abs(q.x) > 59.5) {
        col = abs(q.y) < R_LIVRE ? cobrePorDentro(q.y / R_TUBO) : base;
        parte = step(abs(q.y), R_LIVRE);
        transito = q.x < 0.0 ? q.x + 60.0 : TAU_TOPO + q.x - 60.0;
    } else {
        vec2 u = uvDe(q, QT);
        vec4 c = corDe(VB, u, li.lodV), k = campoDe(CT, vec2(u.x, 1.0 - u.y));
        vec3 d = dadosDe(VB, u, li.lodV);
        col = mix(base, brilho(c.rgb, d, 0.8), c.a);
        transito = mix(k.r, TAU_TOPO + q.x - 60.0, smoothstep(16.0, 48.0, q.x));
        psi = k.g;
        parte = smoothstep(0.02, 0.10, d.b * 25.5) * c.a;
    }
    if (parte <= 0.0) return col;
    return mix(col, deCima(col * 0.9 + 0.05, transito, psi, q.y, 0.62 + 0.42 * sqrt(max(0.0, 1.0 - q.y * q.y / 15.6))), parte);
}

/** O que o tecnico ve, olhando pelo vidro do visor. */
vec3 peloVidro(vec2 p, vec3 base, float abre) {
    vec2 q = vec2(p.x - XV, p.y);
    float r = length(q);
    if (abs(q.y) > 14.8) return base;
    vec3 den = abre > 0.01 && r > 8.0 ? dentroDoVisor(q, base) : base;
    if (abs(q.x) > 59.5) return cobrePorFora(den, p.y, R_TUBO, parede(p.y / R_TUBO, abre));
    vec2 u = uvDe(q, QT);
    vec4 c = corDe(VT, u, li.lodV);
    vec3 d = dadosDe(VT, u, li.lodV);
    vec2 n = (d.xy - 0.502) * 2.0;
    float nz = sqrt(max(0.0, 1.0 - dot(n, n)));
    vec3 col = mix(den, brilho(c.rgb, d, 0.9), c.a * (1.0 - abre * (1.0 - 0.60 * pow(1.0 - nz, 1.6)) * smoothstep(8.8, 10.6, r)));  // o aro do vidro fica
    if (r > 8.86) return col;
    // Refracao simplificada: cada profundidade desliza conforme o angulo de visada (ilustrativo)
    vec2 inclina = li.luz * vec2(1.0, 0.8), qi = q + inclina * 0.55, qf = q + inclina * 1.9;
    float ri = length(qi), rf = length(qf);
    if (ri > 7.02) {
        col = textureLod(linhaCor, ET.xy + (qi / 20.4 * vec2(1, -1) + 0.5) * ET.zw, li.lodV).rgb * (0.80 + 0.25 * smoothstep(10.0, 7.0, ri));
    } else if (ri < 3.37) {
        col = corDe(VT, uvDe(qi, QT), li.lodV).rgb * 0.92;
        if (ri < 2.5) {
            col = mix(vec3(0.10, 0.66, 0.20), vec3(0.99, 0.80, 0.04), li.umido);
            col *= (0.82 + 0.28 * ondas(qi * 7.0)) * (0.82 + 0.18 * smoothstep(2.5, 1.4, ri));
        }
    } else {
        vec3 fundo = corDe(VT, uvDe(normalize(qf + 1e-5) * clamp(rf, 3.7, 6.9), QT), li.lodV).rgb;
        fundo *= 0.55 + 0.45 * smoothstep(5.2, 3.2, abs(qf.y));  // o canal do tubo e mais fundo no centro
        vec4 k = campoDe(CT, vec2(0.5 + qf.x / 120.0, 0.5 + qf.y / 30.0));
        col = deCima(fundo, k.r, k.g, qi.y, 0.55 + 0.6 * smoothstep(-6.0, 6.0, qi.y - qi.x * 0.4));
        col *= mix(0.45, 1.0, smoothstep(7.0, 5.7, ri)) * (1.0 - 0.45 * exp(-(ri - 3.37) * 2.2));  // sombras da borda e do suporte
    }
    // Vidro: reflexos que andam, aro escuro e brilho na borda
    vec2 g = q - li.luz * vec2(3.2, 2.4);
    float janela = smoothstep(0.35, 0.0, max(abs(g.x + 3.6 + g.y * 0.25) - 1.5, abs(g.y - 4.6) - 1.0));
    float arco = smoothstep(0.5, 0.0, abs(length(q - li.luz * 0.8) - 7.9))
               * smoothstep(-0.1, 0.9, dot(normalize(q + 1e-5), normalize(vec2(-0.55 - li.luz.x, 0.85 - li.luz.y))));
    col = col * vec3(0.95, 0.99, 0.98) + vec3(0.80, 0.90, 1.0) * (janela * 0.26 + arco * 0.42);
    return col * mix(1.0, 0.35, smoothstep(8.45, 8.86, r));
}

/** `p` na peca; `escala`: mm do mundo por mm da peca; `corte`: a vista de baixo, que surge ao aproximar. */
vec4 linhaLiquido(vec2 p, float escala, bool corte, vec3 fundo) {
    if (textureSize(linhaCor, 0).x < 2) return vec4(0.0);  // sem as imagens, fica o desenho simples de baixo
    float perto = smoothstep(1.8, 3.0, pc.camera.w);
    li.ponto = 1000.0 / (pc.view.z * escala);
    li.lodF = max(0.0, log2(FILTRO_PX * li.ponto));
    li.lodV = max(0.0, log2(VISOR_PX * li.ponto));
    li.t = mod(pc.view.w * 48.0, 26000.0);
    if (corte) {
        float alfa = perto * smoothstep(-26.0, -20.0, p.x) * smoothstep(284.0, 278.0, p.x);
        float alto = abs(p.x - XV) < 60.0 && li.visor ? 16.6 : p.x > -20.0 && p.x < FIM_FILTRO && li.filtro ? 30.0 : R_TUBO;
        if (alfa <= 0.0 || abs(p.y) > alto) return vec4(0.0);
        return vec4(secao(p, fundo, FC), alfa);
    }
    // Entre o tubo do circuito e a conexao da peca, uma luva de reducao de cobre
    float e0 = max(-32.0, li.raio - 48.7), e1 = min(288.0, 305.8 - li.raio);  // nao entra na curva do tubo grosso
    if (p.x < e0 || p.x > e1) return vec4(0.0);
    if (p.x < -20.0 || p.x > 280.0) {
        float k = p.x < 0.0 ? smoothstep(min(e0 + 3.0, -23.5), -23.0, p.x) : 1.0 - smoothstep(283.0, max(e1 - 3.0, 283.5), p.x);
        float r = mix(li.raio, R_TUBO + 0.9, k), solda = p.x < 0.0 ? abs(p.x + 21.0) : abs(p.x - 281.0);
        if (abs(p.y) > r + li.ponto) return vec4(fundo, 1.0);
        vec3 c = cobrePorFora(fundo, p.y, r, 1.0) * mix(1.0, 0.72, smoothstep(1.2, 0.0, solda));
        return vec4(mix(c, fundo, smoothstep(r - li.ponto, r, abs(p.y))), 1.0);
    }
    float abre = perto * 0.85 * smoothstep(3.0, 14.0, abs(p.x - XV + 75.0));  // o cobre fica opaco onde a vista muda de lado para cima
    if (li.visor && p.x > XV - 75.0) return vec4(peloVidro(p, fundo, abre), 1.0);
    return vec4(porFora(p, abre > 0.01 ? secao(p, fundo, FM) : fundo, abre), 1.0);
}
