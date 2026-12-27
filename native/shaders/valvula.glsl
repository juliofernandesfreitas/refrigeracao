// Valvula de expansao termostatica (referencia TE2) e bulbo da tela em escala, 1,8 vez maiores que o resto. De longe, a
// vista externa; ao aproximar, o corte. As imagens saem dos modelos em CadQuery/Blender (modelagem/vet). Abertura,
// titulo e oscilacao vem da cena. O movimento das pecas e CINEMATICO: a posicao de cada uma e funcao da abertura.
// Curso, setas de forca, nivel da carga e caminho do fluido (campo-guia) sao ILUSTRATIVOS: sem unidade, vazao ou pressao.
// Medidas em milimetros da peca real: x no sentido da saida, y para cima, zero no cruzamento da haste com a saida.
#include "valvula_atlas.glsl"

layout(set = 0, binding = 7) uniform sampler2D vetCor;    // cor ja multiplicada pelo alfa
layout(set = 0, binding = 8) uniform sampler2D vetCampo;  // direcao x e y, distancia a parede, regiao

const int R_LIQUIDO = 1, R_EXPANDIDO = 2, R_CAMARA = 3, R_CARGA = 4;
const float CURSO = 0.9;  // proposto: a ficha nao informa
const vec3 ALTA_L = vec3(0.88, 0.06, 0.05), ALTA_V = vec3(1.0, 0.55, 0.20), BAIXA_L = vec3(0.09, 0.32, 0.94), BAIXA_V = vec3(0.42, 0.86, 0.98);
const vec3 CARGA = vec3(0.86, 0.16, 0.68);  // fluido do bulbo: cor propria, porque nao e o refrigerante do sistema

struct Vet {
    float antes, depois;  // parcela de vapor que chega e que sai
    float h, t;           // abertura (0 a 1) e calor do bulbo, sem unidade
    float relogio, ponto; // ritmo do fluido e milimetros por pixel
    bool setas;           // so quando a valvula esta regulando
};
Vet vt;

vec2 vetUv(vec2 p, vec4 q) { return vec2((p.x - q.x) / (q.y - q.x), (q.w - p.y) / (q.w - q.z)); }
bool vetDentro(vec2 u) { return all(greaterThan(u, vec2(0.0))) && all(lessThan(u, vec2(1.0))); }
vec4 vetImagem(vec2 p, vec4 q, vec4 r, float px) {
    vec2 u = vetUv(p, q);
    return vetDentro(u) ? textureLod(vetCor, r.xy + u * r.zw, max(0.0, log2(px * vt.ponto))) : vec4(0.0);
}
vec3 vetSobre(vec3 fundo, vec4 c) { return fundo * (1.0 - c.a) + c.rgb; }
vec4 vetGuia(vec2 p, vec4 q, vec4 r) { return textureLod(vetCampo, r.xy + clamp(vetUv(p, q), 0.002, 0.998) * r.zw, 0.0); }
vec2 vetDirecao(vec2 p) { return (vetGuia(p, Q_CV, U_CV).rg * 255.0 - 128.0) / 127.0; }

/** Ruido levado pelo campo-guia: duas fases que se revezam, cada volta com outro desenho, para nao repetir; borrado ao
 *  longo da linha de corrente, para virar fio e nao mancha. `fino`: detalhes por mm em cada direcao. */
vec3 vetLevado(vec2 p, float passo, vec2 fino, float ritmo, float fio) {
    vec3 r = vec3(0.0);
    for (int k = 0; k < 2; k++) {
        float f = vt.relogio * ritmo + float(k) * 0.5, volta = floor(f);
        f -= volta;
        vec2 x = p, o = vec2(volta * 17.3 + float(k) * 41.0, volta * 9.1);
        float d = passo * (f + 0.15) / 3.0;
        for (int i = 0; i < 3; i++) x -= vetDirecao(x) * d;
        vec3 n = vec3(0.0);
        for (int i = 0; i < 9; i++) {
            n += vec3(onda(x * fino + o), onda(x * fino * 1.5 + o + 3.0), onda(x * fino * 0.4 + o + 9.0));
            vec2 v = vetDirecao(x);
            x -= v / max(length(v), 0.25) * fio;
        }
        r += (1.0 - abs(2.0 * f - 1.0)) * clamp((n / 9.0 - 0.5) * vec3(1.9, 2.5, 1.5) + 0.5, 0.0, 1.0);
    }
    return r;
}

