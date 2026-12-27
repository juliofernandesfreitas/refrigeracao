/**
 * Cena da tela cheia em escala para o motor Vulkan: os mesmos equipamentos, medidas, estados e textos do Canvas 2D
 * (escala/conteudoEscala.ts), em metros. O compressor hermético é só um lugar na cena: quem o desenha e move, quadro a
 * quadro, é o motor nativo (mecanismo.hpp). O caminho da linha de líquido é próprio do Vulkan (arranjoVulkan.ts).
 */
import {
  GEOMETRIA, circuitPathSampler, type AcessoriosComerciais, type CircuitDiagramState,
} from '../../../core/simulador';
import { aleatorio, ret, type Ponto, type Retangulo } from '../canvas/desenho';
import {
  CAIXAS, CARTUCHO_VET, SEDE_VET_X, planoLinha, posicaoVET, type IdPeca, type PlanoLinha,
} from '../canvas/LineComponentsRenderer';
import {
  aberturaVET, continuidadeVapor, corParcelaLiquido, fracaoVaporVisual, type IdAlvo,
} from '../canvas/RefrigerationCanvas';
import { elementoDoAlvo } from '../canvas/alvosDoModelo';
import { COR, TOKENS_ESCURO, codigoFase, indiceCorFluido, paletaFluido } from '../canvas/SimulatorColorTokens';
import {
  MUNDO as MUNDO_REAL, type CurvaTracado, type Trecho,
} from '../escala/arranjoEscala';
import {
  NUCLEO, PASSO, TRECHOS, montarTabela, planoSemi, preencherTabela,
  type RotuloEscala, type Tabela, type alertasEscala,
} from '../escala/conteudoEscala';
import type { EscolhaCompressor } from '../escala/telaEscala';
import {
  LONGE, arranjoVulkan, estadoDaValvula, type ArranjoVulkan, type IdVaso, type TamanhoTrocadores,
} from './arranjoVulkan';
import ATLAS from './atlasEscala.json';
import type { CenaVulkan } from './cenaVulkan';
import { ladoDeAlta, tabelasDoEscoamento, type OleoNoGas } from './escoamentoCena';
import { ORIGEM_COMPRESSOR, desenharCompressorEmCorte } from './equipamentosCena';
import { PECAS_PADRAO, type PecasOpcionais } from './pecasOpcionais';
import { PECA_ACB } from './pressostatos';
import { FORMA, MARCA, MATERIAL, Pintor, ampliar, corRgba, type Cor, type FormaCena, type Grupo } from './pintorCena';

const T = TOKENS_ESCURO, PALETA = paletaFluido(T), PI = Math.PI;
const CHAPADO = Object.freeze({ material: MATERIAL.CHAPADO }), METAL = Object.freeze({ material: MATERIAL.METAL });
/** O mundo da cena é em metros; o arranjo, em milímetros. */
const EM_METROS: Grupo = Object.freeze({ ponto: (x: number, y: number) => [x / 1000, y / 1000] as const, escala: 0.001 });
/** Traço da mesma grossura em qualquer zoom: a marca TELA mede em fração do menor lado da janela, e o grupo divide por mil. */
const naTela = (mm: number) => (mm / MUNDO_REAL.altura) * 1000;
const degrade = (baixo: string): Partial<FormaCena> => ({ material: MATERIAL.DEGRADE, cor2: corRgba(baixo) });
const PARTE_DO_TRECHO: Readonly<Record<Trecho, string>> = Object.freeze({
  descarga: 'linha_descarga', condensador: 'condensador', linha_liquido: 'linha_liquido', linha_liquido_apos_filtro: 'linha_liquido',
  linha_bifasica: 'linha_bifasica', evaporador: 'evaporador', succao: 'linha_succao',
});

type Recorte = readonly [number, number, number, number];
function recorte(nome: keyof typeof ATLAS.recortes): Recorte {
  const [x, y, w, h] = ATLAS.recortes[nome];
  return [x / ATLAS.largura, y / ATLAS.altura, (x + w) / ATLAS.largura, (y + h) / ATLAS.altura];
}
/** A ordem é a de MechanismPicture (cena.hpp). */
const RECORTES_MTZ80 = Object.freeze(
  (['fundo', 'giro', 'barra', 'p1a', 'p1b', 'p2a', 'p2b', 'b1cabeca', 'b1haste', 'b2cabeca', 'b2haste'] as const).map(recorte));

// ── Tubos e fluido ──────────────────────────────────────────────────────────

/** Pedaço do caminho: reta de `a` a `b` ou curva em U da serpentina. */
interface Pedaco {
  readonly trecho: Trecho;
  readonly l0: number;
  readonly l1: number;
  readonly a: Ponto;
  readonly b: Ponto;
  readonly curva: CurvaTracado | null;
}

function pedacos(t: ReturnType<ArranjoVulkan['tracadoDe']>): readonly Pedaco[] {
  const saida: { -readonly [K in keyof Pedaco]: Pedaco[K] }[] = [];
  for (let i = 1; i < t.pontos.length; i++) {
    const a = t.pontos[i - 1], b = t.pontos[i], meio = (a.l + b.l) / 2, u = saida[saida.length - 1];
    if (b.l - a.l < 1e-6) continue;
    const curva = t.curvas.find((c) => meio > c.l0 && meio < c.l1) ?? null;
    const segue = u && u.trecho === b.trecho && u.curva === curva
      && (curva || Math.abs((u.b.x - u.a.x) * (b.y - a.y) - (u.b.y - u.a.y) * (b.x - a.x)) < 1e-3);
    if (segue) { u.b = b; u.l1 = b.l; } else saida.push({ trecho: b.trecho, l0: a.l, l1: b.l, a, b, curva });
  }
  return saida;
}

/** Desenha a parte de `l0` a `l1` do pedaço; na curva, o arco vai sempre no sentido do ângulo. */
function tubo(p: Pintor, q: Pedaco, l0: number, l1: number, largura: number, cor: string, extra: Partial<FormaCena> = {}, dx = 0, dy = 0) {
  const u0 = (l0 - q.l0) / (q.l1 - q.l0), u1 = (l1 - q.l0) / (q.l1 - q.l0);
  if (!q.curva) {
    const em = (u: number) => ({ x: q.a.x + (q.b.x - q.a.x) * u + dx, y: q.a.y + (q.b.y - q.a.y) * u + dy }), a = em(u0), b = em(u1);
    p.linha(a.x, a.y, b.x, b.y, largura, cor, extra);
    return;
  }
  const c = q.curva, inicio = c.lado > 0 ? -PI / 2 + PI * u0 : 1.5 * PI - PI * u1, vapor = extra.p ?? [0, 0, 0, 0];
  p.arco({ x: c.x + dx, y: c.y + dy }, c.r, largura, inicio, PI * (u1 - u0), cor, {
    ...extra, p: [inicio, PI * (u1 - u0), vapor[0], vapor[1]], ...(extra.tau && c.lado < 0 ? { tau: [extra.tau[1], extra.tau[0]] } : {}),
  });
}

const COBRE = [['#3f2517', 1], ['#a4643a', 0.94], ['#dca172', 0.82], ['#7a4529', 0.72]] as const;

