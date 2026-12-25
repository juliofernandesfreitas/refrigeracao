/**
 * Painel ao vivo do manifold Elitech: mostradores das duas pressões com mínimo e máximo,
 * saturação de evaporação e de condensação, pinças, SA e SR, tudo atualizado a cada segundo.
 */
import type { Config } from './config';
import { UNIDADES } from '../core/unidades';
import { classificar, type Estado } from '../core/diagnostico';
import type { Faixa } from '../core/perfis';
import { fluido as dadosFluido } from '../core/saturacao';
import { contasDoPainel, fundoEscalaPsi, psiPara } from '../bluetooth/painel';
import { temBluetooth } from '../bluetooth/plugin';
import { conectarManifold, extremosDoManifold, useManifoldAoVivo, zerarExtremos } from './ManifoldBluetooth';
import { lerNumero, fmt } from './campos';
import { CENTRO, caminhoArco, pontoArco } from './mostrador';
import { AvisoFluido, type AcoesFluido } from './comp/AvisoFluido';
import { TEXTO_ESTADO } from './comp/EtiquetaEstado';
import { Icone } from './comp/Icone';

/** Casas decimais da pressão em cada unidade (psi inteiro como no manifold; bar com duas). */
const CASAS: Record<string, number> = { psig: 0, bar: 2, kPa: 0, kgfcm2: 2 };

interface PropsPressao {
  lado: 'baixa' | 'alta';
  /** Leitura em psi (como vem do manifold); null sem sensor. */
  psi: number | null;
  extremos: [number, number] | null;
  unidade: Config['unidade'];
}

function MostradorPressao({ lado, psi, extremos, unidade }: PropsPressao) {
  const fundo = fundoEscalaPsi(lado, Math.max(psi ?? 0, extremos?.[1] ?? 0));
  const f = (v: number) => Math.min(1, Math.max(0, v / fundo));
  const ponta = pontoArco(f(psi ?? 0), 36);
  const casas = CASAS[unidade] ?? 1;
  const rotuloUni = UNIDADES.find((u) => u.id === unidade)!.rotulo;
  const em = (v: number | null) => (v === null ? '—' : fmt(psiPara(v, unidade), casas));
  const nome = lado === 'baixa' ? 'Baixa' : 'Alta';
  return (
    <div class={`pm-mostrador lado-${lado}`} role="group"
      aria-label={`Pressão de ${lado}: ${em(psi)} ${rotuloUni}${extremos ? `, mínima ${em(extremos[0])}, máxima ${em(extremos[1])}` : ''}`}>
      <svg class="pm-arco" viewBox="10 4 100 62" aria-hidden="true">
        <path d={caminhoArco(0, 1)} class="pm-trilho" />
        {extremos && extremos[1] > extremos[0] && <path d={caminhoArco(f(extremos[0]), f(extremos[1]))} class="pm-faixa" />}
        {psi !== null && <line x1={CENTRO.x} y1={CENTRO.y} x2={ponta.x.toFixed(2)} y2={ponta.y.toFixed(2)} class="pm-ponteiro" />}
        <circle cx={CENTRO.x} cy={CENTRO.y} r="5" class="pm-eixo" />
        <text x="16" y="65" class="pm-escala">0</text>
        <text x="104" y="65" class="pm-escala" text-anchor="end">{em(fundo)}</text>
      </svg>
      <span class="pm-nome"><span class="lado-marca" aria-hidden="true" />{nome}</span>
      <span class="pm-valor">{em(psi)}<small> {psi === null ? 'sem sensor' : rotuloUni}</small></span>
      <span class="pm-extremos">
        <span>mín <b>{extremos ? em(extremos[0]) : '—'}</b></span>
        <span>máx <b>{extremos ? em(extremos[1]) : '—'}</b></span>
      </span>
    </div>
  );
}

interface PropsNumero {
  rotulo: string;
  valor: number | null;
  unidade: string;
  nota?: string;
  faixa?: Faixa | null;
}

function Numero({ rotulo, valor, unidade, nota, faixa }: PropsNumero) {
  const estado: Estado | null = faixa !== undefined ? classificar(valor, faixa ?? null) : null;
  return (
    <div class="pm-numero">
      <span class="pm-rotulo">{rotulo}</span>
      <span class="pm-num">{fmt(valor)}<small> {valor === null ? '' : unidade}</small></span>
      {estado && <span class={`pm-estado estado-${estado}`}>{TEXTO_ESTADO[estado].simbolo} {TEXTO_ESTADO[estado].palavra}{faixa ? ` (${fmt(faixa[0], 0)} a ${fmt(faixa[1], 0)})` : ''}</span>}
      {!estado && nota && <span class="pm-nota">{nota}</span>}
    </div>
  );
}

