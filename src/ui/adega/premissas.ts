/** O que foi informado e o que o app assumiu, e as variações que formam a faixa do resultado. */
import { balancoUmidade, lerEquipamento } from './umidade';
import { VIDROS, vidro, MATERIAIS, F_USO } from '../../core/cargaTermica';
import { FATOR_SOLAR } from '../../core/adega/solVidro';
import { MICROCLIMA_ADEGA } from '../../core/adega/microclima';
import type { Variacao } from '../../core/adega/faixa';
import type { ResultadoAdega } from '../../core/adega/cargaAdega';
import { faixaMargem } from '../../core/selecao';
import { fmt, lerNumero } from '../campos';
import { lerContagem, lerInteiro } from '../numeros';
import { NOMES_SUPERFICIE, condicaoInterna, foiInformado, metodoDoAr, paraProjeto, type FormAdega, type SuperficieForm } from '../cargaAdega';

export type Origem = 'informado' | 'parte' | 'local' | 'assumido';
export interface Premissa { nome: string; valor: string; origem: Origem }

const temVidro = (s: SuperficieForm) => s.id !== 'piso' && (s.vidroTodo || (lerNumero(s.vidroM2) ?? 0) > 0);
const noSol = (s: SuperficieForm) => s.lado === 'rua-sol' && temVidro(s);
const num = (s: string) => lerNumero(s) ?? 0;
const txt = (n: number) => String(n).replace('.', ',');

const LADO: Record<SuperficieForm['lado'], string> = { sala: 'ambiente interno', 'rua-sombra': 'rua, sombra', 'rua-sol': 'rua, com sol', solo: 'solo', outro: 'outro ambiente' };

function origens(f: FormAdega) {
  const o = (...k: string[]): Origem => (k.every((x) => foiInformado(f, x)) ? 'informado' : k.some((x) => foiInformado(f, x)) ? 'parte' : 'assumido');
  const daRua = (...k: string[]): Origem => (o(...k) === 'informado' ? 'informado' : f.local ? 'local' : 'assumido');
  return { o, daRua };
}

export function premissas(f: FormAdega, altitudeM: number): Premissa[] {
  const { o, daRua } = origens(f);
  const int = condicaoInterna(f);
  const r: Premissa[] = [
    { nome: 'Medidas internas', valor: `${f.c || '—'} × ${f.l || '—'} × ${f.a || '—'} m`, origem: o('c', 'l', 'a') },
    { nome: 'Uso', valor: MICROCLIMA_ADEGA[f.uso].nome, origem: o('uso') },
    { nome: 'Dentro', valor: `${fmt(int.t, 1)} °C e ${fmt(int.ur, 0)}%`, origem: o('ti', 'ur') },
    { nome: 'Sala', valor: `${f.salaT} °C e ${f.salaUr}%`, origem: o('salaT', 'salaUr') },
    { nome: 'Rua', valor: `${f.ruaT} °C e ${f.ruaUr}%${f.local ? ` · ${f.local}` : ''}`, origem: daRua('ruaT', 'ruaUr') },
    { nome: 'Altitude', valor: `${fmt(lerNumero(f.altitude) ?? altitudeM, 0)} m`, origem: f.altitude ? daRua('altitude') : altitudeM ? 'informado' : 'assumido' },
  ];
  for (const s of f.superficies) {
    const k = `sup.${s.id}.`;
    const opaca = s.construcao === 'u' ? `U ${s.uManual}` : `${MATERIAIS[s.isolante].nome.split(' (')[0]} ${s.espessura} mm`;
    const partes = [LADO[s.lado], ...(s.vidroTodo ? [] : [opaca]), ...(temVidro(s) ? [`${s.vidroTodo ? 'toda' : `${s.vidroM2} m²`} de vidro ${vidro(s.vidro).nome.toLowerCase()}`] : [])];
    const campos = [`${k}lado`, ...(s.vidroTodo ? [] : [s.construcao === 'u' ? `${k}uManual` : `${k}espessura`]), ...(temVidro(s) ? [`${k}vidro`] : [])];
    r.push({ nome: NOMES_SUPERFICIE[s.id], valor: partes.join(', '), origem: o(...campos) });
  }
  const sois = f.superficies.filter(noSol);
  if (sois.length) r.push({
    nome: 'Sol pelo vidro', origem: f.latitude ? o(...sois.map((s) => `sup.${s.id}.fatorSolar`)) : 'assumido',
    valor: f.latitude ? `fator solar ${[...new Set(sois.map((s) => fmt(lerNumero(s.fatorSolar) ?? FATOR_SOLAR[s.vidro].fs, 2)))].join(' e ')}` : 'não somado: falta o local',
  });
  r.push(metodoDoAr(f) === 'portas'
    ? { nome: 'Ar da porta', valor: `${f.portas.passagens} aberturas de ${f.portas.tempo} s por dia`, origem: o('portas.passagens') }
    : { nome: 'Ar da porta', valor: f.nManual ? `${f.nManual} trocas por dia` : `pelo volume, ${F_USO[f.usoPorta].nome.toLowerCase()}`, origem: f.nManual ? o('nManual') : o('usoPorta') });
  r.push(
    { nome: 'Garrafas que entram', valor: `${f.repDia || '0'} por dia`, origem: o('repDia') },
    { nome: 'Pessoas', valor: `${f.pessoasN || '0'} por ${f.pessoasH || '0'} h/dia`, origem: o('pessoasN', 'pessoasH') },
    { nome: 'Luz', valor: `${f.luzWm2 || '0'} W/m² por ${f.luzH || '0'} h/dia`, origem: o('luzWm2', 'luzH') },
    { nome: 'Segurança e tempo ligado', valor: `${f.fs}% e ${f.tOp} h/dia`, origem: o('fs', 'tOp') },
  );
  return r;
}

