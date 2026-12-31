/**
 * Tema Manifold › Medir › Pressões: as leituras digitadas e as do manifold ao vivo na mesma tela.
 * Duas colunas, como as mangueiras: baixa azul à esquerda, alta vermelha à direita.
 * O que é medido tem caixa; o que o app calcula, não.
 */
import { cls } from '../comp/familia';
import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { UNIDADES, type UnidadePressao } from '../../core/unidades';
import { sintoma as acharSintoma } from '../../core/sintomas';
import { ultimaLeitura } from '../../core/gravacao';
import { psiPara } from '../../bluetooth/painel';
import { temBluetooth } from '../../bluetooth/plugin';
import type { DiagnosticoContestado } from '../../core/contestacao';
import type { Config } from '../config';
import { irParaProximo, lerNumero } from '../campos';
import type { Campos, calcularResultado } from '../leituras';
import { EXTRAS, OBRIGATORIOS } from '../leituras';
import { useModoDiagnostico } from '../modoDiagnostico';
import { PASSOS } from '../Diagnostico';
import { ComoMedirFolha } from '../ComoMedirFolha';
import { FotoManifold } from '../FotoManifold';
import { FolhaEscolhaRelato, FolhaSintoma } from '../Sintomas';
import { conectarManifold, extremosDoManifold, useManifoldAoVivo, zerarExtremos } from '../ManifoldBluetooth';
import { useGravacaoAtual } from '../gravacoes';
import { AvisoFluido, type AcoesFluido } from '../comp/AvisoFluido';
import { Folha } from '../comp/Folha';
import { Icone } from '../comp/Icone';
import { AvisoPausa, AvisoSemSinal, CASAS_MOSTRADOR, fmtN } from '../new/AoVivo';
import { alternarPausa } from '../new/base';
import { ladosDaMedicao, type LadoMedido } from './contas';
import { Linha, Lista, Situacao } from './pecas';
import type { Hud } from '../tema';
import { Arco, comCasas, textoEstado } from '../hud/pecas';
import { Tendencia } from '../hud/Tendencia';

export type Lado = 'baixa' | 'alta';

export const SOBRE_O_LADO: Record<Lado, { titulo: string; textos: string[]; pressao: string; tubo: string }> = {
  baixa: {
    titulo: 'Lado de baixa', pressao: 'pBaixa', tubo: 'tSuccao',
    textos: ['É a linha de sucção: o tubo mais grosso, que volta para o compressor. No split, é a linha grossa, na válvula de serviço da condensadora.',
      'A pressão vem da mangueira azul. A temperatura é a do tubo, a cerca de 15 cm antes do compressor.'],
  },
  alta: {
    titulo: 'Lado de alta', pressao: 'pAlta', tubo: 'tLiquido',
    textos: ['É a linha de líquido: o tubo mais fino, que sai do condensador (ou do tanque de líquido). No split, é a linha fina, na válvula de serviço da condensadora.',
      'A pressão vem da mangueira vermelha. A temperatura é a do tubo na saída do condensador, antes do filtro secador.'],
  },
};

