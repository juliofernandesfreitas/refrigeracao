/**
 * Inspeção da peça tocada no desenho:
 *   - cartão compacto na base do canvas (o zoom enquadra a peça acima dele, sem cobri-la);
 *   - folha completa (BottomSheet) com o texto técnico de campo, ou só o texto simples no modo
 *     "Explicar ao Cliente".
 * infoDoAlvo() é o adaptador puro entre o id tocado e o catálogo (ComponentInfoCatalog e DiagnosticTexts).
 */
import { useState } from 'preact/hooks';
import {
  BANNERS_DIAGNOSTICO, INFO_COMPONENTES, INFO_CONSTRUCAO, INFO_ORIFICIO_VET, INFO_PRINCIPIO, NOTA_SC_ANTES_DO_TANQUE,
  SUMARIO_ESTADOS_FISICOS, nomeExpansaoSimulador,
  type AcessoriosComerciais, type CircuitDiagramState, type ComponentInfo, type ComponenteCircuito, type EstadoFisicoId,
  type IdComponente,
} from '../../../core/simulador';
import { planoLinha } from '../canvas/LineComponentsRenderer';
import { Folha } from '../../comp/Folha';

export interface SecaoInspecao {
  readonly rotulo: string;
  readonly texto: string;
}

export interface InfoInspecao {
  readonly id: string;
  readonly titulo: string;
  readonly subtitulo: string | null;
  /** Texto técnico de campo, em seções (Função, Onde medir, Faixas típicas, Sintomas de falha...). */
  readonly secoes: readonly SecaoInspecao[];
  /** Resumo de uma ou duas frases para o cartão compacto (técnico). */
  readonly resumo: string;
  /** Texto do modo "Explicar ao Cliente". */
  readonly cliente: string;
  /** Destaque do cenário sobre a peça (alerta no desenho). */
  readonly status: { readonly nivel: 'critico' | 'atencao'; readonly texto: string } | null;
  /** Aviso extra (compressor atípico, SC antes do tanque). */
  readonly aviso: string | null;
}

/** Nome curto de cada peça tocável (também usado no menu "Aproximar em…"). */
export const NOME_ALVO: Readonly<Record<string, string>> = Object.freeze({
  compressor: 'Compressor', condensador: 'Condensador', evaporador: 'Evaporador',
  linha_descarga: 'Linha de descarga', linha_liquido: 'Linha de líquido', linha_succao: 'Linha de sucção',
  tanque_liquido: 'Tanque de líquido', filtro_secador: 'Filtro secador', visor_liquido: 'Visor de líquido',
  solenoide: 'Válvula solenoide', expansao: 'Dispositivo de expansão', bulbo: 'Bulbo da VET', sensor_s2: 'Sensor S2 da VEE',
  acumulador: 'Acumulador de sucção', separador_oleo: 'Separador de óleo',
  pressostato_alta: 'Pressostato de alta', pressostato_baixa: 'Pressostato de baixa',
  sonda_SC: 'Ponto do SC', sonda_SH: 'Ponto do SH', sonda_DT: 'ΔT do filtro', sonda_PA: 'Tomada de alta', sonda_PB: 'Tomada de baixa',
});

/** Componente do circuito (para achar o destaque do cenário) de cada peça tocável. */
const COMPONENTE_DO_ALVO: Readonly<Record<string, ComponenteCircuito>> = Object.freeze({
  compressor: 'compressor', condensador: 'condensador', evaporador: 'evaporador',
  linha_descarga: 'linha_descarga', linha_succao: 'linha_succao',
  tanque_liquido: 'tanque_liquido', filtro_secador: 'filtro_secador', visor_liquido: 'visor_liquido',
  solenoide: 'solenoide', expansao: 'expansao', bulbo: 'expansao', sensor_s2: 'expansao',
  sonda_DT: 'filtro_secador',
});

const primeiraFrase = (t: string) => {
  const m = /^.+?[.!?](\s|$)/.exec(t);
  return (m ? m[0] : t).trim();
};