vec3 vetVolume(vec3 atras, vec3 cor, float d, float raio, float forca) {
    float z = clamp(d / raio, 0.0, 1.0);
    z = sqrt(1.0 - (1.0 - z) * (1.0 - z));
    return mix(atras * (cor * 1.15 + 0.10), cor * (0.42 + 0.62 * z), forca * (0.55 + 0.45 * z));
}
vec3 vetLiquido(vec3 atras, vec3 n, float d, float raio, vec3 cor) {
    return vetVolume(atras, cor, d, raio, 0.70) * (0.70 + 0.60 * n.x) + vec3(1.0, 0.50, 0.42) * pow(n.y, 4.0) * 0.40;
}
/** `v`: quanto ja e vapor. Os fios de liquido afinam e somem; nao ha bolhas soltas. */
vec3 vetMistura(vec3 atras, vec3 n, float d, float raio, float v, vec3 liquido, vec3 vapor) {
    vec3 vap = vetVolume(atras, vapor, d, raio, 0.46) * (0.80 + 0.40 * n.z), liq = vetVolume(atras, liquido, d, raio, 0.80) * (0.72 + 0.65 * n.y);
    float parede = 0.22 * (1.0 - smoothstep(0.0, 0.5 * raio, d)) * (1.0 - v), k = n.x * 0.62 + n.y * 0.14 + n.z * 0.24 + parede, limiar = mix(0.22, 0.92, v);
    float borda = (k - limiar) * 17.0;
    return mix(vap, liq, smoothstep(limiar - 0.13, limiar + 0.10, k)) + mix(vapor, vec3(1.0), 0.45) * exp(-borda * borda) * 0.24 * smoothstep(1.0, 0.88, v);
}
/** Chegada: o liquido sobe pelo tubo, aperta no estreito e dispara ao se aproximar do orificio. Se falta liquido, traz bolhas. */
vec3 vetChegada(vec2 p, vec3 atras, float d) {
    float perto = max(p.y + 12.0, 0.0), corre = vt.relogio * 34.0;
    float a = p.y - 0.5 * (clamp(p.y, -43.0, -35.0) + 43.0) - 0.042 * perto * perto;  // onde corre mais, o desenho estica
    float largo = mix(4.3, 2.1, smoothstep(-45.0, -42.5, p.y) * smoothstep(-34.0, -36.0, p.y)), x = p.x / largo;
    float pressa = smoothstep(-13.0, -3.0, p.y);
    float n1 = onda(vec2(x * 2.2 + 3.0, (a - corre) * 0.16)), n2 = onda(vec2(x * 5.5, (a - corre * 1.1) * 0.24 + 9.0)), n3 = ondas(vec2(x * 1.2 + 0.8 * n1, (a - corre * 0.9) * 0.09));
    vec3 c = vetLiquido(atras, vec3(n3, n1 * 0.8, 0.0), d, 4.0, ALTA_L);
    // Fios que mostram o liquido subindo; perto do orificio esticam e clareiam
    c *= 0.72 + 0.62 * n1;
    c += vec3(1.0, 0.50, 0.40) * (smoothstep(0.55, 0.90, n2) * (0.42 + 0.45 * pressa) + smoothstep(0.62, 0.92, onda(vec2(x * 9.0 + 5.0, (a - corre * 1.25) * 0.20))) * 0.28);
    // O comeco do jato: junto da sede a pressao cai e aparecem as primeiras bolhas
    vec3 q = gota(vec2(p.x, a - corre * 1.2), 1.1, 0.75 * smoothstep(-6.5, -2.5, p.y), 0.10, 0.30);
    c = mix(c, vec3(1.0, 0.86, 0.78), smoothstep(vt.ponto, -vt.ponto, q.x) * 0.85);
    if (vt.antes > 0.004) {
        float gas = smoothstep(0.004, 0.10, vt.antes);
        for (int k = 0; k < 2; k++) {
            float cel = k == 0 ? 4.6 : 2.4;
            vec2 u = vec2(p.x + 0.5 * sin(a * 0.5 + vt.relogio * 5.0), (a - corre * (k == 0 ? 1.15 : 1.0)) * 0.75) + float(k) * 23.0;
            q = gota(u, cel, gas * 0.80, 0.4, k == 0 ? 1.9 : 0.9);
            float dentro = smoothstep(vt.ponto, -vt.ponto, q.x);
            c = mix(c, vetVolume(atras, ALTA_V, d, 4.0, 0.55) * 1.1 + vec3(1.0, 0.92, 0.85) * exp(-pow(q.x / 0.22, 2.0)) * 0.75, dentro * 0.9);
        }
    }
    return c;
}
/** Saida do orificio: o liquido sai em jato, se rasga em fios e nevoa, abre em cone, bate na parede e escorre embaixo. */
vec3 vetJato(vec2 p, vec3 atras, float d) {
    float s = max(p.x - 1.0, 0.0), corre = vt.relogio * 135.0, abre = smoothstep(0.05, 0.95, vt.h);  // mais aberta: jato mais grosso, forte e molhado
    atras *= vec3(0.55, 0.72, 0.90);
    // Com bolhas na chegada, o jato engasga
    float forca = mix(0.55 + 0.55 * abre, 0.25 + 0.9 * smoothstep(0.30, 0.62, onda(vec2(vt.relogio * 5.0 - s * 0.03, 2.0))), smoothstep(0.02, 0.25, vt.antes));
    float meio = 0.9 - 0.0011 * s * s + (onda(vec2((s - corre) * 0.055, 1.0)) - 0.5) * s * 0.11, largo = 0.9 + 1.3 * abre + s * (0.09 + 0.08 * abre), y = (p.y - meio) / largo;
    float n1 = onda(vec2((s - corre) * 0.16, y * 2.2 + 4.0)), n2 = onda(vec2((s - corre * 1.15) * 0.30, y * 5.0)), n3 = onda(vec2((s - corre * 0.8) * 0.11, p.y * 0.55 + 9.0));
    vec3 branco = vec3(0.90, 0.97, 1.0), c = vetVolume(atras, BAIXA_V * 0.80, d, 5.0, 0.62) * (0.62 + 0.55 * n3);
    float nevoa = smoothstep(0.25, 0.85, 0.55 * n3 + 0.45 * n1) * mix(0.85, 0.35, smoothstep(10.0, 50.0, s));
    c = mix(c, mix(BAIXA_V, branco, 0.55) * (0.75 + 0.35 * n1), nevoa * 0.8 * forca);
    float cone = smoothstep(1.15, 0.30, abs(y) + (n1 - 0.5) * 0.9) * exp(-s / 42.0) * forca;
    c = mix(c, mix(BAIXA_L * 1.15 + 0.10, branco, smoothstep(0.35, 0.75, n2)), cone * 0.95);
    c += branco * smoothstep(0.62, 0.95, n2) * cone * 0.35;
    // Gotas: riscos perto do orificio, redondas depois, caindo aos poucos
    float estica = mix(3.2, 1.2, smoothstep(4.0, 40.0, s));
    for (int k = 0; k < 2; k++) {
        float cel = k == 0 ? 2.6 : 1.5;
        vec3 q = gota(vec2(s / estica - corre * (k == 0 ? 0.42 : 0.55), p.y + 0.0016 * s * s + float(k) * 31.0), cel, 0.60 * forca, 0.16, k == 0 ? 0.62 : 0.36);
        vec2 z = q.yz + vec2(0.3, -0.35);
        c = mix(c, mix(BAIXA_L * 1.2, branco, k == 0 ? 0.25 : 0.65) + exp(-dot(z, z) * 6.0) * 0.8, smoothstep(vt.ponto, -vt.ponto, q.x) * smoothstep(1.0, 6.0, s));
    }
    // O que bateu na parede: respingo em cima, liquido correndo embaixo
    float filme = (p.y < 0.0 ? (1.5 + 1.7 * abre) * smoothstep(8.0, 52.0, s) : 0.75 * smoothstep(10.0, 26.0, s)) * (0.55 + 0.9 * onda(vec2((s - corre * 0.35) * 0.16, p.y < 0.0 ? 3.0 : 12.0)));
    filme = min(filme, 2.5);
    float molha = smoothstep(filme + 0.12, filme - 0.12, d) * step(0.05, filme);
    c = mix(c, vetLiquido(atras, vec3(n1, n2, 0.0), d, 4.0, BAIXA_L * 1.1), molha * 0.92);
    c += branco * (1.0 - smoothstep(0.0, 0.28, abs(d - filme))) * smoothstep(0.3, 1.0, filme) * 0.55;
    // Na sede o liquido passa em volta da agulha, sobe em leque e vira para a saida
    float sobe = p.y + 3.0, leque = exp(-pow((abs(p.x) - 0.9 - 0.42 * max(sobe, 0.0)) / (0.35 + 0.55 * abre), 2.0)) * smoothstep(-0.4, 0.3, sobe) * smoothstep(7.0, 2.0, sobe);
    c = mix(c, mix(BAIXA_L * 1.2 + 0.15, branco, smoothstep(0.25, 0.70, onda(vec2(p.x * 1.6, sobe * 0.55 - corre * 0.30)))), leque * forca * 0.95);
    float sede = 1.0 - smoothstep(0.5, 6.5, length(p - vec2(0.0, -2.0)));
    return c + branco * sede * (0.30 + 0.6 * n2) * smoothstep(0.01, 0.1, vt.h) * forca;
}
/** Fluido parado, que so transmite pressao. */
vec3 vetParado(vec3 atras, vec3 cor, float d, float raio, float nivel) { return vetVolume(atras, cor, d, raio, 0.50 + 0.34 * nivel) * (0.72 + 0.5 * nivel); }

