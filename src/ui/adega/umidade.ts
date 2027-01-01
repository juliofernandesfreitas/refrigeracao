/** Balanço de umidade na tela, na conta e no PDF: água que entra, água que o equipamento tira e o saldo, sem prever a umidade final. */
import { aguaTirada, horasLigado, type AguaDaAdega } from '../../core/adega/umidade';
import { SHR_CLIMATIZADOR_ADEGA, SHR_SPLIT_CONFORTO } from '../../core/adega/microclima';
import { fmt, lerNumero } from '../campos';

export type Equipamento =
  | { tipo: 'vazio' }
  | { tipo: 'erro'; motivo: string }
  | { tipo: 'ok'; shr: number; fonte: 'shr' | 'capacidades'; qS_W?: number; aviso?: string };

/** O que o técnico informou do equipamento: SHR e/ou capacidades sensível e latente (W), no mesmo ponto de trabalho. */
export function lerEquipamento(t: { shr: string; qS: string; qL: string }): Equipamento {
  const ler = (s: string) => (s.trim() === '' ? undefined : lerNumero(s) ?? NaN);
  const shr = ler(t.shr), qS = ler(t.qS), qL = ler(t.qL);
  const erro = (motivo: string): Equipamento => ({ tipo: 'erro', motivo });
  if (shr === undefined && qS === undefined && qL === undefined) return { tipo: 'vazio' };
  if (shr !== undefined && !(shr > 0 && shr <= 1)) return erro('O SHR vai de 0 a 1 (85% é 0,85).');
  if (qS !== undefined && !(qS > 0 && Number.isFinite(qS))) return erro('A capacidade sensível tem que ser maior que zero, em watts.');
  if (qL !== undefined && !(qL >= 0 && Number.isFinite(qL))) return erro('A capacidade latente não pode ser negativa.');
  if (qS !== undefined && qL !== undefined) {
    const calculado = qS / (qS + qL);
    const diverge = shr !== undefined && Math.abs(shr - calculado) > 0.01;
    return { tipo: 'ok', shr: calculado, fonte: 'capacidades', qS_W: qS,
      ...(diverge ? { aviso: `O SHR informado (${fmt(shr!, 2)}) não bate com as capacidades (${fmt(calculado, 2)}): a conta usou as capacidades. Confira o catálogo.` } : {}) };
  }
  if (shr === undefined) return erro('Falta o SHR ou a outra capacidade: com uma capacidade só não dá para saber a água.');
  if (qL !== undefined) {
    if (shr === 1) return qL > 0 ? erro('Com SHR 1 o equipamento não tira água: confira a capacidade latente.') : { tipo: 'ok', shr, fonte: 'shr' };
    return { tipo: 'ok', shr, fonte: 'shr', ...(qL > 0 ? { qS_W: (qL * shr) / (1 - shr) } : {}) };
  }
  return { tipo: 'ok', shr, fonte: 'shr', ...(qS !== undefined ? { qS_W: qS } : {}) };
}

const kg = (v: number) => fmt(Math.abs(v), 2);
/** Compara como aparece na tela (2 casas): diferença que não se vê não vira tendência. */
function saldo(tira: number, entra: number): string {
  const d = Math.round(tira * 100) - Math.round(entra * 100);
  if (d === 0) return `tira ${kg(tira)} kg por dia, o mesmo tanto que entra.`;
  return `tira ${kg(tira)} kg por dia. ${d > 0 ? `Excesso de remoção de ${kg(d / 100)} kg por dia: a umidade tende a cair.` : `Déficit de remoção de ${kg(d / 100)} kg por dia: a umidade pode subir.`}`;
}

/** Uma frase por item: a água que entra, o equipamento informado (se houver), as estimativas típicas e o limite da conta. */
export function balancoUmidade(u: AguaDaAdega, eq: Equipamento): string[] {
  const entra = u.ar_kg_dia + u.pessoas_kg_dia;
  const linhas = [u.ar_kg_dia < 0
    ? `O ar que entra é mais seco que o da adega e leva ${kg(u.ar_kg_dia)} kg de água por dia; as pessoas soltam ${kg(u.pessoas_kg_dia)} kg.`
    : `Entram ${kg(entra)} kg de água por dia (ar de fora ${kg(u.ar_kg_dia)}; pessoas ${kg(u.pessoas_kg_dia)}).`];
  if (eq.tipo === 'ok') {
    const quem = `Seu equipamento (SHR ${fmt(eq.shr, 2)}, ${eq.fonte === 'capacidades' ? 'pelas capacidades informadas' : 'informado'})`;
    const horas = eq.qS_W === undefined ? undefined : horasLigado(u.sensivel_kJ_dia, eq.qS_W);
    if (horas !== undefined && horas > 24)
      linhas.push(`${quem}: pela capacidade sensível, precisaria de ${fmt(horas, 1)} h por dia. Não dá conta do calor, e o saldo de água dele não vale.`);
    else linhas.push(`${quem}: ${saldo(aguaTirada(u.sensivel_kJ_dia, eq.shr), entra)}${horas === undefined ? '' : ` Fica ligado cerca de ${fmt(horas, 1)} h por dia.`}`);
  }
  for (const [nome, shr] of [['Climatizador de adega', SHR_CLIMATIZADOR_ADEGA], ['Split comum', SHR_SPLIT_CONFORTO]] as const)
    linhas.push(`${nome} (SHR ${fmt(shr, 2)}, estimativa típica): ${saldo(aguaTirada(u.sensivel_kJ_dia, shr), entra)}`);
  linhas.push('É um balanço estimado, sem a folga de segurança: não conta parede, piso, barricas nem umidificador, e o app não calcula a umidade final.');
  return linhas;
}
