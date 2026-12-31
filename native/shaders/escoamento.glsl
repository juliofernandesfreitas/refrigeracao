// O refrigerante de perto (tela em escala): o tubo inteiro, com cobre, vidro e o fluido em cada estado.
// Fase, titulo e velocidade vem prontos da cena (BCCT); formas de ondas, bolhas, gotas, pelicula e nevoa sao
// ILUSTRATIVAS: nao e simulacao de escoamento. Medidas em milimetros; a cena em escala e em metros.

float sorteio(vec2 p) {
    p = fract(p * vec2(0.1031, 0.1030));
    p += dot(p, p.yx + 33.33);
    return fract((p.x + p.y) * p.x * 7.13);
}
float onda(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(sorteio(i), sorteio(i + vec2(1, 0)), f.x), mix(sorteio(i + vec2(0, 1)), sorteio(i + vec2(1, 1)), f.x), f.y);
}
float ondas(vec2 p) { return onda(p) * 0.55 + onda(p * 2.1 + 7.0) * 0.3 + onda(p * 4.3 + 3.0) * 0.15; }
float juntar(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
    return mix(b, a, h) + k * h * (1.0 - h);
}
float sino(float d, float largura) { d /= largura; return exp(-d * d); }

/** Gota mais proxima de uma grade sorteada que anda com o vapor: distancia e lugar dentro dela. */
vec3 gota(vec2 q, float celula, float densidade, float r0, float r1) {
    vec2 g = q / celula, i = floor(g);
    vec3 m = vec3(9.0, 0.0, 0.0);
    for (int x = -1; x < 2; x++) {
        for (int y = -1; y < 2; y++) {
            vec2 c = i + vec2(x, y);
            float s = sorteio(c + 3.1);
            if (s > densidade) continue;
            vec2 f = vec2(sorteio(c + 9.7), sorteio(c + 17.3)) * 0.6 + 0.2;
            f.y += 0.12 * sin(pc.view.w * 3.0 + s * 40.0);
            float r = mix(r0, r1, sorteio(c + 5.5) * sorteio(c + 1.5));
            vec2 d = (g - c - f) * celula;
            float l = length(d) - r;
            if (l < m.x) m = vec3(l, d / r);
        }
    }
    return m;
}

/**
 * tau: tempo de transito. s: lado do tubo, -1 a 1. raio: por fora. baixo: quanto o lado positivo aponta para o chao
 * (0 = tubo em pe). mm: distancia desde o compressor. jato: distancia da valvula. a, b: canais de escoamentoCena.ts.
 */
