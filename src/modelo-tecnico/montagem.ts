/**
 * Monta a estrutura do equipamento: peças, portas, ligações, percursos e pontos de medição.
 * Só topologia e nomes; nenhuma conta, nenhum desenho e nenhum movimento.
 */
import type {
  AcessoriosComerciais, CircuitDiagramState, CompressorConfig, ExpansionConfig, PrincipioCompressor,
} from '../core/simulador';
import {
  ILUSTRATIVO, VERSAO_MODELO,
  type Ligacao, type Linha, type Meio, type ModeloTecnico, type Passagem, type Peca, type Percurso,
  type PontoMedicao, type Porta, type SentidoPorta, type TipoLigacao,
} from './contrato';

export interface OpcoesModelo {
  /** Circuitos em paralelo de cada trocador. O simulador mostra 1. */
  readonly circuitos?: { readonly condensador?: number; readonly evaporador?: number };
}

const porta = (id: string, sentido: SentidoPorta, meio: Meio = 'refrigerante'): Porta => ({ id, meio, sentido });
const ENTRA_SAI: readonly Porta[] = [porta('entrada', 'entrada'), porta('saida', 'saida')];
const ATRAVESSA: Passagem = { de: 'entrada', para: 'saida' };

interface Extra {
  readonly tipo?: string;
  readonly portas?: readonly Porta[];
  readonly passagens?: readonly Passagem[];
  readonly apoiadaEm?: string;
}

/** Sub-peças de cada princípio, como o desenho atual as mostra e o plano da 2B as pede. */
const MECANISMO: Readonly<Record<PrincipioCompressor, readonly (readonly [string, string])[]>> = {
  alternativo: [
    ['cilindro', 'Cilindro'], ['pistao', 'Pistão'], ['biela', 'Biela'], ['virabrequim', 'Virabrequim'],
    ['placa_valvulas', 'Placa de válvulas'], ['valvula_succao', 'Válvula de sucção'], ['valvula_descarga', 'Válvula de descarga'],
  ],
  scroll: [['espiral_fixa', 'Espiral fixa'], ['espiral_orbital', 'Espiral orbital'], ['eixo', 'Eixo']],
  parafuso: [['carcaca_rotores', 'Carcaça dos rotores'], ['rotor_macho', 'Rotor macho'], ['rotor_femea', 'Rotor fêmea'], ['eixo', 'Eixo']],
  centrifugo: [['impelidor', 'Impelidor'], ['difusor', 'Difusor'], ['voluta', 'Voluta'], ['eixo', 'Eixo']],
  rotativo: [['cilindro', 'Cilindro'], ['rolete', 'Rolete'], ['palheta', 'Palheta'], ['eixo', 'Eixo']],
  linear: [
    ['cilindro', 'Cilindro'], ['pistao', 'Pistão'], ['mola', 'Mola'], ['bobina', 'Bobina'], ['ima', 'Ímã'],
    ['placa_valvulas', 'Placa de válvulas'], ['valvula_succao', 'Válvula de sucção'], ['valvula_descarga', 'Válvula de descarga'],
  ],
  palhetas: [['estator_camara', 'Câmara (estator)'], ['rotor', 'Rotor'], ['palhetas', 'Palhetas'], ['eixo', 'Eixo']],
};

