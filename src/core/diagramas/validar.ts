import type { Controlador } from '../controladores/tipos';
import { PAPEIS_CONHECIDOS, type CircuitoControlador, type Validacao } from './tipos';

/**
 * Confere o circuito contra a ficha do controlador. A ficha (conferida no manual) é a única fonte dos bornes:
 * se o circuito usar um borne que a ficha não tem, com outra função, ou com a ficha ainda "a conferir",
 * o diagrama NÃO é liberado como validado.
 */
export function validarCircuito(c: CircuitoControlador, ficha: Controlador | undefined): Validacao {
  const erros: string[] = [];
  if (!ficha) return { validado: false, erros: [`${c.controlador}: ficha do controlador não encontrada`] };
  const bornes = new Map(ficha.ligacao.bornes.map((b) => [b.numero, b]));
  const falha = (s: string) => erros.push(s);

  if (c.controlador !== ficha.id) falha('circuito de outro controlador');
  if (ficha.conferencia.status !== 'conferido') falha('a ficha do controlador ainda está "a conferir" no manual');
  if (ficha.ligacao.semEsquema) falha('o manual do controlador não traz o esquema de ligação');

  // Todos os bornes da ficha aparecem na caixa, e só eles.
  const naCaixa = c.caixa.linhas.flatMap((l) => l.bornes.map((b) => b.n));
  if (new Set(naCaixa).size !== naCaixa.length) falha('borne repetido na caixa do controlador');
  for (const n of naCaixa) if (!bornes.has(n)) falha(`borne ${n} desenhado, mas ausente da ficha`);
  for (const n of bornes.keys()) if (!naCaixa.includes(n)) falha(`borne ${n} da ficha não está no desenho`);

  const existe = (n: number, onde: string) => { if (!bornes.has(n)) { falha(`${onde}: borne ${n} não existe na ficha`); return false; } return true; };

  for (const t of c.tensoes) {
    for (const n of [t.linha, t.retorno]) if (existe(n, `tensão ${t.id}`) && bornes.get(n)!.funcao !== 'alimentacao') falha(`tensão ${t.id}: borne ${n} não é de alimentação na ficha`);
    if (t.linha === t.retorno) falha(`tensão ${t.id}: linha e retorno no mesmo borne`);
  }
  if (c.tensoes.length === 0) falha('sem tensão de comando');

  for (const m of c.comuns) if (existe(m.borne, 'comum') && bornes.get(m.borne)!.funcao !== 'comum') falha(`comum ${m.borne}: a ficha não o marca como comum`);

  for (const s of c.sensores) {
    if (s.bornes.length < 2) falha(`sensor ${s.id}: precisa de pelo menos dois bornes`);
    let temSinal = false;
    for (const n of s.bornes) {
      if (!existe(n, `sensor ${s.id}`)) continue;
      const f = bornes.get(n)!.funcao;
      if (f.startsWith('sensor_') || f === 'entrada') temSinal = true;
      else if (f !== 'comum') falha(`sensor ${s.id}: borne ${n} tem função ${f} na ficha`);
    }
    if (!temSinal) falha(`sensor ${s.id}: nenhum borne de sensor ou entrada na ficha`);
    // Os bornes de sinal de um mesmo sensor têm a mesma função na ficha (S2 não pode pegar um borne de S1 ou de D1).
    const sinais = new Set(s.bornes.filter((n) => bornes.has(n) && bornes.get(n)!.funcao !== 'comum').map((n) => bornes.get(n)!.funcao));
    if (sinais.size > 1) falha(`sensor ${s.id}: os bornes ${s.bornes.join(' e ')} têm funções diferentes na ficha (${[...sinais].join(', ')})`);
  }

  for (const o of c.saidas) {
    if (existe(o.borne, `saída ${o.id}`) && bornes.get(o.borne)!.funcao !== o.funcao) falha(`saída ${o.id}: borne ${o.borne} é ${bornes.get(o.borne)!.funcao} na ficha, não ${o.funcao}`);
    if (existe(o.comum, `saída ${o.id}`) && bornes.get(o.comum)!.funcao !== 'comum') falha(`saída ${o.id}: borne ${o.comum} não é comum na ficha`);
    if (o.nf !== undefined) existe(o.nf, `saída ${o.id} (NF)`);
    const rele = ficha.ligacao.reles.find((r) => r.funcao === o.funcao);
    if (!rele) falha(`saída ${o.id}: a ficha não descreve o relé ${o.funcao}`);
    else for (const n of [o.borne, o.comum, ...(o.nf !== undefined ? [o.nf] : [])]) if (!rele.bornes.includes(n)) falha(`saída ${o.id}: o relé da ficha não usa o borne ${n}`);
    if (!c.comuns.some((m) => m.borne === o.comum)) falha(`saída ${o.id}: comum ${o.comum} sem ligação à linha`);
  }
  if (new Set(c.saidas.map((o) => o.id)).size !== c.saidas.length) falha('saída repetida no circuito');
  if (c.saidas.length === 0) falha('sem nenhuma saída');
  if (c.semCompressor) {
    for (const o of c.saidas) if (PAPEIS_CONHECIDOS.includes(o.id)) falha(`saída ${o.id}: circuito sem compressor só tem saídas genéricas`);
  } else {
    if (!c.saidas.some((o) => o.id === 'compressor')) falha('sem saída de compressor');
    if (c.semDegelo && c.saidas.some((o) => o.id === 'degelo')) falha('modelo sem degelo não pode ter saída de degelo');
    if (!c.semDegelo && !c.saidas.some((o) => o.id === 'degelo')) falha('falta a saída de degelo (ou marque semDegelo)');
  }
  for (const o of c.saidas) if (!PAPEIS_CONHECIDOS.includes(o.id) && o.id !== 'auxiliar' && !o.carga) falha(`saída ${o.id}: falta a carga genérica a desenhar`);
  return { validado: erros.length === 0, erros };
}
