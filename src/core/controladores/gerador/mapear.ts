/**
 * Mapeamento: leva os valores de engenharia (°C, minutos, escolhas) para os códigos exatos do controlador
 * escolhido (SP, F02, r.d…), pelo "papel" de cada parâmetro no JSON do modelo. Converte a unidade (min ↔ h ↔ s),
 * arredonda no passo do controlador e nunca passa da faixa mínima e máxima da ficha.
 */
import type { Controlador, OpcaoParametro, Papel, Parametro, UnidadeParametro } from '../tipos';
import { PAPEIS } from '../tipos';
import type { Aviso, Origem, Receita, TipoDegelo } from './tipos';
import { nomeDegelo } from './tipos';

export interface LinhaGerada {
  codigo: string;
  nome: string;
  papel: Papel;
  categoria: Parametro['categoria'];
  /** Valor a programar no controlador, na unidade dele. */
  valor: number;
  unidade: UnidadeParametro;
  /** Nas escolhas: a opção que o valor representa. */
  opcao?: OpcaoParametro;
  origem: Origem;
  justificativa: string;
  /** Mudança feita por uma regra de segurança ou pela faixa do controlador. */
  ajuste?: string;
}

export interface ResultadoMapeamento {
  linhas: LinhaGerada[];
  /** Funções do modelo que o gerador não mexe: ficam no padrão de fábrica. */
  manterPadrao: Parametro[];
  avisos: Aviso[];
}

/** Como cada papel aparece nos avisos. */
export const NOMES_PAPEL: Readonly<Record<Papel, string>> = {
  setpoint: 'setpoint', diferencial: 'diferencial', setpoint_min: 'trava mínima do setpoint', setpoint_max: 'trava máxima do setpoint',
  retardo_partida: 'retardo ao energizar', retardo_compressor: 'retardo na ligação do compressor',
  compressor_desligado_min: 'tempo mínimo de compressor desligado', compressor_entre_partidas: 'tempo mínimo entre partidas',
  degelo_tipo: 'tipo de degelo', degelo_intervalo: 'intervalo entre degelos', degelo_primeiro: 'retardo do primeiro degelo',
  degelo_duracao: 'duração do degelo', degelo_fim_temp: 'temperatura de fim de degelo', degelo_gotejamento: 'tempo de gotejamento (drenagem)',
  degelo_na_partida: 'degelo na partida', degelo_visor: 'visor durante o degelo',
  ventilador_retorno_temp: 'temperatura de retorno do ventilador', ventilador_modo: 'modo do ventilador', ventilador_no_degelo: 'ventilador no degelo',
  alarme_baixa: 'alarme de temperatura baixa', alarme_alta: 'alarme de temperatura alta', alarme_diferencial: 'diferencial do alarme',
  alarme_retardo: 'retardo do alarme', alarme_retardo_energizar: 'retardo do alarme ao energizar', alarme_retardo_degelo: 'retardo do alarme depois do degelo',
  sensor_evaporador: 'sensor do evaporador', modo_operacao: 'modo de operação',
};

/** Casas decimais do passo (0,1 → 1). */
function casas(passo: number): number {
  const s = String(passo);
  return s.includes('.') ? s.split('.')[1].length : 0;
}

/** Arredonda no passo do parâmetro e prende na faixa dele. É a última barreira: nada sai daqui fora do limite. */
export function ajustarNaFaixa(p: Parametro, v: number): number {
  const passo = p.passo ?? 1;
  const c = casas(passo);
  let x = Math.round(v / passo) * passo;
  x = Math.min(p.max, Math.max(p.min, x));
  // Se a faixa não cai no passo (ex.: mínimo 0,1 com passo 1), fica no limite da ficha.
  return Number(x.toFixed(Math.max(c, casas(p.min), casas(p.max))));
}