/** Monta o modelo a partir da montagem do estado e dos acessórios do equipamento (null: sem opcionais). */
export function montarModeloTecnico(
  estado: CircuitDiagramState, acessorios: AcessoriosComerciais | null = null, opcoes: OpcoesModelo = {},
): ModeloTecnico {
  const circuitos = {
    condensador: opcoes.circuitos?.condensador ?? 1,
    evaporador: opcoes.circuitos?.evaporador ?? 1,
  };
  for (const [nome, n] of Object.entries(circuitos)) {
    if (!Number.isInteger(n) || n < 1) throw new RangeError(`Número de circuitos inválido no ${nome}: ${n}`);
  }

  const pecas: Peca[] = [];
  const ligacoes: Ligacao[] = [];
  const peca = (id: string, nome: string, extra: Extra = {}) => {
    const ponto = id.lastIndexOf('.');
    pecas.push({
      id,
      tipo: extra.tipo ?? id.slice(ponto + 1).replace(/_\d+$/, ''),
      nome,
      pai: ponto < 0 ? null : id.slice(0, ponto),
      portas: extra.portas ?? [],
      passagens: extra.passagens ?? [],
      apoiadaEm: extra.apoiadaEm ?? null,
      fidelidade: ILUSTRATIVO,
    });
  };
  const ligar = (de: string, para: string, linha: Linha | null = null, tipo: TipoLigacao = 'tubo', meio: Meio = 'refrigerante') => {
    const [p1, q1] = de.split(':'), [p2, q2] = para.split(':');
    const id = `${de}>${para}`;
    ligacoes.push({ id, tipo, meio, de: { peca: p1, porta: q1 }, para: { peca: p2, porta: q2 }, linha });
    return id;
  };

  // Mesmas regras de presença do desenho (planoLinha), conferidas por teste.
  const tem = (c: 'tanque_liquido' | 'filtro_secador' | 'visor_liquido' | 'solenoide', a: boolean | undefined) =>
    estado.componentes.includes(c) && (a ?? true);
  const comFiltro = tem('filtro_secador', acessorios?.filtroSecador);
  const comSeparador = acessorios?.separadorOleo === true;
  const comPressostatos = acessorios?.pressostatos === true;
  const comAcumulador = acessorios?.acumuladorSuccao === true || estado.acumuladorSuccao;

  const e = estado.expansao;
  const vetExterna = e.tipo === 'vet' && e.equalizacao === 'EXTERNAL';

  // ── Compressor ──
  compressor(peca, estado.compressor);

  // ── Descarga ──
  let origem = 'compressor:descarga';
  const seguir = (destino: string, linha: Linha, saida: string) => {
    const id = ligar(origem, destino, linha);
    origem = saida;
    return id;
  };
  if (comPressostatos) {
    juncao(peca, 'juncao_tomada_alta', 'Tomada do pressostato de alta');
    peca('pressostato_alta', 'Pressostato de alta', { tipo: 'pressostato', portas: [porta('tomada', 'tomada')] });
  }
  if (comSeparador) {
    peca('separador_oleo', 'Separador de óleo', {
      portas: [...ENTRA_SAI, porta('saida_oleo', 'saida', 'oleo')], passagens: [ATRAVESSA],
    });
  }
  const naDescarga = [
    ...(comPressostatos ? ['juncao_tomada_alta'] : []),
    ...(comSeparador ? ['separador_oleo'] : []),
    'condensador',
  ].map((p) => seguir(`${p}:entrada`, 'linha_descarga', `${p}:saida`));
  if (comPressostatos) ligar('juncao_tomada_alta:tomada', 'pressostato_alta:tomada', null, 'tomada_pressao');
  trocador(peca, ligar, 'condensador', 'Condensador', circuitos.condensador);

  // ── Líquido ──
  const linhaLiquido: string[] = [];
  const naLinha = [
    ['tanque_liquido', 'Tanque de líquido', tem('tanque_liquido', acessorios?.tanqueLiquido)],
    ['filtro_secador', 'Filtro secador', comFiltro],
    ['visor_liquido', 'Visor de líquido', tem('visor_liquido', acessorios?.visorLiquido)],
    ['solenoide', 'Válvula solenoide', tem('solenoide', acessorios?.solenoide)],
  ] as const;
  for (const [id, nome, existe] of naLinha) {
    if (!existe) continue;
    peca(id, nome, { portas: ENTRA_SAI, passagens: [ATRAVESSA] });
    linhaLiquido.push(seguir(`${id}:entrada`, 'linha_liquido', `${id}:saida`));
  }
  linhaLiquido.push(seguir('expansao:entrada', 'linha_liquido', 'expansao:saida'));
  expansao(peca, e);

  // ── Expansão → evaporador ──
  seguir('evaporador:entrada', 'linha_bifasica', 'evaporador:saida');
  trocador(peca, ligar, 'evaporador', 'Evaporador', circuitos.evaporador);

  // ── Sucção ──
  if (vetExterna) juncao(peca, 'juncao_equalizador', 'Tomada do equalizador externo');
  if (comAcumulador) peca('acumulador_succao', 'Acumulador de sucção', { portas: ENTRA_SAI, passagens: [ATRAVESSA] });
  if (comPressostatos) {
    juncao(peca, 'juncao_tomada_baixa', 'Tomada do pressostato de baixa');
    peca('pressostato_baixa', 'Pressostato de baixa', { tipo: 'pressostato', portas: [porta('tomada', 'tomada')] });
  }
  const naSuccao = [
    ...(vetExterna ? ['juncao_equalizador:entrada'] : []),
    ...(comAcumulador ? ['acumulador_succao:entrada'] : []),
    ...(comPressostatos ? ['juncao_tomada_baixa:entrada'] : []),
    'compressor:succao',
  ].map((destino) => seguir(destino, 'linha_succao', `${destino.split(':')[0]}:saida`));
  if (vetExterna) ligar('juncao_equalizador:tomada', 'expansao:equalizacao', null, 'tomada_pressao');
  if (comPressostatos) ligar('juncao_tomada_baixa:tomada', 'pressostato_baixa:tomada', null, 'tomada_pressao');

  // ── Óleo, bulbo e sensor ──
  const retornoOleo = comSeparador
    ? ligar('separador_oleo:saida_oleo', 'compressor:retorno_oleo', null, 'tubo', 'oleo') : null;
  if (e.tipo === 'vet') {
    peca('expansao.bulbo', 'Bulbo', { portas: [porta('capilar', 'saida', 'fluido_do_bulbo')], apoiadaEm: naSuccao[0] });
    ligar('expansao.bulbo:capilar', 'expansao:bulbo', null, 'capilar_sensor', 'fluido_do_bulbo');
  }
  if (e.tipo === 'vee') {
    peca('expansao.sensor_s2', 'Sensor S2', { portas: [porta('sinal', 'saida', 'sinal_eletrico')], apoiadaEm: naSuccao[0] });
    ligar('expansao.sensor_s2:sinal', 'expansao:sinal', null, 'sinal', 'sinal_eletrico');
  }

  // ── Percursos ──
  const refrigerante = emOrdemDeFluxo(ligacoes.filter((l) => l.tipo === 'tubo' && l.meio === 'refrigerante'), pecas);
  const percursos: Percurso[] = [
    { id: 'refrigerante.principal', meio: 'refrigerante', ligacoes: refrigerante },
    // O óleo que sai do compressor circula arrastado pelo refrigerante.
    { id: 'oleo.arraste', meio: 'oleo', ligacoes: refrigerante },
    ...(retornoOleo ? [{ id: 'oleo.retorno', meio: 'oleo' as const, ligacoes: [retornoOleo] }] : []),
  ];

  // ── Pontos de medição (os mesmos das sondas do desenho) ──
  const medicao = (id: string, nome: string, ligacao: string | null, naPeca: string | null = null): PontoMedicao =>
    ({ id: `medicao.${id}`, nome, ligacao, peca: naPeca });
  const sc = ligacoes.find((l) => l.de.peca === 'condensador' && l.de.porta === 'saida')!.id;
  const medicoes: PontoMedicao[] = [
    medicao('pressao_alta', 'Pressão de alta', naDescarga[0]),
    medicao('sc', 'SC na saída do condensador, antes do tanque', sc),
    ...(comFiltro ? [medicao('dt_filtro', 'ΔT do filtro secador', null, 'filtro_secador')] : []),
    medicao('sh', 'SH na sucção do compressor', naSuccao[comPressostatos ? naSuccao.length - 2 : naSuccao.length - 1]),
    medicao('pressao_baixa', 'Pressão de baixa', naSuccao[naSuccao.length - 1]),
  ];

  return {
    versao: VERSAO_MODELO,
    montagem: {
      compressor: { principio: estado.compressor.principio, construcao: estado.compressor.construcao },
      expansao: {
        tipo: e.tipo,
        orificio: e.tipo === 'vet' ? e.orificio : null,
        equalizacao: e.tipo === 'vet' ? e.equalizacao : null,
      },
      fluidoId: estado.fluido.id,
      circuitos,
    },
    pecas,
    ligacoes,
    percursos,
    medicoes,
  };
}