/** Uma leitura medida: ao vivo é um botão (abre os detalhes do lado); digitada é um campo. */
export function Caixa({ rotulo, nome, unidade, valor, grande, vivo, sinal, aoMudar, aoAbrir, aoExplicar }: {
  /** Escrito em cima da caixa (as pressões não precisam: estão embaixo de "Baixa" e "Alta"). */
  rotulo?: string;
  /** Nome inteiro, para o leitor de tela. */
  nome: string;
  unidade: string;
  valor: string;
  grande?: boolean;
  vivo: boolean;
  sinal?: boolean;
  aoMudar: (v: string) => void;
  aoAbrir: () => void;
  aoExplicar: () => void;
}) {
  const campo = useRef<HTMLInputElement>(null);
  const classe = cls(`mf-med${grande ? ' grande' : ''}${valor === '' ? ' vazia' : ''}${valor.length > 5 ? ' muito-longa' : valor.length > 4 ? ' longa' : ''}`);
  if (vivo) {
    return (
      <button type="button" class={classe} onClick={aoAbrir} aria-label={`${nome}: ${valor} ${unidade}, ao vivo. Ver mínimo e máximo`}>
        {rotulo && <small>{rotulo}</small>}
        <span class={cls('mf-med-valor')}><b>{valor.replace('-', '−')}</b><i>{unidade}</i></span>
      </button>
    );
  }
  // Os botões não podem tirar o foco do campo (o teclado fecharia).
  const segurar = (e: Event) => e.preventDefault();
  return (
    <div class={`${classe} editavel`}>
      <label>
        {rotulo && <small>{rotulo}</small>}
        <span class={cls('mf-med-valor')}>
          <input ref={campo} type="text" inputMode="decimal" autocomplete="off" enterKeyHint="next" data-sequencia="" value={valor} placeholder="Digitar"
            style={valor ? { width: `${larguraDe(valor)}ch` } : undefined} aria-label={`${nome}, em ${unidade}`}
            onKeyDown={irParaProximo} onInput={(e) => aoMudar((e.target as HTMLInputElement).value)} />
          <i>{unidade}</i>
        </span>
      </label>
      <div class={cls('mf-med-ajuda')}>
        {sinal && <button type="button" onPointerDown={segurar} onMouseDown={segurar} aria-label={`Trocar sinal de ${nome}`}
          onClick={() => aoMudar(valor.startsWith('-') ? valor.slice(1) : `-${valor}`)}>±</button>}
        <button type="button" onPointerDown={segurar} onMouseDown={segurar} onClick={() => { campo.current?.blur(); aoExplicar(); }}>Como medir</button>
      </div>
    </div>
  );
}

export function textoSat(l: LadoMedido): string {
  if (l.sat.estado === 'fora') return 'fora da tabela';
  return l.sat.estado === 'ok' ? fmtN(l.sat.t) : '–';
}

/** A frase que leva ao Resultado, conforme o modo de diagnóstico. */
export function conclusao(modo: ReturnType<typeof useModoDiagnostico>[0], resultado: NonNullable<ReturnType<typeof calcularResultado>>, pedido: DiagnosticoContestado | null) {
  const d = modo === 'manual' ? pedido : modo === 'automatico' ? resultado.d : null;
  const [cima, texto] = !d
    ? modo === 'manual' ? ['As quatro leituras estão prontas', 'Ver medições e diagnosticar'] : ['As quatro leituras estão prontas', 'Ver todas as medições']
    : d.normal ? ['Resultado', 'Leituras dentro das faixas']
      : d.hipoteses.length > 0 ? ['Mais provável', d.hipoteses[0].falha.nome] : ['Resultado', 'Nenhuma falha da tabela combina'];
  return { d, cima, texto };
}

export interface PropsMedir {
  /** Temas da Central: 'arco' e 'painel' têm a pressão num mostrador em arco e a tendência na própria tela. */
  hud: Hud | null;
  /** Configuração com o fluido que vale nas contas (o do manifold ligado ou o escolhido à mão). */
  cfg: Config;
  /** Configuração como está guardada (para avisar quando o gás do manifold é outro). */
  cfgGuardado: Config;
  leituras: Campos;
  setLeituras: (f: (x: Campos) => Campos) => void;
  /** Campos que o manifold está mandando agora. */
  camposBt: Campos | null;
  pausa: number | null;
  resultado: ReturnType<typeof calcularResultado>;
  /** Diagnóstico pedido no modo manual (null = ainda não pediu). */
  diagPedido: DiagnosticoContestado | null;
  fluido: AcoesFluido;
  topo?: ComponentChildren;
  sintoma?: string;
  setSintoma: (id: string | undefined) => void;
  /** Leituras extras preenchidas. */
  extras: number;
  abrirResultado: () => void;
  abrirLeituras: () => void;
  abrirGrafico: () => void;
  aoSalvar: () => void;
}