/** Ventiladores e seleção dos equipamentos: com o que o app fez as contas e de onde veio cada número. */
export function premissasDosEquipamentos(f: FormAdega, altitudeM: number, r: ResultadoAdega): Premissa[] {
  const { o, daRua } = origens(f);
  const p = paraProjeto(f, altitudeM), sel = p.selecao, s = r.selecao;
  // Sem casas fixas: "1,000" se leria como mil.
  const num3 = (x: number) => txt(Math.round(x * 1000) / 1000);
  const vent = r.fechamento?.parcelas.find((x) => x.id === 'ventiladores');
  const lista: Premissa[] = [p.ventiladores.modo === 'estimado'
    ? { nome: 'Ventiladores do evaporador', origem: 'assumido', valor: `estimados pelo app em 73,1 W por kW de capacidade, ligados 24 h${vent ? `: ${fmt(vent.kJ_dia / 86.4, 0)} W na média do dia` : ''}` }
    : { nome: 'Ventiladores do evaporador', origem: o('ventW', 'ventH'), valor: `${num3(p.ventiladores.W)} W ligados ${num3(p.ventiladores.h)} h/dia (catálogo, digitado)` }];
  lista.push({ nome: 'DT do evaporador', origem: o('dtProj', 'dtCat'), valor: `projeto ${num3(sel.dtProjetoK)} K; catálogo ${num3(sel.dtCatalogoK)} K` });
  // Sem temperatura própria para a condensadora, vale a da rua: a origem é a dela.
  const ar = f.tAmbCond.trim() ? o('tAmbCond') : daRua('ruaT'), acima = o('ctoa');
  lista.push({
    nome: 'Condensação', origem: ar === acima ? ar : ar === 'informado' || acima === 'informado' ? 'parte' : ar,
    valor: `ar na condensadora a ${num3(sel.tAmbCondC)} °C + ${num3(sel.ctoaK)} K = ${num3(sel.tAmbCondC + sel.ctoaK)} °C`,
  });
  const temPotencia = sel.wElet_kW !== undefined;
  lista.push({
    nome: 'Fluido e compressor', origem: temPotencia === foiInformado(f, 'fluido') ? o('fluido') : 'parte',
    valor: `${sel.fluido}; potência elétrica do compressor ${temPotencia ? `${fmt(sel.wElet_kW! * 1000, 0)} W` : 'não informada'}`,
  });
  if (s) {
    const fator = (nome: string, sinal: string, x: number, fonte: string) => (Number.isFinite(x) ? `${nome} ${sinal} ${num3(x)} (${fonte})` : `${nome} fora da tabela`);
    const [mMin, mMax] = faixaMargem('adega');
    lista.push({
      nome: 'Fatores da seleção', origem: 'assumido',
      valor: [fator('altitude', '×', s.fAlt, 'Heatcraft'), fator('ar na condensadora', '÷', s.fAmb, 'referência R-404A'),
        fator('rejeição de calor', '×', Math.round(s.condensador.fator * 100) / 100, 'tabela a 43 °C'), `compressor de ${fmt(mMin, 2)} a ${fmt(mMax, 2)} × a carga (adega, a confirmar)`].join('; '),
    });
  }
  if (r.umidade) {
    const eq = lerEquipamento({ shr: f.climShr, qS: f.climQs, qL: f.climQl });
    const nota = eq.tipo === 'erro' ? eq.motivo : eq.tipo === 'ok' ? eq.aviso : undefined;
    lista.push({ nome: 'Balanço de umidade (por dia)', origem: eq.tipo === 'ok' ? 'informado' : 'assumido', valor: [...balancoUmidade(r.umidade, eq), ...(nota ? [nota] : [])].join('\n') });
  }
  return lista;
}