function secoesDe(info: ComponentInfo): SecaoInspecao[] {
  const t = info.tecnico;
  return [
    { rotulo: 'Função', texto: t.funcao },
    { rotulo: 'Onde medir', texto: t.ondeMedir },
    { rotulo: 'Faixas típicas', texto: t.faixasTipicas },
    ...(t.notaSC ? [{ rotulo: 'Atenção', texto: t.notaSC }] : []),
    { rotulo: 'Sintomas de falha', texto: t.sintomasFalha },
  ];
}

function infoExpansao(estado: CircuitDiagramState): { info: ComponentInfo; extra: ComponentInfo | null } {
  const e = estado.expansao;
  const id: IdComponente = e.tipo === 'vet' ? (e.equalizacao === 'EXTERNAL' ? 'vet_externa' : 'vet_interna') : e.tipo;
  return { info: INFO_COMPONENTES[id], extra: e.tipo === 'vet' ? INFO_ORIFICIO_VET[e.orificio] : null };
}

/** Estado físico que domina cada linha, conforme o cenário (falhas trocam o estado da linha). */
function estadoDaLinha(id: string, estado: CircuitDiagramState): EstadoFisicoId | null {
  const ef = estado.efeitos;
  if (id === 'linha_descarga') return 'vapor_superaquecido_descarga';
  if (id === 'linha_succao') return ef.includes('liquido_na_succao') ? 'liquido_na_succao' : 'vapor_superaquecido_succao';
  if (id === 'linha_liquido') return estado.cenario.perfil.flashLinhaLiquido !== 'nenhum' ? 'flash_gas' : 'liquido_subresfriado';
  return null;
}

/** Adaptador puro: id tocado no desenho → textos do catálogo e destaque do cenário. null se o id não existe. */
export function infoDoAlvo(id: string, estado: CircuitDiagramState, acessorios: AcessoriosComerciais | null = null): InfoInspecao | null {
  const comp = COMPONENTE_DO_ALVO[id];
  const destaque = comp ? estado.destaques.find((d) => d.componente === comp) : undefined;
  const status = destaque
    ? Object.freeze({ nivel: destaque.nivel, texto: `${destaque.secundario ? 'Alerta secundário' : destaque.nivel === 'critico' ? 'Crítico' : 'Atenção'}: ${BANNERS_DIAGNOSTICO[estado.cenario.id].titulo}` })
    : null;
  const montar = (titulo: string, subtitulo: string | null, secoes: SecaoInspecao[], resumo: string, cliente: string, aviso: string | null = null): InfoInspecao =>
    Object.freeze({ id, titulo, subtitulo, secoes: Object.freeze(secoes.map((s) => Object.freeze(s))), resumo, cliente, status, aviso });

  if (id === 'compressor') {
    const p = INFO_PRINCIPIO[estado.compressor.principio], c = INFO_CONSTRUCAO[estado.compressor.construcao];
    return montar(p.nome, c.nome, [
      ...secoesDe(p),
      { rotulo: 'Construção', texto: c.tecnico.funcao },
      { rotulo: 'Na construção, onde medir', texto: c.tecnico.ondeMedir },
      { rotulo: 'Na construção, sintomas', texto: c.tecnico.sintomasFalha },
    ], primeiraFrase(p.tecnico.funcao), `${p.cliente} ${c.cliente}`,
    estado.compressorAtipico.atipica ? `Combinação atípica: ${estado.compressorAtipico.motivo}` : null);
  }
  if (id === 'expansao' || id === 'bulbo' || id === 'sensor_s2') {
    const { info, extra } = infoExpansao(estado);
    const secoes = secoesDe(info);
    if (extra) secoes.splice(1, 0, { rotulo: extra.nome, texto: extra.tecnico.funcao });
    const titulo = id === 'bulbo' ? 'Bulbo da VET' : id === 'sensor_s2' ? 'Sensor S2 da VEE' : info.nome;
    return montar(titulo, nomeExpansaoSimulador(estado.expansao), secoes,
      primeiraFrase(id === 'bulbo' || id === 'sensor_s2' ? info.tecnico.ondeMedir : info.tecnico.funcao),
      extra ? `${info.cliente} ${extra.cliente}` : info.cliente);
  }
  const linha = estadoDaLinha(id, estado);
  if (linha) {
    const s = SUMARIO_ESTADOS_FISICOS[linha];
    return montar(NOME_ALVO[id], s.nome, [
      { rotulo: 'Onde', texto: s.onde },
      { rotulo: 'Estado do fluido', texto: s.tecnico },
      ...(id === 'linha_liquido' ? [{ rotulo: 'Atenção', texto: NOTA_SC_ANTES_DO_TANQUE }] : []),
    ], primeiraFrase(s.tecnico), s.cliente);
  }
  if (id.startsWith('sonda_')) {
    const e = planoLinha(estado, acessorios).sondas.find((x) => `sonda_${x.id}` === id);
    if (!e) return null;
    return montar(NOME_ALVO[id] ?? e.texto, `Ponto de medição ${e.texto}`, [{ rotulo: 'Onde medir', texto: e.descricao }],
      primeiraFrase(e.descricao), 'Ponto onde o técnico encosta o termômetro ou liga o manômetro para medir o sistema.');
  }
  if (id in INFO_COMPONENTES) {
    const info = INFO_COMPONENTES[id as IdComponente];
    return montar(info.nome, null, secoesDe(info), primeiraFrase(info.tecnico.funcao), info.cliente);
  }
  return null;
}