/** O estado, as contas e as janelas de Medir. As telas de cada tema só desenham o que sai daqui. */
export function useMedir({ cfg, leituras: c, setLeituras, camposBt, resultado, fluido, sintoma, setSintoma, extras, abrirGrafico }: Omit<PropsMedir, 'hud'>) {
  const [modo] = useModoDiagnostico();
  const bt = useManifoldAoVivo();
  const g = useGravacaoAtual();
  const [lado, setLado] = useState<Lado | null>(null);
  const [explicar, setExplicar] = useState<string | null>(null);
  const [foto, setFoto] = useState<File | null>(null);
  const [escolherFoto, setEscolherFoto] = useState(false);
  const [relatoAberto, setRelatoAberto] = useState<'fechado' | 'lista' | 'causas'>('fechado');
  const [protocolo, setProtocolo] = useState(false);
  const comBluetooth = temBluetooth();
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;
  const lendo = camposBt !== null;
  const ocupado = bt.estado === 'procurando' || bt.estado === 'conectando' || bt.estado === 'iniciando';
  const ultima = g && g.manifold.length > 0 ? ultimaLeitura({ ...g, vacuometro: [] }) : null;
  const semSinal = !lendo && (bt.reconectando || (bt.estado === 'erro' && ultima !== null));
  const lados = ladosDaMedicao(cfg, perfil, c, resultado);
  const relato = modo === 'instrumentacao' ? undefined : acharSintoma(sintoma);
  const faltam = OBRIGATORIOS.filter((o) => lerNumero(c[o.k] ?? '') === undefined).length;
  const mudar = (k: string) => (v: string) => setLeituras((x) => ({ ...x, [k]: v }));
  const folhas = (
    <>
      <FolhaLado lado={lado} l={lado ? lados[lado] : null} c={c} unidade={cfg.unidade} uni={uni} lendo={lendo} aoFechar={() => setLado(null)}
        aoExplicar={(k) => { setLado(null); setExplicar(k); }} aoGrafico={() => { setLado(null); abrirGrafico(); }} />
      <ComoMedirFolha leitura={explicar} rotulo={OBRIGATORIOS.find((o) => o.k === explicar)?.rotulo ?? ''} aoFechar={() => setExplicar(null)} />
      <FolhaFoto aberta={escolherFoto} aoFechar={() => setEscolherFoto(false)} aoEscolher={(f) => { setEscolherFoto(false); setFoto(f); }} />
      <FotoManifold cfg={cfg} arquivo={foto} aoFechar={() => setFoto(null)} aoTrocarFluido={(id) => fluido.aoMudar({ fluido: id, fluidoManual: false })}
        aoPreencher={(campos) => { setLeituras((x) => ({ ...x, ...campos })); setFoto(null); }} />
      <FolhaEscolhaRelato aberta={relatoAberto === 'lista'} aoFechar={() => setRelatoAberto('fechado')} aoEscolher={(s) => { setSintoma(s.id); setRelatoAberto('causas'); }} />
      <FolhaSintoma aberta={relatoAberto === 'causas'} sintoma={relato} perfil={perfil} aoFechar={() => setRelatoAberto('fechado')} />
      <Folha aberta={protocolo} titulo="Protocolo em 8 passos" aoFechar={() => setProtocolo(false)}>
        <ol class="passos">{PASSOS.map((p) => <li>{p}</li>)}</ol>
      </Folha>
    </>
  );
  return { modo, bt, g, comBluetooth, perfil, uni, lendo, ocupado, ultima, semSinal, lados, relato, faltam, mudar, extras, setLado, setExplicar, setEscolherFoto, setRelatoAberto, setProtocolo, folhas };
}