/** Seta de forca: a ponta fica em y; o comprimento segue a forca, sem unidade. */
vec3 vetSeta(vec3 c, vec2 p, float x, float y, float comprimento, float sentido, vec3 cor, float alfa) {
    vec2 q = vec2(abs(p.x - x), (p.y - y) * sentido);  // q.y cresce da ponta para tras
    float ponta = max(q.x * 0.77 + (0.0 - q.y) * 0.64, q.y - 2.2), haste = max(q.x - 0.62, max(1.8 - q.y, q.y - comprimento));
    float d = min(ponta, haste);
    c = mix(c, vec3(0.02, 0.03, 0.05), smoothstep(0.28 + vt.ponto, 0.28 - vt.ponto, d) * 0.85 * alfa);
    return mix(c, cor, smoothstep(vt.ponto, -vt.ponto, d) * alfa);
}

/** As setas aparecem de perto. */
float vetSetas() { return vt.setas ? smoothstep(0.24, 0.17, vt.ponto) : 0.0; }

/** O corte com as pecas moveis no lugar que a abertura manda. */
vec3 vetCorte(vec2 p, vec3 fundo) {
    vec4 q = vetImagem(p, Q_VET, U_VC, PX_CORTE);
    float zd = smoothstep(0.095, 0.060, vt.ponto);  // orificio com mais pixels, so bem de perto
    if (zd > 0.0 && abs(p.x) < 8.9 && p.y > -16.9 && p.y < 5.9) q = mix(q, vetImagem(p, Q_DET, U_VO, PX_ORIFICIO), zd);
    vec3 c = vetSobre(fundo, q);
    float dz = vt.h * CURSO;
    vec4 g = vetGuia(vec2(min(p.x, 50.5), p.y), Q_CV, U_CV);
    float d = (g.b * 255.0 - 128.0) / 127.0 * 3.0, onde = smoothstep(-0.04, 0.07, d);
    if (onde > 0.0 && vetDentro(vetUv(p, Q_CV))) {
        int r = int(g.a * 255.0 / 40.0 + 0.5);
        vec3 o = c;
        if (r == R_LIQUIDO) {
            o = vetChegada(p, c, d);
        } else if (r == R_EXPANDIDO) {
            o = vetJato(p, c, d);
        } else if (r == R_CAMARA) {
            o = vetParado(c, mix(BAIXA_V, BAIXA_L, 0.45), d, 5.0, 0.5);
        } else if (r == R_CARGA) {
            o = vetParado(c, CARGA, d, 3.0, vt.t);
        }
        c = mix(c, o, onde);
    }
    vec2 desce = p + vec2(0.0, dz);
    c = vetSobre(c, vetImagem(p, Q_FILTRO, U_FILTRO, PX_CORTE));
    c = vetSobre(c, vetImagem(p, Q_PARAFUSO_AJUSTE, U_PARAFUSO_AJUSTE, PX_CORTE));
    c = vetSobre(c, vetImagem(p, Q_APOIO_MOLA, U_APOIO_MOLA, PX_CORTE));
    c = vetSobre(c, vetImagem(desce, Q_APOIO_DIAFRAGMA, U_APOIO_DIAFRAGMA, PX_CORTE));
    // O diafragma e preso na borda: so o meio desce tudo
    c = vetSobre(c, vetImagem(p + vec2(0.0, dz * (1.0 - smoothstep(8.5, 15.8, abs(p.x)))), Q_DIAFRAGMA, U_DIAFRAGMA, PX_CORTE));
    c = vetSobre(c, vetImagem(desce, Q_D_AGULHA, U_D_AGULHA, PX_ORIFICIO));
    c = vetSobre(c, desce.y < 5.6 ? vetImagem(desce, Q_D_HASTE, U_D_HASTE, PX_ORIFICIO) : vetImagem(desce, Q_HASTE, U_HASTE, PX_CORTE));
    // As molas encurtam entre o apoio parado e o que se move
    float k = (p.y - 8.62) / (22.55 - dz - 8.62);
    c = vetSobre(c, vetImagem(vec2(p.x, mix(8.62, 22.55, k)), Q_MOLA, U_MOLA, PX_CORTE));
    k = (p.y + 14.17) / (-9.03 - dz + 14.17);
    c = vetSobre(c, vetImagem(vec2(p.x, mix(-14.17, -9.03, k)), Q_D_MOLA_ORIFICIO, U_D_MOLA_ORIFICIO, PX_ORIFICIO));
    float setas = vetSetas();
    if (setas > 0.0 && p.y > 14.0 && p.y < 36.0) {  // carga = equalizacao + mola, por construcao: a diferenca move a haste
        float equalizacao = 0.40, mola = 0.30 + 0.20 * vt.h;
        c = vetSeta(c, p, -11.5, 24.1 - dz, (equalizacao + mola) * 11.0, 1.0, vec3(0.94, 0.31, 0.77), setas);
        c = vetSeta(c, p, -11.5, 22.6 - dz, equalizacao * 11.0, -1.0, vec3(0.29, 0.64, 1.0), setas);
        c = vetSeta(c, p, 8.1, 21.9 - dz, mola * 11.0, -1.0, vec3(0.78, 0.82, 0.89), setas);
    }
    return c;
}