type NovaPeca = (id: string, nome: string, extra?: Extra) => void;
type NovaLigacao = (de: string, para: string) => string;

function juncao(peca: NovaPeca, id: string, nome: string) {
  peca(id, nome, {
    tipo: 'juncao',
    portas: [...ENTRA_SAI, porta('tomada', 'tomada')],
    passagens: [ATRAVESSA, { de: 'entrada', para: 'tomada' }],
  });
}

function compressor(peca: NovaPeca, { principio, construcao }: CompressorConfig) {
  peca('compressor', 'Compressor', {
    portas: [porta('succao', 'entrada'), porta('descarga', 'saida'), porta('retorno_oleo', 'entrada', 'oleo')],
    passagens: [{ de: 'succao', para: 'descarga' }],
  });
  peca('compressor.carcaca', 'Carcaça');
  peca('compressor.carter', 'Cárter de óleo');
  const motor = () => {
    peca('compressor.motor', 'Motor elétrico');
    peca('compressor.motor.estator', 'Estator');
    peca('compressor.motor.rotor', 'Rotor do motor');
  };
  if (construcao === 'aberto') {
    peca('compressor.selo_eixo', 'Selo do eixo');
    peca('compressor.polia_compressor', 'Polia do compressor (volante)');
    peca('compressor.polia_motor', 'Polia do motor');
    peca('compressor.correia', 'Correia');
    motor();
  } else if (principio !== 'linear') {
    motor(); // no linear, a bobina e o ímã são o motor
  }
  for (const [id, nome] of MECANISMO[principio]) peca(`compressor.${id}`, nome);
}