/** Uma cor de cada vez no circuito inteiro: assim a ponta redonda de um trecho não cobre o fluido do vizinho. */
function pintarCobre(p: Pintor, a: ArranjoVulkan, lista: readonly Pedaco[]) {
  for (const q of lista) {
    if (q.trecho !== 'evaporador' && q.trecho !== 'condensador') continue;
    p.identificar(PARTE_DO_TRECHO[q.trecho], () => tubo(p, q, q.l0, q.l1, a.larguraTubo(q.trecho) + 8, 'rgba(0, 0, 0, 0.45)', CHAPADO, 5, 9));
  }
  for (const [cor, k] of COBRE) {
    for (const q of lista) p.identificar(PARTE_DO_TRECHO[q.trecho], () => tubo(p, q, q.l0, q.l1, a.larguraTubo(q.trecho) * k, cor, CHAPADO));
  }
}

/** Comprimento máximo de um pedaço de fluido (mm): curto o bastante para a parcela de vapor mudar aos poucos. */
const PASSO_FLUIDO = 120;

/** Quanto a emenda de dois pedaços avança por milímetro de lado: 0 em linha reta, 1 num canto de 90 graus. */
function esquadria(antes: Pedaco | undefined, depois: Pedaco | undefined): number {
  if (!antes || !depois || antes.curva || depois.curva) return 0;  // a curva em U já sai na direção do passe
  const direcao = (q: Pedaco) => { const d = Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y); return { x: (q.b.x - q.a.x) / d, y: (q.b.y - q.a.y) / d }; };
  const a = direcao(antes), b = direcao(depois), k = (a.y * b.x - a.x * b.y) / Math.max(0.1, 1 + a.x * b.x + a.y * b.y);
  return Math.abs(k) < 1e-3 ? 0 : k;
}

/**
 * Óleo que o gás leva: sai do compressor, quase todo fica no separador e o resto dá a volta e desce pela sucção.
 * As quantidades são só do desenho.
 */
function oleoDoCaminho(a: ArranjoVulkan, t: Tabela, pecas: PecasOpcionais): OleoNoGas {
  const c = a.caixaDoVaso('separador_oleo'), succao = TRECHOS.indexOf('succao');
  let passa = pecas.separadorOleo ? t.n : -1;
  for (let i = 0; pecas.separadorOleo && i < t.n; i++) if (t.x[i] > c.x && t.x[i] < c.x + c.w && t.y[i] > c.y && t.y[i] < c.y + c.h) passa = i;
  return (i) => (t.trecho[i] === succao ? 0.16 : i <= passa ? 0.62 : pecas.separadorOleo ? 0.07 : 0.62);
}

/** Núcleo com a cor da fase e as bolhas, gotas ou traços presos ao tempo de trânsito. Devolve o tempo da volta (s). */
function pintarFluido(p: Pintor, a: ArranjoVulkan, t: Tabela, lista: readonly Pedaco[], estado: CircuitDiagramState, oleo: OleoNoGas): number {
  const perfil = estado.cenario.perfil, noPasso = (l: number) => Math.min(t.n - 1, Math.max(0, Math.floor(l / PASSO)));
  const corDe = (i: number) => indiceCorFluido(t.fase[i], t.titulo[i]);
  const ate = [0];
  for (let i = 0; i < t.n; i++) ate.push(ate[i] + PASSO / t.velocidade[i]);
  const tauEm = (l: number) => { const i = noPasso(l); return ate[i] + ((l - i * PASSO) / PASSO) * (ate[i + 1] - ate[i]); };
  const primeiraTabela = p.movimentos.length + 1;
  p.movimentos.push(...tabelasDoEscoamento(t, oleo));
  const valvula = Math.max(0, t.fase.indexOf(codigoFase('bifasico_evaporando')) * PASSO + 14);
  const inicioEvaporador = lista.find((q) => q.trecho === 'evaporador')?.l0 ?? 0;
  for (const [ordem, q] of lista.entries()) {
    for (let l0 = q.l0; q.l1 - l0 > 1e-6;) {
      // Segue enquanto a fase e a cor não mudam
      const i = noPasso(l0 + PASSO / 2);
      let l1 = l0;
      do l1 = Math.min(q.l1, (Math.floor(l1 / PASSO + 1e-6) + 1) * PASSO);
      while (l1 < q.l1 && l1 - l0 < PASSO_FLUIDO && t.fase[noPasso(l1)] === t.fase[i] && corDe(noPasso(l1)) === corDe(i));
      const m = noPasso((l0 + l1) / 2), fase = t.fase[m], titulo = t.titulo[m];
      let cor = PALETA.nucleo[corDe(m)], marcas = MARCA.FLUIDO | MARCA.ESCOAMENTO | (ladoDeAlta(fase) ? MARCA.ALTA : 0), cor2 = corRgba(PALETA.particula[corParcelaLiquido(fase)]);
      let f: readonly [number, number] = [0, 0];
      const evap = perfil.oscilacao ? circuitPathSampler.fracaoNoTrocador(t.s[m]) : null;
      if (evap?.trocador === 'evaporador') {  // hunting: a frente vai e volta, a cada quadro, no motor
        const x = perfil.tituloEntradaEvaporador;
        cor = PALETA.nucleo[indiceCorFluido(codigoFase('bifasico_evaporando'), x + (1 - x) * Math.min(1, evap.fracao / perfil.fimEvaporacao))];
        cor2 = corRgba(PALETA.nucleo[indiceCorFluido(codigoFase('vapor_superaquecido_baixa'), 1)]);
        marcas |= MARCA.HUNTING;
        f = [evap.fracao, inicioEvaporador / 1000];
      }
      const quadro: Partial<FormaCena> = {
        marcas, cor2, f, tau: [tauEm(l0), tauEm(l1)], material: MATERIAL.CHAPADO,
        p: [fracaoVaporVisual(fase, titulo), continuidadeVapor(fase, titulo) > 0.5 ? 1 : 0, 0, 0],
        hachura: primeiraTabela, escalaMovimento: l0, reserva: valvula,  // o grupo leva as distâncias para metros
        pivo: [l0 === q.l0 ? -esquadria(lista[ordem - 1], q) : 0, l1 === q.l1 ? esquadria(q, lista[ordem + 1]) : 0],
      };
      p.identificar(PARTE_DO_TRECHO[q.trecho], () => tubo(p, q, l0, l1, a.larguraTubo(q.trecho) * NUCLEO, cor, quadro));
      l0 = l1;
    }
  }
  return ate[t.n];
}

function pintarGeada(p: Pintor, pontos: readonly Ponto[], largura: number, noTubo = false) {
  const visto: { a: Ponto; b: Ponto }[] = [];
  for (let i = 1; i < pontos.length; i++) {
    const a = pontos[i - 1], b = pontos[i], u = visto[visto.length - 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) < 0.5) continue;
    if (u && Math.abs((u.b.x - u.a.x) * (b.y - a.y) - (u.b.y - u.a.y) * (b.x - a.x)) < 1e-3) u.b = b; else visto.push({ a, b });
  }
  // p[0] = 1: engrossa junto com o tubo
  for (const { a, b } of visto) p.linha(a.x, a.y, b.x, b.y, largura + 12, '#EEF7FF', { ...CHAPADO, marcas: MARCA.GEADA, p: [noTubo ? 1 : 0, 0, 0, 0] });
}