/** Luva de cobre entre a conexao da peca e o tubo do circuito. `a`: ao longo; `b`: de lado. */
vec4 vetLuva(float a, float b, float a0, float a1, float raio, vec3 fundo) {
    if (a < a0 || a > a1) return vec4(0.0);
    float r = mix(raio + 0.9, li.raio, smoothstep(a0 + 3.0, a1 - 1.0, a)), solda = abs(a - a0 - 1.0);
    if (abs(b) > r) return vec4(0.0);
    return vec4(cobrePorFora(fundo, b, r, 1.0) * mix(1.25, 0.9, smoothstep(1.2, 0.0, solda)), smoothstep(r, r - vt.ponto, abs(b)));
}

vec4 valvula(vec2 p, vec3 fundo) {
    if (textureSize(vetCor, 0).x < 2) return vec4(0.0);
    float perto = smoothstep(1.8, 3.0, pc.camera.w), r = li.raio + 0.7 + vt.ponto;
    // Tapa o tubo do circuito, que passa por baixo da peca
    bool tubo = (abs(p.y) < r && p.x > -r && p.x < 64.0) || (abs(p.x) < r && p.y < r && p.y > -72.0);
    vec4 fora = perto < 1.0 ? vetImagem(p, Q_VET, U_VF, PX_FORA) : vec4(0.0);
    vec4 silhueta = perto > 0.0 ? vetImagem(p, Q_VET, U_VC, PX_CORTE) : fora;
    float alfa = tubo ? 1.0 : max(fora.a, silhueta.a);
    if (perto > 0.5 && abs(p.x + 11.5) < 2.3 && p.y > 24.0 && p.y < 34.0) alfa = 1.0;  // a seta da carga passa da borda da peca
    if (alfa <= 0.0) return vec4(0.0);
    vec3 c = perto <= 0.0 ? vetSobre(fundo, fora) : perto >= 1.0 ? vetCorte(p, fundo) : mix(vetSobre(fundo, fora), vetCorte(p, fundo), perto);
    vec4 luva = vetLuva(p.x, p.y, 53.0, 64.0, 6.35, c);
    c = mix(c, luva.rgb, luva.a);
    luva = vetLuva(-p.y, p.x, 61.0, 72.0, 4.77, c);
    return vec4(mix(c, luva.rgb, luva.a), alfa);
}