export function MedirPressoes(p: PropsMedir) {
  const { hud, cfg, cfgGuardado, leituras: c, camposBt, pausa, resultado, diagPedido, fluido, topo, setSintoma, extras, abrirResultado, abrirLeituras, abrirGrafico, aoSalvar } = p;
  const { modo, bt, g, comBluetooth, uni, lendo, ocupado, ultima, semSinal, lados, relato, faltam, mudar, setLado, setExplicar, setEscolherFoto, setRelatoAberto, setProtocolo, folhas } = useMedir(p);

  const arco = hud === 'arco' || hud === 'painel';
  const coluna = (id: Lado) => {
    const s = SOBRE_O_LADO[id];
    const l = lados[id];
    const caixa = (k: string, rotulo: string | undefined, unidade: string, grande: boolean) => (
      <Caixa rotulo={rotulo} nome={OBRIGATORIOS.find((o) => o.k === k)!.rotulo} unidade={unidade} valor={hud && grande && lendo && camposBt?.[k] ? comCasas(c[k], cfg.unidade) : c[k] ?? ''} grande={grande} sinal vivo={lendo && !!camposBt?.[k]}
        aoMudar={mudar(k)} aoAbrir={() => setLado(id)} aoExplicar={() => setExplicar(k)} />
    );
    return (
      <section class={cls(`mf-col ${id}`)} aria-label={s.titulo}>
        <h2><button type="button" onClick={() => setLado(id)} aria-label={`${s.titulo}: onde medir e detalhes`}>{id === 'baixa' ? 'Baixa' : 'Alta'}</button></h2>
        {arco ? <div class="hud-med-arco"><Arco lado={id} valor={c[s.pressao]} unidade={cfg.unidade} />{caixa(s.pressao, undefined, uni, true)}</div> : caixa(s.pressao, undefined, uni, true)}
        <div class={cls('mf-calc')} aria-live="off">
          <small>{id === 'baixa' ? 'Evapora' : 'Condensa'}{!arco && ' a'}</small>
          <span class={l.sat.estado === 'fora' ? 'fora' : ''}><b>{textoSat(l)}</b>{l.sat.estado === 'ok' && <i>°C</i>}</span>
        </div>
        {caixa(s.tubo, arco ? (id === 'baixa' ? 'Sucção' : 'Líquido') : id === 'baixa' ? 'Tubo de sucção' : 'Tubo de líquido', '°C', false)}
        <div class={cls(`mf-fim${l.delta !== null && l.estado ? (l.estado === 'normal' ? ' ok' : ' fora') : ''}`)}>
          <small lang="pt">{l.rotulo.replace('Superaquecimento', 'Superaque­cimento').replace('Sub-resfriamento', 'Sub-resfria­mento')}</small>
          <span><b class={l.delta === null ? 'nada' : ''}>{l.delta === null ? '–' : fmtN(l.delta)}</b>{l.delta !== null && <i>K</i>}</span>
          {l.estado && l.delta !== null && <Situacao estado={l.estado} texto={hud ? textoEstado(l.estado, '') : undefined} />}
          {l.duvidosa ? <span class={cls('mf-faixa')}>duvidosa, fora da conta</span>
            : l.faixa && l.delta !== null && <span class={cls('mf-faixa')}>faixa {fmtFaixa(l.faixa)}</span>}
        </div>
      </section>
    );
  };

  /* A única ação amarela da tela muda com o momento: conectar, ver o resultado ou completar. */
  const acao = (() => {
    if (resultado) {
      const { d, cima, texto } = conclusao(modo, resultado, diagPedido);
      if (hud) return (
        <button type="button" class={`hud-cartao hud-passo ${!d ? 'azul' : d.normal ? 'ok' : 'atencao'}`} onClick={abrirResultado}>
          <i aria-hidden="true" /><span><b>{texto}</b><small>{d && !d.normal && d.hipoteses.length > 0 ? 'Mais provável. Tocar para ver o resultado' : 'Tocar para ver o resultado'}</small></span><Icone nome="direita" tamanho={24} />
        </button>
      );
      return <button type="button" class={cls('mf-acao')} onClick={abrirResultado}><span><small>{cima}</small>{texto}</span><Icone nome="direita" tamanho={24} /></button>;
    }
    const falta = faltam < 4 && <p class={cls('mf-falta')} role="status">{faltam === 1 ? 'Falta 1' : `Faltam ${faltam}`} de 4 leituras para o resultado.</p>;
    if (lendo || semSinal) return falta;
    return (
      <>
        {falta}
        {comBluetooth ? (
          <>
            <button type="button" class={cls('mf-acao centro')} disabled={ocupado} onClick={() => void conectarManifold()}>
              {ocupado ? <><span class="girando" aria-hidden="true" />{bt.estado === 'procurando' ? 'Procurando o manifold…' : 'Conectando ao manifold…'}</> : 'Conectar o manifold'}
            </button>
            {bt.estado === 'erro' && bt.erro && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{bt.erro}</p>}
            <button type="button" class={cls('mf-sec larga')} onClick={() => setEscolherFoto(true)}>Ler por foto</button>
          </>
        ) : <button type="button" class={cls('mf-acao centro')} onClick={() => setEscolherFoto(true)}>Ler por foto</button>}
      </>
    );
  })();

  return (
    <>
      {topo}
      {pausa !== null && <AvisoPausa desde={pausa} />}
      {bt.estado === 'lendo' && bt.leitura && <AvisoFluido cfg={cfgGuardado} gas={bt.leitura.fluido} acoes={fluido} contaUnica />}
      {semSinal && <AvisoSemSinal nome="manifold" ultima={ultima} reconectando={bt.reconectando} />}
      <div class={cls('mf-mangueiras')}>{coluna('baixa')}{coluna('alta')}</div>
      {acao}
      {arco && g && <Tendencia cfg={cfg} pausado={pausa !== null} aoAbrir={abrirGrafico} />}
      {(lendo || resultado) && (
        <div class={cls('mf-dupla')}>
          {lendo && <button type="button" class={cls('mf-sec')} aria-pressed={pausa !== null} onClick={alternarPausa}><Icone nome={pausa === null ? 'pausa' : 'tocar'} />{pausa === null ? 'Pausar' : 'Retomar'}</button>}
          <button type="button" class={cls(`mf-sec${hud ? ' principal' : ''}`)} onClick={aoSalvar}><Icone nome="salvar" />Salvar</button>
        </div>
      )}
      <Lista>
        {!arco && (lendo || g) && <Linha icone="grafico" titulo="Gráfico" valor="15 min" aoTocar={abrirGrafico} />}
        <Linha titulo="Mais leituras" sub={extras === 0 ? 'Ar, corrente e descarga deixam o resultado mais seguro' : undefined} valor={`${extras} de ${EXTRAS.length}`} aoTocar={abrirLeituras} />
        {modo !== 'instrumentacao' && <Linha titulo="Relato do cliente" valor={relato?.curto ?? 'Nenhum'} aoTocar={() => setRelatoAberto(relato ? 'causas' : 'lista')} />}
        <Linha titulo="Protocolo em 8 passos" aoTocar={() => setProtocolo(true)} />
        {(lendo || semSinal || resultado) && <Linha titulo="Ler por foto" aoTocar={() => setEscolherFoto(true)} />}
      </Lista>
      {relato && (
        <div class={cls('mf-dupla')}>
          <button type="button" class={cls('mf-sec')} onClick={() => setRelatoAberto('lista')}>Trocar o relato</button>
          <button type="button" class={cls('mf-sec')} onClick={() => setSintoma(undefined)}>Tirar o relato</button>
        </div>
      )}

      {folhas}
    </>
  );
}

