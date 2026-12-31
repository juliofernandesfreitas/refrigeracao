/**
 * Tela do simulador frigorífico (equivalente ao SimulatorScreen), com dois modos de entrada:
 *
 *   - SimuladorDiagnostico: cartão dentro do Resultado do Diagnóstico, no layout enxuto (Clean). O motor de
 *     cálculo escolhe sozinho o cenário a partir das leituras; o técnico só toca nas peças, escolhe trechos
 *     no sumário e liga o "Explicar ao Cliente".
 *   - SimuladorExplorador: ficha Simulador da aba Consulta (Laboratório). Presets de equipamento, cenários e todos os
 *     seletores: princípio e construção do compressor (com aviso discreto das combinações atípicas),
 *     dispositivo de expansão, orifício e equalização (interna/externa) da VET e fluido.
 *
 * Os dois usam o mesmo painel: barra do manifold, desenho com zoom, cartão de inspeção, banner do cenário e
 * sumário dos estados físicos.
 */
import { useMemo, useRef, useState } from 'preact/hooks';
import {
  BANNERS_DIAGNOSTICO, CENARIOS, CONSTRUCOES_COMPRESSOR, EQUIPMENT_PRESETS, EqualizationType,
  NOME_CONSTRUCAO, NOME_PRINCIPIO, ORIFICIOS_VET, PRESET_IDS, PRINCIPIOS_COMPRESSOR,
  type AcessoriosComerciais, type CircuitDiagramState, type DiagnosticScenarioId, type EstadoFisicoId,
  type PrincipioCompressor, type TipoExpansao,
} from '../../core/simulador';
import { TrocaFluido } from '../comp/BuscaFluido';
import type { Leituras } from '../../core/diagnostico';
import type { Campos } from '../leituras';
import type { AcoesFluido } from '../comp/AvisoFluido';
import { SimuladorAoVivo } from './SimuladorAoVivo';
import type { Perfil } from '../../core/perfis';
import type { Config } from '../config';
import { Chave } from '../comp/Chave';
import { Icone } from '../comp/Icone';
import { RefrigerationCanvas, montarAlvos } from './canvas/RefrigerationCanvas';
import { planoLinha } from './canvas/LineComponentsRenderer';
import { planoCompressor } from './canvas/CompressorRenderer';
import { temaCanvasDoDocumento } from './canvas/SimulatorColorTokens';
import { BancadaVisual } from './components/BancadaVisual';
import { MiniManifoldBar } from './components/MiniManifoldBar';
import { PhaseLegendSummary } from './components/PhaseLegendSummary';
import { ComponentInspectionSheet, NOME_ALVO } from './components/ComponentInspectionSheet';
import {
  circuitoDoDiagnostico, circuitoDoExplorador, montagemDaTelaCheia, useSimulatorViewModel,
  type AcaoSimulador, type EscolhaTelaCheia, type EstadoSimulador,
} from './SimulatorViewModel';
import { useMotorSimulador } from './native/ponteVulkan';
import { Capacitor } from '@capacitor/core';
import { useApkInstalado } from '../../atualizacao/apkInstalado';
import { BaixarApk } from '../BaixarApk';
import { useDesenhoEscolhido } from './motorGrafico';
import { QuadroVulkan, type ComandosQuadro } from './native/QuadroVulkan';
import { situacaoQuadro, type SituacaoQuadro } from './native/quadroPagina';
import { TestePocVulkan } from './native/TestePocVulkan';
import { firmarCenario, type CenarioFirme } from './native/aoVivoVulkan';
import { useAberturaVulkan } from './native/useAberturaVulkan';
import { EntradaTelaCheia } from './escala/EntradaTelaCheia';
import { temEscala } from './escala/medidas';
import type { EscolhaCompressor } from './escala/telaEscala';
import { estadoEmEscala, guardarTamanho, lerTamanho } from './native/pedidoEscala';
import { gravarPecas, lerPecas, type PecasOpcionais } from './native/pecasOpcionais';

/** Fração da altura do desenho que o cartão compacto de inspeção ocupa embaixo. */
export const INSET_CARTAO = 0.3;

