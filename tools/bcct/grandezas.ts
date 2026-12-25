/**
 * BCCT · complementação da etapa K+ (KP-02) · identidade semântica das grandezas.
 *
 * Igualdade de dimensão não basta para duas grandezas serem a mesma: “several different quantities may share the
 * same SI unit … It is therefore important not to use the unit alone to specify the quantity” (BIPM-SI-2019, §2.3.4,
 * p. 136). Aqui ficam as regras explícitas que o compilador aplica além da dimensão:
 *
 *   1. identidade: duas grandezas são compatíveis só se forem a mesma GRZ ou se uma for, por relação e_um declarada no
 *      registro, um caso da outra (pressão absoluta e_um pressão); a direção importa;
 *   2. unidade aceita: um valor escrito para uma grandeza usa uma das unidades que a GRZ declara (unidade_si ou
 *      unidades_aceitas), comparadas pela forma simbólica (J/m³ não é unidade de pressão, embora tenha a dimensão de Pa);
 *   3. unidade reservada: hertz só para frequência, becquerel só para atividade de radionuclídeo, gray só para dose
 *      absorvida e kerma, sievert só para equivalente de dose (Tabela 4, nota (d), p. 134; §2.3.4, p. 136);
 *   4. unidade proibida: o joule nunca expressa torque (§2.3.4, p. 136);
 *   5. escala afim: unidade com deslocamento (°C) só para temperatura; diferença de temperatura não aceita °C com o
 *      deslocamento de 273,15 K (§2.3.4, p. 136; Tabela 4, nota (f), p. 134);
 *   6. classe dimensional: GRZ que reúne grandezas diferentes de mesma dimensão (espécie “classe-dimensional”) serve à
 *      checagem dimensional, mas não dá identidade semântica a porta de executor, eixo de domínio nem escopo;
 *   7. e_um (etapa L, AF-05 e AF-04): a relação só liga grandezas de mesma dimensão e de mesma espécie (ou uma classe
 *      dimensional de mesma dimensão); o caso particular de uma grandeza é grandeza da mesma espécie;
 *   8. vocabulário (etapa L, AF-03): a espécie é lida pelo vocabulário abaixo, com sinônimos explícitos (torque →
 *      momento-de-forca); espécie fora dele fica visível como aviso até entrar no vocabulário por decisão explícita.
 */
import { formaSimbolica, simbolosSemPrefixo, type Unidade } from './unidades';

/** Espécie que marca uma GRZ sem identidade semântica (reúne grandezas de mesma dimensão). */
export const CLASSE_DIMENSIONAL = 'classe-dimensional';

/** Regra 3: símbolo → espécies a que ele é reservado. */
export const UNIDADE_RESERVADA: Readonly<Record<string, { especies: readonly string[]; local: string }>> = {
  Hz: { especies: ['frequencia'], local: 'BIPM-SI-2019, Tabela 4, nota (d), p. 134' },
  Bq: { especies: ['atividade'], local: 'BIPM-SI-2019, Tabela 4, nota (d), p. 134; §2.3.4, p. 136' },
  Gy: { especies: ['dose-absorvida', 'kerma'], local: 'BIPM-SI-2019, Tabela 4, p. 134; §2.3.4, p. 136' },
  Sv: { especies: ['equivalente-de-dose'], local: 'BIPM-SI-2019, Tabela 4, p. 134; §2.3.4, p. 136' },
};
/** Regra 4: espécie → símbolos que ela nunca usa. */
export const UNIDADE_PROIBIDA: Readonly<Record<string, { simbolos: readonly string[]; local: string }>> = {
  'momento-de-forca': { simbolos: ['J'], local: 'BIPM-SI-2019, §2.3.4, p. 136 (“the joule is never used for expressing torque”)' },
};
/** Regra 5: espécies que aceitam unidade afim (deslocamento). */
export const ESPECIES_AFINS: readonly string[] = ['temperatura-termodinamica', 'temperatura-celsius'];

/**
 * Regra 8: espécies conhecidas. Ponto de partida, não teto: cresce por edição explícita deste arquivo, com teste.
 * Estão aqui as espécies das grandezas do registro e as das regras 3 a 5.
 */