const INVISIVEL_NO_APK_ANTIGO = 0;

/** O calor que sai do refrigerante no condensador e o que entra nele no evaporador, dos dois lados do tubo. */
function pintarCalor(p: Pintor, a: ArranjoVulkan, t: Tabela) {
  const condensando = codigoFase('condensando'), evaporando = codigoFase('bifasico_evaporando');
  for (let i = 6; i < t.n - 1; i += 9) {
    const sai = t.fase[i] === condensando, trecho = TRECHOS[t.trecho[i]];
    if ((!sai && t.fase[i] !== evaporando) || (trecho !== 'condensador' && trecho !== 'evaporador')) continue;
    for (const lado of [-1, 1]) {
      const x = t.x[i], y = t.y[i];
      p.identificar(trecho, () => p.forma({
        tipo: 0, g: [x, y, x - t.dy[i] * lado, y + t.dx[i] * lado], raio: a.larguraTubo(trecho) / 2, marcas: MARCA.CALOR,
        cor: sai ? [1, 0.82, 0.24, INVISIVEL_NO_APK_ANTIGO] : [1, 0.71, 0.24, INVISIVEL_NO_APK_ANTIGO],
        p: [(i * 0.37) % 1, sai ? 1 : -1, 0, 0], ...CHAPADO,
      }));
    }
  }
}

/** Com os trocadores reduzidos, o tubo da serpentina é mais fino que o da linha: uma luva de cobre faz a passagem. */
function pintarLuvas(p: Pintor, a: ArranjoVulkan) {
  if (a.k >= 1) return;
  const { evaporador: ev, condensador: co } = a.CORPO, { evaporador: ye, condensador: yc } = a.ALTURAS;
  for (const [id, x, y] of [['evaporador', ev.x + ev.w, ye[0]], ['evaporador', ev.x, ye[4]], ['condensador', co.x, yc[0]], ['condensador', co.x + co.w, yc[4]]] as const) {
    p.identificar(id, () => {
      const [w, h] = a.fora ? [20, 14] : [24, 22];
      p.caixa(ret(x - w, y - h, 2 * w, 2 * h), '#B87333', 6, 0, METAL);
      p.caixa(ret(x - w, y - h, 2 * w, 2 * h), '#3f2517', 6, a.fora ? 2 : 3);
    });
  }
}

function pintarSetas(p: Pintor, a: ArranjoVulkan, t: Tabela, hermetico: boolean) {
  const { ALTURAS, CORPO, setasDe } = a;
  const seta = (x: number, y: number, k: number) => {
    let m = 0, d = Infinity;
    for (let i = 0; i < t.n; i++) { const q = Math.hypot(t.x[i] - x, t.y[i] - y); if (q < d) { d = q; m = i; } }
    const dx = t.dx[m], dy = t.dy[m], px = t.x[m], py = t.y[m], base = { x: px - (dx * 15 + dy * 15) * k, y: py - (dy * 15 - dx * 15) * k };
    p.quadrilatero([{ x: px + dx * 18 * k, y: py + dy * 18 * k }, { x: px - (dx * 15 - dy * 15) * k, y: py - (dy * 15 + dx * 15) * k }, base, base], '#FFFFFF');
  };
  for (const [ys, c] of [[ALTURAS.evaporador, CORPO.evaporador], [ALTURAS.condensador, CORPO.condensador]] as const) {
    ys.forEach((y, i) => seta(c.x + c.w * (0.35 + 0.3 * (i % 2)), y, 0.6));
  }
  for (const q of setasDe(hermetico)) seta(q.x, q.y, 0.8);
}

// ── Peças da linha ──────────────────────────────────────────────────────────

/** Corpo usinado: borda clara, metal com brilho no meio e um reflexo. Coordenadas do desenho quadrado. */
function metal(p: Pintor, r: Retangulo, raio: number, cor = '#5B6B82') {
  p.caixa(r, cor, raio, 0, METAL);
  p.caixa(r, T.pecaBorda, raio, 0.0032);
}

function pintarFiltro(p: Pintor) {
  const r = CAIXAS.filtro, w = r.w * 0.47, x = r.x + r.w / 2, y = r.y + r.h / 2;
  for (const ponta of [r.y - 0.007, r.y + r.h - 0.002]) p.caixa(ret(x - w / 2, ponta, w, 0.009), '#D79A6C', 0.001, 0, METAL);
  metal(p, r, 0.014);
  for (const v of [r.y + 0.012, r.y + r.h - 0.012]) p.linha(r.x + 0.006, v, r.x + r.w - 0.006, v, 0.0026, T.pecaBorda, CHAPADO);
  for (const s of [-1, 1]) p.linha(x + s * 0.009, y - 0.0054, x, y + 0.0054, 0.004, '#F8FAFC', CHAPADO);
  p.linha(r.x + r.w * 0.28, r.y + r.h * 0.22, r.x + r.w * 0.28, r.y + r.h * 0.78, r.w * 0.1, 'rgba(255, 255, 255, 0.2)', CHAPADO);
}

function pintarVisor(p: Pintor, linha: PlanoLinha) {
  const v = linha.visor!, c = v.centro;
  const canto = (k: number, r: number): Ponto => ({ x: c.x + Math.cos(PI / 6 + (k * PI) / 3) * r, y: c.y + Math.sin(PI / 6 + (k * PI) / 3) * r });
  for (const [r, cor] of [[v.raio, T.pecaBorda], [v.raio - 0.0028, '#5B6B82']] as const) {
    p.quadrilatero([canto(0, r), canto(1, r), canto(2, r), canto(3, r)], cor);
    p.quadrilatero([canto(3, r), canto(4, r), canto(5, r), canto(0, r)], cor);
  }
  p.circulo(c, v.raioJanela + 0.002, T.pecaBorda, 0, METAL);
  p.circulo(c, v.raioJanela, PALETA.nucleo[linha.corVisor], 0, CHAPADO);
  p.circulo(c, v.raioJanela, T.vidro, 0, CHAPADO);
  if (v.bolhas) {  // descem com o fluxo, cada uma na sua faixa
    for (let k = 0; k < 6; k++) {
      const x = c.x + (((k * 0.618) % 1) - 0.5) * v.raioJanela * 1.1, r = 0.0022 + 0.0011 * (k % 3);
      const alto = Math.sqrt(Math.max(0, (v.raioJanela - r) ** 2 - (x - c.x) ** 2));
      p.circulo({ x, y: c.y - alto }, r, T.bolha, 0, {
        ...CHAPADO, marcas: MARCA.PERCURSO, cor2: [0, 1, 0, 0], tau: [2 * PI * (0.55 + 0.11 * k), k * 0.37], f: [x, c.y + alto],
      });
    }
  }
  p.circulo(c, 0.0062, v.umido ? T.visorUmido : T.visorSeco, 0, CHAPADO);
  p.circulo(c, 0.0062, T.bolha, 0.002);
}

function pintarSolenoide(p: Pintor) {
  const corpo = CAIXAS.solenoideCorpo, b = CAIXAS.solenoideBobina;
  p.linha(b.x + b.w, GEOMETRIA.ySolenoide, corpo.x, GEOMETRIA.ySolenoide, 0.008, T.pecaBorda);
  metal(p, corpo, 0.006, '#B08A4A');
  metal(p, b, 0.006, '#3B4A60');
  for (let k = 1; k <= 4; k++) p.linha(b.x + (b.w * k) / 5, b.y + 0.007, b.x + (b.w * k) / 5, b.y + b.h - 0.007, 0.0026, T.compressor.cobre, CHAPADO);
}

