/**
 * Tema New › Aparelhos: Ao vivo (manômetros em arco, seis leituras e a tendência), Gráfico (histórico com cursor,
 * últimas leituras e CSV) e Vácuo (arco do testo 552, meta, variação em 1 minuto e curva).
 * Tudo vem dos instrumentos reais e da gravação automática; as contas são as mesmas do painel do manifold.
 * Sem sinal: a curva para, aparece a hora da última leitura e as contas que dependem do dado ausente somem.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Config } from '../config';
import { UNIDADES, type UnidadePressao } from '../../core/unidades';
import { classificar, type Estado } from '../../core/diagnostico';
import type { Faixa } from '../../core/perfis';
import { fluido as dadosFluido } from '../../core/saturacao';
import { contasDoPainel, fundoEscalaPsi, psiPara } from '../../bluetooth/painel';
import { temBluetooth } from '../../bluetooth/plugin';
import type { EstadoAoVivo } from '../../bluetooth/manifoldAoVivo';
import { conectarManifold, conectarManifoldAoAbrir, desconectarManifold, extremosDoManifold, useManifoldAoVivo, zerarExtremos } from '../ManifoldBluetooth';
import { conectarVacuometro, conectarVacuometroAoAbrir, desconectarVacuometro, fmtMicrons, useVacuometro } from '../VacuometroTesto';
import { conectarAlicate, conectarAlicateAoAbrir, desconectarAlicate, useAlicate } from '../AlicateBluetooth';
import { salvarGravacaoAgora, useGravacaoAtual, useGravacoes } from '../gravacoes';
import { AvisoGravando } from '../Gravacoes';
import { ultimaLeitura } from '../../core/gravacao';
import { lerNumero } from '../campos';
import { Folha } from '../comp/Folha';
import { TEXTO_ESTADO } from '../comp/EtiquetaEstado';
import { useRelogio } from './relogio';
import { COR, Cronometro, Grafico, Ic, Manometro, PontasMini, alternarPausa, useCongelado, usePausa, useSegundo, type SerieGrafico } from './base';
import { horaLocal, topoEscala, variacaoMinuto } from './geometria';
import { FUNDO_VACUO, csvDoHistorico, seriesManifold, serieVacuo } from './series';
import { lerMetaVacuo, gravarMetaVacuo, useMetaVacuo } from './metaVacuo';
import imgManifold from './img/manifold.webp';
import imgVacuometro from './img/vacuometro.webp';
import imgAlicate from './img/alicate.webp';
import imgRelogio from './img/relogio.webp';
import type { NomeGlifo } from './glifos';

/** Número com o sinal de menos tipográfico (−12,7), como no desenho. */
export const fmtN = (v: number | null | undefined, casas = 1) =>
  v === null || v === undefined || !Number.isFinite(v) ? '—' : v.toFixed(casas).replace('.', ',').replace('-', '−');

/** Casas do número grande do manômetro em cada unidade. */
const CASAS_MOSTRADOR: Record<UnidadePressao, number> = { psig: 0, bar: 1, kPa: 0, kgfcm2: 1 };
/** Passo "redondo" da escala dos gráficos de pressão em cada unidade. */
const PASSO_ESCALA: Record<UnidadePressao, number> = { psig: 50, bar: 4, kPa: 400, kgfcm2: 4 };
const rotuloUni = (u: UnidadePressao) => UNIDADES.find((x) => x.id === u)!.rotulo;

/** Conecta sozinho os instrumentos que já funcionaram antes neste celular (como a barra Instrumentos). */
function useConectarAoAbrir() {
  useEffect(() => {
    if (!temBluetooth()) return;
    void conectarManifoldAoAbrir().then(conectarVacuometroAoAbrir).then(conectarAlicateAoAbrir);
  }, []);
}

const textoConexao = (estado: EstadoAoVivo, reconectando: boolean) =>
  estado === 'lendo' ? 'Ao vivo' : reconectando ? 'Reconectando' : estado === 'erro' ? 'Sem sinal'
    : estado === 'parado' ? 'Desconectado' : 'Conectando';

/** Fonte da leitura: ícone Bluetooth, nome do instrumento, ponto de estado e a situação. */
function Fonte({ nome, estado, reconectando, aoTocar }: { nome: string; estado: EstadoAoVivo; reconectando: boolean; aoTocar: () => void }) {
  const cls = estado === 'lendo' ? 'ok' : reconectando || ['procurando', 'conectando', 'iniciando'].includes(estado) ? 'espera' : 'sem';
  return (
    <button type="button" class="nw-fonte" onClick={aoTocar} aria-label={`${nome}, ${textoConexao(estado, reconectando)}. Ver sensores`}>
      <Ic n="BluetoothConnected" t={20} cor={COR.baixa} /><b>{nome}</b><span class={`nw-ponto ${cls}`} aria-hidden="true" />{textoConexao(estado, reconectando)}<Ic n="ChevronRight" t={16} />
    </button>
  );
}

function Fluido({ rotulo, aoTocar }: { rotulo: string; aoTocar?: () => void }) {
  return (
    <button type="button" class="nw-fluido" onClick={aoTocar} aria-label={`Fluido ${rotulo}. Trocar equipamento e local`}>
      <Ic n="Star" t={19} cor="#FFBD3A" />{rotulo}<Ic n="ChevronDown" t={17} />
    </button>
  );
}