interface Props {
  cfg: Config;
  /** No Diagnóstico o painel só aparece conectado; na tela própria mostra o botão de conectar. */
  comConectar?: boolean;
  fluido: AcoesFluido;
}

export function PainelManifold({ cfg, comConectar = false, fluido }: Props) {
  const bt = useManifoldAoVivo();
  if (!temBluetooth()) {
    if (!comConectar) return null;
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">O painel ao vivo precisa do app com Bluetooth</h2>
        <p class="nota">Instale o APK 0.1.40 ou mais novo para ler o manifold pelo Bluetooth.</p>
      </section>
    );
  }
  const l = bt.leitura;
  const ocupado = bt.reconectando || bt.estado === 'procurando' || bt.estado === 'conectando' || bt.estado === 'iniciando';

  if (bt.estado !== 'lendo' || !l) {
    if (!comConectar) return null;
    return (
      <section class="cartao pm-conectar">
        {ocupado
          ? <p class="foto-estado" role="status"><span class="girando" aria-hidden="true" />{bt.reconectando ? 'A conexão caiu. Reconectando ao manifold…' : 'Conectando ao manifold…'}</p>
          : (
            <>
              {bt.erro && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{bt.erro}</p>}
              <p class="nota">Conecte o manifold Elitech para ver as pressões, a saturação, as pinças, o SA e o SR a cada segundo. Feche o app AI Tools antes.</p>
              <button type="button" class="botao botao-principal" onClick={conectarManifold}><Icone nome="bluetooth" />Conectar ao manifold</button>
            </>
          )}
      </section>
    );
  }

  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const c = contasDoPainel(l, cfg, cfg.unidade, lerNumero(cfg.altitude) ?? 0);
  const ext = extremosDoManifold();
  const semPinca = 'sem pinça';
  return (
    <section class="painel-resultado pm" aria-label="Painel ao vivo do manifold">
      <div class="pm-topo">
        <p class="bt-ao-vivo pm-status" role="status"><span class="bt-ponto" aria-hidden="true" />Ao vivo · {bt.aparelho ?? 'manifold'}</p>
        <button type="button" class="pm-fluido pm-fluido-botao" onClick={fluido.aoEscolher}
          aria-label={`Fluido das contas: ${dadosFluido(c.fluido).rotulo}${cfg.fluidoManual ? ', escolhido à mão' : ', do manifold'}. Trocar`}>
          {dadosFluido(c.fluido).rotulo}{cfg.fluidoManual && <small> à mão</small>}<Icone nome="abaixo" tamanho={16} espessura={2.4} />
        </button>
      </div>
      <AvisoFluido cfg={cfg} gas={l.fluido} acoes={fluido} />
      <div class="pm-mostradores">
        <MostradorPressao lado="baixa" psi={l.pBaixa} extremos={ext.pBaixa} unidade={cfg.unidade} />
        <MostradorPressao lado="alta" psi={l.pAlta} extremos={ext.pAlta} unidade={cfg.unidade} />
      </div>
      <div class="pm-grade">
        <Numero rotulo="Evaporação (saturação)" valor={c.tEvap} unidade="°C" nota={c.tEvap === null && l.pBaixa !== null ? 'fora da tabela do fluido' : 'orvalho'} />
        <Numero rotulo="Condensação (saturação)" valor={c.tCond} unidade="°C" nota={c.tCond === null && l.pAlta !== null ? 'fora da tabela do fluido' : 'bolha'} />
        <Numero rotulo="Pinça da baixa" valor={c.tBaixa} unidade="°C" nota={c.tBaixa === null ? semPinca : 'sucção'} />
        <Numero rotulo="Pinça da alta" valor={c.tAlta} unidade="°C" nota={c.tAlta === null ? semPinca : 'líquido'} />
        <Numero rotulo="Superaquecimento (SA)" valor={c.sa} unidade="K" faixa={c.sa === null ? undefined : perfil.saTotal} />
        <Numero rotulo="Sub-resfriamento (SR)" valor={c.sr} unidade="K" faixa={c.sr === null ? undefined : perfil.sr} />
      </div>
      <div class="pm-rodape">
        <span>Mínimo e máximo desde que conectou</span>
        <button type="button" class="botao botao-pilula pm-zerar" onClick={zerarExtremos}><Icone nome="atualizar" />Zerar</button>
      </div>
    </section>
  );
}