export const fmtFaixa = (f: readonly [number, number]) => f.map((v) => fmtN(v, v % 1 === 0 ? 0 : 1)).join(' a ');

/** Tirar a foto do visor agora ou pegar uma da galeria (ou o print do app do manifold). */
function FolhaFoto({ aberta, aoFechar, aoEscolher }: { aberta: boolean; aoFechar: () => void; aoEscolher: (f: File) => void }) {
  const entrada = (rotulo: string, icone: 'camera' | 'galeria', camera: boolean) => (
    <label class={cls(`mf-sec larga foto-escolher${camera ? ' principal' : ''}`)}>
      <Icone nome={icone} />{rotulo}
      <input type="file" accept="image/*" capture={camera ? 'environment' : undefined} class="so-leitor" onChange={(e) => {
        const input = e.target as HTMLInputElement;
        const f = input.files?.[0];
        input.value = ''; // deixa escolher a mesma foto de novo
        if (f) aoEscolher(f);
      }} />
    </label>
  );
  return (
    <Folha aberta={aberta} titulo="Ler por foto" aoFechar={aoFechar} rotuloFechar="Fechar">
      <p class="nota">Fotografe o visor do manifold de frente, sem reflexo, ou escolha um print do app dele. O app preenche as pressões e as temperaturas.</p>
      {entrada('Tirar foto', 'camera', true)}
      {entrada('Escolher da galeria', 'galeria', false)}
    </Folha>
  );
}