function Metrica({ titulo, valor, unidade, icone, cor, estado, faixa }: { titulo: string; valor: number | null; unidade: string; icone: NomeGlifo; cor: string; estado?: Estado | null; faixa?: Faixa | null }) {
  return (
    <div class="nw-metrica" style={`--tom:${cor}`}>
      <div class="nw-metrica-rotulo">{titulo}<Ic n={icone} t={19} cor={cor} /></div>
      <div class="nw-valor">{fmtN(valor)} {valor !== null && <small>{unidade}</small>}
        {estado && <span class={`nw-estado estado-${estado}`} title={faixa ? `Faixa ${fmtN(faixa[0], 0)} a ${fmtN(faixa[1], 0)} K` : undefined}>{TEXTO_ESTADO[estado].simbolo} {TEXTO_ESTADO[estado].palavra}</span>}
      </div>
    </div>
  );
}

/** Pausar (congela a tela; a gravação continua) e Salvar. */
export function AcoesAoVivo({ aoSalvar, salvarDesligado }: { aoSalvar: () => void; salvarDesligado?: boolean }) {
  const pausa = usePausa();
  return (
    <div class="nw-acoes">
      <button type="button" class="nw-botao nw-primario" onClick={alternarPausa} aria-pressed={pausa !== null}>
        <Ic n={pausa === null ? 'Pause' : 'Play'} t={20} />{pausa === null ? 'Pausar' : 'Retomar'}
      </button>
      <button type="button" class="nw-botao nw-contorno" onClick={aoSalvar} disabled={salvarDesligado}>
        <Ic n="BookmarkPlus" t={20} />Salvar
      </button>
    </div>
  );
}

function AvisoPausa({ desde }: { desde: number }) {
  return <p class="nw-aviso-pausa" role="status"><Ic n="Pause" t={15} />Tela pausada às {horaLocal(desde)}. A gravação continua.</p>;
}

/** Sem leitura do instrumento: hora da última leitura recebida (a curva para nela). */
function AvisoSemSinal({ nome, ultima, reconectando }: { nome: string; ultima: number | null; reconectando: boolean }) {
  return (
    <p class="nw-aviso-sinal" role="status">
      <Ic n="CloudOff" t={16} />
      {reconectando ? `Sinal do ${nome} perdido. Reconectando…` : `Sem sinal do ${nome}.`}
      {ultima !== null && ` Última leitura às ${horaLocal(ultima)}.`}
    </p>
  );
}

/* ---------- Sensores (dispositivos) ---------- */
function Sinal({ barras, ativo }: { barras: number; ativo: boolean }) {
  return <span class="nw-sinal" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i style={`height:${6 + i * 3.5}px`} class={ativo && i < barras ? 'on' : ''} />)}</span>;
}

export function Dispositivos() {
  const m = useManifoldAoVivo();
  const v = useVacuometro();
  const a = useAlicate();
  const rel = useRelogio();
  const bt = temBluetooth();
  const ocupado = (e: EstadoAoVivo, r: boolean) => r || e === 'procurando' || e === 'conectando' || e === 'iniciando';
  const linha = (img: string, nome: string, sub: string, estado: EstadoAoVivo, rec: boolean, bateria: number | null, conectar: () => void, desconectar: () => void) => {
    const lendo = estado === 'lendo';
    const esp = ocupado(estado, rec);
    return (
      <button type="button" class="nw-item" disabled={!bt || esp} onClick={lendo ? desconectar : conectar}
        aria-label={`${nome}: ${textoConexao(estado, rec)}${bateria !== null ? `, bateria ${bateria}%` : ''}. ${lendo ? 'Toque para desconectar' : 'Toque para conectar'}`}>
        <img src={img} alt="" width="52" height="58" />
        <span class="nw-item-texto"><b>{nome}</b><small>{sub}</small></span>
        <span class="nw-item-dir">
          <Sinal barras={lendo ? 4 : esp ? 2 : 0} ativo={lendo || esp} />
          <span class="nw-item-estado">{bateria !== null ? <><Ic n="BatteryFull" t={19} />{bateria}%</> : textoConexao(estado, rec)}</span>
        </span>
      </button>
    );
  };
  const conectados = (m.estado === 'lendo' ? 1 : 0) + (v.estado === 'lendo' ? 1 : 0) + (a.estado === 'lendo' ? 1 : 0) + (rel.conectado ? 1 : 0);
  return (
    <>
      <div class="nw-linha"><h2 class="nw-h2"><Ic n="Bluetooth" t={21} cor={COR.baixa} />Dispositivos</h2>
        <span class={`nw-pilula${conectados ? '' : ' apagada'}`}><i class="nw-ponto ok" />{conectados === 1 ? '1 conectado' : `${conectados} conectados`}</span></div>
      <div class="nw-secao">
        {linha(imgManifold, 'Manifold Elitech', m.estado === 'lendo' ? `Pressões e pinças · ${m.aparelho ?? 'LMG-10W'}` : 'Pressões e pinças de sucção e líquido', m.estado, m.reconectando, null,
          () => void conectarManifold(), () => void desconectarManifold())}
        {linha(imgVacuometro, 'Testo 552', 'Vacuômetro digital', v.estado, v.reconectando, v.estado === 'lendo' ? v.leitura?.bateria ?? null : null,
          () => void conectarVacuometro(), () => void desconectarVacuometro())}
        {linha(imgAlicate, 'OWON CMS061', 'Alicate amperímetro', a.estado, a.reconectando, null, () => void conectarAlicate(), () => void desconectarAlicate())}
        <div class="nw-item nw-item-fixo">
          <img src={imgRelogio} alt="" width="52" height="58" />
          <span class="nw-item-texto"><b>Galaxy Watch</b><small>{rel.disponivel ? (rel.conectado ? `Espelhamento · ${rel.nome ?? 'relógio'}` : 'Espelhamento das leituras') : 'Precisa do APK com a ponte do relógio'}</small></span>
          <span class="nw-item-dir"><Sinal barras={rel.conectado ? 4 : 0} ativo={rel.conectado} /><span class="nw-item-estado">{rel.conectado ? 'Conectado' : 'Desconectado'}</span></span>
        </div>
      </div>
      {!bt && <p class="nw-info">O Bluetooth dos instrumentos precisa do app instalado (APK 0.1.40 ou mais novo).</p>}
      {(m.erro && m.estado === 'erro' && !m.reconectando) && <p class="nw-info nw-erro" role="alert">{m.erro}</p>}
      {(v.erro && v.estado === 'erro' && !v.reconectando) && <p class="nw-info nw-erro" role="alert">{v.erro}</p>}
      {(a.erro && a.estado === 'erro' && !a.reconectando) && <p class="nw-info nw-erro" role="alert">{a.erro}</p>}
    </>
  );
}

