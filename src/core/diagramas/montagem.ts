import type { Controlador } from '../controladores/tipos';
import { MONTAGENS, PAPEIS_CONHECIDOS, type CircuitoControlador, type Esquema, type Instancia, type Montagem, type OpcoesDiagrama, type Ramo, type RamoForca, type SaidaCircuito } from './tipos';

export const montagemInfo = (m: Montagem) => MONTAGENS.find((x) => x.id === m)!;

/** Opções que o controlador aceita: tensão de comando e a montagem preferida (pump down com solenoide). */
export function opcoesPadrao(c: CircuitoControlador): OpcoesDiagrama {
  return { tensao: c.tensoes[0].id, potencia: 'tri', montagem: 'pump_down' };
}

/** Garante que as opções existem para este circuito (tensão e montagem válidas). */
export function normalizarOpcoes(c: CircuitoControlador, o: Partial<OpcoesDiagrama>): OpcoesDiagrama {
  const base = opcoesPadrao(c);
  return {
    tensao: c.tensoes.some((t) => t.id === o.tensao) ? o.tensao! : base.tensao,
    potencia: o.potencia === 'mono' || o.potencia === 'tri' ? o.potencia : base.potencia,
    montagem: MONTAGENS.some((m) => m.id === o.montagem) ? o.montagem! : base.montagem,
  };
}

/** Normaliza as opções e, na carga direta, força monofásico: o relé do controlador não comanda motor trifásico. */
export function opcoesEfetivas(c: CircuitoControlador, o: Partial<OpcoesDiagrama>): OpcoesDiagrama {
  const n = normalizarOpcoes(c, o);
  if (c.semCompressor) return { ...n, montagem: 'direto', potencia: 'mono' };
  return n.montagem === 'carga_direta' ? { ...n, potencia: 'mono' } : n;
}

const saida = (c: CircuitoControlador, id: SaidaCircuito['id']) => c.saidas.find((s) => s.id === id);
const auxiliares = (c: CircuitoControlador) => c.saidas.filter((s) => !PAPEIS_CONHECIDOS.includes(s.id));

/**
 * Modelo do circuito para as opções escolhidas: o que liga em quê. Não tem coordenadas (isso é do desenho).
 * Solenoide e pump down são a montagem preferida e sempre compatíveis com estes controladores (degelo elétrico ou natural).
 */
