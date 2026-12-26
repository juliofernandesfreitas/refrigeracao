/**
 * Tela cheia do simulador, sempre na horizontal: circuito em escala, compressor funcionando no próprio
 * circuito e escolha entre Canvas 2D e Vulkan. Tocar numa peça só aproxima a câmera; nada recomeça.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { compressor as montarCompressor, type DiagnosticScenarioId } from '../../../core/simulador';
import { useCamada } from '../../comp/camadas';
import { BaixarApk } from '../../BaixarApk';
import { RefrigerationCanvas } from '../canvas/RefrigerationCanvas';
import { circuitoDoExplorador, type AcaoSimulador, type EstadoSimulador } from '../SimulatorViewModel';
import type { AberturaVulkan } from '../native/useAberturaVulkan';
import { FichaPeca } from './FichaPeca';
import { PalcoEscala } from './PalcoEscala';
import { temEscala } from './medidas';
import { RPS_MAX, RPS_MIN, RPS_PADRAO, VELOCIDADES } from './mtz80/cinematica';
import { pedirTelaInteira, useTelaDeitada } from './telaDeitada';
import type { ConfigEscala, EscolhaCompressor, TelaEscala } from './telaEscala';

export type MotorTela = 'canvas' | 'vulkan';
export const NOME_MOTOR: Readonly<Record<MotorTela, string>> = Object.freeze({ canvas: 'Canvas 2D', vulkan: 'Vulkan' });

/** Fração da tela que a ficha cobre à direita. */
const COBERTO = 0.34;

const deCurso = (u: number) => RPS_MIN * (RPS_MAX / RPS_MIN) ** u;
const paraCurso = (r: number) => Math.log(r / RPS_MIN) / Math.log(RPS_MAX / RPS_MIN);

interface OpcaoMenu<T extends string> { readonly id: T; readonly nome: string }