/** Minutos para a unidade do parâmetro. */
function deMinutos(min: number, u: UnidadeParametro): number {
  // Tempos em dezenas (MT-512G: r1 em ×10 min, t2 em ×10 s) também viram o número que vai no painel.
  return u === 'h' ? min / 60 : u === 's' ? min * 60 : u === '×10 min' ? min / 10 : u === '×10 s' ? min * 6 : min;
}

const ABREV: Record<UnidadeParametro, string> = { '°C': '°C', min: 'min', s: 's', h: 'h', 'h.min': 'h.min', PSI: 'psi', '%': '%', 'passos/s': 'passos/s', '×10 h': '×10 h', 'Hz×10': 'Hz×10', '%UR': '%UR', V: 'V', '×10 V': '×10 V', '×10 min': '×10 min', '×10 s': '×10 s', código: '' };
const txt = (v: number, u: UnidadeParametro) => `${String(v).replace('.', ',').replace(/^-/, '−')}${ABREV[u] ? ` ${ABREV[u]}` : ''}`;

/** Valor como o técnico lê no painel: "−18 °C", "360 min", "0 · Resistência elétrica". */
export function textoValor(l: Pick<LinhaGerada, 'valor' | 'unidade' | 'opcao'>): string {
  if (l.opcao) return `${l.opcao.visor ?? txt(l.valor, 'código')} · ${l.opcao.rotulo}`;
  return txt(l.valor, l.unidade);
}

function escolher(p: Parametro, significado: string): OpcaoParametro | undefined {
  return p.opcoes?.find((o) => o.significado === significado);
}

