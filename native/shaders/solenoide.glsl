// Valvula solenoide pilotada, normalmente fechada (referencia EVR 6), 1,8 vez maior que o resto. De longe, a vista externa;
// ao aproximar, o corte. As imagens saem do modelo em CadQuery/Blender (modelagem/solenoide) e ficam no atlas dos vasos.
// Os estados (bobina ligada, diafragma aberto, vapor antes e depois) vem da cena. Cursos, linhas do campo magnetico e
// caminho do fluido sao ILUSTRATIVOS: sem forca, vazao ou tempo real.
// Milimetros da peca real: x no sentido do liquido, y no eixo da bobina, zero no cruzamento dos dois.
const float SOL_NUCLEO = 2.1, SOL_DIAFRAGMA = 1.5;

/** Meio do diafragma: prato rigido ate 7,6 mm e parte flexivel ate o anel (a mesma curva de modelagem/solenoide/campo.py). */
float solMembrana(float x, float sobe) { return mix(8.15 + sobe, 8.3, smoothstep(7.6, 11.3, abs(x))); }

/** Linhas do campo em volta do enrolamento, dos dois lados do eixo. */
float solCampo(vec2 p) {
    vec2 q = vec2(abs(p.x) - 13.4, (p.y - 42.3) * 0.52);
    float r = length(q), s = 0.0;
    for (int i = 0; i < 4; i++) {
        float d = (r - 5.2 - float(i) * 2.6) / 0.28;
        s += exp(-d * d) * (0.35 + 0.65 * smoothstep(0.35, 1.0, sin(atan(q.y, q.x) * 5.0 + vs.t * 4.0 + float(i))));
    }
    return s * step(0.6, abs(p.x));
}

vec3 solFluido(vec3 atras, vec3 n, float d, float v, vec3 vapor) {
    vec3 l = vasoLiquido(atras, LIQ_ALTA, n, d);
    return v > 0.004 ? mix(l, vetMistura(atras, n, d, 3.2, v, LIQ_ALTA, vapor), smoothstep(0.004, 0.06, v)) : l;
}

/** O corte, com o nucleo e o diafragma no lugar que o estado manda. */
vec3 solCorte(vec2 p, vec3 fundo, float abre, float liga) {
    float sobe = abre * SOL_DIAFRAGMA, sobeNucleo = liga * SOL_NUCLEO, zm = solMembrana(p.x, sobe);
    vec3 c = vetSobre(fundo, vasoImagem(p, Q_SOL, U_SOL, PX_SOL));
    vec4 g = vasoGuia(p, Q_SOL_FLUIDO, C_SOL);
    float d = (g.b * 255.0 - 128.0) / 127.0 * 3.0, onde = smoothstep(-0.06, 0.12, d);
    if (onde > 0.0 && vetDentro(vetUv(p, Q_SOL_FLUIDO))) {
        vec3 n = p.y > zm ? vec3(0.35 + 0.3 * onda(p * 0.35 + vec2(0.0, vs.t * 0.1)), 0.3, 0.3)  // camara de cima: quase parada
                          : vasoLevado(p, Q_SOL_FLUIDO, C_SOL, 7.0, 0.42, 0.55 * abre, 0.8);
        bool saida = (abs(p.x) < 3.05 && p.y < 7.7) || (p.x > -3.05 && p.y < 4.15);
        c = mix(c, solFluido(c, n, d, saida ? vs.depois : vs.antes, mix(FRIO, QUENTE, saida ? abre : 1.0)), onde);
    }
    float x = abs(p.x), folha = abs(p.y - zm);
    if (x > 7.3 && x < 11.4) {  // parte flexivel, com o furo de equilibrio
        float m = (1.0 - smoothstep(0.2, 0.2 + vs.ponto, folha)) * smoothstep(0.22, 0.3, abs(p.x + 9.6));
        c = mix(c, vec3(0.70, 0.76, 0.86) * (0.75 + 0.25 * sin(folha * 9.0)), m);
    }
    vec2 q = p - vec2(0.0, sobe);
    c = vetSobre(c, vasoImagem(q, Q_PRATO, U_PRATO, PX_SOL_MOVEL));
    if (x < 0.6 && q.y > 6.9 && q.y < 12.3) c = mix(vec3(0.10, 0.03, 0.03), LIQ_ALTA * (0.5 + 0.6 * onda(vec2(p.x * 2.0, p.y * 0.8 + vs.t * 5.0))), liga);
    c = vetSobre(c, vasoImagem(p - vec2(0.0, sobeNucleo), Q_NUCLEO, U_NUCLEO, PX_SOL_MOVEL));
    if (p.y > 25.9 + sobeNucleo && p.y < 48.9) {  // a mola encurta quando o nucleo sobe
        c = vetSobre(c, vasoImagem(vec2(p.x, 48.9 - (48.9 - p.y) * 22.8 / (22.8 - sobeNucleo)), Q_MOLA_SOL, U_MOLA_SOL, PX_SOL_MOVEL));
    }
    if (p.x > -22.0 && p.x < 27.0 && p.y > 19.6 && p.y < 76.0) {
        if (x > 10.3 && x < 16.5 && p.y > 29.7 && p.y < 54.8) {  // fios do enrolamento
            float fio = length(abs(fract(p / 1.24) - 0.5));
            c = c * mix(1.0, 0.72 + 0.45 * (1.0 - smoothstep(0.2, 0.5, fio)), smoothstep(0.5, 0.25, vs.ponto)) + vec3(1.0, 0.45, 0.1) * liga * 0.10;
        }
        c += vec3(0.25, 0.62, 1.0) * solCampo(p) * liga * 0.75;
    }
    return c;
}

vec4 solenoide(vec2 p, vec3 fundo, float abre, float liga) {
    if (textureSize(vasoCor, 0).x < 2) return vec4(0.0);
    float perto = smoothstep(1.8, 3.0, pc.camera.w), r = li.raio + 0.7 + vs.ponto;
    bool tubo = abs(p.y) < r && abs(p.x) < 67.0;  // tapa o tubo do circuito, que passa por baixo da peca
    vec4 fora = perto < 1.0 ? vasoImagem(p, Q_SOL, U_SOL_FORA, PX_SOL_FORA) : vec4(0.0);
    vec4 silhueta = perto > 0.0 ? vasoImagem(p, Q_SOL, U_SOL, PX_SOL) : fora;
    float alfa = tubo ? 1.0 : max(fora.a, silhueta.a);
    if (alfa <= 0.0) return vec4(0.0);
    vec3 c = perto <= 0.0 ? vetSobre(fundo, fora) : perto >= 1.0 ? solCorte(p, fundo, abre, liga) : mix(vetSobre(fundo, fora), solCorte(p, fundo, abre, liga), perto);
    vec4 luva = vetLuva(abs(p.x), p.y, 54.0, 67.0, 5.4, c);
    return vec4(mix(c, luva.rgb, luva.a), alfa);
}