export function montarEsquema(c: CircuitoControlador, ficha: Controlador, opcoes: OpcoesDiagrama): Esquema {
  const o = opcoesEfetivas(c, opcoes);
  const tensao = c.tensoes.find((t) => t.id === o.tensao)!;
  const m = montagemInfo(o.montagem);
  const comp = saida(c, 'compressor');
  const ramos: Ramo[] = [];
  const avisos: string[] = [];
  const direta = o.montagem === 'carga_direta' && !!comp;

  if (comp) {
    const serieK1: Instancia[] = [
      ...(m.pressostatos ? [{ tipo: 'pressostato_alta', rotulo: 'PA', sub: 'Alta (NF)' }, { tipo: 'pressostato_baixa', rotulo: 'PB', sub: 'Baixa' }] : []),
      { tipo: 'rele_termico_comando', rotulo: 'F1', sub: '95 – 96 (NF)' },
    ];
    const k1: Ramo = {
      id: 'k1', titulo: 'Contatora do compressor', grupo: 'k1',
      origem: o.montagem === 'pump_down' ? { tipo: 'linha' } : { tipo: 'borne', borne: comp.borne },
      serie: serieK1, carga: { tipo: 'bobina_contatora', rotulo: 'K1', sub: 'CONTATORA COMP.' },
    };
    const y1: Ramo = {
      id: 'y1', titulo: 'Solenoide da linha de líquido', grupo: 'y1',
      origem: o.montagem === 'pump_down' ? { tipo: 'borne', borne: comp.borne } : { tipo: 'derivado', de: 'k1' },
      serie: [], carga: { tipo: 'solenoide_liquido', rotulo: 'Y1', sub: 'SOLENOIDE' },
    };
    const m1: Ramo = {
      id: 'm1', titulo: 'Compressor ligado direto', grupo: 'm1',
      origem: { tipo: 'borne', borne: comp.borne }, serie: [], carga: { tipo: 'compressor', rotulo: 'M1', sub: 'COMPRESSOR' },
    };
    if (direta) ramos.push(m1); else if (m.solenoide) ramos.push(k1, y1); else ramos.push(k1);
  }

  const deg = saida(c, 'degelo');
  if (deg) ramos.push({ id: 'k2', titulo: 'Contatora do degelo', grupo: 'k2', origem: { tipo: 'borne', borne: deg.borne }, serie: [], carga: { tipo: 'bobina_contatora', rotulo: 'K2', sub: 'CONTATORA DEGELO' } });
  const vent = saida(c, 'ventilador');
  if (vent) ramos.push({ id: 'fan', titulo: 'Ventilador do evaporador', grupo: 'fan', origem: { tipo: 'borne', borne: vent.borne }, serie: [], carga: { tipo: 'ventilador_evaporador', rotulo: 'M2', sub: 'EVAPORADOR' } });
  for (const aux of auxiliares(c)) {
    ramos.push(aux.carga
      ? { id: aux.id, titulo: aux.carga.titulo, grupo: aux.id, origem: { tipo: 'borne', borne: aux.borne }, serie: [], carga: { tipo: 'carga_generica', rotulo: aux.carga.rotulo, sub: aux.carga.sub } }
      : { id: aux.id, titulo: 'Luz ou alarme', grupo: aux.id, origem: { tipo: 'borne', borne: aux.borne }, serie: [], carga: { tipo: 'luz_auxiliar', rotulo: 'H1', sub: 'LUZ / ALARME' } });
  }

  const polos = o.potencia === 'tri' ? 3 : 2;
  const forca: RamoForca[] = !comp || direta ? [] : [{
    id: 'compressor', polos,
    disjuntor: { tipo: 'disjuntor_forca', rotulo: 'Q2', sub: polos === 3 ? 'Tripolar' : 'Bipolar' },
    contatos: { tipo: 'contatos_contatora', rotulo: 'K1', sub: polos === 3 ? '1/L1 · 3/L2 · 5/L3' : '1/L1 · 3/L2' },
    termico: { tipo: 'rele_termico_forca', rotulo: 'F1', sub: 'Comanda 95–96' },
    carga: { tipo: 'compressor', rotulo: 'M1', sub: polos === 3 ? '3~' : '1~' },
  }];
  if (deg) forca.push({
    id: 'degelo', polos: 2,
    disjuntor: { tipo: 'disjuntor_forca', rotulo: 'Q3', sub: 'Separado' },
    contatos: { tipo: 'contatos_contatora', rotulo: 'K2', sub: 'Potência do degelo' },
    carga: { tipo: 'resistencia_degelo', rotulo: 'R1', sub: 'Resistência' },
  });

  if (comp && !direta) avisos.push(`Relé de saída do compressor: ${relatorioRele(ficha, comp.funcao)}. A solenoide e as bobinas devem consumir menos que isso.`);
  if (comp && o.montagem === 'pump_down') {
    avisos.push('Pump down: a saída do controlador só comanda a solenoide. O compressor liga pelo pressostato de baixa (PB) e para quando o recolhimento termina. Ajuste de corte e diferencial do PB: pela instalação (fluido, pressão de operação), não pelo manual do controlador.');
    avisos.push('O pump down serve para degelo elétrico ou natural. Com degelo a gás quente o compressor precisa trabalhar durante o degelo: não use esta montagem.');
  } else if (comp && o.montagem === 'solenoide') {
    avisos.push('Solenoide sem pump down: o compressor liga e para junto com a solenoide. Os pressostatos só protegem; sem recolhimento, o compressor parte com líquido na linha de sucção em algumas instalações. Avalie antes de usar.');
  } else if (comp && direta) {
    avisos.push(`Carga ligada direto no relé, como no desenho do manual: a corrente e a potência do compressor precisam caber no relé (${relatorioRele(ficha, comp.funcao)}). Compressor trifásico, ou maior que isso, pede contatora.`);
  } else if (comp && o.montagem === 'direto') {
    avisos.push('Ligação direta simples, sem pressostatos: o compressor fica sem proteção de pressão. Prefira montagem com pressostatos.');
  }
  if (c.semCompressor) {
    avisos.push('Cada saída liga a sua carga direto no relé, como nos desenhos do manual, que não dizem qual equipamento cada uma comanda. Confira a corrente e a potência de cada relé:');
    for (const s of c.saidas) avisos.push(`${s.rotulo}: ${relatorioRele(ficha, s.funcao)}.`);
    avisos.push('Carga maior que o relé (compressor, resistência, motor): use contatora, com a bobina ligada na saída do controlador.');
  }
  if (deg) avisos.push(`Relé de degelo: ${relatorioRele(ficha, deg.funcao)}. O desenho usa contatora K2; resistência que caiba no relé pode ser ligada direto, conforme a ficha.`);
  if (c.semDegelo && !c.semCompressor) avisos.push('Este controlador não tem saída de degelo: o degelo é natural, por parada do compressor.');
  if (c.alimentacaoCargas) avisos.push(`A alimentação do controlador (${tensao.rotulo}) é separada da alimentação das cargas: ${c.alimentacaoCargas.rotulo}. Não ligue a rede das cargas nos bornes de alimentação do controlador.`);
  avisos.push(c.semCompressor
    ? 'Os componentes externos (disjuntor de comando e proteção das cargas) são uma montagem típica de sugestão e precisam ser dimensionados para a instalação.'
    : direta
      ? 'Os componentes externos (disjuntores, contatora do degelo, proteção do compressor) são uma montagem típica de sugestão e precisam ser dimensionados para a instalação.'
      : 'Os componentes de força e de comando externos (disjuntores, contatoras, pressostatos, relé térmico, solenoide) são uma montagem típica de sugestão e precisam ser dimensionados para a instalação.');

  const rotuloComando = c.alimentacaoCargas ? `controlador ${tensao.rotulo}` : `comando ${tensao.rotulo}`;
  const subtitulo = c.semCompressor
    ? `${rotuloComando} · cargas ligadas direto nas saídas`
    : `${montagemInfo(o.montagem).nome} · ${rotuloComando} · compressor ${o.potencia === 'tri' ? 'trifásico' : 'monofásico'}`;
  return {
    controlador: c.controlador,
    titulo: `Diagrama elétrico — ${c.titulo}`,
    subtitulo,
    opcoes: o, tensaoRotulo: tensao.rotulo, linha: tensao.linha, retorno: tensao.retorno,
    ramos, forca, semDegelo: !!c.semDegelo && !c.semCompressor, semCompressor: !!c.semCompressor, alimentacaoCargas: c.alimentacaoCargas, avisos,
  };
}