/**
 * Quanto cada dado assumido pode variar. São escolhas do app para dar uma ideia do erro, a confirmar; não vêm de norma.
 * Dado informado não entra.
 */
export function variacoes(f: FormAdega, altitudeM: number): Variacao[] {
  const r: Variacao[] = [];
  const par = (id: string, nome: string, texto: string, menos: Partial<FormAdega>, mais: Partial<FormAdega>) =>
    r.push({ id, nome, texto, menos: paraProjeto({ ...f, ...menos }, altitudeM), mais: paraProjeto({ ...f, ...mais }, altitudeM) });
  const somar = (s: string, d: number, min = -Infinity, max = Infinity) => txt(Math.min(max, Math.max(min, num(s) + d)));

  if (!foiInformado(f, 'salaT')) par('salaT', 'Temperatura da sala', `${f.salaT} °C ± 3`, { salaT: somar(f.salaT, -3) }, { salaT: somar(f.salaT, 3) });
  if (!foiInformado(f, 'salaUr')) par('salaUr', 'Umidade da sala', `${f.salaUr}% ± 10`, { salaUr: somar(f.salaUr, -10, 5) }, { salaUr: somar(f.salaUr, 10, 5, 95) });
  if (!foiInformado(f, 'ruaT') && !f.local) par('ruaT', 'Temperatura da rua', `${f.ruaT} °C ± 3`, { ruaT: somar(f.ruaT, -3) }, { ruaT: somar(f.ruaT, 3) });

  if (metodoDoAr(f) === 'portas') {
    if (!foiInformado(f, 'portas.passagens')) {
      const p = lerContagem(f.portas.passagens) ?? 0;
      par('ar', 'Aberturas da porta', `${txt(p / 2)} a ${txt(p * 2)} por dia`, { portas: { ...f.portas, passagens: txt(p / 2) } }, { portas: { ...f.portas, passagens: txt(p * 2) } });
    }
  } else if (!f.nManual && !foiInformado(f, 'usoPorta')) {
    par('ar', 'Uso da porta', 'de pouca abertura a uso intenso', { usoPorta: 'longa-estocagem' }, { usoPorta: 'intenso' });
  }

  const sups = (muda: (s: SuperficieForm) => SuperficieForm) => ({ superficies: f.superficies.map(muda) });
  const esp = (s: SuperficieForm) => s.construcao !== 'u' && !s.vidroTodo && !foiInformado(f, `sup.${s.id}.espessura`);
  if (f.superficies.some(esp)) par('isolante', 'Espessura do isolante', '25 mm a mais ou a menos',
    sups((s) => (esp(s) ? { ...s, espessura: somar(s.espessura, 25) } : s)), sups((s) => (esp(s) ? { ...s, espessura: somar(s.espessura, -25, 0) } : s)));

  const vid = (s: SuperficieForm) => temVidro(s) && !foiInformado(f, `sup.${s.id}.vidro`);
  const outro = (s: SuperficieForm, d: number) => VIDROS[Math.min(VIDROS.length - 1, Math.max(0, VIDROS.findIndex((v) => v.id === s.vidro) + d))].id;
  if (f.superficies.some(vid)) par('vidro', 'Tipo do vidro', 'de duplo claro a triplo Low-E',
    sups((s) => (vid(s) ? { ...s, vidro: outro(s, 1) } : s)), sups((s) => (vid(s) ? { ...s, vidro: 'duplo_ar' } : s)));

  const fsLivre = (s: SuperficieForm) => noSol(s) && lerNumero(s.fatorSolar) === undefined;
  if (f.latitude && f.superficies.some(fsLivre)) par('fatorSolar', 'Fator solar do vidro', 'do valor de referência à metade dele',
    sups((s) => (fsLivre(s) ? { ...s, fatorSolar: txt(FATOR_SOLAR[s.vidro].fs / 2) } : s)), {});

  if (!foiInformado(f, 'repDia')) par('garrafas', 'Garrafas que entram', `${f.repDia || '0'} a ${(lerInteiro(f.repDia) ?? 0) * 2 || 12} por dia`, { repDia: '0' }, { repDia: txt((lerInteiro(f.repDia) ?? 0) * 2 || 12) });
  return r;
}