function FolhaSensores({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  return (
    <Folha aberta={aberta} titulo="Sensores" aoFechar={aoFechar} rotuloFechar="Fechar">
      <Dispositivos />
      <p class="nw-info">Toque num instrumento para conectar ou desconectar. A gravação começa sozinha na primeira leitura.</p>
    </Folha>
  );
}

/* ---------- Ao vivo ---------- */
interface PropsAoVivo {
  cfg: Config;
  aoTrocarFluido: () => void;
  aoGrafico: () => void;
  /** Leva a leitura ao Diagnóstico e abre "Salvar atendimento". */
  aoSalvar: () => void;
}

export function AoVivoNew({ cfg, aoTrocarFluido, aoGrafico, aoSalvar }: PropsAoVivo) {
  useConectarAoAbrir();
  const btVivo = useManifoldAoVivo();
  const pausa = usePausa();
  const bt = useCongelado(btVivo, pausa !== null);
  const g = useCongelado(useGravacaoAtual(), pausa !== null);
  const [lado, setLado] = useState<'baixa' | 'alta' | null>(null);
  const [sensores, setSensores] = useState(false);
  const agora = useCongelado(useSegundo(!!g && pausa === null), pausa !== null);
  const alt = lerNumero(cfg.altitude) ?? 0;
  const u = cfg.unidade;
  const uni = rotuloUni(u);
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];

  const lendo = bt.estado === 'lendo' && !!bt.leitura;
  const ultimaManifold = g && g.manifold.length ? ultimaLeitura({ ...g, vacuometro: [] }) : null;
  const semSinal = !lendo && (bt.reconectando || (bt.estado === 'erro' && ultimaManifold !== null));

  // Tendência: 15 min de pressões, um ponto a cada 15 s (a curva para onde o manifold ficou sem sinal).
  const serie = useMemo(() => seriesManifold(g, agora, 15, 61, cfg.fluido, u, alt), [g, Math.floor(agora / 5000), cfg.fluido, u, alt]);

  if (!lendo && !semSinal) {
    return (
      <div class="nw-tela nw-vivo-vazio">
        <Dispositivos />
        <div class="nw-cartao nw-conectar">
          <h3 class="nw-h3">Manifold ao vivo</h3>
          {bt.estado === 'procurando' || bt.estado === 'conectando' || bt.estado === 'iniciando'
            ? <p class="nw-info" role="status"><span class="girando" aria-hidden="true" />{bt.estado === 'procurando' ? 'Procurando o manifold…' : 'Conectando ao manifold…'}</p>
            : <p class="nw-info">Ligue o manifold Elitech e toque em Conectar. O painel mostra as pressões, a saturação, as pinças, o SA e o SR a cada segundo. Feche o app AI Tools antes.</p>}
          <button type="button" class="nw-botao nw-primario" disabled={!temBluetooth() || bt.estado === 'procurando' || bt.estado === 'conectando' || bt.estado === 'iniciando'}
            onClick={() => void conectarManifold()}><Ic n="Bluetooth" t={20} />Conectar ao manifold</button>
        </div>
        <AvisoGravando />
      </div>
    );
  }

  const l = lendo ? bt.leitura! : null;
  const c = l ? contasDoPainel(l, cfg.fluido, u, alt) : null;
  const ext = extremosDoManifold();
  const fundoB = psiPara(fundoEscalaPsi('baixa', Math.max(l?.pBaixa ?? 0, ext.pBaixa?.[1] ?? 0)), u);
  const fundoA = psiPara(fundoEscalaPsi('alta', Math.max(l?.pAlta ?? 0, ext.pAlta?.[1] ?? 0)), u);
  const casas = CASAS_MOSTRADOR[u];
  const fluidoRotulo = dadosFluido(c?.fluido ?? serie.fluido).rotulo;
  const maxA = Math.max(0, ...serie.alta.filter((v): v is number => v !== null));
  const hi = topoEscala(maxA, PASSO_ESCALA[u], PASSO_ESCALA[u]);
  const tend: SerieGrafico[] = [{ valores: serie.baixa, cor: COR.baixa }, { valores: serie.alta, cor: COR.alta }];
  const fundoTxt = (v: number) => fmtN(v, v < 100 && v % 1 > 0.05 ? 0 : 0);
  const estadoSa = c?.sa === null || !c ? null : classificar(c.sa, perfil.saTotal);
  const estadoSr = c?.sr === null || !c ? null : classificar(c.sr, perfil.sr);

  return (
    <div class="nw-tela nw-vivo">
      <div class="nw-ctx">
        <Fluido rotulo={fluidoRotulo} aoTocar={aoTrocarFluido} />
        <Fonte nome="Elitech" estado={btVivo.estado} reconectando={btVivo.reconectando} aoTocar={() => setSensores(true)} />
      </div>
      {pausa !== null && <AvisoPausa desde={pausa} />}
      {semSinal && <AvisoSemSinal nome="manifold" ultima={ultimaManifold} reconectando={bt.reconectando} />}
      <div class="nw-dials">
        <Manometro lado="baixa" valor={c?.pBaixa ?? null} texto={fmtN(c?.pBaixa ?? null, casas)} unidade={uni} fundo={fundoB} fundoTexto={fundoTxt(fundoB)}
          aoTocar={() => setLado('baixa')} rotulo={`Baixa pressão, ${fmtN(c?.pBaixa ?? null, casas)} ${uni}. Ver detalhes`} />
        <Manometro lado="alta" valor={c?.pAlta ?? null} texto={fmtN(c?.pAlta ?? null, casas)} unidade={uni} fundo={fundoA} fundoTexto={fundoTxt(fundoA)}
          aoTocar={() => setLado('alta')} rotulo={`Alta pressão, ${fmtN(c?.pAlta ?? null, casas)} ${uni}. Ver detalhes`} />
      </div>
      <div class="nw-grade2 nw-metricas">
        <Metrica titulo="Evaporação" valor={c?.tEvap ?? null} unidade="°C" icone="ThermometerSnowflake" cor={COR.baixa} />
        <Metrica titulo="Condensação" valor={c?.tCond ?? null} unidade="°C" icone="ThermometerSun" cor={COR.alta} />
        <Metrica titulo="Sucção · T1" valor={c?.tBaixa ?? null} unidade="°C" icone="Thermometer" cor={COR.baixa} />
        <Metrica titulo="Líquido · T2" valor={c?.tAlta ?? null} unidade="°C" icone="Thermometer" cor={COR.alta} />
        <Metrica titulo="Superaquecimento" valor={c?.sa ?? null} unidade="K" icone="Flame" cor={COR.sa} estado={estadoSa} faixa={perfil.saTotal} />
        <Metrica titulo="Sub-resfriamento" valor={c?.sr ?? null} unidade="K" icone="Snowflake" cor={COR.sr} estado={estadoSr} faixa={perfil.sr} />
      </div>
      {c && c.fluido !== cfg.fluido && <p class="nw-info">O painel usa o gás do manifold ({c.fluido}); o Diagnóstico está em {cfg.fluido}.</p>}
      <button type="button" class="nw-grafico-mini" onClick={aoGrafico} aria-label="Abrir o gráfico dos últimos 15 minutos">
        <span class="nw-linha">
          <span class="nw-flex"><b>Tendência</b><small>15 min</small><Ic n="ChevronRight" t={16} cor="#94A8BE" /></span>
          <Cronometro s={g ? (agora - g.inicio) / 1000 : 0} />
        </span>
        <span class="nw-mini-caixa">
          <Grafico largura={360} altura={70} series={tend} lo={0} hi={hi} minutos={15} escala={false} classe="nw-mini" />
          <PontasMini series={tend} lo={0} hi={hi} largura={360} altura={70} />
        </span>
      </button>
      <AcoesAoVivo aoSalvar={aoSalvar} salvarDesligado={!lendo} />
      <AvisoGravando />
      <FolhaSensores aberta={sensores} aoFechar={() => setSensores(false)} />
      <Folha aberta={lado !== null} titulo={lado === 'alta' ? 'Lado de alta' : 'Lado de baixa'} aoFechar={() => setLado(null)} rotuloFechar="Fechar">
        {lado && (
          <>
            <div class="nw-cartao">
              <small class="nw-suave">Pressão manométrica · {fluidoRotulo}</small>
              <div class="nw-ptval" style={`color:${lado === 'alta' ? COR.alta : COR.baixa}`}>{fmtN(lado === 'alta' ? c?.pAlta ?? null : c?.pBaixa ?? null, 2)} <small>{uni}</small></div>
              <div class="nw-extremos">
                <span>mín <b>{fmtN(ext[lado === 'alta' ? 'pAlta' : 'pBaixa'] ? psiPara(ext[lado === 'alta' ? 'pAlta' : 'pBaixa']![0], u) : null, casas)}</b></span>
                <span>máx <b>{fmtN(ext[lado === 'alta' ? 'pAlta' : 'pBaixa'] ? psiPara(ext[lado === 'alta' ? 'pAlta' : 'pBaixa']![1], u) : null, casas)}</b></span>
                <button type="button" class="nw-texto-botao" onClick={zerarExtremos}>Zerar</button>
              </div>
            </div>
            <div class="nw-grade2">
              {lado === 'alta'
                ? <><Metrica titulo="Condensação" valor={c?.tCond ?? null} unidade="°C" icone="ThermometerSun" cor={COR.alta} /><Metrica titulo="Líquido · T2" valor={c?.tAlta ?? null} unidade="°C" icone="Thermometer" cor={COR.alta} /></>
                : <><Metrica titulo="Evaporação" valor={c?.tEvap ?? null} unidade="°C" icone="ThermometerSnowflake" cor={COR.baixa} /><Metrica titulo="Sucção · T1" valor={c?.tBaixa ?? null} unidade="°C" icone="Thermometer" cor={COR.baixa} /></>}
            </div>
            {lado === 'alta'
              ? <Metrica titulo="Sub-resfriamento" valor={c?.sr ?? null} unidade="K" icone="Snowflake" cor={COR.sr} estado={estadoSr} faixa={perfil.sr} />
              : <Metrica titulo="Superaquecimento" valor={c?.sa ?? null} unidade="K" icone="Flame" cor={COR.sa} estado={estadoSa} faixa={perfil.saTotal} />}
            <p class="nw-info">Mínimo e máximo desde que conectou. Evaporação pelo orvalho e condensação pela bolha, com a altitude de {alt} m.</p>
            <button type="button" class="nw-botao nw-primario" onClick={() => { setLado(null); aoGrafico(); }}><Ic n="ChartSpline" t={20} />Ver gráfico</button>
          </>
        )}
      </Folha>
    </div>
  );
}