/** Bulbo, cintas e capilar por cima da succao do circuito, que continua visivel. O eixo do tubo fica em y = 78. */
vec4 bulbo(vec2 p) {
    if (textureSize(vetCor, 0).x < 2) return vec4(0.0);
    float y = p.y - 78.0, cresce = li.raio / 11.1;  // tubo mais grosso: o bulbo sobe junto e as cintas esticam
    p.y = 78.0 + (abs(y) < li.raio ? y / cresce : y - sign(y) * (li.raio - 11.1));
    float perto = smoothstep(1.8, 3.0, pc.camera.w);
    vec4 fora = vetImagem(p, Q_BULBO, U_BF, PX_BULBO);
    if (perto <= 0.0) return reta(fora);
    vec4 c = vetImagem(p, Q_BULBO, U_BC, PX_BULBO), g = vetGuia(p, Q_BULBO, U_CB);
    float d = (g.b * 255.0 - 128.0) / 127.0 * 3.0, onde = smoothstep(-0.06, 0.10, d);
    if (onde > 0.0 && int(g.a * 255.0 / 40.0 + 0.5) == R_CARGA) {  // liquido embaixo, vapor em cima; mais quente, menos liquido
        float nivel = 92.6 + 3.6 * (1.0 - vt.t) + 0.12 * sin(p.x * 0.5 + vt.relogio * 0.6);
        vec3 atras = c.a > 0.01 ? c.rgb / c.a : vec3(0.3), vapor = mix(atras, vec3(1.0, 0.62, 0.93), 0.38 + 0.22 * vt.t) * (0.78 + 0.3 * vt.t);
        vec3 o = mix(vetParado(atras, CARGA * 0.80, d, 6.0, 0.75), vapor, smoothstep(-0.05, 0.05, p.y - nivel));
        o += vec3(1.0, 0.7, 0.95) * (1.0 - smoothstep(0.0, 0.16, abs(p.y - nivel))) * 0.45;
        c = mix(c, vec4(o, 1.0), onde);
    }
    return reta(mix(fora, c, perto));
}
