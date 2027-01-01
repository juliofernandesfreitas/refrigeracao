/** Carga térmica da adega 3D: preenche a conta de adega do app (sem mudar nenhuma fórmula) e escolhe o equipamento. */
import { calcularAdega, type ResultadoAdega } from '../core/adega/cargaAdega';
import { CIDADES } from '../core/adega/clima';
import type { UsoAdega } from '../core/adega/microclima';
import type { TipoVidro } from '../core/cargaTermica';
import { FORM_PADRAO, aplicarCidade, paraProjeto, type FormAdega } from '../ui/cargaAdega';
import { lerInteiro } from '../ui/numeros';
import { escolherMotor, escolherValvula, type MotorEscolhido, type ValvulaEscolhida } from '../camara-fria/equipamentos';
import { CAVES, escolherCave, type Cave, type CaveEscolhida } from './evaporadora';
import { MODELOS_3D, type IdModelo, type Medidas } from './modelos';

export interface EntradaAdega3D {
  modelo: IdModelo; med: Medidas; uso: UsoAdega; vidro: TipoVidro;
  /** Posição em CIDADES. */
  cidade: number;
  /** Temperatura da sala ao lado e da adega (°C), garrafas que entram por dia e horas de motor por dia. */
  sala: number; ti: number; garrafas: number; horas: number;
}
export type SaidaAdega3D =
  | { ok: false; erros: string[] }
  | { ok: true; r: ResultadoAdega; qW: number; V: number; evap: number; cond: number; motorMin: number; motorMax: number; rejeicao: number; paraEvap: number; cave: CaveEscolhida; motor: MotorEscolhido; passa: number; valvula: ValvulaEscolhida };

/** Ajuste digitado na Adega 3D: garrafas é quantidade ("1.000" é mil); o resto é decimal. NaN = não entendido. */
export function lerAjuste(chave: string, texto: string): number {
  const s = texto.replace(/−/g, '-').replace(/\s/g, '');
  return chave === 'garrafas' ? lerInteiro(s) ?? NaN : parseFloat(s.replace(',', '.'));
}

const t = (v: number) => String(Math.round(v * 1000) / 1000).replace('.', ',');

/** O formulário de adega do app, preenchido com o modelo e as medidas do desenho. */
export function formulario(e: EntradaAdega3D, cave: Cave = CAVES[0]): FormAdega {
  const mo = MODELOS_3D[e.modelo], sups = mo.superficies(e.med);
  return aplicarCidade({
    ...FORM_PADRAO, uso: e.uso, ti: t(e.ti), c: t(e.med.c), l: t(e.med.l), a: t(mo.alturaMedia?.(e.med) ?? e.med.a),
    salaT: t(e.sala), repDia: String(Math.round(e.garrafas)), tOp: t(e.horas), fluido: 'R-404A',
    // O ventilador da evaporadora escolhida fica ligado direto (degelo natural) e vira calor dentro da adega.
    ventModo: 'catalogo', ventW: t(cave.potencia), ventH: '24',
    // Em apartamento o piso dá para outro ambiente: conta como a sala. Só o porão fica no solo.
    superficies: FORM_PADRAO.superficies.map((s) => ({ ...s, ...(s.id === 'piso' ? { lado: 'sala' as const } : {}), ...sups[s.id], vidro: e.vidro })),
  }, CIDADES[e.cidade]);
}

export function calcular(e: EntradaAdega3D): SaidaAdega3D {
  // O ventilador depende da evaporadora, e a evaporadora depende da carga: começa na menor e sobe até atender.
  for (let n = 0; ; n++) {
    const r = calcularAdega(paraProjeto(formulario(e, CAVES[n]), CIDADES[e.cidade].alt)), s = r.selecao, erros = [...r.avisos, ...(s?.avisos ?? [])].filter((a) => a.nivel === 'erro').map((a) => a.texto);
    if (!r.ok || !s?.ok || erros.length) return { ok: false, erros: erros.length ? erros : ['Confira as medidas e a temperatura.'] };
    const evap = s.tEvap_C, cond = s.tCond_C, motorMin = s.compressor.min_kW * 1000, paraEvap = s.evaporador.capCatalogo_kW * 1000;
    const cave = escolherCave(paraEvap, evap, e.med.c);
    if (CAVES.indexOf(cave.e) > n) continue;
    const motor = escolherMotor(motorMin, evap, cond, false);
    // A evaporadora costuma sobrar em adega pequena: a válvula acompanha o que o motor puxa, sem passar da evaporadora.
    const passa = Math.min(cave.cap, motor.cap * motor.qtd);
    return { ok: true, r, qW: r.qReq_W, V: r.volumeM3, evap, cond, motorMin, motorMax: s.compressor.max_kW * 1000, rejeicao: s.condensador.thr_kW * 1000, paraEvap, cave, motor, passa, valvula: escolherValvula(passa, evap, cond) };
  }
}