function relatorioRele(ficha: Controlador, funcao: string): string {
  const r = ficha.ligacao.reles.find((x) => x.funcao === funcao);
  if (!r) return 'sem dados na ficha';
  return [r.correnteMax_A !== undefined ? `${String(r.correnteMax_A).replace('.', ',')} A` : '', `${r.tensaoMax_V} V`, r.potenciaMax ?? ''].filter(Boolean).join(' · ');
}

/** Onde cada borne da ficha vai, para o mapa de bornes da tela (leitura do esquema montado). */
export function mapaDeBornes(c: CircuitoControlador, e: Esquema, ficha: Controlador): { n: number; funcao: string; rotulo: string; destino: string; grupo: string }[] {
  const tensao = c.tensoes.find((t) => t.id === e.opcoes.tensao)!;
  return [...ficha.ligacao.bornes].sort((a, b) => a.numero - b.numero).map((b) => {
    const n = b.numero;
    let destino = 'Sem ligação neste desenho.';
    let grupo = `b${n}`;
    const sensor = c.sensores.find((s) => s.bornes.includes(n));
    const saidaDoBorne = c.saidas.find((s) => s.borne === n);
    const ramoDaSaida = saidaDoBorne ? e.ramos.filter((r) => r.origem.tipo === 'borne' && r.origem.borne === n) : [];
    if (c.alimentacaoCargas && (n === tensao.linha || n === tensao.retorno)) destino = `Alimentação do controlador (${tensao.rotulo}), da fonte própria de baixa tensão: não é a alimentação das cargas.`;
    else if (n === tensao.linha) destino = `Alimentação ${tensao.rotulo}: linha L do comando (a mesma dos comuns).`;
    else if (n === tensao.retorno) destino = `Alimentação ${tensao.rotulo}: neutro N do comando.`;
    else if (c.tensoes.some((t) => t.linha === n || t.retorno === n)) destino = 'Alimentação de outra tensão: não é usado na tensão escolhida.';
    else if (c.comuns.some((m) => m.borne === n)) destino = c.alimentacaoCargas ? `Comum dos relés: recebe a linha L da alimentação das cargas (${c.alimentacaoCargas.rotulo}).` : 'Comum dos relés: ligado à linha L.';
    else if (saidaDoBorne) {
      destino = ramoDaSaida.length ? `${saidaDoBorne.rotulo} → ${ramoDaSaida.map((r) => `${r.carga.rotulo} (${r.titulo.toLowerCase()})`).join(' e ')}.` : `${saidaDoBorne.rotulo}: sem carga própria nesta montagem.`;
      if (ramoDaSaida.length) grupo = `b${n}`;
    } else if (c.saidas.some((s) => s.nf === n)) destino = `Contato NF do relé (${c.saidas.find((s) => s.nf === n)!.rotulo}): sem ligação neste desenho.`;
    else if (sensor) destino = `${sensor.rotulo} (${sensor.sub.toLowerCase()})${sensor.opcional ? ', opcional' : ''}.`;
    else if (c.caixa.linhas.some((l) => l.bornes.some((x) => x.n === n && x.livre))) destino = 'Livre neste desenho.';
    return { n, funcao: b.funcao, rotulo: b.rotulo, destino, grupo };
  });
}