export const VOCABULARIO_ESPECIES: readonly string[] = [
  CLASSE_DIMENSIONAL,
  'pressao', 'temperatura-termodinamica', 'temperatura-celsius', 'diferenca-de-temperatura', 'massa-molar', 'massa-especifica',
  'entalpia-especifica', 'volume-especifico', 'constante-especifica-do-gas', 'capacidade-termica-especifica', 'entropia-especifica',
  'densidade-volumetrica-de-energia', 'energia', 'momento-de-forca', 'frequencia', 'atividade', 'dose-absorvida', 'kerma', 'equivalente-de-dose',
  'corrente-eletrica', 'diferenca-de-potencial-eletrico',
  'pressao-manometrica', 'diferenca-de-pressao', 'potencia-eletrica-ativa', 'capacidade-frigorifica', 'vazao-massica',
  'cop-de-resfriamento', 'umidade-relativa', 'umidade-absoluta', 'razao-de-mistura',
];
/** Regra 8: sinônimos explícitos → espécie do vocabulário (as regras 3 a 5 valem pela espécie normalizada). */
export const SINONIMOS_ESPECIE: Readonly<Record<string, string>> = {
  torque: 'momento-de-forca',
  'momento-de-uma-forca': 'momento-de-forca',
  'atividade-de-radionuclideo': 'atividade',
  'atividade-de-um-radionuclideo': 'atividade',
  'temperatura-absoluta': 'temperatura-termodinamica',
};
/** Espécie normalizada pelo vocabulário (sinônimo → espécie); fora do vocabulário, o próprio texto. */
export const normalizarEspecie = (especie: string): string => SINONIMOS_ESPECIE[especie] ?? especie;
export const especieConhecida = (especie: string): boolean => VOCABULARIO_ESPECIES.includes(normalizarEspecie(especie));

export interface Problema {
  codigo: string;
  mensagem: string;
}

/** Regras 3 a 5 numa unidade declarada por uma GRZ. */
export function problemasDaUnidade(especieDeclarada: string, texto: string, u: Unidade): Problema[] {
  const out: Problema[] = [];
  const especie = normalizarEspecie(especieDeclarada);
  for (const s of new Set(simbolosSemPrefixo(u))) {
    const r = UNIDADE_RESERVADA[s];
    if (r && !r.especies.includes(especie)) out.push({ codigo: 'unidade-reservada', mensagem: `${texto} usa ${s}, reservado a ${r.especies.join(' ou ')} (${r.local}); a espécie declarada é “${especie}”` });
    const p = UNIDADE_PROIBIDA[especie];
    if (p && p.simbolos.includes(s)) out.push({ codigo: 'unidade-reservada', mensagem: `${texto} usa ${s}, que não expressa “${especie}” (${p.local})` });
  }
  if (u.deslocamento !== 0 && !ESPECIES_AFINS.includes(especie)) {
    out.push({ codigo: 'unidade-afim-indevida', mensagem: `${texto} é unidade afim (deslocamento ${u.deslocamento}); escala afim só cabe em temperatura (${ESPECIES_AFINS.join(', ')}), nunca em “${especie}” (BIPM-SI-2019, §2.3.4, p. 136)` });
  }
  return out;
}

export interface GrandezaSemantica {
  id: string;
  especie: string;
  /** Forma simbólica → texto da unidade como a GRZ escreve. */
  aceitas: ReadonlyMap<string, string>;
}

/** Regra 2: a unidade é uma das declaradas pela grandeza? */
export function unidadeAceita(g: GrandezaSemantica, u: Unidade): boolean {
  return g.aceitas.has(formaSimbolica(u));
}

/** Regra 1: a grandeza “de” é a grandeza “para” ou, por e_um declarado (transitivo), um caso dela. */
export function ehDaGrandeza(de: string, para: string, eUm: ReadonlyMap<string, readonly string[]>): boolean {
  const vistos = new Set<string>();
  const fila = [de];
  while (fila.length) {
    const x = fila.shift()!;
    if (x === para) return true;
    if (vistos.has(x)) continue;
    vistos.add(x);
    fila.push(...(eUm.get(x) ?? []));
  }
  return false;
}