/* ---------- Gráfico ---------- */
async function entregarCsv(texto: string, nome: string): Promise<string> {
  const arquivo = new File([texto], nome, { type: 'text/csv' });
  try {
    if (navigator.canShare?.({ files: [arquivo] })) { await navigator.share({ files: [arquivo], title: 'Leituras do manifold' }); return 'CSV pronto para enviar ou salvar.'; }
  } catch (e) { if ((e as Error).name === 'AbortError') return ''; }
  try {
    const url = URL.createObjectURL(arquivo);
    Object.assign(document.createElement('a'), { href: url, download: nome }).click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    return `Arquivo ${nome} baixado.`;
  } catch { /* sem download */ }
  try { await navigator.clipboard.writeText(texto); return 'CSV copiado.'; } catch { return 'Não deu para exportar neste celular.'; }
}

const PERIODOS = [3, 6, 15] as const;

export function GraficoNew({ cfg, aoSalvar }: { cfg: Config; aoSalvar: () => void }) {
  useConectarAoAbrir();
  const pausa = usePausa();
  const btVivo = useManifoldAoVivo();
  const bt = useCongelado(btVivo, pausa !== null);
  const g = useCongelado(useGravacaoAtual(), pausa !== null);
  const { lista } = useGravacoes();
  // Sem gravação em andamento, mostra a última gravada (o histórico não fica vazio depois de encerrar).
  const fonte = g ?? lista.find((x) => x.manifold.length > 0) ?? null;
  const aoVivo = !!g;
  const agoraVivo = useCongelado(useSegundo(aoVivo && pausa === null), pausa !== null);
  const agora = aoVivo ? agoraVivo : fonte ? ultimaLeitura(fonte) : Date.now();
  const [canal, setCanal] = useState<'pressao' | 'k'>('pressao');
  const [visivel, setVisivel] = useState<[boolean, boolean]>([true, true]);
  const [periodo, setPeriodo] = useState<number>(15);
  const [cursor, setCursor] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const alt = lerNumero(cfg.altitude) ?? 0;
  const u = cfg.unidade;
  const uni = rotuloUni(u);
  const n = periodo * 6 + 1;
  const s = useMemo(() => seriesManifold(fonte, agora, periodo, n, cfg.fluido, u, alt), [fonte, Math.floor(agora / 5000), periodo, cfg.fluido, u, alt]);
  const k = canal === 'k';
  const valsA = k ? s.sa : s.baixa, valsB = k ? s.sr : s.alta;
  const cores = k ? [COR.sa, COR.sr] : [COR.baixa, COR.alta];
  const nomes = k ? ['Superaquec.', 'Sub-resfr.'] : ['Baixa · LP', 'Alta · HP'];
  const todos = [...valsA, ...valsB].filter((v): v is number => v !== null);
  const hi = k ? topoEscala(Math.max(...todos.map(Math.abs), 0), 5, 10) : topoEscala(Math.max(0, ...todos), PASSO_ESCALA[u], PASSO_ESCALA[u]);
  const lo = k ? Math.min(0, Math.floor(Math.min(0, ...todos) / 5) * 5) : 0;
  const series: SerieGrafico[] = [{ valores: valsA, cor: cores[0], visivel: visivel[0] }, { valores: valsB, cor: cores[1], visivel: visivel[1] }];
  // Valor dos cartões: a leitura ao vivo; sem ela, o último ponto da série.
  const ultimoDe = (v: readonly (number | null)[]) => { for (let i = v.length - 1; i >= 0; i--) if (v[i] !== null) return v[i]; return null; };
  const c = bt.estado === 'lendo' && bt.leitura ? contasDoPainel(bt.leitura, cfg.fluido, u, alt) : null;
  const atuais = k ? [c ? c.sa : ultimoDe(s.sa), c ? c.sr : ultimoDe(s.sr)] : [c ? c.pBaixa : ultimoDe(s.baixa), c ? c.pAlta : ultimoDe(s.alta)];
  const casas = k ? 1 : CASAS_MOSTRADOR[u];
  const iCursor = cursor ?? n - 1;
  const pc = s.pontos[iCursor];
  const area = useRef<HTMLDivElement>(null);
  const marcar = (clientX: number) => {
    const r = area.current?.getBoundingClientRect();
    if (!r) return;
    const xs = ((clientX - r.left) / r.width) * 360;
    const x0 = hi >= 1000 ? 43 : 31;
    setCursor(Math.max(0, Math.min(n - 1, Math.round(((xs - x0) / (360 - x0 - 8)) * (n - 1)))));
  };
  const recentes = s.pontos.filter((p) => p !== null).slice(-2).reverse();
  const tempoReg = fonte ? ((aoVivo ? agora : ultimaLeitura(fonte)) - fonte.inicio) / 1000 : 0;

  return (
    <div class="nw-tela nw-historico">
      <div class="nw-linha">
        <div class="nw-seg nw-seg-justo" role="group" aria-label="Grandezas">
          <button type="button" aria-pressed={!k} onClick={() => { setCanal('pressao'); setVisivel([true, true]); }}>Pressões</button>
          <button type="button" aria-pressed={k} onClick={() => { setCanal('k'); setVisivel([true, true]); }}>SH e SR</button>
        </div>
        <Cronometro s={tempoReg} />
      </div>
      {pausa !== null && <AvisoPausa desde={pausa} />}
      {!aoVivo && fonte && <p class="nw-info">Sem gravação em andamento: mostrando a última gravação ({new Date(fonte.inicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}).</p>}
      <div class="nw-grade2">
        {[0, 1].map((j) => (
          <button type="button" class="nw-serie" style={`--tom:${cores[j]}`} aria-pressed={visivel[j]}
            onClick={() => setVisivel((v) => { const nv: [boolean, boolean] = [v[0], v[1]]; nv[j] = !nv[j]; if (!nv[0] && !nv[1]) nv[1 - j] = true; return nv; })}
            aria-label={`${visivel[j] ? 'Ocultar' : 'Exibir'} ${nomes[j]}`}>
            <span class="nw-serie-rotulo"><Ic n={visivel[j] ? 'CircleCheck' : 'Circle'} t={17} />{nomes[j]}</span>
            <span class="nw-valor"><span class="nw-num">{fmtN(atuais[j], casas)}</span> <small>{k ? 'K' : uni}</small></span>
          </button>
        ))}
      </div>
      <div class="nw-cartao-grafico">
        <div class="nw-linha">
          <h3 class="nw-h3">Histórico <small>({k ? 'K' : uni})</small></h3>
          <div class="nw-periodos" role="group" aria-label="Janela do gráfico">
            {PERIODOS.map((p) => <button type="button" aria-pressed={periodo === p} onClick={() => { setPeriodo(p); setCursor(null); }}>{p} min</button>)}
          </div>
        </div>
        <div class="nw-tocavel" ref={area} role="slider" tabIndex={0} aria-label="Leitura do histórico" aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={iCursor}
          aria-valuetext={pc ? horaLocal(pc.quando) : 'sem leitura'}
          onPointerDown={(e) => marcar(e.clientX)} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') marcar(e.clientX); }}
          onKeyDown={(e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setCursor(Math.max(0, Math.min(n - 1, iCursor + (e.key === 'ArrowRight' ? 1 : -1)))); } }}>
          <Grafico largura={360} altura={178} series={series} lo={lo} hi={hi} minutos={periodo} cursor={iCursor} />
        </div>
        <div class="nw-cursor" aria-live="polite">
          {pc ? <><b>{horaLocal(pc.quando)}</b>
            {k ? <><span style={`color:${COR.sa}`}>SH {fmtN(pc.sa)} K</span><span style={`color:${COR.sr}`}>SR {fmtN(pc.sr)} K</span></>
              : <><span style={`color:${COR.baixa}`}>LP {fmtN(pc.baixa, casas)} {uni}</span><span style={`color:${COR.alta}`}>HP {fmtN(pc.alta, casas)} {uni}</span></>}</>
            : <span>{fonte ? 'Sem leitura neste instante' : 'Conecte o manifold: a gravação começa sozinha.'}</span>}
        </div>
      </div>
      <section class="nw-secao nw-ultimas">
        <div class="nw-linha">
          <h3 class="nw-h3">Últimas leituras</h3>
          <button type="button" class="nw-texto-botao" disabled={!recentes.length}
            onClick={async () => setMsg(await entregarCsv(csvDoHistorico(s.pontos, s.fluido, uni), `Leituras-${s.fluido}-${new Date(agora).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`))}>
            <Ic n="Download" t={17} />CSV
          </button>
        </div>
        <table class="nw-tabela">
          <thead><tr><th>Hora</th><th>LP</th><th>HP</th><th>SH</th><th>SR</th></tr></thead>
          <tbody>
            {recentes.length ? recentes.map((p) => (
              <tr><td>{horaLocal(p!.quando)}</td><td style={`color:${COR.baixa}`}>{fmtN(p!.baixa, casas)}</td><td style={`color:${COR.alta}`}>{fmtN(p!.alta, casas)}</td>
                <td style={`color:${COR.sa}`}>{fmtN(p!.sa)}</td><td style={`color:${COR.sr}`}>{fmtN(p!.sr)}</td></tr>
            )) : <tr><td colSpan={5}>Sem leituras nesta janela.</td></tr>}
          </tbody>
        </table>
        {msg && <p class="nw-info" role="status">{msg}</p>}
      </section>
      <AcoesAoVivo aoSalvar={aoSalvar} salvarDesligado={!(bt.estado === 'lendo' && bt.leitura)} />
    </div>
  );
}

