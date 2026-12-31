#version 460

// Um quadrado instanciado por forma da cena: capsula (tubo), caixa (peca), letra, arco, quadrilatero, imagem ou uma
// peca do compressor animado (tipos 6 em diante, em milimetros: mecanismo.hpp).
layout(location = 0) in vec4 inGeom;    // capsula: a, b | caixa e letra: centro, meia largura e altura
layout(location = 1) in vec4 inMeta;    // tipo, raio (letra: 1 = halo), borda, marcas
layout(location = 2) in vec4 inColor;
layout(location = 3) in vec4 inColor2;  // letra e imagem: retangulo no atlas
layout(location = 4) in vec4 inExtra;   // tau0, tau1, f0, f1
layout(location = 5) in vec4 inShape;   // caixa e imagem: angulo | arco: inicio, varredura | quadrilatero: vertices 3 e 4
layout(location = 6) in vec4 inMove;    // 1 + movimento, escala, pivo
layout(location = 7) in vec4 inStyle;   // material, passo da hachura, 1 + parte, 0

// Tabela de movimentos (src/mecanismos): 128 quadros de 8 numeros por movimento, dois vec4 por quadro.
layout(std430, set = 0, binding = 1) readonly buffer Movimentos { vec4 quadro[]; } tabela;

layout(push_constant) uniform Push {
    vec4 preRot;  // matriz 2x2 por linhas
    vec4 view;    // largura logica, altura logica, escala (px por unidade), tempo
    vec4 camera;  // centro x, centro y, periodo dos pulsos, zoom (1 = tudo na tela)
    vec4 halo;
    vec4 hunt;    // fim, amplitude, periodo, relogio do compressor animado
    vec4 extra;   // grossura dos tubos, setas de calor (0 a 1), ponto acompanhado (x negativo = nenhum)
    vec4 press;   // regulador de pressao; w = quanto o ventilador da evaporadora esta a frente do relogio
} pc;

layout(location = 0) out vec2 outWorld;
layout(location = 1) out vec2 outUv;
layout(location = 2) flat out vec4 outGeom;
layout(location = 3) flat out vec4 outMeta;
layout(location = 4) flat out vec4 outColor;
layout(location = 5) flat out vec4 outColor2;
layout(location = 6) flat out vec4 outExtra;
layout(location = 7) flat out vec4 outShape;
layout(location = 8) flat out vec4 outStyle;
layout(location = 9) flat out vec4 outInicioA;
layout(location = 10) flat out vec4 outInicioB;
layout(location = 11) flat out vec4 outFimA;
layout(location = 12) flat out vec4 outFimB;
layout(location = 13) flat out vec4 outTrecho;  // inicio, fim (mm), esquadria das pontas

const float VOLTA = 6.28318530718;
// Efeitos fixos (MARCA em pintorCena.ts). Movimento de mecanismo vem da tabela.
const int GIRA = 4, PERCURSO = 256;
const int TELA = 512;  // moldura de foco: raio e borda em fracao do menor lado da janela (selecao.hpp)
const int CONTORNO = 1024;  // copia de uma imagem que so desenha a divisa da peca (selecao.hpp)
const int FIXA = 2048;   // mesmo tamanho na tela em qualquer zoom, em volta da ancora f
const int LONGE = 8192;  // so com o circuito inteiro na tela
const int AMOSTRAS = 128;
const int GEADA = 16384;
const int ESCOAMENTO = 32768, CALOR = 65536, ALVO = 131072, ALTA = 262144;  // tela em escala (escoamentoCena.ts)
const float PASSO_ESCOAMENTO = 40.0;  // mm entre duas amostras
const float TUBO_POR_NUCLEO = 1.08 / 0.58;  // a cena traz o raio do nucleo antigo; o tubo novo vai ate o cobre
const int CAPSULA = 0, CAIXA = 1, ARCO = 3, QUADRILATERO = 4, IMAGEM = 5;
const int FACE = 12, TUBO = 14, PONTO = 15;

mat2 rotacao(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }

vec2 emTorno(vec2 ponto, vec2 centro, mat2 giro) { return centro + giro * (ponto - centro); }

/** Gira a forma inteira em torno de `pivo`; caixa e arco giram tambem em torno de si. */
void girar(int kind, inout vec4 geom, inout vec4 shape, vec2 pivo, float angulo) {
    mat2 giro = rotacao(angulo);
    geom.xy = emTorno(geom.xy, pivo, giro);
    if (kind == CAPSULA || kind == QUADRILATERO) geom.zw = emTorno(geom.zw, pivo, giro);
    if (kind == QUADRILATERO) shape = vec4(emTorno(shape.xy, pivo, giro), emTorno(shape.zw, pivo, giro));
    else if (kind != CAPSULA) shape.x += angulo;
}