function expansao(peca: NovaPeca, e: ExpansionConfig) {
  const portas: Porta[] = [...ENTRA_SAI];
  const passagens: Passagem[] = [ATRAVESSA];
  if (e.tipo === 'vet') {
    portas.push(porta('bulbo', 'entrada', 'fluido_do_bulbo'), porta('equalizacao', 'tomada'));
    if (e.equalizacao === 'INTERNAL') passagens.push({ de: 'saida', para: 'equalizacao' });
  }
  if (e.tipo === 'vee') portas.push(porta('sinal', 'entrada', 'sinal_eletrico'));
  const nome = { capilar: 'Tubo capilar', orificio_fixo: 'Orifício fixo', vet: 'Válvula de expansão termostática', vee: 'Válvula de expansão eletrônica' };
  peca('expansao', nome[e.tipo], { portas, passagens });
  if (e.tipo === 'vet') {
    for (const [id, n] of [['diafragma', 'Diafragma'], ['mola', 'Mola'], ['agulha', 'Agulha'], ['sede', 'Sede'], ['orificio', 'Orifício']]) {
      peca(`expansao.${id}`, n);
    }
  }
  if (e.tipo === 'vee') peca('expansao.motor_passo', 'Motor de passo');
  if (e.tipo === 'orificio_fixo') peca('expansao.orificio', 'Orifício calibrado (pistão)');
}

/**
 * O trocador mantém entrada e saída próprias; o que há dentro liga essas portas aos circuitos.
 * Assim, distribuidor e coletor entram sem mudar nenhuma ligação de fora.
 */
function trocador(peca: NovaPeca, ligar: NovaLigacao, id: 'condensador' | 'evaporador', nome: string, n: number) {
  peca(id, nome, { portas: ENTRA_SAI });
  const circuitos = Array.from({ length: n }, (_, i) => `${id}.circuito_${i + 1}`);
  const ramos = circuitos.map((_, i) => i + 1);
  if (n > 1) {
    peca(`${id}.distribuidor`, 'Distribuidor', {
      portas: [porta('entrada', 'entrada'), ...ramos.map((i) => porta(`saida_${i}`, 'saida'))],
      passagens: ramos.map((i) => ({ de: 'entrada', para: `saida_${i}` })),
    });
  }
  circuitos.forEach((c, i) => peca(c, `Circuito ${i + 1}`, { portas: ENTRA_SAI, passagens: [ATRAVESSA] }));
  if (n === 1) {
    ligar(`${id}:entrada`, `${circuitos[0]}:entrada`);
    ligar(`${circuitos[0]}:saida`, `${id}:saida`);
    return;
  }
  peca(`${id}.coletor`, 'Coletor', {
    portas: [...ramos.map((i) => porta(`entrada_${i}`, 'entrada')), porta('saida', 'saida')],
    passagens: ramos.map((i) => ({ de: `entrada_${i}`, para: 'saida' })),
  });
  ligar(`${id}:entrada`, `${id}.distribuidor:entrada`);
  circuitos.forEach((c, i) => {
    ligar(`${id}.distribuidor:saida_${i + 1}`, `${c}:entrada`);
    ligar(`${c}:saida`, `${id}.coletor:entrada_${i + 1}`);
  });
  ligar(`${id}.coletor:saida`, `${id}:saida`);
}

/** Percorre as ligações em largura a partir da descarga do compressor. */
function emOrdemDeFluxo(ligacoes: readonly Ligacao[], pecas: readonly Peca[]): string[] {
  const passagens = new Map(pecas.map((p) => [p.id, p.passagens]));
  const chave = (peca: string, porta: string) => `${peca}:${porta}`;
  const fila = [chave('compressor', 'descarga')];
  const vistas = new Set(fila);
  const ordem: string[] = [];
  const visitar = (k: string) => { if (!vistas.has(k)) { vistas.add(k); fila.push(k); } };
  for (let i = 0; i < fila.length; i++) {
    for (const l of ligacoes) {
      if (chave(l.de.peca, l.de.porta) !== fila[i]) continue;
      ordem.push(l.id);
      const destino = chave(l.para.peca, l.para.porta);
      visitar(destino);
      if (l.para.peca === 'compressor') continue; // o ciclo se fecha aqui
      for (const p of passagens.get(l.para.peca) ?? []) {
        if (p.de === l.para.porta) visitar(chave(l.para.peca, p.para));
      }
    }
  }
  return ordem;
}