/** Peças que dá para escolher no menu "Aproximar em…", na ordem do ciclo, só as que existem no desenho. */
export function opcoesDeFoco(estado: CircuitDiagramState, acessorios: AcessoriosComerciais | null): readonly { id: string; nome: string }[] {
  const vistos = new Set<string>();
  const ordem = ['compressor', 'linha_descarga', 'separador_oleo', 'pressostato_alta', 'condensador', 'tanque_liquido',
    'linha_liquido', 'filtro_secador', 'visor_liquido', 'solenoide', 'expansao', 'bulbo', 'sensor_s2', 'evaporador',
    'linha_succao', 'acumulador', 'pressostato_baixa', 'sonda_SC', 'sonda_DT', 'sonda_PA', 'sonda_PB', 'sonda_SH'];
  for (const a of montarAlvos(planoLinha(estado, acessorios), planoCompressor(estado.compressor, estado.efeitos))) vistos.add(a.id);
  return Object.freeze(ordem.filter((id) => vistos.has(id)).map((id) => Object.freeze({ id, nome: NOME_ALVO[id] ?? id })));
}

export interface PainelProps {
  estado: CircuitDiagramState;
  acessorios: AcessoriosComerciais | null;
  vm: EstadoSimulador;
  despachar: (a: AcaoSimulador) => void;
  cfg: Config;
  modo: 'diagnostico' | 'explorador';
  /** Para o desenho enquanto outra tela o cobre (PoC Vulkan). */
  suspenso?: boolean;
  /** A página que pode desenhar em Vulkan (Laboratório e Ao vivo): o que o desenho em escala precisa além do estado. */
  vulkan?: { temDesenho: boolean; compressor: EscolhaCompressor; pecas: PecasOpcionais;
    /** Por que esta montagem não tem desenho em Vulkan. */
    semDesenho?: string;
    /** Ao vivo: hora (ms) da última leitura e se o manifold parou de responder. */
    aoVivo?: { quando: number; semSinal: boolean };
  };
}