/** Corpo, câmara do bulbo, diafragma, haste, agulha na sede, mola e cartucho; a abertura é a do cenário. */
function pintarVET(p: Pintor, linha: PlanoLinha, abertura: number) {
  const e = linha.expansao, c = e.cabeca, corpo = e.corpo;
  if (!c || !corpo) return;
  const y = GEOMETRIA.yExpansao, pos = posicaoVET(c, abertura), eixo = T.compressor.eixo;
  metal(p, corpo, 0.006, '#B08A4A');
  metal(p, c, 0.014);
  p.caixa(ret(c.x + 0.004, c.y + 0.005, c.w * 0.6 - 0.004, c.h - 0.01), PALETA.nucleo[COR.VAPOR_BAIXA], 0.011, 0, CHAPADO);
  p.caixa(ret(c.x + 0.004, c.y + 0.005, c.w * 0.6 - 0.004, c.h - 0.01), PALETA.nucleo[COR.VAPOR_ALTA], 0.011, 0,
    { ...CHAPADO, cor: [...corRgba(PALETA.nucleo[COR.VAPOR_ALTA]).slice(0, 3), 0.65 * abertura] as unknown as Cor });
  p.caixa(ret(c.x + c.w - 0.002, y - 0.0025, SEDE_VET_X - c.x - c.w + 0.002, 0.005), '#0B0F16', 0, 0, CHAPADO);
  for (const s of [-0.009, 0.0035]) p.caixa(ret(SEDE_VET_X - 0.0015, y + s, 0.003, 0.0055), '#E2E8F0', 0, 0, CHAPADO);
  const borda = c.x + c.w * 0.6, meia = c.h / 2 - 0.0045;
  for (const s of [-1, 1]) p.linha(borda, y + s * meia, pos.diafragma, y + s * 0.006, 0.0032, '#E2E8F0');
  p.linha(pos.diafragma, y - 0.006, pos.diafragma, y + 0.006, 0.0036, '#E2E8F0');
  p.linha(pos.diafragma, y, pos.agulha + 0.001, y, 0.0024, eixo, CHAPADO);
  p.caixa(ret(SEDE_VET_X, y - 0.0035, pos.folga, 0.007), PALETA.nucleo[COR.EVAPORANDO_0 + 3], 0, 0, CHAPADO);
  const base = pos.agulha + 0.0055, k = CARTUCHO_VET, ponta = { x: pos.agulha, y };
  p.quadrilatero([ponta, { x: base, y: y - 0.0045 }, { x: base, y: y + 0.0045 }, ponta], eixo);
  for (let i = 0; i < 6; i++) {
    const em = (n: number) => ({ x: base + ((k.x - base) * n) / 6, y: y + (n > 0 && n < 6 ? (n % 2 ? 1 : -1) * 0.0035 : 0) }), a = em(i), b = em(i + 1);
    p.linha(a.x, a.y, b.x, b.y, 0.0014, T.compressor.cobre, CHAPADO);
  }
  if (!e.cartucho) p.caixa(k, '#0B0F16', 0.004, 0, CHAPADO);
}

/** Leva o desenho de uma peça do simulador quadrado para o lugar e o tamanho dela, em milímetros. */
const naPeca = (y: number, para: Ponto, escala: number): Grupo => ampliar({ x: GEOMETRIA.xEsquerda, y }, para, escala);
function expansaoDeitada({ VALVULA }: ArranjoVulkan): Grupo {  // a válvula fica na horizontal: um quarto de volta
  const de = { x: GEOMETRIA.xEsquerda, y: GEOMETRIA.yExpansao }, para = VALVULA.eixo, k = 1150;
  return { ponto: (x, y) => [para.x - (y - de.y) * k, para.y + (x - de.x) * k], escala: k, giro: PI / 2 };
}

/** Filtro e visor nasceram na vertical, com o fluxo para baixo: um quarto de volta leva o fluxo para a direita. */
const pecaDeitada = (y: number, para: Ponto, k: number): Grupo => (
  { ponto: (px, py) => [para.x + (py - y) * k, para.y - (px - GEOMETRIA.xEsquerda) * k], escala: k, giro: -PI / 2 });

/**
 * Filtro secador e visor (docs/simulador-vulkan/27): a vista do técnico e, embaixo, o corte, que surge ao aproximar. A
 * fase antes e depois do filtro, a umidade e a obstrução são as do cenário; o resto do desenho é ilustrativo.
 */
function pintarLinhaLiquido(p: Pintor, { LINHA_LIQUIDO, fora, larguraTubo }: ArranjoVulkan, linha: PlanoLinha, t: Tabela) {
  const { escala: k, centro: c, corte, comprimento, meiaAltura } = LINHA_LIQUIDO, tem = (id: IdPeca) => (linha.pecas.some((x) => x.id === id) ? 1 : 0);
  const filtro = tem('filtro_secador'), visor = tem('visor_liquido');
  if (!filtro && !visor) return;
  const vapor = (trecho: Trecho) => { const i = t.trecho.indexOf(TRECHOS.indexOf(trecho)) + 4; return fracaoVaporVisual(t.fase[i], t.titulo[i]); };
  const umido = linha.visor?.umido ? 1 : 0, ruim = linha.geadaFiltro ? 1 : 0;
  for (const [y, emCorte] of [[c.y, 0], [corte, 1]]) {
    p.forma({
      tipo: FORMA.IMAGEM, g: [c.x, y, (comprimento / 2) * k, meiaAltura * k], marcas: MARCA.LINHA_LIQUIDO,
      cor: [vapor('linha_liquido'), vapor('linha_liquido_apos_filtro'), umido, INVISIVEL_NO_APK_ANTIGO], cor2: [umido, ruim * 0.85, filtro, visor],
      p: [0, emCorte, ruim, 0], ...(fora ? { tau: [larguraTubo('linha_liquido') * 0.54, 0] as const } : {}),
    });
  }
}

/** Desenha com a marca que esconde estas formas no motor que já tem as imagens da peça. */
function soNoAntigo(p: Pintor, desenhar: () => void, marca: number = MARCA.SO_ANTIGO) {
  const de = p.formas.length;
  desenhar();
  for (let i = de; i < p.formas.length; i++) p.formas[i] = { ...p.formas[i], marcas: p.formas[i].marcas | marca };
}

/**
 * Válvula de expansão e bulbo (docs/simulador-vulkan/29 §8): fechados de longe, em corte ao aproximar. Abertura, título e
 * oscilação são os do cenário; curso, forças e caminho do fluido são ilustrativos.
 */
