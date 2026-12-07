/**
 * Teste de estanqueidade com nitrogênio e teste de decaimento do vácuo.
 *
 * Nitrogênio: com o volume fechado, a pressão absoluta acompanha a temperatura absoluta
 * (P1/T1 = P2/T2). A pressão do fim é comparada com a esperada só pela mudança de temperatura;
 * o que caiu além disso é vazamento.
 *
 * Decaimento: com a bomba isolada, o vácuo sobe. Se fica abaixo do limite, passou. Se passou do
 * limite, a forma da curva diz o provável: subida que perde força e estabiliza = umidade
 * evaporando; subida que continua no mesmo ritmo = vazamento.
 */
import { UNIDADES, pressaoAtmosferica, type UnidadePressao } from './unidades';

export const ZERO_ABSOLUTO = 273.15;

/** Padrões de campo (editáveis no app). */
export const META_VACUO_PADRAO = 500;
export const MINUTOS_DECAIMENTO_PADRAO = 10;
export const LIMITE_DECAIMENTO_PADRAO = 1000;
/** Tolerância do teste com nitrogênio depois da correção pela temperatura, em psi. */
export const TOLERANCIA_N2_PSI_PADRAO = 1;
/** O testo 552 mede até 20.000 mícrons; acima disso a leitura conta como 20.000. */
export const FUNDO_VACUOMETRO = 20000;

export function kPaPor(u: UnidadePressao): number {
  return UNIDADES.find((x) => x.id === u)!.kPaPorUnidade;
}

/** Converte pressão entre unidades (mesma referência: manométrica para manométrica). */
export function converterPressao(valor: number, de: UnidadePressao, para: UnidadePressao): number {
  return (valor * kPaPor(de)) / kPaPor(para);
}

/**
 * Pressão manométrica esperada no fim, só pela mudança de temperatura do nitrogênio.
 * As pressões estão na mesma unidade; a altitude dá a pressão atmosférica do local.
 */
export function pressaoEsperadaN2(p1: number, t1C: number, t2C: number, unidade: UnidadePressao, altitudeM: number): number {
  const atm = pressaoAtmosferica(altitudeM) / kPaPor(unidade);
  return (p1 + atm) * ((t2C + ZERO_ABSOLUTO) / (t1C + ZERO_ABSOLUTO)) - atm;
}

export interface MarcaN2 {
  /** Pressão manométrica na unidade do teste. */
  pressao: number;
  /** Temperatura do gás (pinça no tubo ou ambiente), °C. */
  temperatura: number;
  /** Hora (ISO). */
  quando: string;
  /** De onde veio a pressão. */
  fonte: 'manifold' | 'digitado';
}

export interface ResultadoN2 {
  /** Pressão esperada no fim, só pela temperatura. */
  esperada: number;
  /** Quanto caiu além do esperado (positivo = perdeu pressão). */
  queda: number;
  /** Diferença simples fim − início, sem correção. */
  diferencaBruta: number;
  situacao: 'ok' | 'caiu' | 'subiu';
  minutos: number;
}

/** Compara o fim com o esperado pela temperatura. `toleranciaPsi` vale para queda e para subida. */
export function avaliarN2(inicio: MarcaN2, fim: MarcaN2, unidade: UnidadePressao, altitudeM: number, toleranciaPsi: number): ResultadoN2 {
  const esperada = pressaoEsperadaN2(inicio.pressao, inicio.temperatura, fim.temperatura, unidade, altitudeM);
  const queda = esperada - fim.pressao;
  const tol = converterPressao(toleranciaPsi, 'psig', unidade);
  const situacao = queda > tol ? 'caiu' : -queda > tol ? 'subiu' : 'ok';
  const minutos = Math.max(0, (Date.parse(fim.quando) - Date.parse(inicio.quando)) / 60000);
  return { esperada, queda, diferencaBruta: fim.pressao - inicio.pressao, situacao, minutos };
}

/** Ponto da curva de vácuo: segundos desde o começo e mícrons. */
export type PontoVacuo = [number, number];

export type ResultadoDecaimento = 'passou' | 'umidade' | 'vazamento' | 'reprovado' | 'cedo';

export interface AvaliacaoDecaimento {
  resultado: ResultadoDecaimento;
  /** Quanto subiu (mícrons). */
  subida: number;
  /** Ritmo da subida no começo e no fim do teste (mícrons por minuto), quando há curva. */
  ritmoInicio: number | null;
  ritmoFim: number | null;
}

/** Ritmo médio (µ/min) entre o primeiro e o último ponto de um trecho. */
function ritmo(p: readonly PontoVacuo[]): number | null {
  if (p.length < 2) return null;
  const dt = (p[p.length - 1][0] - p[0][0]) / 60;
  return dt > 0 ? (p[p.length - 1][1] - p[0][1]) / dt : null;
}

/**
 * Avalia o teste de decaimento. Abaixo do limite: passou. Acima, com curva de pelo menos 3 min:
 * se o último terço sobe a menos de 35% do ritmo do primeiro terço, a subida está estabilizando
 * (umidade); senão continua subindo (vazamento). Sem curva só dá para dizer que reprovou.
 */
export function avaliarDecaimento(inicio: number, fim: number, limite: number, pontos: readonly PontoVacuo[] = []): AvaliacaoDecaimento {
  const subida = fim - inicio;
  const dur = pontos.length >= 2 ? pontos[pontos.length - 1][0] - pontos[0][0] : 0;
  let ritmoInicio: number | null = null, ritmoFim: number | null = null;
  if (pontos.length >= 6 && dur >= 180) {
    const t0 = pontos[0][0];
    const terco = dur / 3;
    ritmoInicio = ritmo(pontos.filter((p) => p[0] - t0 <= terco));
    ritmoFim = ritmo(pontos.filter((p) => p[0] - t0 >= 2 * terco));
  }
  if (fim <= limite) return { resultado: 'passou', subida, ritmoInicio, ritmoFim };
  // Isolou a bomba já acima do limite: não dá para julgar a subida.
  if (inicio > limite) return { resultado: 'cedo', subida, ritmoInicio, ritmoFim };
  if (ritmoInicio === null || ritmoFim === null) return { resultado: 'reprovado', subida, ritmoInicio, ritmoFim };
  // Chegou ao fundo da escala: o sistema está aberto.
  if (fim >= FUNDO_VACUOMETRO) return { resultado: 'vazamento', subida, ritmoInicio, ritmoFim };
  const estabiliza = ritmoInicio > 0 && ritmoFim < 0.35 * ritmoInicio;
  return { resultado: estabiliza ? 'umidade' : 'vazamento', subida, ritmoInicio, ritmoFim };
}

/** Acrescenta um ponto à curva sem deixá-la crescer demais: passando de `maximo`, fica um a cada dois. */
export function somarPonto(pontos: readonly PontoVacuo[], p: PontoVacuo, maximo = 360): PontoVacuo[] {
  const novos = [...pontos, p];
  if (novos.length <= maximo) return novos;
  // Guarda sempre o primeiro e o último.
  return novos.filter((_, i) => i % 2 === 0 || i === novos.length - 1);
}

/** "mm:ss" ou "h:mm:ss" de uma duração em segundos. */
export function fmtDuracao(seg: number): string {
  const s = Math.max(0, Math.floor(seg));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const mm = String(m).padStart(2, '0'), ss = String(r).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