/* ---------- Vácuo ---------- */
/** Fração no arco em escala logarítmica de 10 a 20.000 mícrons (como se lê vácuo). */
export function fracaoVacuo(m: number | null): number {
  if (m === null) return 1;
  const a = 1, b = Math.log10(FUNDO_VACUO);
  return Math.min(1, Math.max(0, (Math.log10(Math.max(m, 10)) - a) / (b - a)));
}

export function VacuoNew() {
  useConectarAoAbrir();
  const pausa = usePausa();
  const vVivo = useVacuometro();
  const v = useCongelado(vVivo, pausa !== null);
  const g = useCongelado(useGravacaoAtual(), pausa !== null);
  const meta = useMetaVacuo();
  const [editar, setEditar] = useState(false);
  const [sensores, setSensores] = useState(false);
  const [msg, setMsg] = useState('');
  const agora = useCongelado(useSegundo(!!g && pausa === null), pausa !== null);
  const lendo = v.estado === 'lendo' && !!v.leitura;
  const temVac = !!g && g.vacuometro.length > 0;
  const ultimaVac = temVac ? g!.inicio + g!.vacuometro[g!.vacuometro.length - 1][0] * 1000 : null;
  const semSinal = !lendo && (v.reconectando || (v.estado === 'erro' && ultimaVac !== null));
  const curva = useMemo(() => serieVacuo(g, agora, 15, 91), [g, Math.floor(agora / 5000)]);
  const variacao = useMemo(() => (g ? variacaoMinuto(g.vacuometro) : null), [g]);

  if (!lendo && !semSinal) {
    const ocupado = v.estado === 'procurando' || v.estado === 'conectando' || v.estado === 'iniciando';
    return (
      <div class="nw-tela nw-vivo-vazio">
        <Dispositivos />
        <div class="nw-cartao nw-conectar">
          <h3 class="nw-h3">Vacuômetro ao vivo</h3>
          {ocupado ? <p class="nw-info" role="status"><span class="girando" aria-hidden="true" />Conectando ao testo 552…</p>
            : <p class="nw-info">Ligue o testo 552 e toque em Conectar. Feche o app testo Smart antes: o vacuômetro conversa com um aplicativo por vez.</p>}
          <button type="button" class="nw-botao nw-primario" disabled={!temBluetooth() || ocupado} onClick={() => void conectarVacuometro()}>
            <Ic n="Bluetooth" t={20} />Conectar ao testo 552</button>
        </div>
        <AvisoGravando />
      </div>
    );
  }

  const l = lendo ? v.leitura! : null;
  const m = l ? l.microns : null;
  const atingiu = m !== null && m <= meta;
  const fr = lendo ? fracaoVacuo(m) : 0;
  // Arco aceso cresce conforme o vácuo melhora (mícrons caem): cheio perto de 10, vazio em 20.000.
  const fim = 137 + 266 * (1 - fr);
  const marcas = Array.from({ length: 41 }, (_, j) => j);
  const topo = Math.max(2400, Math.ceil((meta + 50) / 400) * 400);
  const hiCurva = Math.max(topo, ...curva.filter((x): x is number => x !== null).map((x) => Math.min(x, FUNDO_VACUO)).map((x) => Math.ceil(x / 400) * 400));
  const tempo = g ? (agora - g.inicio) / 1000 : 0;
  const ferve = l?.deltaT !== null && l?.deltaT !== undefined && l.deltaT < 0;
  return (
    <div class="nw-tela nw-vac">
      <div class="nw-linha">
        <Fonte nome="Testo 552" estado={vVivo.estado} reconectando={vVivo.reconectando} aoTocar={() => setSensores(true)} />
        <Cronometro s={tempo} />
      </div>
      {pausa !== null && <AvisoPausa desde={pausa} />}
      {semSinal && <AvisoSemSinal nome="vacuômetro" ultima={ultimaVac} reconectando={v.reconectando} />}
      <div class="nw-vac-leitura">
        <div class="nw-vac-anel">
          <svg viewBox="0 0 196 173" fill="none" stroke-linecap="round" aria-hidden="true">
            <path d={arcoVac(137, 403)} stroke="#153537" stroke-width="9" />
            {lendo && fr < 0.999 && <path d={arcoVac(137, fim)} stroke={COR.vacuo} stroke-width="9" />}
            {marcas.map((j) => <path d={tracoVac(j)} stroke={COR.vacuo} stroke-opacity={j % 5 ? 0.43 : 1} stroke-width={j % 5 ? 1.2 : 2} />)}
          </svg>
          <div class="nw-vac-num" role="group" aria-label={`Vácuo: ${m === null ? 'acima de 20.000' : fmtMicrons(m)} mícrons`}>
            <strong class={lendo && (m === null || m >= 1000) ? 'longo' : ''}>{!lendo ? '—' : m === null ? '>20k' : fmtMicrons(m)}</strong><span>mícrons</span>
          </div>
        </div>
        <span class={`nw-pilula${atingiu ? '' : ' andamento'}`}><Ic n={atingiu ? 'CircleCheck' : 'Clock'} t={17} />{!lendo ? 'Sem leitura' : atingiu ? 'Meta atingida' : 'Em andamento'}</span>
      </div>
      <div class="nw-grade2">
        <button type="button" class="nw-serie" style={`--tom:${COR.vacuo}`} onClick={() => setEditar(true)} aria-label={`Meta ${meta} mícrons. Editar`}>
          <span class="nw-serie-rotulo">Meta <Ic n="Pencil" t={16} /></span>
          <span class="nw-valor">{meta.toLocaleString('pt-BR')} <small>µmHg</small></span>
        </button>
        <div class="nw-serie" style="--tom:#9AADC5">
          <span class="nw-serie-rotulo">Variação em 1 min</span>
          <span class="nw-valor">{variacao === null || !lendo ? '—' : `${variacao > 0 ? '+' : ''}${fmtN(variacao, 0)}`} <small>µmHg</small></span>
        </div>
      </div>
      <div class="nw-grade3">
        <div class="nw-peq"><small>Ar</small><b>{fmtN(l?.tAr ?? null)} °C</b></div>
        <div class="nw-peq"><small>Evap. da água</small><b>{fmtN(l?.tAgua ?? null)} °C</b></div>
        <div class={`nw-peq ${l?.deltaT != null ? (ferve ? 'ok' : 'atencao') : ''}`}><small>ΔT água − ar</small><b>{fmtN(l?.deltaT ?? null)} K</b></div>
      </div>
      <div class="nw-cartao-grafico">
        <div class="nw-linha"><h3 class="nw-h3">Curva de vácuo</h3><small class="nw-suave">15 min</small></div>
        <Grafico largura={360} altura={152} series={[{ valores: curva.map((x) => (x === null ? null : Math.min(x, hiCurva))), cor: COR.vacuo }]} lo={0} hi={hiCurva} minutos={15} meta={meta}
          formatoY={(x) => Math.round(x).toLocaleString('pt-BR').replace(/\./g, '')} />
        <div class="nw-legenda"><span><i class="nw-traco" style={`background:${COR.vacuo}`} />Vácuo (µmHg)</span><span><i class="nw-traco" style={`background:${COR.sr}`} />Meta</span></div>
      </div>
      <AcoesAoVivo aoSalvar={() => { salvarGravacaoAgora(); setMsg('Gravação salva em Aparelhos › Gravações. Se o vacuômetro continuar ligado, uma nova começa na próxima leitura.'); }} salvarDesligado={!g} />
      {msg && <p class="nw-info" role="status">{msg}</p>}
      <AvisoGravando />
      <FolhaSensores aberta={sensores} aoFechar={() => setSensores(false)} />
      <FolhaMeta aberta={editar} aoFechar={() => setEditar(false)} />
    </div>
  );
}