/** Painel comum: manifold, desenho com zoom e inspeção, banner do cenário, sumário e "Explicar ao Cliente". */
export function PainelSimulador({ estado: recebido, acessorios, vm, despachar, cfg, modo, suspenso = false, vulkan }: PainelProps) {
  const [ritmo, definirRitmo] = useState(1);
  const quadro = useRef<HTMLDivElement>(null);
  const motorGrafico = useMotorSimulador();
  const [desenho] = useDesenhoEscolhido();
  const apk = useApkInstalado();
  const [falhaVulkan, definirFalhaVulkan] = useState('');
  const [perto, definirPerto] = useState(false);
  const comandos = useRef<ComandosQuadro | null>(null);
  const situacao: SituacaoQuadro = vulkan
    ? situacaoQuadro({ desenho, temDesenho: vulkan.temDesenho && acessorios !== null, semDesenho: vulkan.semDesenho, nativo: Capacitor.isNativePlatform(), decisao: motorGrafico, apk })
    : { tipo: 'canvas' };
  const emVulkan = !falhaVulkan && (situacao.tipo === 'vulkan' || situacao.tipo === 'esperando');
  // Ao vivo em Vulkan: os números são os da última leitura; o cenário só passa para o desenho depois de firmar.
  const firme = useRef<CenarioFirme | null>(null);
  const aoVivo = emVulkan && acessorios ? vulkan?.aoVivo : undefined;
  firme.current = aoVivo ? firmarCenario(firme.current, recebido, acessorios!, aoVivo.quando) : null;
  const estado = firme.current?.estado ?? recebido;
  const cliente = vm.explicarCliente;
  const banner = BANNERS_DIAGNOSTICO[estado.cenario.id];
  const pecaEmFoco = vm.foco?.tipo === 'peca' ? vm.foco.id : null;
  const estadoEmFoco = vm.foco?.tipo === 'estado' ? vm.foco.id as EstadoFisicoId : null;
  const opcoes = useMemo(() => opcoesDeFoco(estado, acessorios), [estado, acessorios]);
  const cartao = (
    <ComponentInspectionSheet alvo={pecaEmFoco} estado={estado} acessorios={acessorios} cliente={cliente}
      aoFechar={() => despachar({ tipo: 'focar', foco: null })} />
  );
  return (
    <div class={`simulador simulador-${modo}`} data-motor-grafico={motorGrafico.motorAtivo}>
      <MiniManifoldBar estado={estado} unidade={cfg.unidade} cliente={cliente} />
      <div class="simulador-bancada">
        {modo === 'explorador' && <BancadaVisual estado={estado} preset={vm.presetId} aoLocalizar={id => {
          despachar({ tipo: 'focar', foco: { tipo: 'peca', id } });
          quadro.current?.scrollIntoView({ block: 'nearest' });
        }} />}
        <div class="bancada-circuito" ref={quadro}>
          <div class="ritmo-circuito" role="group" aria-label="Velocidade da animação">
            {([0, 0.25, 1] as const).map(v => <button type="button" key={v} aria-pressed={ritmo === v} onClick={() => definirRitmo(v)}>{v === 0 ? 'Pausar' : v === 1 ? 'Normal' : 'Câmera lenta'}</button>)}
            {emVulkan && <button type="button" class="ritmo-inteiro" disabled={!perto} onClick={() => comandos.current?.inteiro()} aria-label="Voltar para 100%">100%</button>}
          </div>
          {emVulkan
            ? situacao.tipo === 'vulkan'
              ? (
                <QuadroVulkan estado={firme.current?.desenho ?? estado} acessorios={firme.current?.acessorios ?? acessorios!} compressor={vulkan!.compressor} pecas={vulkan!.pecas} ritmo={aoVivo?.semSinal ? 0 : ritmo} suspenso={suspenso}
                  foco={vm.foco} aoTocarPeca={(id) => despachar({ tipo: 'tocar', id })} aoAproximar={definirPerto} comandos={comandos} aoFalhar={definirFalhaVulkan}>
                  {cartao}
                </QuadroVulkan>
              )
              : <div class="simulador-carregando" role="status" aria-label="Carregando o simulador" />
            : (
              <RefrigerationCanvas velocidade={vulkan?.aoVivo?.semSinal ? 0 : ritmo} suspenso={suspenso} estado={estado} acessorios={acessorios} class="simulador-canvas"
                foco={vm.foco} aoTocarPeca={(id) => despachar({ tipo: 'tocar', id })} aoRestaurarZoom={() => despachar({ tipo: 'focar', foco: null })}
                insetInferior={pecaEmFoco ? INSET_CARTAO : 0}>
                {cartao}
              </RefrigerationCanvas>
            )}
          {falhaVulkan && <p class="ajuda" role="alert">O Vulkan não abriu aqui ({falhaVulkan}). O desenho continua em Canvas 2D.</p>}
          {situacao.tipo === 'aviso' && <p class="ajuda" role="status">{situacao.texto}</p>}
          {situacao.tipo === 'aviso' && situacao.baixar !== undefined && <BaixarApk instalado={apk} preciso={situacao.baixar} />}
        </div>
      </div>
      <p class="simulador-dica ajuda">Toque numa peça para aproximar. Com zoom, arraste com um dedo ou use dois dedos; o botão 100% volta ao circuito inteiro.</p>

      {estado.semCenario
        ? (
          <div class="simulador-banner" role="status">
            <h3>Leituras fora dos cenários típicos</h3>
            <p>{cliente ? 'O desenho mostra como o gás circula no aparelho. O técnico confere as medições para achar a causa.' : estado.regra}</p>
          </div>
        )
        : (
          <div class={`simulador-banner${estado.destaques.some((d) => d.nivel === 'critico') ? ' critico' : estado.cenario.id === 'NORMAL' ? ' normal' : ' atencao'}`} role="status">
            <h3>{banner.titulo}</h3>
            <p>{cliente ? banner.cliente : banner.tecnico}</p>
            {modo === 'diagnostico' && !cliente && <p class="simulador-regra">{estado.regra}</p>}
          </div>
        )}

      <PhaseLegendSummary estado={estado} tema={temaCanvasDoDocumento()} selecionado={estadoEmFoco} cliente={cliente}
        aoEscolher={(id) => despachar({ tipo: 'estado', id })} />

      <div class="simulador-controles">
        <label class="simulador-linha">
          <span>
            <strong>Explicar ao cliente</strong>
            <span class="simulador-sub ajuda">Textos simples, sem siglas, para mostrar ao cliente</span>
          </span>
          <Chave ligada={cliente} rotulo="Explicar ao cliente" aoMudar={(valor) => despachar({ tipo: 'explicarCliente', valor })} />
        </label>
        <label class="selecao">
          <span class="selecao-rotulo">Aproximar em</span>
          <select value={pecaEmFoco ?? ''} onChange={(e) => {
            const id = (e.currentTarget as HTMLSelectElement).value;
            despachar({ tipo: 'focar', foco: id ? { tipo: 'peca', id } : null });
          }}>
            <option value="">Circuito inteiro</option>
            {opcoes.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
        </label>
      </div>
    </div>
  );
}

// ── Modo Diagnóstico ────────────────────────────────────────────────────────

interface DiagnosticoProps {
  perfil: Perfil;
  leituras: Leituras;
  cfg: Config;
}

/** Simulador dentro do Resultado do Diagnóstico: o cenário vem das leituras (motor de cálculo). */
export function SimuladorDiagnostico({ perfil, leituras, cfg }: DiagnosticoProps) {
  const [vm, despachar] = useSimulatorViewModel();
  const chave = JSON.stringify(leituras);
  const { estado, acessorios } = useMemo(() => circuitoDoDiagnostico(perfil, leituras, cfg.compressor, vm.vetDiagnostico),
    [perfil.id, perfil.expansao, perfil.comReservatorio, chave, cfg.compressor, vm.vetDiagnostico]);
  return (
    <section class="cartao simulador-cartao" aria-label="Simulador do circuito">
      <h2 class="cartao-titulo">Simulador do circuito</h2>
      {perfil.expansao === 'vet' && <EscolhaVetDiagnostico vm={vm} despachar={despachar} />}
      <PainelSimulador estado={estado} acessorios={acessorios} vm={vm} despachar={despachar} cfg={cfg} modo="diagnostico" />
    </section>
  );
}

// ── Modo Explorador / Laboratório ───────────────────────────────────────────

const NOME_EXPANSAO: Readonly<Record<TipoExpansao, string>> = Object.freeze({
  capilar: 'Capilar', orificio_fixo: 'Orifício fixo', vet: 'VET', vee: 'VEE',
});

/** Nomes curtos dos cenários para a linha de chips (o banner mostra o nome completo). */
export const NOME_CURTO_CENARIO: Readonly<Record<DiagnosticScenarioId, string>> = Object.freeze({
  NORMAL: 'Normal', FALTA_DE_GAS: 'Falta de gás', FILTRO_SECADOR_OBSTRUIDO: 'Filtro obstruído',
  ORIFICIO_RESTRITO: 'Expansão restrita', RETORNO_DE_LIQUIDO: 'Retorno de líquido', EFEITO_HUNTING: 'Hunting',
  CONDENSADOR_SUJO: 'Condensador sujo',
});

function Chips<T extends string>({ rotulo, opcoes, valor, aoEscolher, nomes, rolagem = false }: {
  rotulo: string; opcoes: readonly T[]; valor: T | null; aoEscolher: (v: T) => void; nomes?: Readonly<Record<T, string>>;
  /** Uma linha só, rolando para o lado (economiza altura acima do desenho). */
  rolagem?: boolean;
}) {
  return (
    <div class={`simulador-grupo${rolagem ? ' rolagem' : ''}`} role="group" aria-label={rotulo}>
      <span class="selecao-rotulo">{rotulo}</span>
      <div class="chips">
        {opcoes.map((o) => (
          <button type="button" key={o} class={`chip${valor === o ? ' ativo' : ''}`} aria-pressed={valor === o} onClick={() => aoEscolher(o)}>
            {nomes ? nomes[o] : o}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Diagnóstico com VET: escolher o orifício e a equalização da válvula do equipamento (fica guardado). */
export function EscolhaVetDiagnostico({ vm, despachar }: { vm: EstadoSimulador; despachar: (a: AcaoSimulador) => void }) {
  return (
    <div class="simulador-vet-diagnostico">
      <Chips rotulo="Orifício da VET" opcoes={ORIFICIOS_VET} valor={vm.vetDiagnostico.orificio} rolagem
        aoEscolher={(orificio) => despachar({ tipo: 'vetDiagnostico', orificio })} />
      <Chips rotulo="Equalização da VET" opcoes={[EqualizationType.INTERNAL, EqualizationType.EXTERNAL] as const} valor={vm.vetDiagnostico.equalizacao}
        nomes={{ INTERNAL: 'Interna', EXTERNAL: 'Externa' }} aoEscolher={(equalizacao) => despachar({ tipo: 'vetDiagnostico', equalizacao })} />
    </div>
  );
}

type FonteSimulador = 'laboratorio' | 'aovivo';

/** Consulta › Simulador: Laboratório (tudo livre) ou Ao vivo (leituras do manifold pelo Bluetooth). */
export function SimuladorExplorador({ cfg, leituras = {}, fluido }: { cfg: Config; leituras?: Campos; fluido: AcoesFluido }) {
  const [fonte, setFonte] = useState<FonteSimulador>('laboratorio');
  return (
    <>
      <div class="simulador-fonte">
        <Chips rotulo="Modo" opcoes={['laboratorio', 'aovivo'] as const} valor={fonte}
          nomes={{ laboratorio: 'Laboratório', aovivo: 'Ao vivo (manifold)' }} aoEscolher={setFonte} />
      </div>
      {fonte === 'aovivo' ? <SimuladorAoVivo cfg={cfg} leituras={leituras} fluido={fluido} /> : <SimuladorLaboratorio cfg={cfg} />}
    </>
  );
}

/** Laboratório: equipamento, compressor, expansão, fluido e cenário livres. */
export function SimuladorLaboratorio({ cfg }: { cfg: Config }) {
  const [vm, despachar] = useSimulatorViewModel();
  const [telaNativaAberta, definirTelaNativaAberta] = useState(false);
  const [telaCheia, definirTelaCheia] = useState(false);
  const [compressorEmEscala, escolherCompressorEmEscala] = useState<EscolhaCompressor>('hermetico');
  const [pecas, definirPecas] = useState<PecasOpcionais>(lerPecas);
  const escolherPecas = (p: PecasOpcionais) => {
    definirPecas(p);
    gravarPecas(p);
  };
  const [tamanho, definirTamanho] = useState(lerTamanho);
  const estado = useMemo(() => circuitoDoExplorador(vm), [vm.cenario, vm.fluido, vm.expansao, vm.compressor]);
  const [escolhaTela, escolherTela] = useState<EscolhaTelaCheia>('escala');
  const vmTela = useMemo(() => montagemDaTelaCheia(vm, escolhaTela), [vm, escolhaTela]);
  const emEscala = temEscala(vmTela);
  const estadoVulkan = useMemo(() => (emEscala ? estadoEmEscala(vmTela, compressorEmEscala) : estado),
    [estado, emEscala, compressorEmEscala, vmTela.presetId]);
  const cenarios = useMemo(() => CENARIOS.map((id) => ({ id, nome: NOME_CURTO_CENARIO[id] })), []);
  const preset = vm.presetId ? EQUIPMENT_PRESETS[vm.presetId] : null;
  const presetTela = vmTela.presetId ? EQUIPMENT_PRESETS[vmTela.presetId] : null;
  const vulkan = useAberturaVulkan({
    estado: estadoVulkan, acessorios: vmTela.acessorios, cliente: vm.explicarCliente, aoMudar: definirTelaNativaAberta,
    escala: emEscala ? {
      compressor: compressorEmEscala, tamanho, cenarios, aoEscolherCompressor: escolherCompressorEmEscala,
      pecas, aoEscolherPecas: escolherPecas,
      aoEscolherTamanho: (k) => { definirTamanho(k); guardarTamanho(k); },
      aoEscolherCenario: (valor) => despachar({ tipo: 'cenario', valor }),
    } : null,
    titulo: `Vulkan (Lab) · ${presetTela ? presetTela.nome : 'Montagem própria'} · ${NOME_CURTO_CENARIO[vm.cenario]}`,
  });
  const nomesPreset = Object.fromEntries(PRESET_IDS.map((id) => [id, EQUIPMENT_PRESETS[id].nome])) as Record<(typeof PRESET_IDS)[number], string>;
  const e = vm.expansao;
  return (
    <div class="simulador-explorador">
      <section class="cartao simulador-cartao" aria-label="Simulador">
        <div class="simulador-escolhas">
          <label><span>Equipamento</span>
            <select aria-label="Equipamento" value={vm.presetId ?? ''} onChange={ev => despachar({ tipo: 'preset', id: ev.currentTarget.value as typeof PRESET_IDS[number] })}>
              {!vm.presetId && <option value="">Personalizado</option>}
              {PRESET_IDS.map(id => <option key={id} value={id}>{nomesPreset[id]}</option>)}
            </select>
          </label>
          <label><span>Cenário</span>
            <select aria-label="Cenário" value={vm.cenario} onChange={ev => despachar({ tipo: 'cenario', valor: ev.currentTarget.value as DiagnosticScenarioId })}>
              {CENARIOS.map(id => <option key={id} value={id}>{NOME_CURTO_CENARIO[id]}</option>)}
            </select>
          </label>
        </div>
        <EntradaTelaCheia vm={vmTela} semMedidas={!temEscala(vm)} escolha={escolhaTela} aoEscolher={escolherTela} despachar={despachar} vulkan={vulkan} aberta={telaCheia} aoMudar={definirTelaCheia}
          compressor={compressorEmEscala} aoEscolherCompressor={escolherCompressorEmEscala} cenarios={cenarios} />
        <PainelSimulador estado={estado} acessorios={vm.acessorios} vm={vm} despachar={despachar} cfg={cfg} modo="explorador"
          suspenso={telaNativaAberta || telaCheia}
          vulkan={{ temDesenho: temEscala(vm), compressor: vm.compressor.construcao === 'hermetico' ? 'hermetico' : 'semi_hermetico', pecas }} />
        <TestePocVulkan aoMudar={definirTelaNativaAberta} />
      </section>

      <section class="cartao simulador-montagem" aria-label="Montagem">
        <h2 class="cartao-titulo">Montagem</h2>
        <p class="simulador-preset">{preset
          ? `${preset.nome}: ${vm.explicarCliente ? preset.cliente : preset.tecnico}`
          : 'Montagem personalizada. Escolha um equipamento acima para voltar a uma montagem pronta.'}</p>
        <label class="selecao">
          <span class="selecao-rotulo">Compressor: princípio</span>
          <select value={vm.compressor.principio} onChange={(ev) => despachar({ tipo: 'principio', valor: (ev.currentTarget as HTMLSelectElement).value as PrincipioCompressor })}>
            {PRINCIPIOS_COMPRESSOR.map((p) => <option key={p} value={p}>{NOME_PRINCIPIO[p]}</option>)}
          </select>
        </label>
        <Chips rotulo="Compressor: construção" opcoes={CONSTRUCOES_COMPRESSOR} valor={vm.compressor.construcao}
          nomes={NOME_CONSTRUCAO} aoEscolher={(valor) => despachar({ tipo: 'construcao', valor })} />
        {estado.compressorAtipico.atipica && (
          <p class="simulador-atipico" role="note"><Icone nome="info" tamanho={16} />Combinação atípica: {estado.compressorAtipico.motivo}</p>
        )}
        <Chips rotulo="Expansão" opcoes={['capilar', 'orificio_fixo', 'vet', 'vee'] as const} valor={e.tipo}
          nomes={NOME_EXPANSAO} aoEscolher={(valor) => despachar({ tipo: 'expansao', valor })} />
        {e.tipo === 'vet' && (
          <>
            <Chips rotulo="Orifício da VET" opcoes={ORIFICIOS_VET} valor={e.orificio} aoEscolher={(valor) => despachar({ tipo: 'orificio', valor })} />
            <Chips rotulo="Equalização da VET" opcoes={[EqualizationType.INTERNAL, EqualizationType.EXTERNAL] as const} valor={e.equalizacao}
              nomes={{ INTERNAL: 'Interna', EXTERNAL: 'Externa' }} aoEscolher={(valor) => despachar({ tipo: 'equalizacao', valor })} />
          </>
        )}
        <TrocaFluido valor={vm.fluido} aoEscolher={(valor) => despachar({ tipo: 'fluido', valor })} />
      </section>
    </div>
  );
}