/** Lista própria: a do Android abriria em pé por cima da tela deitada. */
function Menu<T extends string>({ rotulo, valor, opcoes, aberto, sempre, aoAbrir, aoEscolher }: {
  rotulo: string; valor: T; opcoes: readonly OpcaoMenu<T>[]; aberto: boolean; aoAbrir: (a: boolean) => void; aoEscolher: (v: T) => void;
  /** Mostra o nome do menu mesmo em tela curta, quando o valor sozinho não se explica. */
  sempre?: boolean;
}) {
  return (
    <div class="tc-menu">
      <button type="button" class="tc-botao" aria-expanded={aberto} aria-label={`${rotulo}: ${opcoes.find((o) => o.id === valor)?.nome ?? valor}`} onClick={() => aoAbrir(!aberto)}>
        <span class={`tc-menu-rotulo${sempre ? ' sempre' : ''}`}>{rotulo}</span>{opcoes.find((o) => o.id === valor)?.nome ?? valor}
      </button>
      {aberto && (
        <ul class="tc-lista">
          {opcoes.map((o) => (
            <li key={o.id}><button type="button" aria-pressed={o.id === valor} onClick={() => { aoEscolher(o.id); aoAbrir(false); }}>{o.nome}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function EscolhaMotor({ valor, aoEscolher, classe }: { valor: MotorTela; aoEscolher: (m: MotorTela) => void; classe: string }) {
  return (
    <div class={classe} role="group" aria-label="Motor gráfico">
      {(['canvas', 'vulkan'] as const).map((m) => (
        <button type="button" key={m} aria-pressed={valor === m} onClick={() => aoEscolher(m)}>{NOME_MOTOR[m]}</button>
      ))}
    </div>
  );
}

/** Por que o Vulkan não abre agora; null quando está pronto. */
export function motivoSemVulkan(v: AberturaVulkan): string | null {
  switch (v.situacao.tipo) {
    case 'disponivel': return null;
    case 'nada': return 'O Vulkan só abre no aplicativo instalado no Android. Aqui o circuito segue no Canvas 2D.';
    case 'precisa-apk': return 'O Vulkan precisa de um APK mais novo. Até lá, o circuito segue no Canvas 2D.';
    default: return `O Vulkan não está disponível neste aparelho: ${v.situacao.motivo}.`;
  }
}

interface Props {
  vm: EstadoSimulador;
  despachar: (a: AcaoSimulador) => void;
  cenarios: readonly { readonly id: DiagnosticScenarioId; readonly nome: string }[];
  vulkan: AberturaVulkan;
  aoFechar: () => void;
}

export function SimuladorTelaCheia({ vm, despachar, cenarios, vulkan, aoFechar }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const tela = useTelaDeitada();
  const calmo = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const [foco, definirFoco] = useState<string | null>(null);
  const [ficha, definirFicha] = useState(false);
  const [perto, definirPerto] = useState(false);
  const [menu, definirMenu] = useState<'cenario' | 'compressor' | 'velocidade' | null>(null);
  const [escolha, definirEscolha] = useState<EscolhaCompressor>('hermetico');
  const [rps, definirRps] = useState(RPS_PADRAO);
  const [pausado, definirPausado] = useState(calmo);
  const [aviso, definirAviso] = useState('');
  const [cena, definirCena] = useState<TelaEscala | null>(null);
  const [camadas, definirCamadas] = useState({ gas: true, oleo: true, nomes: false });
  const [angulo, definirAngulo] = useState(0);
  const escala = temEscala(vm);
  const estado = useMemo(() => circuitoDoExplorador(escala && escolha === 'hermetico'
    ? { ...vm, compressor: montarCompressor('alternativo', 'hermetico') } : vm), [vm.cenario, vm.fluido, vm.expansao, vm.compressor, escala, escolha]);
  const cfg = useMemo<ConfigEscala>(() => ({ estado, acessorios: vm.acessorios, compressor: escolha }), [estado, vm.acessorios, escolha]);

  const inteiro = () => {
    definirFoco(null);
    definirFicha(false);
    cena?.focar(null);
  };
  /** Voltar: fecha o que estiver aberto, do mais novo para o mais antigo, e só então a tela. */
  const voltar = () => {
    if (menu) definirMenu(null);
    else if (foco || perto) inteiro(); else aoFechar();
  };
  useCamada(true, voltar);
  const acoes = useRef(voltar);
  acoes.current = voltar;

  useEffect(() => {
    const el = raiz.current!;
    let soltar: (() => void) | null = null, vivo = true;
    void pedirTelaInteira(el).then((s) => { if (vivo) soltar = s; else s(); });
    el.focus();
    document.body.classList.add('com-tela-cheia');
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); acoes.current(); } };
    window.addEventListener('keydown', tecla);
    return () => {
      vivo = false;
      soltar?.();
      window.removeEventListener('keydown', tecla);
      document.body.classList.remove('com-tela-cheia');
    };
  }, []);

  useEffect(() => { if (cena) cena.relogio.alvo = pausado ? 0 : rps; }, [cena, pausado, rps]);
  useEffect(() => { if (cena) Object.assign(cena, camadas); }, [cena, camadas]);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => definirAviso(''), 6000);
    return () => clearTimeout(t);
  }, [aviso]);
  useEffect(() => { if (vulkan.falha) definirAviso(`O Vulkan foi encerrado (${vulkan.falha}). O circuito continua no Canvas 2D.`); }, [vulkan.falha]);

  const escolherMotor = (m: MotorTela) => {
    if (m === 'canvas') return;
    const motivo = motivoSemVulkan(vulkan);
    if (motivo) definirAviso(motivo); else void vulkan.abrir();
  };
  const tocar = (id: string | null) => {
    definirMenu(null);
    if (id === null) return;
    definirFoco(id);
    definirFicha(id !== 'compressor');
    if (id === foco) cena?.focar(id);
  };
  const pausar = () => {
    if (!pausado && cena) setTimeout(() => definirAngulo(cena.relogio.graus), 1300);
    definirPausado(!pausado);
  };
  const noCompressor = escala && foco === 'compressor';
  const animado = noCompressor && escolha === 'hermetico';
  const fichaAberta = escala && ficha && foco !== null;
  const estilo = tela.girada
    ? { width: `${tela.w}px`, height: `${tela.h}px`, transform: `translateX(${tela.janelaW}px) rotate(90deg)` }
    : { width: `${tela.w}px`, height: `${tela.h}px` };

  return createPortal(
    <div ref={raiz} class="tc-fundo" role="dialog" aria-modal="true" aria-label="Simulador em tela cheia" tabIndex={-1}>
      <div class={`tc${tela.girada ? ' tc-girada' : ''}${tela.w < 940 ? ' tc-compacta' : ''}`} style={estilo}>
        {escala
          ? (
            <PalcoEscala tela={tela} cfg={cfg} foco={foco} coberto={fichaAberta ? COBERTO : 0} suspenso={vulkan.aberta || vulkan.abrindo}
              semAnimacao={calmo} aoTocar={tocar} aoAproximar={definirPerto} aoPrepararTela={definirCena} aoAvisar={definirAviso} />
          )
          : (
            <div class="tc-sem-escala">
              <div class="tc-quadrado" style={{ width: `${tela.h - 50}px`, height: `${tela.h - 50}px` }}>
                <RefrigerationCanvas velocidade={pausado ? 0 : Math.min(1, rps / RPS_PADRAO)} suspenso={vulkan.aberta} estado={estado} acessorios={vm.acessorios} tema="escuro" />
              </div>
              <p class="tc-nota"><b>Sem escala</b>Ainda não há medidas reais para esta montagem. Só a câmara fria de resfriados aparece em escala.</p>
            </div>
          )}

        <div class="tc-topo">
          <div class="tc-grupo">
            <Menu rotulo="Cenário" sempre={vm.cenario === 'NORMAL'} valor={vm.cenario} opcoes={cenarios} aberto={menu === 'cenario'} aoAbrir={(a) => definirMenu(a ? 'cenario' : null)}
              aoEscolher={(valor) => despachar({ tipo: 'cenario', valor })} />
            {escala && (
              <Menu rotulo="Compressor" valor={escolha} aberto={menu === 'compressor'} aoAbrir={(a) => definirMenu(a ? 'compressor' : null)}
                opcoes={[{ id: 'hermetico', nome: 'Hermético' }, { id: 'semi_hermetico', nome: 'Semi-hermético' }]} aoEscolher={definirEscolha} />
            )}
            {!animado && (
              <Menu rotulo="Velocidade" sempre valor={VELOCIDADES.find((v) => Math.abs(v.rps - rps) < 0.01)?.nome ?? 'Ajustada'} aberto={menu === 'velocidade'}
                aoAbrir={(a) => definirMenu(a ? 'velocidade' : null)} opcoes={VELOCIDADES.map((v) => ({ id: v.nome, nome: v.nome }))}
                aoEscolher={(nome) => { definirRps(VELOCIDADES.find((v) => v.nome === nome)!.rps); definirPausado(false); }} />
            )}
            <button type="button" class="tc-botao tc-pausa" onClick={pausar}>{pausado ? 'Continuar' : 'Pausar'}</button>
          </div>
          <div class="tc-grupo">
            <EscolhaMotor valor="canvas" aoEscolher={escolherMotor} classe="tc-segmento" />
            <button type="button" class="tc-botao" onClick={aoFechar} aria-label="Sair da tela cheia">{tela.w < 940 ? 'Sair' : 'Sair da tela cheia'}</button>
          </div>
        </div>

        {fichaAberta && (
          <FichaPeca alvo={foco} estado={estado} acessorios={vm.acessorios} compressor={escolha} cliente={vm.explicarCliente} tela={cena}
            aoFechar={() => definirFicha(false)} />
        )}

        <div class={`tc-base${fichaAberta ? ' tc-base-estreita' : ''}`}>
          {(foco || perto) && <button type="button" class="tc-botao" onClick={inteiro}>Circuito inteiro</button>}
          {foco && !ficha && <button type="button" class="tc-botao" onClick={() => definirFicha(true)}>Sobre a peça</button>}
          {animado && !fichaAberta && ([['gas', 'Refrigerante'], ['oleo', 'Óleo'], ['nomes', 'Nomes']] as const).map(([k, nome]) => (
            <button type="button" key={k} class={`tc-botao tc-liga tc-${k}`} aria-pressed={camadas[k]} onClick={() => definirCamadas({ ...camadas, [k]: !camadas[k] })}>{nome}</button>
          ))}
          {animado && pausado
            ? (
              <label class="tc-regua"><span>Girar à mão: {angulo}°</span>
                <input type="range" min={0} max={359} value={angulo} onInput={(e) => { const g = Number(e.currentTarget.value); cena?.relogio.girarPara(g); definirAngulo(g); }} />
              </label>
            )
            : animado
              ? (
                <label class="tc-regua"><span>{rps.toLocaleString('pt-BR', { maximumFractionDigits: rps < 1 ? 2 : 1 })} {rps < 2 ? 'volta' : 'voltas'}/s</span>
                  <input type="range" min={0} max={1} step={0.002} aria-label="Velocidade do compressor" value={paraCurso(rps)} onInput={(e) => definirRps(deCurso(Number(e.currentTarget.value)))} />
                </label>
              )
              : null}
        </div>

        {aviso && (
          <div class="tc-aviso" role="status">
            <p>{aviso}</p>
            {vulkan.situacao.tipo === 'precisa-apk' && <BaixarApk instalado={vulkan.apk} preciso={vulkan.situacao.preciso} />}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