/**
 * Le a tabela na fase do ciclo (tau = rad/s e fase em ciclos) e aplica: translacao, segundo ponto, giro em
 * torno do pivo, mistura de cor e opacidade. O mesmo que valorEm() em src/mecanismos.
 */
void animar(int kind, inout vec4 geom, inout vec4 shape, inout vec4 cor) {
    float x = fract(pc.view.w * inExtra.x / VOLTA + inExtra.y) * float(AMOSTRAS);
    int i = int(x) % AMOSTRAS;
    float t = fract(x);
    int base = (int(inMove.x) - 1) * AMOSTRAS * 2;
    int proximo = base + ((i + 1) % AMOSTRAS) * 2;
    vec4 a = tabela.quadro[base + i * 2], b = tabela.quadro[proximo];
    vec4 c = tabela.quadro[base + i * 2 + 1], d = tabela.quadro[proximo + 1];
    vec4 passo = mix(a, b, t) * inMove.y;  // tx, ty, ex, ey
    float angulo = d.x - c.x;
    angulo = c.x + (angulo - VOLTA * floor(angulo / VOLTA + 0.5)) * t;
    float mistura = mix(c.y, d.y, t);
    float opacidade = mix(c.z, d.z, t);

    geom.xy += passo.xy;
    if (kind == CAPSULA) {
        geom.zw += passo.xy + passo.zw;
    } else if (kind == QUADRILATERO) {
        geom.zw += passo.xy;
        shape += vec4(passo.xy + passo.zw, passo.xy + passo.zw);
    } else if (kind == ARCO) {
        geom.zw += passo.z;
        shape.y += passo.w / max(inMove.y, 1e-6);  // varredura e angulo: a escala do grupo nao vale
    } else {
        geom.zw = max(geom.zw + passo.zw, vec2(0.0));
    }
    if (angulo != 0.0) girar(kind, geom, shape, inMove.zw, angulo);
    if (kind != IMAGEM) cor = mix(cor, inColor2, mistura);  // na imagem, inColor2 e o recorte
    cor.a *= opacidade;
}

/** Vai do repouso ate f na janela color2.xy do ciclo, surgindo e sumindo (particulas e ar). */
void percorrer(int kind, inout vec4 geom, inout vec4 shape, inout vec4 cor, out bool oculto) {
    float ciclo = fract(pc.view.w * inExtra.x / VOLTA + inExtra.y);
    float janela = (ciclo - inColor2.x) / max(inColor2.y - inColor2.x, 1e-4);
    oculto = janela < 0.0 || janela > 1.0;
    vec2 passo = (inExtra.zw - inGeom.xy) * clamp(janela, 0.0, 1.0);
    geom.xy += passo;
    if (kind == CAPSULA || kind == QUADRILATERO) geom.zw += passo;
    if (kind == QUADRILATERO) shape += vec4(passo, passo);
    cor.a *= smoothstep(0.0, 0.18, janela) * (1.0 - smoothstep(0.75, 1.0, janela));
}

/** Os oito canais do refrigerante a `mm` do compressor, pela tabela (escoamentoCena.ts). */
void amostrarEscoamento(float mm, bool alta, out vec4 a, out vec4 b) {
    float x = max(mm, 0.0) / PASSO_ESCOAMENTO;
    // Nao mistura os dois lados da valvula: ali o estado muda de uma vez.
    int primeira = int(ceil((inStyle.w * 1000.0 - 14.0) / PASSO_ESCOAMENTO));
    int i = int(x), j = i + 1;
    if (alta) {
        i = min(i, primeira - 1);
        j = min(j, primeira - 1);
    } else {
        i = max(i, primeira);
        j = max(j, primeira);
    }
    int base = (int(inStyle.y + 0.5) - 1) * AMOSTRAS, fim = tabela.quadro.length() / 2 - 1;
    i = min(base + i, fim);
    j = min(base + j, fim);
    a = mix(tabela.quadro[i * 2], tabela.quadro[j * 2], fract(x));
    b = mix(tabela.quadro[i * 2 + 1], tabela.quadro[j * 2 + 1], fract(x));
}