function pintarValvulaEBulbo(p: Pintor, a: ArranjoVulkan, estado: CircuitDiagramState, t: Tabela) {
  const v = estadoDaValvula(estado.cenario), i = t.trecho.lastIndexOf(TRECHOS.indexOf('linha_liquido_apos_filtro')) - 4;
  const forma = (centro: Ponto, k: number, meia: Ponto, origem: Ponto, tubo: Trecho, noBulbo: number) => p.forma({
    tipo: FORMA.IMAGEM, g: [centro.x, centro.y, meia.x * k, meia.y * k], marcas: MARCA.VALVULA,
    cor: [fracaoVaporVisual(t.fase[i], t.titulo[i]), v.titulo, v.calor, INVISIVEL_NO_APK_ANTIGO], cor2: [v.abertura, v.oscila, v.regula ? 1 : 0, noBulbo],
    p: [0, k, origem.x, origem.y], tau: [a.larguraTubo(tubo) * 0.54, 0],  // meia largura do cobre no motor
  });
  const { escala: k, eixo, centro: c, meia } = a.VALVULA, b = a.BULBO;
  forma({ x: eixo.x - c.x * k, y: eixo.y - c.y * k }, k, meia, c, 'linha_bifasica', 0);
  forma({ x: b.zero.x + b.centro.x * b.escala, y: b.zero.y - (b.centro.y - b.eixoTubo) * b.escala }, b.escala, b.meia, b.centro, 'succao', 1);
}

/**
 * Solenoide (docs/simulador-vulkan/31): fechada de longe, em corte ao aproximar. A parcela de vapor é a do cenário. Nenhum
 * cenário a desliga: a bobina e o diafragma vão sempre abertos.
 */
function pintarSolenoideEmCorte(p: Pintor, a: ArranjoVulkan, t: Tabela) {
  const { escala: k, eixo, centro: c, meia } = a.SOLENOIDE, trecho = TRECHOS.indexOf('linha_liquido_apos_filtro');
  let m = 0, menor = Infinity;
  for (let i = 0; i < t.n; i++) { const d = t.trecho[i] === trecho ? Math.hypot(t.x[i] - eixo.x, t.y[i] - eixo.y) : Infinity; if (d < menor) { menor = d; m = i; } }
  const v = fracaoVaporVisual(t.fase[m], t.titulo[m]);
  p.forma({
    tipo: FORMA.IMAGEM, g: [eixo.x - c.y * k, eixo.y - c.x * k, meia.y * k, meia.x * k], marcas: MARCA.SOLENOIDE,
    cor: [v, v, 0, INVISIVEL_NO_APK_ANTIGO], cor2: [1, 1, 0, 0], p: [0, k, c.x, c.y], tau: [a.larguraTubo('linha_liquido_apos_filtro') * 0.54, 0],
  });
}

/** Separador ou acumulador para o APK sem as imagens: corpo, nível e, no separador, a linha de óleo. */
function pintarVasoSimples(p: Pintor, { caixaDoVaso }: ArranjoVulkan, id: 'separador_oleo' | 'acumulador', cheio: number, cor: string, ralo: readonly Ponto[]) {
  if (ralo.length) p.polilinha(ralo.flatMap((q) => [q.x, q.y]), 14, '#E0B020');
  const v = caixaDoVaso(id), m = id === 'separador_oleo' ? 14 : 0, c = ret(v.x + 4 * m, v.y + (m ? 0 : 40), v.w - 6 * m, v.h - (m ? 0 : 65)), j = ret(c.x + 9, c.y + 9, c.w - 18, c.h - 18);
  p.caixa(c, '#94A3B8', 40, 0, METAL);
  p.caixa(j, '#1E293B', 32, 0, CHAPADO);
  p.caixa(ret(j.x, j.y + j.h * (1 - cheio), j.w, j.h * cheio), cor, 20, 0, CHAPADO);
}

/** Tanque de líquido para o APK sem a imagem dele: corpo, nível, tubo pescador e válvula. */
function pintarTanqueSimples(p: Pintor, { VASOS, PESCADOR, noVaso }: ArranjoVulkan, cheio: number) {
  const { x, base, escala: e } = VASOS.tanque_liquido, c = ret(x - 113 * e, base - 468 * e, 226 * e, 468 * e), j = ret(x - 100 * e, base - 455 * e, 200 * e, 443 * e), sai = noVaso('tanque_liquido', 0, VASOS.tanque_liquido.sai).y;
  p.caixa(c, '#475569', 34, 0, METAL);
  p.caixa(j, '#3b2a22', 24, 0, CHAPADO);
  p.caixa(ret(j.x, j.y + j.h * (1 - cheio), j.w, j.h * cheio), PALETA.nucleo[COR.LIQUIDO_ALTA], 20, 0, CHAPADO);
  p.linha(x, PESCADOR.fundo, x, sai, 40, '#B87348', CHAPADO);
  p.linha(x, PESCADOR.fundo, x, sai, 30, PALETA.nucleo[COR.LIQUIDO_ALTA], CHAPADO);
  p.caixa(ret(x - 26, sai - 28, 52, 72), '#94A3B8', 6, 0, METAL);
}

/** Nível do acumulador: só um pouco de óleo no fundo ou, no retorno de líquido, cheio até a boca do tubo em U. Ilustrativo. */
const nivelDoAcumulador = (estado: CircuitDiagramState) => (estado.efeitos.includes('liquido_na_succao') ? 1 : 0.06);

/**
 * Separador, acumulador (docs/simulador-vulkan/30) e tanque de líquido (32), sempre em corte. A parcela de vapor é a do cenário;
 * níveis, ciclo da boia e caminho do fluido são ilustrativos.
 */
function pintarVasos(p: Pintor, a: ArranjoVulkan, t: Tabela, estado: CircuitDiagramState, hermetico: boolean, pecas: PecasOpcionais, nivelTanque: number | null) {
  const { CORPO, VASOS, dy, noVaso } = a;
  const na = (id: IdVaso, desenhar: () => void) => p.identificar(elementoDoAlvo(id).id, desenhar);
  const vapor = (x: number, y: number) => {
    let m = 0, menor = Infinity;
    for (let i = 0; i < t.n; i++) { const d = Math.hypot(t.x[i] - x, t.y[i] - y); if (d < menor) { menor = d; m = i; } }
    return fracaoVaporVisual(t.fase[m], t.titulo[m]);
  };
  /** `z`: o que a forma cobre no desenho da peça (x0, x1, z0, z1). */
  const forma = (id: IdVaso, ordem: number, z: Recorte, estadoDela: readonly [number, number, number], tubo: Trecho, ralo: readonly [number, number] = [0, 0], marca: number = MARCA.VASO) => {
    const k = VASOS[id].escala, meio = { x: (z[0] + z[1]) / 2, y: (z[2] + z[3]) / 2 }, c = noVaso(id, meio.x, meio.y);
    na(id, () => p.forma({
      tipo: FORMA.IMAGEM, g: [c.x, c.y, ((z[1] - z[0]) / 2) * k, ((z[3] - z[2]) / 2) * k], marcas: marca, cor: [...estadoDela, INVISIVEL_NO_APK_ANTIGO],
      cor2: [ordem, ...ralo, 0], p: [0, k, meio.x, meio.y], tau: [a.larguraTubo(tubo) * 0.54, 0],
    }));
  };
  if (pecas.separadorOleo) {
    // Entra pelo lado do cárter: no hermético, em linha reta; no semi-hermético, subindo até o óleo. O ponto exato é a confirmar
    const s = VASOS.separador_oleo, fim = hermetico ? 1036 + a.anda : CORPO.semi.x + CORPO.semi.w + 36, sobe = hermetico ? -100 : (s.base - 1440 + 30 + dy) / s.escala, sai = noVaso('separador_oleo', 68, 9), y = 1514 - dy;
    soNoAntigo(p, () => na('separador_oleo', () => pintarVasoSimples(p, a, 'separador_oleo', 0.3, '#E0B020',
      [sai, { x: sai.x, y }, { x: fim, y }, ...(hermetico ? [] : [{ x: fim, y: 1410 - dy }])])), MARCA.VASO);
    forma('separador_oleo', 0, [(fim - s.x) / s.escala - 9, 92, -84, 270], [1, 1, 0], 'descarga', [(fim - s.x) / s.escala, sobe]);
  }
  if (pecas.acumuladorSuccao) {
    const nivel = nivelDoAcumulador(estado), y = 1060 - dy;
    soNoAntigo(p, () => na('acumulador', () => pintarVasoSimples(p, a, 'acumulador', 0.08 + 0.7 * nivel, nivel > 0.5 ? '#1D4ED8' : '#E0B020', [])), MARCA.VASO);
    forma('acumulador', 1, [-72, 72, -24, 336], [vapor(noVaso('acumulador', -40, 0).x, y), vapor(noVaso('acumulador', 40, 0).x, y), nivel], 'succao');
  }
  if (nivelTanque !== null) {
    const { x, base, entra, escala } = VASOS.tanque_liquido, v = vapor(x, base - 300 * escala), nivel = v > 0.01 ? 0.015 : nivelTanque;  // com vapor na linha, o nível está na ponta do pescador
    soNoAntigo(p, () => na('tanque_liquido', () => pintarTanqueSimples(p, a, nivel)), MARCA.TANQUE);
    forma('tanque_liquido', 2, [-146, 118, -6, 566], [vapor(CORPO.condensador.x + CORPO.condensador.w + 20, base - entra * escala), v, nivel], 'linha_liquido', [0, 0], MARCA.TANQUE);
  }
}