/** Um lado do manifold: valor agora, mínimo e máximo, onde medir e o gráfico. */
function FolhaLado({ lado, l, c, unidade, uni, lendo, aoFechar, aoExplicar, aoGrafico }: {
  lado: Lado | null; l: LadoMedido | null; c: Campos; unidade: UnidadePressao; uni: string; lendo: boolean;
  aoFechar: () => void; aoExplicar: (k: string) => void; aoGrafico: () => void;
}) {
  const s = lado ? SOBRE_O_LADO[lado] : null;
  const ext = lado ? extremosDoManifold()[lado === 'baixa' ? 'pBaixa' : 'pAlta'] : null;
  const casas = CASAS_MOSTRADOR[unidade];
  return (
    <Folha aberta={!!lado} titulo={s?.titulo ?? ''} aoFechar={aoFechar} rotuloFechar="Fechar">
      {lado && s && l && (
        <div class={cls(`mf-lado ${lado}`)}>
          {c[s.pressao] && <p class={cls('mf-lado-valor')}><b>{c[s.pressao].replace('-', '−')}</b> <i>{uni}</i></p>}
          {lendo && (
            <div class={cls('mf-extremos')}>
              <span>Mínimo <b>{fmtN(ext ? psiPara(ext[0], unidade) : null, casas)}</b></span>
              <span>Máximo <b>{fmtN(ext ? psiPara(ext[1], unidade) : null, casas)}</b></span>
              <button type="button" class={cls('mf-sec')} onClick={zerarExtremos}>Zerar</button>
            </div>
          )}
          {lendo && <p class="nota">Mínimo e máximo desde que o manifold conectou.</p>}
          {s.textos.map((t) => <p>{t}</p>)}
          <Lista>
            <Linha titulo="Como medir a pressão" aoTocar={() => aoExplicar(s.pressao)} />
            <Linha titulo="Como medir a temperatura do tubo" aoTocar={() => aoExplicar(s.tubo)} />
            {lendo && <Linha icone="grafico" titulo="Ver gráfico" valor="15 min" aoTocar={aoGrafico} />}
          </Lista>
        </div>
      )}
    </Folha>
  );
}

/** SA e SR em texto, para o Início e o topo do Resultado. */
export function resumoSaSr(cfg: Config, c: Campos, r: ReturnType<typeof calcularResultado>) {
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const { baixa, alta } = ladosDaMedicao(cfg, perfil, c, r);
  const k = (v: number | null) => (v === null ? '–' : `${fmtN(v)} K`);
  return { baixa, alta, sa: k(baixa.delta), sr: k(alta.delta) };
}

/** Largura do campo em algarismos, para a unidade ficar encostada no número: vírgula e sinal ocupam menos. */
function larguraDe(valor: string): number {
  return [...valor].reduce((t, c) => t + (/\d/.test(c) ? 1 : 0.6), 0.2);
}