vec4 escoamento(float tau, float s, float raio, float baixo, float mm, float jato, bool alta, vec4 a, vec4 b) {
    const float NUCLEO = 0.82;
    float t = pc.view.w, esc = pc.extra.x, K = 14.0 * esc, pontoMm = 1000.0 / pc.view.z;
    float p1 = pontoMm / raio, w = p1 / NUCLEO, perto = 1.0 / w;  // perto: raio interno em pixels
    float cobertura = clamp((1.0 - abs(s)) / p1 + 0.5, 0.0, 1.0), c = sqrt(max(0.0, 1.0 - s * s));
    float bc = max(0.0, 1.0 - abs(s + 0.72) * 5.0);
    vec3 cobre = vec3(0.80, 0.46, 0.25) * (0.35 + 0.75 * c) + vec3(0.45, 0.36, 0.28) * bc * bc;
    float y = s / NUCLEO, ay = abs(y), dentro = clamp((1.0 - ay) / w + 0.5, 0.0, 1.0);
    if (dentro <= 0.0) return vec4(cobre, cobertura);

    float L = a.x, golfada = a.y, bolhas = a.z, gotas = a.w * smoothstep(8.0, 14.0, perto);
    // Vapor seco nao tem gota de refrigerante: ali o canal das gotas leva o oleo que o compressor arrasta
    float oleo = a.w * (1.0 - smoothstep(0.0, 0.03, L + b.x + a.z)) * smoothstep(3.0, 6.0, perto);
    float pelicula = b.x, nevoa = b.y, ferve = b.z * smoothstep(8.0, 14.0, perto), condensa = b.w;
    vec3 cl = alta ? vec3(0.90, 0.10, 0.10) : vec3(0.13, 0.38, 0.98), cv = alta ? vec3(1.0, 0.55, 0.20) : vec3(0.40, 0.93, 1.0);
    if (abs(baixo) < 0.02) baixo = 1e-4;
    float u = (tau - t) * 430.0 / K, uv = (tau * 0.58 - t) * 430.0 / K, lm = mm / K;  // vapor mais rapido; lm: parado no tubo
    float h = y * sign(baixo), g = abs(baixo), ci = sqrt(max(0.0, 1.0 - y * y));

    // Superficie do liquido
    float o1 = ondas(vec2(u * 0.42, 2.0)) - 0.5, o2 = onda(vec2(u * 1.5 - t * 0.6, 8.0)) - 0.5;
    float o3 = onda(vec2(u * 3.9 + t * 1.3, 4.0)) - 0.5, ov = onda(vec2(uv * 1.7, 6.0)) - 0.5;
    float viva = smoothstep(0.0, 0.25, L) * (1.0 - smoothstep(0.93, 1.0, L));
    float gol = smoothstep(0.50, 0.80, onda(vec2(u * 0.16, 11.0))) * golfada;
    float fundo = mix(-1.0, 1.0, L * g) + (o1 * 0.75 + o2 * 0.22 + o3 * 0.08 + ov * 0.10) * viva * g + gol * 1.5 * g;
    bool cheio = L >= 0.985;
    float seco = L < 0.004 ? 1.0 : 0.0, poca = h + fundo - seco * 3.0;
    float filme = pelicula * (1.0 + 1.4 * o2 + 0.9 * o3 + 0.8 * o1) + (1.0 - g) * L * 0.5 * (1.0 + 1.2 * o1 + 0.6 * o2);
    float liq = cheio ? 1.0 : (L < 0.004 && pelicula < 0.004 ? -1.0 : juntar(poca, filme - (1.0 - ay), 0.12));
    float molhado = clamp(liq / w + 0.5, 0.0, 1.0);
    vec3 f = vec3(0.0);
    vec3 va = vec3(0.0), li = vec3(0.0);
    float faixa = 0.0;

    if (molhado < 1.0) {  // vapor, com a parede de tras aparecendo atraves dele
        vec3 tras = vec3(0.50, 0.25, 0.13) * (0.25 + 0.65 * ci) * (0.85 + 0.3 * onda(vec2(lm * 0.9, y * 2.0)));
        float n1 = ondas(vec2(uv * 0.23, y * 1.7 + 3.0)), n2 = ondas(vec2(uv * 0.6, y * 3.2 + 9.0));
        float n3 = onda(vec2(uv * 0.33, y * 7.0)), n4 = onda(vec2((tau * 0.72 - t) * 430.0 / K * 0.30, y * 9.0 + 4.0));
        va = mix(tras, cv * (0.70 + 0.42 * n2) * (0.62 + 0.50 * ci), clamp(0.52 + 0.42 * n1 + 0.22 * n2, 0.0, 1.0));
        va += mix(cv, vec3(1.0), 0.55) * (0.20 * smoothstep(0.55, 0.9, n3) + 0.14 * smoothstep(0.6, 0.92, n4)) * ci;
        va = mix(va, mix(cv, vec3(1.0), 0.6) * (0.62 + 0.5 * n2), nevoa * 0.55 * (0.35 + 0.9 * n1));
        if (oleo > 0.01) {  // gotinhas levadas pelo gas e um fio que escorre na parede
            const vec3 OURO = vec3(1.0, 0.80, 0.05);
            float fio = oleo * (0.10 + 0.13 * onda(vec2((tau * 0.4 - t * 0.4) * 430.0 / K * 0.5, sign(y) * 3.0)));
            va = mix(va, OURO * (0.75 + 0.5 * o2), 0.85 * smoothstep(fio, fio - 0.06, 1.0 - ay) * (g > 0.3 ? step(0.0, h) : 1.0));
            for (int k = 0; k < 2; k++) {
                vec3 q = gota(vec2(uv * (k == 0 ? 0.62 : 0.80), y + float(k) * 13.0) + 5.0, k == 0 ? 0.50 : 0.30, oleo, 0.05, k == 0 ? 0.135 : 0.08);
                vec2 z = q.yz + vec2(0.3, 0.35);
                va = mix(va, OURO * (1.05 - 0.45 * smoothstep(0.3, 1.0, length(q.yz))) + exp(-dot(z, z) * 8.0) * 0.8, clamp(-q.x / w + 0.5, 0.0, 1.0));
            }
        }
        if (oleo < 0.01 && gotas > 0.01) {  // arrastadas pelo vapor, em dois planos
            if (perto > 20.0) {
                vec3 longe = gota(vec2(uv * 1.05, y) + vec2(3.0, 19.0), 0.2, gotas * 0.7, 0.015, 0.05);
                va = mix(va, mix(cl, vec3(1.0), 0.35), 0.7 * clamp(-longe.x / w + 0.5, 0.0, 1.0));
            }
            vec3 q = gota(vec2(uv * 0.85, y) + 7.0, 0.42, gotas * 0.62, 0.03, 0.12);
            vec2 z = q.yz + vec2(0.25, 0.35);
            va = mix(va, cl * (0.75 + 0.5 * smoothstep(0.2, 1.0, length(q.yz))) + exp(-dot(z, z) * 11.0) + cv * 0.25,
                     clamp(-q.x / w + 0.5, 0.0, 1.0));
        }
        if (!cheio && g > 0.05) {  // superficie em profundidade: a linha de tras fica mais alta que a da frente
            float cf = clamp(fundo, -1.0, 1.0), ch = sqrt(max(0.0, 1.0 - cf * cf));
            float atras = poca + (0.30 * ch + 0.05 * (onda(vec2(u * 2.1 + 5.0, 1.0)) - 0.5)) * g * viva;
            faixa = clamp(atras / w + 0.5, 0.0, 1.0) * (1.0 - seco);
            float brilho = smoothstep(0.55, 0.95, onda(vec2(u * 2.6 + h * 3.0, t * 1.2 + h * 6.0)));
            vec3 su = mix(cl, mix(cv, vec3(1.0), 0.35), 0.42) * (0.95 + 0.25 * o2) + brilho * 0.38;
            va = mix(va, mix(su, vec3(1.0), 0.55 * sino(atras, max(0.03, w))), faixa);
        }
    }

    if (molhado > 0.0) {  // liquido: escurece no fundo, com veios claros
        float pr = clamp(liq, 0.0, 1.0), veio = 1.0 - abs(ondas(vec2(u * 0.34 + 0.6 * o2, y * 1.3 - t * 0.07)) - 0.5) * 2.0;
        veio *= veio * veio * veio * veio;
        li = cl * (0.58 + 0.62 * ci) * (1.10 - 0.34 * pr) * (1.0 - 0.16 * max(h, 0.0) * g)
             + mix(cl, vec3(1.0), 0.4) * (veio * (cheio ? 0.0 : 0.05) + 0.15 * smoothstep(0.5, 0.92, onda(vec2(u * 0.45, y * 5.0 + 9.0))) * ci
                                          + 0.09 * smoothstep(0.55, 0.95, onda(vec2(u * 0.62 + 7.0, y * 8.0))));
        li += mix(cl, vec3(1.0), 0.25) * 0.22 * sino(h - 0.55, 0.22) * ci;
        if (bolhas > 0.01) {  // bolsoes de vapor sem forma de bola, e borbulho miudo borrado pela velocidade
            float raso = smoothstep(0.0, 0.12, liq);
            vec2 q = vec2(u * 0.50, h * 1.5) + 0.42 * vec2(onda(vec2(u * 1.1, h * 2.0 + t * 0.3)) - 0.5, onda(vec2(u * 0.9 + 9.0, h * 2.0 - t * 0.25)) - 0.5);
            float n = 0.62 * ondas(q * vec2(1.0, 1.7) + vec2(0.0, t * 0.10)) + 0.38 * onda(q * vec2(2.6, 3.6) + vec2(3.0, t * 0.16));
            float lim = mix(0.74, 0.50, bolhas) + 0.10 * h * g, bo = smoothstep(lim, lim + 0.11, n) * raso;
            li = mix(li, mix(cl, cv, 0.62) * (0.80 + 0.35 * n), bo * 0.72);
            li += mix(cl, vec3(1.0), 0.5) * bo * (1.0 - bo) * 4.0 * 0.13 * smoothstep(-0.1, 0.5, 0.35 - h);
            float mi = smoothstep(0.45, 0.80, onda(vec2(u * 1.5, h * 8.0 + t * 0.2))) * smoothstep(0.25, 0.6, ondas(vec2(u * 0.33 + 4.0, h * 1.3)));
            li = mix(li, mix(cl, cv, 0.7), mi * 0.55 * bolhas * raso);
        }
        if (ferve > 0.01) {  // cada ponto da parede quente solta uma bolha, que cresce e e arrastada; o ponto nao anda
            float pa = g < 0.3 ? 1.0 - ay : 1.0 - h, parede = smoothstep(0.42, 0.05, pa) * smoothstep(-0.02, 0.03, pa);
            for (int k = 0; k < 2; k++) {
                float ff = float(k), ce = 0.17 + 0.09 * ff, i = floor(lm / ce), s1 = sorteio(vec2(i, 3.0 + ff * 7.0));
                if (s1 >= ferve * 0.9) continue;
                float vida = fract(t * (0.7 + 0.9 * sorteio(vec2(i, 8.0 + ff))) + s1 * 37.0), solta = smoothstep(0.55, 1.0, vida);
                float r = (0.035 + 0.060 * s1) * sqrt(min(1.0, vida * 1.7)) * (1.0 + ff * 0.4) + 1e-4;
                vec2 d = vec2((lm - (i + 0.35) * ce - ce * 0.45 * solta * solta) / (r * (1.1 + 1.8 * solta)), (pa - r * (0.8 + 2.2 * solta)) / r);
                float m = smoothstep(1.15, 0.45, length(d)) * (1.0 - smoothstep(0.62, 0.98, vida)) * smoothstep(0.0, 0.05, liq);
                li = mix(li, mix(cl, cv, 0.85) + 0.18, m * 0.75);
            }
            li = mix(li, mix(cl, cv, 0.6), smoothstep(0.35, 0.72, onda(vec2(u * 1.2, pa * 7.0 - t * 0.5))) * parede * 0.60 * ferve);
        }
    }

    f = mix(va, li, molhado);
    if (!cheio) {  // linha da superficie, sombra por baixo dela e espuma nas golfadas
        f = mix(f, mix(cl, vec3(1.0), 0.74), sino(liq, max(0.04, w * 0.9)) * smoothstep(0.0, 0.02, L + pelicula) * 0.85);
        f = mix(f, li * 0.72, 0.35 * sino(liq - 0.10, 0.05) * molhado);
        float es = smoothstep(0.12, 0.6, gol) * sino(liq - 0.05, 0.10);
        f = mix(f, mix(cl, vec3(1.0), 0.66), es * 0.55 * smoothstep(0.35, 0.8, onda(vec2(u * 1.3, h * 6.0 + t * 0.4))));
    }
    if (condensa > 0.01) {  // pelicula fina na parede fria, sem gotas escorrendo
        float fi = onda(vec2(u * 0.55, y * 3.2 + 2.0)), fo = onda(vec2(u * 1.7 + 5.0, y * 6.0));
        float ve = smoothstep(0.30, 0.75, 0.65 * fi + 0.35 * fo) * (0.35 + 0.65 * ay * ay) * (1.0 - molhado) * (1.0 - 0.6 * faixa);
        f = mix(f, mix(cl, cv, 0.42) * (0.72 + 0.45 * fo), ve * 0.50 * condensa);
        f += mix(cl, vec3(1.0), 0.7) * 0.16 * condensa * (1.0 - molhado) * smoothstep(0.62, 0.9, fo) * ci;
    }
    float j = jato / K;
    if (!alta && j > -1.0 && j < 46.0) {  // depois da valvula: nevoa e gotas em alta velocidade, que assentam ate o liquido correr embaixo
        vec3 branco = vec3(0.90, 0.97, 1.0);
        float ve = j - t * 15.0, n1 = onda(vec2(ve * 0.55, y * 1.9 + 4.0)), n2 = onda(vec2((j - t * 18.0) * 1.1, y * 5.0));
        float nivel = mix(0.86, -1.35, smoothstep(5.0, 44.0, j)) + 0.55 * o1 + 0.20 * o2, ar = smoothstep(-0.05, 0.05, nivel - h);
        vec3 e = mix(vec3(0.20, 0.42, 0.55), cv, 0.35 + 0.45 * n1) * (0.55 + 0.45 * ci);
        e = mix(e, mix(cv, branco, 0.6) * (0.75 + 0.3 * n2), smoothstep(0.30, 0.85, n1) * mix(0.80, 0.30, j / 46.0));
        e = mix(e, mix(cl, branco, 0.35 + 0.6 * n2), smoothstep(1.0, 0.2, ay + (n1 - 0.5)) * exp(-max(j, 0.0) / 9.0) * 0.9);
        for (int k = 0; k < 2; k++) {
            vec3 q = gota(vec2((j - t * (k == 0 ? 14.0 : 17.0)) * (k == 0 ? 0.55 : 0.8), y + 0.0009 * j * j + float(k) * 13.0), k == 0 ? 0.40 : 0.23, 0.55, 0.03, k == 0 ? 0.10 : 0.055);
            vec2 z = q.yz + vec2(0.3, 0.35);
            e = mix(e, mix(cl, branco, k == 0 ? 0.30 : 0.65) + exp(-dot(z, z) * 6.0) * 0.7, clamp(-q.x / w + 0.5, 0.0, 1.0) * smoothstep(4.0, 8.0, perto));
        }
        e += branco * 0.55 * sino(nivel - h, max(0.05, w));
        f = mix(f, e, ar);
    }
    // Vidro: borda escura, reflexo e contraluz
    f *= mix(0.50, 1.0, 1.0 - smoothstep(0.74, 1.0, ay));
    float re = max(0.0, 1.0 - abs(s + 0.54) * 9.0), co = max(0.0, 1.0 - abs(s - 0.66) * 10.0);
    f += 0.60 * re * re * (0.5 + 0.12 * onda(vec2(lm * 0.2, 2.0))) + vec3(0.9, 0.95, 1.0) * 0.16 * co * co;
    return vec4(mix(cobre, f, dentro), cobertura);
}