/**
 * KP5 e ACB (docs/simulador-vulkan/34): fechados de longe, em corte ao aproximar. A cena só diz onde ficam: a pressão, o
 * desarme e a posição dos contatos vêm do regulador da tela.
 */
function pintarPressostatos(p: Pintor, a: ArranjoVulkan, hermetico: boolean) {
  const { kp5, acb } = a.pressostatosDe(hermetico);
  for (const [q, ehAcb] of [[kp5, 0], [acb, 1]] as const) {
    p.identificar(q.id, () => {
      soNoAntigo(p, () => {
        p.caixa(q.caixa, '#94A3B8', 9, 0, METAL);
        p.caixa(q.caixa, '#0F172A', 9, 3);
      }, MARCA.PRESSOSTATO);
      p.caixa(ret(q.tubo.x - 7, q.tubo.y - 18, 14, 9), '#B87348', 1, 0, METAL);  // tomada soldada no tubo
      p.forma({
        tipo: FORMA.IMAGEM, g: [q.lugar.x, q.lugar.y, q.meia.x * q.escala, q.meia.y * q.escala], marcas: MARCA.PRESSOSTATO,
        cor: [0, 0, 0, INVISIVEL_NO_APK_ANTIGO], cor2: [ehAcb, 0, 0, 0], p: [0, q.escala, q.centro.x, q.centro.y],
      });
    });
  }
}

function pintarPecas(p: Pintor, a: ArranjoVulkan, linha: PlanoLinha, estado: CircuitDiagramState, hermetico: boolean, tab: Tabela, pecas: PecasOpcionais) {
  const { BULBO, FILTRO, SOLENOIDE, VISOR, pressostatoDe } = a;
  const tem = (id: IdPeca) => linha.pecas.some((x) => x.id === id);
  const na = (id: IdAlvo, desenhar: () => void) => p.identificar(elementoDoAlvo(id).id, desenhar);
  // Estes dois desenhos simples ficam para o APK antigo: do 0.1.192 em diante, pintarLinhaLiquido os cobre
  if (tem('filtro_secador')) na('filtro_secador', () => {
    p.grupo(pecaDeitada(GEOMETRIA.yFiltro, FILTRO, 1500), () => pintarFiltro(p));
    if (linha.geadaFiltro) pintarGeada(p, [{ x: FILTRO.x - 25, y: FILTRO.y }, { x: FILTRO.x + 25, y: FILTRO.y }], 52);
  });
  if (tem('visor_liquido')) na('visor_liquido', () => p.grupo(pecaDeitada(GEOMETRIA.yVisor, VISOR, 1150), () => pintarVisor(p, linha)));
  pintarLinhaLiquido(p, a, linha, tab);
  pintarVasos(p, a, tab, estado, hermetico, pecas, tem('tanque_liquido') ? linha.nivelTanque ?? 0.6 : null);  // depois da linha: o corte do filtro passa por trás do tanque
  if (tem('solenoide')) na('solenoide', () => {
    soNoAntigo(p, () => p.grupo(naPeca(GEOMETRIA.ySolenoide, SOLENOIDE.eixo, 1050), () => pintarSolenoide(p)), MARCA.SOLENOIDE);
    pintarSolenoideEmCorte(p, a, tab);
  });
  // Desenhos simples, para o APK antigo: do 0.1.192 em diante, pintarValvulaEBulbo fica no lugar deles
  soNoAntigo(p, () => {
    na('expansao', () => p.grupo(expansaoDeitada(a), () => pintarVET(p, linha, aberturaVET(estado.cenario, 0))));
    const { zero, escala: k } = BULBO, b = ret(zero.x - 17 * k, zero.y - 25 * k, 50 * k, 14 * k);
    na('bulbo', () => {
      p.caixa(b, '#C9A26B', 10, 0, METAL);
      p.caixa(b, '#6B4A24', 10, 3);
    });
  });
  pintarValvulaEBulbo(p, a, estado, tab);
  if (a.fora && tem('pressostato_alta')) pintarPressostatos(p, a, hermetico);
  for (const id of ['pressostato_alta', 'pressostato_baixa'] as const) {
    if (!tem(id) || (a.fora && id === 'pressostato_alta')) continue;
    const { caixa: c, tomada } = pressostatoDe(id, hermetico);
    na(id, () => {
      p.polilinha(tomada.flatMap((q) => [q.x, q.y]), 7, T.tuboFino);
      p.caixa(c, '#94A3B8', 9, 0, METAL);
      p.caixa(c, '#0F172A', 9, 3);
      texto(p, id === 'pressostato_alta' ? 'A' : 'B', { x: c.x + c.w / 2, y: c.y + c.h / 2 + 2 }, 38, '#0F172A');
    });
  }
}

// ── Textos, sondas e alertas ────────────────────────────────────────────────

/** Texto preso ao desenho, sem halo: letras gravadas nas peças. `tamanho` em mm. */
function texto(p: Pintor, t: string, pos: Ponto, tamanho: number, cor: string) {
  p.rotulos.push({ texto: t, x: pos.x, y: pos.y, tamanho, alinhamento: 'center', cor: corRgba(cor), halo: false });
}