/** Refrigerante de perto: raio do tubo inteiro e a aparencia nas duas pontas do pedaco. */
void escoar(int kind, int marcas, vec4 geom, inout vec4 meta) {
    meta.y *= TUBO_POR_NUCLEO * pc.extra.x;
    float mm0 = inMove.y * 1000.0, mm1 = mm0 + 1000.0 * (kind == ARCO ? inShape.y * geom.z : distance(geom.xy, geom.zw));
    if (kind == ARCO && inExtra.y < inExtra.x) {  // o fluido vai contra o angulo: o arco comeca pela saida
        float troca = mm0;
        mm0 = mm1;
        mm1 = troca;
    }
    outTrecho = vec4(mm0, mm1, inMove.zw);
    bool alta = (marcas & ALTA) != 0;
    float inicio = inExtra.w * 1000.0, estica = 1.0;
    if ((marcas & 2) != 0) {  // hunting: a evaporacao inteira estica e encolhe com a frente
        float frente = pc.hunt.x + pc.hunt.y * sin(VOLTA * pc.view.w / pc.hunt.z);
        estica = pc.hunt.x / max(frente, 0.05);
    } else inicio = 0.0;
    amostrarEscoamento(inicio + (mm0 - inicio) * estica, alta, outInicioA, outInicioB);
    amostrarEscoamento(inicio + (mm1 - inicio) * estica, alta, outFimA, outFimB);
}

/** Seta do calor: do centro do tubo (geom.xy) para o lado (geom.zw), indo e vindo com o tempo. */
void aquecer(inout vec4 geom, inout vec4 meta, inout vec4 cor) {
    float fase = fract(pc.view.w * 0.9 + inShape.x), anda = inShape.y > 0.0 ? fase : 1.0 - fase;
    vec2 dir = normalize(geom.zw - geom.xy);
    vec2 a = geom.xy + dir * (meta.y * 1.08 * pc.extra.x + 0.003 + anda * 0.013);
    geom = vec4(a, a + dir * 0.009);
    meta.y = 0.005;
    cor.a = sin(3.14159265 * fase) * 0.95 * pc.extra.y;
}

/** Peca do compressor animado: lugar em milimetros (x a partir do eixo, altura a partir da base) levado ao mundo. */
void mecanismo(int kind, vec2 corner) {
    vec2 m = mix(inGeom.xy, inGeom.zw, corner);
    outUv = corner;
    if (kind == FACE) {  // meio pixel a mais na borda solta, para ela sair suave
        float folga = 0.5 / (pc.view.z * inMove.z);
        int lados = int(inMeta.y);
        if (corner.x < 0.5 && (lados & 1) != 0) m.x -= folga;
        if (corner.x > 0.5 && (lados & 2) != 0) m.x += folga;
    } else if (kind == TUBO) {  // pipa entre dois cortes: uv = (lado, comprimento)
        m = corner.x < 0.5 ? (corner.y < 0.5 ? inGeom.xy : inGeom.zw) : (corner.y < 0.5 ? inShape.xy : inShape.zw);
        outUv = vec2(1.0 - 2.0 * corner.y, corner.x < 0.5 ? inExtra.x : inExtra.y);
    } else if (kind == PONTO) {
        outUv = corner * 2.0 - 1.0;
        vec2 d = vec2(cos(inExtra.x), sin(inExtra.x)), l = outUv * inGeom.zw;
        m = inGeom.xy + d * l.x + vec2(-d.y, d.x) * l.y;
    }
    vec2 world = vec2(inMove.x + m.x * inMove.z, inMove.y - m.y * inMove.z);
    vec2 ndc = (world - pc.camera.xy) * pc.view.z / pc.view.xy * 2.0;
    gl_Position = vec4(dot(pc.preRot.xy, ndc), dot(pc.preRot.zw, ndc), 0.0, 1.0);
    outInicioA = outInicioB = outFimA = outFimB = outTrecho = vec4(0.0);
    outWorld = m;
    outGeom = inGeom;
    outMeta = inMeta;
    outColor = inColor;
    outColor2 = inColor2;
    outExtra = inExtra;
    outShape = inShape;
    outStyle = inStyle;
}