// ── Componentes ─────────────────────────────────────────────────────────────

interface Props {
  /** Peça em foco; null esconde o cartão. */
  alvo: string | null;
  estado: CircuitDiagramState;
  acessorios?: AcessoriosComerciais | null;
  /** Modo "Explicar ao Cliente": só o texto simples, sem siglas. */
  cliente: boolean;
  aoFechar: () => void;
}

/** Cartão compacto (sobre a base do canvas) + folha completa. Renderize como filho do RefrigerationCanvas. */
export function ComponentInspectionSheet({ alvo, estado, acessorios = null, cliente, aoFechar }: Props) {
  const [aberta, setAberta] = useState(false);
  const info = alvo ? infoDoAlvo(alvo, estado, acessorios) : null;
  if (!info) return null;
  return (
    <>
      <div class={`inspecao-cartao${info.status ? ` inspecao-${info.status.nivel}` : ''}`} role="region" aria-label={`Peça: ${info.titulo}`}>
        <div class="inspecao-topo">
          <div class="inspecao-titulos">
            <strong class="inspecao-titulo">{info.titulo}</strong>
            {info.status && <span class={`inspecao-status ${info.status.nivel}`}>{info.status.nivel === 'critico' ? 'Crítico' : 'Atenção'}</span>}
          </div>
          <button type="button" class="inspecao-ver" onClick={() => setAberta(true)}>Ver tudo</button>
          <button type="button" class="inspecao-fechar" aria-label="Fechar" onClick={aoFechar}>×</button>
        </div>
        <p class="inspecao-resumo">{cliente ? info.cliente : info.resumo}</p>
      </div>
      <Folha aberta={aberta} titulo={info.titulo} aoFechar={() => setAberta(false)}>
        {info.subtitulo && <p class="inspecao-subtitulo">{info.subtitulo}</p>}
        {info.status && <p class={`alerta ${info.status.nivel} inspecao-alerta`} role="status">{info.status.texto}</p>}
        {cliente
          ? <p class="inspecao-cliente">{info.cliente}</p>
          : (
            <dl class="inspecao-secoes">
              {info.secoes.map((s) => (
                <div class="inspecao-secao" key={s.rotulo}>
                  <dt>{s.rotulo}</dt>
                  <dd>{s.texto}</dd>
                </div>
              ))}
            </dl>
          )}
        {info.aviso && !cliente && <p class="nota inspecao-aviso">{info.aviso}</p>}
      </Folha>
    </>
  );
}