/** Contorno e selo "!" de cada alerta, por cima de tudo. O selo não muda de tamanho com o zoom. */
function pintarAlertas(p: Pintor, alertas: ReturnType<typeof alertasEscala>) {
  for (const a of alertas) {
    for (const c of a.caixas) {
      // Raio e borda em fração da tela: a caixa do Pintor os limitaria à medida da peça
      p.forma({
        tipo: 1, g: [c.x + c.w / 2, c.y + c.h / 2, c.w / 2, c.h / 2], raio: naTela(22), borda: naTela(a.largura), marcas: MARCA.TELA, cor: corRgba(a.cor),
      });
    }
    const c = a.caixas[0], x = c.x + c.w, y = c.y, fixo = { ...CHAPADO, marcas: MARCA.FIXA, f: [x, y] as const };
    p.circulo({ x, y }, 33, '#000000', 0, fixo);
    p.circulo({ x, y }, 28, a.cor, 0, fixo);
    p.rotulos.push({ texto: '!', x, y: y + 2, tamanho: 46, alinhamento: 'center', cor: corRgba(a.corSelo), halo: false, ancora: { x, y } });
  }
}

function pintarSondas(p: Pintor, a: ArranjoVulkan, hermetico: boolean) {
  for (const s of a.sondasDe(hermetico)) {
    const e = s.etiqueta, id = elementoDoAlvo(`sonda_${s.id}`).id, [c0, c1] = s.contatos;
    p.identificar(id, () => {
      const haste = c1 ? [c0.x, c0.y, c0.x, e.y, c1.x, e.y, c1.x, c1.y, c1.x, e.y, e.x, e.y] : [c0.x, c0.y, e.x, e.y];
      for (let i = 0; i + 3 < haste.length; i += 2) {
        p.linha(haste[i], haste[i + 1], haste[i + 2], haste[i + 3], 2 * naTela(3), T.sonda.pino, { ...CHAPADO, marcas: MARCA.TELA });
      }
      for (const c of s.contatos) {
        const fixo = { ...CHAPADO, marcas: MARCA.FIXA, f: [c.x, c.y] as const };
        p.circulo(c, 17, '#000000', 0, fixo);
        p.circulo(c, 11, T.sonda.pino, 0, fixo);
      }
      const w = 27 * s.texto.length + 44;
      p.caixa(ret(e.x - w / 2, e.y - 35, w, 70), T.sonda.etiqueta, 35, 0, { ...CHAPADO, marcas: MARCA.FIXA, f: [e.x, e.y] });
    });
    p.rotulos.push({ texto: s.texto, x: e.x, y: e.y + 2, tamanho: 48, alinhamento: 'center', cor: corRgba(T.sonda.texto), halo: false, ancora: e });
  }
}

function pintarTextos(p: Pintor, a: ArranjoVulkan, rotulos: readonly RotuloEscala[]) {
  for (const r of rotulos) {
    p.rotulos.push({
      texto: r.medida ? `${r.texto} ${r.medida}` : r.texto, x: r.x, y: r.y, tamanho: 50 * r.k, alinhamento: r.lado, cor: corRgba(T.texto),
      halo: true, ancora: { x: r.x, y: r.y }, longe: LONGE.has(r.texto),
    });
  }
  const y = 1586 - a.dy, longe = { ...CHAPADO, marcas: MARCA.LONGE };
  if (a.fora) {  // sem régua: aqui cada peça tem a própria escala
    p.rotulos.push({ texto: 'Desenho fora de escala', x: 110, y, tamanho: 45, alinhamento: 'left', cor: corRgba(T.texto), halo: true, ancora: { x: 110, y }, longe: true });
    return;
  }
  for (const [x0, y0, x1, y1] of [[110, y - 16, 110, y + 16], [110, y, 1110, y], [1110, y - 16, 1110, y + 16]]) p.linha(x0, y0, x1, y1, 6, T.texto, longe);
  p.rotulos.push({
    texto: a.k < 1 ? `1 metro · evaporadora e condensador reduzidos a ${Math.round(a.k * 100)}%` : '1 metro', x: 1135, y, tamanho: 45, alinhamento: 'left', cor: corRgba(T.texto), halo: true, ancora: { x: 1135, y }, longe: true,
  });
}

// ── Cena ────────────────────────────────────────────────────────────────────

/** Voltas por segundo da velocidade "Natural" da animação (cinematica.ts): o fluido e os ventiladores usam a mesma base. */
const GIRO_VENTILADOR = 9;

/** O caminho do refrigerante com o estado que a BCCT dá a cada ponto. */
export function tabelaDaCena(estado: CircuitDiagramState, escolha: EscolhaCompressor, tamanho: TamanhoTrocadores = 1,
  pecas: PecasOpcionais = PECAS_PADRAO): Tabela {
  const tab = montarTabela(arranjoVulkan(tamanho, pecas).tracadoDe(escolha === 'hermetico'));
  preencherTabela(tab, estado.cenario, 0);
  return tab;
}