/** Liquido do tanque: superficie viva, vista um pouco de cima, e o jato da entrada. m e meia em milimetros. */
vec4 tanque(vec2 m, vec2 meia, float raio, float nivel) {
    float t = pc.view.w, ponto = 1000.0 / pc.view.z;
    vec2 d = abs(m) - meia + raio;
    float e = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - raio, cobertura = clamp(0.5 - e / ponto, 0.0, 1.0);
    float x = m.x, q = sino(x + meia.x - 24.0, 70.0);
    float s = nivel + 3.2 * sin(x * 0.045 - t * 2.2) * (0.35 + q) + 1.8 * sin(x * 0.11 + t * 3.1) * (0.3 + q)
              + 7.0 * q * (onda(vec2(x * 0.07 + 40.0, t * 3.0)) - 0.5);
    float l = m.y - s, ma = clamp(l / ponto + 0.5, 0.0, 1.0);
    float n = onda(vec2(x * 0.02 + t * 0.15, m.y * 0.04)) * 0.6 + onda(vec2(x * 0.05 - t * 0.1, m.y * 0.08 + t * 0.2)) * 0.4;
    vec3 v = vec3(1.0, 0.55, 0.2) * (0.30 + 0.30 * n);
    float ca = 1.0 - abs(onda(vec2(x * 0.035 - t * 0.35, m.y * 0.05 + t * 0.1)) - 0.5) * 2.0;
    vec3 li = vec3(0.9, 0.1, 0.1) * (1.12 - 0.0055 * max(l, 0.0)) + vec3(1.0, 0.5, 0.45) * ca * ca * 0.05;
    float jato = sino(m.y - 40.0 - 6.0 * (onda(vec2(x * 0.04 - t * 3.0, 1.0)) - 0.5), 13.0) * (1.0 - smoothstep(-235.0, -60.0, x));
    li += vec3(1.0, 0.35, 0.3) * jato * 0.3 * (0.5 + onda(vec2(x * 0.09 - t * 5.0, m.y * 0.15)));
    vec3 f = mix(mix(v, li, ma), vec3(1.0, 0.86, 0.82), 0.9 * sino(l, max(2.2, ponto)));
    float at = l + 13.0 + 2.0 * sin(x * 0.06 - t * 1.7);
    vec3 topo = mix(vec3(1.0, 0.42, 0.30), vec3(1.0, 0.8, 0.7), 0.35 * smoothstep(0.5, 0.9, onda(vec2(x * 0.09, m.y * 0.3 + t * 1.4))));
    f = mix(f, topo, clamp(at / ponto + 0.5, 0.0, 1.0) * (1.0 - ma) * 0.85);
    f = mix(f, vec3(1.0, 0.86, 0.82), 0.5 * sino(at, max(1.6, ponto)));
    f *= mix(0.6, 1.0, 1.0 - smoothstep(-20.0, 0.0, e));
    f += 0.28 * sino(m.y + 58.0, 5.0) * (1.0 - smoothstep(-30.0, -8.0, e));
    return vec4(f, cobertura);
}