function arcoVac(a: number, b: number): string {
  const p = (r: number, ang: number) => { const rad = (ang * Math.PI) / 180; return [98 + r * Math.cos(rad), 99 + r * Math.sin(rad)].map((x) => x.toFixed(2)).join(' '); };
  return `M ${p(90, a)} A 90 90 0 ${b - a > 180 ? 1 : 0} 1 ${p(90, b)}`;
}
function tracoVac(j: number): string {
  const ang = 137 + (j * 266) / 40;
  const p = (r: number) => { const rad = (ang * Math.PI) / 180; return [98 + r * Math.cos(rad), 99 + r * Math.sin(rad)].map((x) => x.toFixed(2)).join(' '); };
  return `M${p(j % 5 ? 76 : 72)} L${p(80)}`;
}

function FolhaMeta({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [txt, setTxt] = useState(String(lerMetaVacuo()));
  useEffect(() => { if (aberta) setTxt(String(lerMetaVacuo())); }, [aberta]);
  const n = Number(txt.replace(/\D/g, ''));
  const ok = Number.isFinite(n) && n >= 10 && n <= 5000;
  return (
    <Folha aberta={aberta} titulo="Meta de vácuo" aoFechar={aoFechar} rotuloFechar="Cancelar">
      <label class="nw-campo">Valor em mícrons
        <input type="text" inputMode="numeric" value={txt} onInput={(e) => setTxt((e.target as HTMLInputElement).value)} aria-invalid={!ok} />
      </label>
      <p class="nw-info">Use de 10 a 5.000 mícrons. O usual antes do teste de decaimento é 500.</p>
      <button type="button" class="nw-botao nw-primario" disabled={!ok} onClick={() => { gravarMetaVacuo(n); aoFechar(); }}><Ic n="Check" t={20} />Aplicar</button>
    </Folha>
  );
}