/** `tamanho`: a evaporadora e o condensador no desenho, em fração do real; o resto continua em escala. `pecas`: a escolha do menu "Peças". */
export function montarCenaEscala(estado: CircuitDiagramState, acessorios: AcessoriosComerciais, escolha: EscolhaCompressor,
  tamanho: TamanhoTrocadores = 1, pecas: PecasOpcionais = PECAS_PADRAO): CenaVulkan {
  const a = arranjoVulkan(tamanho, pecas), { k, EIXO, ALTURAS, CENTROS_VENTILADOR, CHAO, CONEXAO, CORPO, MUNDO, alvosDe, tracadoDe } = a;
  const hermetico = escolha === 'hermetico', p = new Pintor(), linha = planoLinha(estado, acessorios);
  const tab = tabelaDaCena(estado, escolha, tamanho, pecas);
  const alvos = alvosDe(hermetico, linha);
  const { evaporador: ev, condensador: co } = CORPO, sujo = estado.cenario.id === 'CONDENSADOR_SUJO';
  let volta = 0, formasAtras = 0;

  p.grupo(EM_METROS, () => {
    p.caixa(ret(-2000, CHAO, MUNDO.largura + 4000, MUNDO.altura - CHAO), '#1E293B', 0, 0, degrade('#000000'));
    p.identificar('evaporador', () => p.imagem(ev, recorte('evaporador-corpo')));
    p.identificar('condensador', () => p.imagem(co, recorte('condensador-corpo')));
    const helices = (id: 'evaporador' | 'condensador', d: number, sentido: number, parada: boolean) => p.identificar(id, () => {
      CENTROS_VENTILADOR[id].forEach((c, i) => {
        const lado = d * 1.02;
        p.imagem(ret(c.x - lado / 2, c.y - lado / 2, lado, lado), recorte(`${id}-helice`), {
          p: [i * 0.5 + (parada ? 0.3 : 0), 0, 0, 0], ...(parada ? {} : { marcas: MARCA.GIRA, tau: [GIRO_VENTILADOR * sentido, id === 'evaporador' ? 1 : 0], f: [c.x, c.y] }),
        });
      });
    });
    // tau[1] = 1: continua com o compressor parado pelo pressostato; o do condensador para junto
    helices('evaporador', 457 * k, -1, false);
    helices('condensador', 450 * k, 1, sujo);
    p.identificar('evaporador', () => p.imagem(ev, recorte('evaporador-grade')));
    p.identificar('condensador', () => {
      p.imagem(co, recorte('condensador-grade'));
      if (!sujo) return;
      const r = aleatorio(4711), base = corRgba(T.sujeira);
      for (let i = 0; i < 520; i++) {
        const alfa = 0.25 + 0.5 * r(), x = co.x + 90 * k + r() * (co.w - 180 * k), y = co.y + 40 + r() * (co.h - 80);
        p.circulo({ x, y }, 2 + r() * 7, '#000000', 0, { ...CHAPADO, cor: [base[0], base[1], base[2], base[3] * alfa] });
      }
    });
    p.identificar('expansao', () => {
      for (const l of a.tubosFinosDe(linha)) p.polilinha(l.pontos.flatMap((q) => [q.x, q.y]), l.largura, l.cor);
    });
    const caminho = pedacos(tracadoDe(hermetico));
    pintarCobre(p, a, caminho);
    volta = pintarFluido(p, a, tab, caminho, estado, oleoDoCaminho(a, tab, pecas));
    if (estado.efeitos.includes('geada_entrada_evaporador')) {
      const y = ALTURAS.evaporador[0];
      p.identificar('evaporador', () => pintarGeada(p, [{ x: ev.x + ev.w, y }, { x: ev.x + 135 * k, y }], a.larguraTubo('evaporador'), true));
    }
    if (estado.efeitos.includes('geada_succao')) {
      // Com o acumulador, a geada para nas luvas dele e recomeça depois
      const s = tracadoDe(hermetico).pontos.filter((q) => q.trecho === 'succao'), v = a.caixaDoVaso('acumulador'), luva = a.noVaso('acumulador', 0, 340).y;
      const dentro = (q: Ponto) => pecas.acumuladorSuccao && q.x > v.x && q.x < v.x + v.w && q.y > luva && q.y < v.y + v.h;
      const entra = s.findIndex(dentro);
      p.identificar('linha_succao', () => {
        for (const parte of entra < 0 ? [s] : [s.slice(0, entra), s.slice(entra).filter((q) => !dentro(q))]) pintarGeada(p, parte, a.larguraTubo('succao'), true);
      });
    }
    pintarLuvas(p, a);
    pintarSetas(p, a, tab, hermetico);
    pintarCalor(p, a, tab);
    pintarPecas(p, a, linha, estado, hermetico, tab, pecas);
    if (!hermetico) {
      const plano = planoSemi(estado), c = CORPO.semi;
      // CAIXA_CORTE tem 0,366 de altura: aqui ela mede o que a tabela de medidas manda
      p.identificar('compressor', () => p.grupo(ampliar({ x: ORIGEM_COMPRESSOR.x, y: 0.503 }, { x: EIXO, y: c.y + c.h / 2 }, c.h / 0.366),
        () => desenharCompressorEmCorte(p, plano, T, PALETA)));
    }
    p.linha(-2000, CHAO, MUNDO.largura + 2000, CHAO, 4, '#475569', CHAPADO);
    formasAtras = p.formas.length;
    if (hermetico) {
      const luva = (x0: number, x1: number, y: number, r0: number, r1: number) => p.identificar('compressor', () => {
        for (const [q, cor] of [[1, '#6B5828'], [0.8, '#B99B58'], [0.45, '#E8D49A']] as const) {
          const d = q === 1 ? 0 : -0.15;
          p.quadrilatero([{ x: x0, y: y + (d - q) * r0 }, { x: x1, y: y + (d - q) * r1 }, { x: x1, y: y + (d + q) * r1 }, { x: x0, y: y + (d + q) * r0 }], cor);
        }
      });
      luva(CONEXAO.succao.x + 4, CONEXAO.succao.x - 18, CONEXAO.succao.y, 20, 20);
      luva(CONEXAO.descarga.x - 4, CONEXAO.descarga.x + 16, CONEXAO.descarga.y, 20, 18);
    }
    if (pecas.separadorOleo) {  // retorno de óleo no cárter, por cima do corte do compressor; altura e bitola a confirmar
      const c = CORPO.semi, x = hermetico ? a.EIXO + 107 : c.x + c.w - 6, y = hermetico ? a.noVaso('separador_oleo', 0, -75.2).y : 1410 - a.dy;
      const x0 = hermetico ? -84 : -34, x1 = 44, meia = 26;
      p.identificar(elementoDoAlvo('separador_oleo').id, () => p.forma({
        tipo: FORMA.IMAGEM, g: [x + (x0 + x1) / 2, y, (x1 - x0) / 2, meia], marcas: MARCA.VASO, cor: [1, 1, 0, INVISIVEL_NO_APK_ANTIGO],
        cor2: [3, 0, 0, 0], p: [0, 1, (x0 + x1) / 2, 0], tau: [a.larguraTubo('descarga') * 0.54, 0],
      }));
    }
    p.circulo({ x: 0, y: 0 }, 30, '#FFFFFF', 0, { ...CHAPADO, cor: [1, 1, 1, INVISIVEL_NO_APK_ANTIGO], marcas: MARCA.ALVO });
    pintarAlertas(p, a.alertasDe(estado, hermetico, alvos));
    pintarSondas(p, a, hermetico);
    pintarTextos(p, a, a.rotulosDe(estado, hermetico, linha));
    for (const x of alvos) p.area(elementoDoAlvo(x.id as IdAlvo).id, x.caixa);
    if (a.fora && linha.pecas.some((x) => x.id === 'pressostato_alta')) p.area(PECA_ACB, a.pressostatosDe(hermetico).acb.caixa);
  });

  // O grupo leva o lugar dos textos para metros; o tamanho e a âncora vão aqui
  const rotulos = p.rotulos.map((r) => ({ ...r, tamanho: r.tamanho / 1000, ...(r.ancora ? { ancora: { x: r.ancora.x / 1000, y: r.ancora.y / 1000 } } : {}) }));
  const perfil = estado.cenario.perfil, retorno = estado.efeitos.includes('liquido_na_succao');
  return Object.freeze({
    largura: MUNDO.largura / 1000,
    altura: MUNDO.altura / 1000,
    fundo: corRgba(T.fundo),
    halo: corRgba(T.fundo),
    periodoPulso: volta / Math.max(1, Math.round(volta / 0.8)),
    tempoVolta: volta,
    hunting: perfil.oscilacao
      ? Object.freeze({ fim: perfil.fimEvaporacao, amplitude: perfil.oscilacao.amplitude, periodoS: perfil.oscilacao.periodoS })
      : null,
    formas: p.formas,
    rotulos,
    partes: p.partes,
    areas: p.areas,
    movimentos: p.movimentos,
    aproxima: true,
    atlas: ATLAS.nome,
    ...(hermetico ? {
      compressorAnimado: Object.freeze({
        eixo: EIXO / 1000, base: CHAO / 1000, escala: 0.001, formasAtras, parte: p.partes.indexOf('compressor') + 1,
        cores: Object.freeze({
          succao: corRgba(PALETA.nucleo[retorno ? COR.LIQUIDO_SUCCAO : COR.VAPOR_BAIXA]),
          compressao: corRgba(PALETA.nucleo[COR.COMPRESSAO]), descarga: corRgba(PALETA.nucleo[COR.VAPOR_ALTA]),
        }),
        recortes: RECORTES_MTZ80,
      }),
    } : {}),
  });
}