void main() {
    const vec2 corners[6] = vec2[](vec2(0, 0), vec2(1, 0), vec2(1, 1), vec2(0, 0), vec2(1, 1), vec2(0, 1));
    vec2 corner = corners[gl_VertexIndex];
    int kind = int(inMeta.x);
    if (kind > IMAGEM) {
        mecanismo(kind, corner);
        return;
    }
    int marcas = int(inMeta.w);
    vec4 geom = inGeom;
    vec4 shape = inShape;
    vec4 cor = inColor;
    bool oculto = false;
    if (kind != 2) {
        if (inMove.x > 0.5) animar(kind, geom, shape, cor);
        if ((marcas & PERCURSO) != 0 && kind != IMAGEM) percorrer(kind, geom, shape, cor, oculto);
        if ((marcas & GIRA) != 0) girar(kind, geom, shape, inExtra.zw, (pc.view.w + (inExtra.y > 0.5 ? pc.press.w : 0.0)) * inExtra.x);  // em torno de f
    }
    vec4 meta = inMeta;
    if ((marcas & TELA) != 0) meta.yz *= min(pc.view.x, pc.view.y) / pc.view.z;  // igual em qualquer zoom
    if ((marcas & FIXA) != 0) {
        float k = 1.0 / pc.camera.w;
        geom.xy = inExtra.zw + (geom.xy - inExtra.zw) * k;
        geom.zw = kind == CAPSULA || kind == QUADRILATERO ? inExtra.zw + (geom.zw - inExtra.zw) * k : geom.zw * k;
        if (kind == QUADRILATERO) shape = inExtra.zwzw + (shape - inExtra.zwzw) * k;
        if (kind != 2) meta.yz *= k;
    }
    if ((marcas & LONGE) != 0) {
        cor.a *= 1.0 - smoothstep(1.15, 1.6, pc.camera.w);
        oculto = oculto || cor.a <= 0.0;
    }
    outInicioA = outInicioB = outFimA = outFimB = outTrecho = vec4(0.0);
    if ((marcas & ESCOAMENTO) != 0 && kind != CAIXA) escoar(kind, marcas, geom, meta);
    if ((marcas & GEADA) != 0 && shape.x > 0.5) meta.y *= pc.extra.x;  // geada no tubo engrossa com ele
    if ((marcas & CALOR) != 0) {
        aquecer(geom, meta, cor);
        oculto = cor.a <= 0.0;
    }
    if ((marcas & ALVO) != 0) {  // anel em volta do ponto acompanhado
        // Com o circuito inteiro na tela o anel nao encolhe alem do que o dedo enxerga.
        geom = vec4(pc.extra.zw, vec2(max(0.0194 * pc.extra.x + 0.008, 0.024 * min(pc.view.x, pc.view.y) / pc.view.z)));
        meta.yz = vec2(geom.z, max(0.0012, 4.0 / pc.view.z));
        cor.a = 0.9;
        oculto = pc.extra.z < 0.0;
    }
    float margin = 2.0 / pc.view.z;
    vec2 lo;
    vec2 hi;
    if (kind == 0) {
        lo = min(geom.xy, geom.zw) - meta.y - margin;
        hi = max(geom.xy, geom.zw) + meta.y + margin;
    } else if (kind == ARCO) {
        lo = geom.xy - geom.z - meta.y - margin;
        hi = geom.xy + geom.z + meta.y + margin;
    } else if (kind == QUADRILATERO) {
        lo = min(min(geom.xy, geom.zw), min(shape.xy, shape.zw)) - margin;
        hi = max(max(geom.xy, geom.zw), max(shape.xy, shape.zw)) + margin;
    } else {
        float pad = kind == CAIXA ? margin : 0.0;
        vec2 meia = geom.zw;
        if (kind == CAIXA && shape.x != 0.0) {  // o quadrado cobre a caixa girada
            vec2 c = abs(vec2(cos(shape.x), sin(shape.x)));
            meia = vec2(c.x * geom.z + c.y * geom.w, c.y * geom.z + c.x * geom.w);
        }
        lo = geom.xy - meia - pad;
        hi = geom.xy + meia + pad;
    }
    vec2 world = mix(lo, hi, corner);
    vec2 recorte = corner;
    if (kind == IMAGEM) {  // gira o quadrado; o do contorno cresce 2 pixels para a linha sair tambem por fora
        vec2 meia = max(geom.zw, vec2(1e-6));
        vec2 folga = (marcas & CONTORNO) != 0 ? vec2(meta.y + margin) : vec2(0.0);
        world = geom.xy + rotacao(shape.x) * ((corner * 2.0 - 1.0) * (meia + folga));
        recorte = 0.5 + (corner - 0.5) * (meia + folga) / meia;
    }
    vec2 screen = (world - pc.camera.xy) * pc.view.z + pc.view.xy * 0.5;
    vec2 ndc = screen / pc.view.xy * 2.0 - 1.0;
    // Pre-rotation so no clip space: camera e toques continuam em coordenadas logicas.
    gl_Position = vec4(dot(pc.preRot.xy, ndc), dot(pc.preRot.zw, ndc), 0.0, 1.0);
    outWorld = world;
    outUv = mix(inColor2.xy, inColor2.zw, recorte);
    outGeom = geom;
    outMeta = meta;
    outColor = cor;
    outColor2 = inColor2;
    if (oculto) gl_Position = vec4(3.0, 3.0, 0.0, 1.0);  // fora do quadro
    outExtra = inExtra;
    outShape = shape;
    outStyle = inStyle;
}