/** Passa a receita para os códigos do controlador. */
export function mapearParaControlador(receita: Receita, c: Controlador, contexto: { degelo: TipoDegelo; sensores: 1 | 2 }): ResultadoMapeamento {
  const linhas: LinhaGerada[] = [];
  const manterPadrao: Parametro[] = [];
  const avisos: Aviso[] = [];
  const temBorne = (f: string) => c.ligacao.bornes.some((b) => b.funcao === f);
  const papeisDoModelo = new Set(c.parametros.map((p) => p.papel).filter(Boolean));

  for (const p of c.parametros) {
    const r = p.papel ? receita[p.papel] : undefined;
    if (!p.papel || !r) { manterPadrao.push(p); continue; }
    const g = PAPEIS[p.papel];
    const base = { codigo: p.codigo, nome: p.nome, papel: p.papel, categoria: p.categoria, unidade: p.unidade, origem: r.origem, justificativa: r.justificativa };

    if (g.tipo === 'escolha') {
      let opcao = escolher(p, String(r.valor));
      let ajuste = r.ajuste;
      if (!opcao && p.papel === 'degelo_tipo' && r.valor === 'natural' && escolher(p, 'eletrico')) {
        opcao = escolher(p, 'eletrico');
        ajuste = `O ${c.modelo} não tem a opção de degelo natural: programe "${opcao!.rotulo}" e deixe a saída de degelo sem carga. O compressor para no degelo do mesmo jeito.`;
      }
      if (!opcao && p.papel === 'degelo_visor') opcao = escolher(p, 'sinal');
      if (!opcao) {
        avisos.push({ nivel: 'atencao', texto: `${p.codigo} (${p.nome}): o modelo não tem a opção pedida; mantenha o padrão de fábrica e confira no manual.` });
        manterPadrao.push(p);
        continue;
      }
      linhas.push({ ...base, valor: opcao.valor, opcao, ajuste });
      continue;
    }

    const bruto = g.tipo === 'tempo' ? deMinutos(Number(r.valor), p.unidade) : Number(r.valor);
    const valor = ajustarNaFaixa(p, bruto);
    let ajuste = r.ajuste;
    if (Math.abs(valor - bruto) > 1e-9) {
      const preso = bruto < p.min || bruto > p.max;
      const nota = preso
        ? `O ${c.modelo} aceita de ${txt(p.min, p.unidade)} a ${txt(p.max, p.unidade)}: ficou no limite do controlador (o cálculo deu ${txt(Number(bruto.toFixed(2)), p.unidade)}).`
        : `Arredondado para o passo do controlador (o cálculo deu ${txt(Number(bruto.toFixed(2)), p.unidade)}).`;
      ajuste = ajuste ? `${ajuste} ${nota}` : nota;
    }
    linhas.push({ ...base, valor, ajuste });
  }

  // Coerência depois de prender na faixa: as travas sempre envolvem o setpoint.
  const linha = (papel: Papel) => linhas.find((l) => l.papel === papel);
  const sp = linha('setpoint');
  const tmin = linha('setpoint_min');
  const tmax = linha('setpoint_max');
  if (sp && tmin && tmin.valor > sp.valor) { tmin.valor = sp.valor; tmin.ajuste = 'Igualado ao setpoint para não travar abaixo dele.'; }
  if (sp && tmax && tmax.valor < sp.valor) { tmax.valor = sp.valor; tmax.ajuste = 'Igualado ao setpoint para não travar acima dele.'; }

  // O que foi pedido e o modelo não faz.
  const { degelo, sensores } = contexto;
  if (degelo !== 'natural' && !temBorne('rele_degelo')) {
    avisos.push({ nivel: 'critico', texto: `O ${c.modelo} não tem saída de degelo: só faz degelo natural (parada do compressor pelo tempo). Para degelo ${nomeDegelo(degelo).toLowerCase()} use um modelo com relé de degelo.` });
  }
  if (sensores === 2 && !temBorne('sensor_s2')) {
    avisos.push({ nivel: 'atencao', texto: `O ${c.modelo} não tem entrada para o sensor do evaporador: o degelo termina só pelo tempo.` });
  }
  for (const papel of ['diferencial', 'degelo_fim_temp', 'degelo_gotejamento', 'ventilador_modo', 'ventilador_no_degelo', 'compressor_desligado_min'] as Papel[]) {
    const r = receita[papel];
    if (r?.origem === 'informado' && !papeisDoModelo.has(papel)) {
      avisos.push({ nivel: 'atencao', texto: `O ${c.modelo} não tem função de ${NOMES_PAPEL[papel]}: o valor pedido não tem onde ser programado.` });
    }
  }
  if (c.conferencia.status === 'a_conferir') {
    avisos.push({ nivel: 'atencao', texto: `Ficha do ${c.modelo} ainda a conferir com o manual: confira a numeração das funções na etiqueta antes de programar.` });
  }
  return { linhas, manterPadrao, avisos };
}

/**
 * Confere uma tabela gerada contra a ficha do controlador: valor dentro da faixa, no passo e, nas escolhas,
 * entre as opções. Devolve os problemas (vazio = tudo programável).
 */
export function conferirFaixas(linhas: readonly Pick<LinhaGerada, 'codigo' | 'valor'>[], c: Controlador): string[] {
  const erros: string[] = [];
  for (const l of linhas) {
    const p = c.parametros.find((x) => x.codigo === l.codigo);
    if (!p) { erros.push(`${l.codigo}: não existe no ${c.modelo}`); continue; }
    if (!Number.isFinite(l.valor)) { erros.push(`${l.codigo}: valor inválido`); continue; }
    if (l.valor < p.min || l.valor > p.max) erros.push(`${l.codigo}: ${l.valor} fora da faixa ${p.min} a ${p.max}`);
    if (p.opcoes && !p.opcoes.some((o) => o.valor === l.valor)) erros.push(`${l.codigo}: ${l.valor} não é uma das opções`);
    const passo = p.passo ?? 1;
    const k = (l.valor - p.min) / passo;
    const noPasso = Math.abs(l.valor / passo - Math.round(l.valor / passo)) < 1e-6 || Math.abs(k - Math.round(k)) < 1e-6 || l.valor === p.max;
    if (!noPasso) erros.push(`${l.codigo}: ${l.valor} fora do passo ${passo}`);
  }
  return erros;
}
