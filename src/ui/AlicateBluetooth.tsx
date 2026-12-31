/**
 * Alicate amperímetro OWON CMS061 ao vivo pelo Bluetooth (Aparelhos › Alicate), igual em todos os temas:
 * visor grande com a escala, mínimo, média e máximo, a chave da corrente no Diagnóstico e as teclas do alicate.
 */
import { comCaminho } from './caminhos';
import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { AlicateAoVivo, type SituacaoAlicate } from '../bluetooth/alicateAoVivo';
import {
  SEM_ESTATISTICA, TECLAS, correnteParaDiagnostico, enderecoBluetooth, escalaDe, marcasDaEscala, modoManual, textoDoVisor, somarEstatistica, type Estatistica, type LeituraAlicate, type TeclaAlicate,
} from '../bluetooth/cms061';
import { abrirLocalizacao, abrirPermissoes, ble, temBluetooth } from '../bluetooth/plugin';
import { leiturasDeFora, pararLeiturasDeFora, podeUsarOsProprios } from '../bluetooth/origem';
import type { UnidadePressao } from '../core/unidades';
import { HistoricoAlicate } from '../core/historicoAlicate';
import { AperteTecla } from './alicate/AperteTecla';
import { GraficoAlicate } from './alicate/GraficoAlicate';
import { fmt } from './campos';
import { Icone } from './comp/Icone';
import { NOME_POSICAO, TECLAS_F, blocoDe, escalasDe, irParaEscala, irParaFuncao, naEscala, naoCabe, posicaoDe, proximaFuncao, teclaFDe, temAutomatico, voltarAoAutomatico, type EscalaAlicate, type FimDaTroca, type MaosNoAlicate, type PosicaoFuncao, type TeclaF } from '../bluetooth/funcoesAlicate';
import type { DadoBruto } from '../bluetooth/registroAlicate';
import { useCamada } from './comp/camadas';
import { RegistroBluetooth, gravandoBluetooth } from './RegistroBluetooth';
import { ReguaAlicate, SimboloFuncao, SimboloPosicao } from './VisorAlicate';
import { telaAcesa } from './telaAcesa';

const CHAVE_ALICATE = 'refrigeracao.alicate.v1';

let conexao: AlicateAoVivo | null = null;
const ouvintes = new Set<(s: SituacaoAlicate) => void>();
let estatistica: Estatistica = SEM_ESTATISTICA;
/** Leituras para o gráfico: juntam desde que conectou, com ou sem o gráfico aberto. */
const historico = new HistoricoAlicate();
let ultima: LeituraAlicate | null = null;
/** O app está passando por outras funções: essas leituras não entram no gráfico, na tabela nem no mínimo e máximo. */
let trocando = false;
let estadoAnterior: SituacaoAlicate['estado'] = 'parado';

function aoMudar(s: SituacaoAlicate) {
  // Mínimo, média e máximo zeram numa conexão nova, não quando o app reconecta sozinho.
  if ((estadoAnterior === 'parado' || estadoAnterior === 'erro') && s.estado !== 'parado' && s.estado !== 'erro' && !s.reconectando) estatistica = SEM_ESTATISTICA;
  estadoAnterior = s.estado;
  telaAcesa('alicate', s.estado === 'lendo' || s.reconectando);
  if (s.estado === 'lendo' && s.leitura && s.leitura !== ultima) {
    ultima = s.leitura;
    if (!trocando) {
      estatistica = somarEstatistica(estatistica, s.leitura);
      historico.anotar(s.leitura, Date.now());
    }
  }
  ouvintes.forEach((f) => f(s));
}

/** Leitura que chega de outro celular, no lugar da do Bluetooth; null = vale a deste celular. */
let deFora: SituacaoAlicate | null = null;
export function alicateDeFora(s: SituacaoAlicate | null): void { deFora = s; aoMudar(situacaoAtual()); }
const situacaoAtual = (): SituacaoAlicate => deFora ?? alicate().situacao();

function alicate(): AlicateAoVivo {
  conexao ??= new AlicateAoVivo(ble, (s) => { if (!deFora) aoMudar(s); }, {
    memoria: {
      ler: () => { try { return localStorage.getItem(CHAVE_ALICATE); } catch { return null; } },
      gravar: (id) => { try { if (id) localStorage.setItem(CHAVE_ALICATE, id); else localStorage.removeItem(CHAVE_ALICATE); } catch { /* sem espaço */ } },
    },
  });
  return conexao;
}

let desconectouAMao = false;
let jaTentouAoAbrir = false;

export async function conectarAlicate(): Promise<void> { if (!(await podeUsarOsProprios())) return; desconectouAMao = false; return alicate().conectar(); }
export async function escolherAlicate(id: string): Promise<void> { if (!(await podeUsarOsProprios())) return; desconectouAMao = false; return alicate().escolher(id); }
export async function desconectarAlicate(): Promise<void> { if (deFora) { pararLeiturasDeFora(); return; } desconectouAMao = true; return alicate().desconectar(); }
export function apertarTecla(codigo: number): Promise<boolean> { return deFora ? Promise.resolve(false) : alicate().tecla(codigo); }
export function ouvirAlicate(f: (d: DadoBruto) => void): Promise<string[]> { return alicate().ouvir(f); }
export function pararDeOuvirAlicate(): void { alicate().pararDeOuvir(); }
export function situacaoAlicate(): SituacaoAlicate { return situacaoAtual(); }

/** Ao abrir a tela: conecta sozinho no alicate que já funcionou antes; se não achar, volta quieto. */
export function conectarAlicateAoAbrir(): Promise<void> {
  const a = alicate();
  let conhecido = false;
  try { conhecido = !!localStorage.getItem(CHAVE_ALICATE); } catch { /* sem armazenamento */ }
  if (leiturasDeFora() || jaTentouAoAbrir || desconectouAMao || !conhecido || a.situacao().estado !== 'parado') return Promise.resolve();
  jaTentouAoAbrir = true;
  return a.conectar().then(() => {
    const s = a.situacao();
    if (s.estado === 'erro' && !s.reconectando && !desconectouAMao) void a.desconectar();
  });
}

/**
 * Avisa cada mudança do alicate, com o mínimo e o máximo desde que conectou (envio ao relógio) e se o app está passando
 * por outras funções (essas leituras não valem). Não liga nada sozinho.
 */
export function ouvirSituacaoAlicate(f: (s: SituacaoAlicate, e: Estatistica, trocando: boolean) => void): () => void {
  const g = (s: SituacaoAlicate) => f(s, estatistica, trocando);
  ouvintes.add(g);
  if (conexao || deFora) g(situacaoAtual());
  return () => { ouvintes.delete(g); };
}

export function useAlicate(): SituacaoAlicate {
  const [s, setS] = useState(situacaoAtual);
  useEffect(() => {
    ouvintes.add(setS);
    setS(situacaoAtual());
    return () => { ouvintes.delete(setS); };
  }, []);
  return s;
}

/* ---------- Corrente no Diagnóstico ---------- */
/** Ligada ao abrir o app; desligar (ou digitar a corrente à mão) vale até ligar de novo ou reabrir o app. */
let correnteLigada = true;
const ouvintesCorrente = new Set<(v: boolean) => void>();
export function definirCorrenteNoDiagnostico(v: boolean): void { correnteLigada = v; ouvintesCorrente.forEach((f) => f(v)); }
export function useCorrenteNoDiagnostico(): boolean {
  const [v, setV] = useState(correnteLigada);
  useEffect(() => { ouvintesCorrente.add(setV); setV(correnteLigada); return () => { ouvintesCorrente.delete(setV); }; }, []);
  return v;
}

/* ---------- Tela ---------- */
const TEXTO_ESTADO: Record<SituacaoAlicate['estado'], string> = {
  parado: '', procurando: 'Procurando o alicate…', conectando: 'Conectando ao alicate…', iniciando: 'Esperando as leituras…', lendo: '', erro: '',
};

/** Tecla acesa enquanto o próprio alicate diz que a função está ligada. */
function acesa(t: TeclaAlicate, l: LeituraAlicate): boolean {
  switch (t.codigo) {
    case 2: return !l.auto && l.casas <= 4 && ['vdc', 'vac', 'adc', 'aac', 'ohm', 'cap'].includes(l.funcao);
    case 3: return l.hold;
    case 4: return l.rel;
    case 5: return l.funcao === 'hz' || l.funcao === 'duty';
    case 6: return l.min || l.max;
    case 0x0d: return l.inrush;
    default: return false;
  }
}

/** Por que a corrente não está entrando no Diagnóstico: curto, para o botão, e inteiro, para o rodapé. */
function motivoFora(l: LeituraAlicate): [string, string] {
  if (l.funcao !== 'aac') return ['Só em A AC', 'só entra com o alicate em corrente AC'];
  if (l.hold || l.rel || l.min || l.max || l.inrush) return ['Pausada', 'desligue Segurar, Zerar, Máx / Mín e Pico'];
  return ['Sem corrente', 'sem corrente na garra'];
}

const CHAVE_NUMEROS = 'refrigeracao.alicate.numeros.v1';
const numerosAbertos = () => { try { return localStorage.getItem(CHAVE_NUMEROS) === '1'; } catch { return false; } };

const AVISO_TROCA: Record<Exclude<FimDaTroca, 'chegou'>, string> = {
  'nao-mudou': 'O alicate não chegou nessa função. Tente de novo ou use a tecla dele.',
  'nao-recebeu': 'O alicate não recebeu a tecla. Tente de novo mais perto.',
  pontas: 'Tire as pontas do circuito primeiro: tem tensão nelas e, para chegar lá, o alicate passa pelos mV.',
  manual: 'O alicate deu a volta e continuou em MANUAL. Tente de novo ou volte para AUTO na tecla dele.',
  caiu: 'A conexão caiu no meio da troca. Confira a função no visor do alicate.',
};

/** Faz a troca com o registro das leituras parado e devolve o aviso para a tela ('' quando chegou). */
async function semRegistrar(troca: () => Promise<FimDaTroca>, naoMudou = AVISO_TROCA['nao-mudou']): Promise<string> {
  trocando = true;
  try {
    const fim = await troca();
    if (fim === 'chegou') return '';
    return fim === 'nao-mudou' && MAOS.ler()?.hold ? 'O alicate está em Segurar e não trocou. Toque em Segurar para soltar e tente de novo.' : fim === 'nao-mudou' ? naoMudou : AVISO_TROCA[fim];
  } finally { trocando = false; }
}

const MAOS: MaosNoAlicate = {
  ler: () => { const x = situacaoAlicate(); return x.estado === 'lendo' ? x.leitura : null; },
  apertar: () => apertarTecla(1),
  esperar: (ms) => new Promise((ok) => setTimeout(ok, ms)),
};

const MAOS_FAIXA: MaosNoAlicate = { ...MAOS, apertar: () => apertarTecla(2) };

/** Mínimo, média ou máximo numa linha só: texto comprido usa letra menor. */
function Numero({ texto }: { texto: string }) {
  return <b class={texto.length > 9 ? 'muito-longo' : texto.length > 7 ? 'longo' : ''}>{texto}</b>;
}

export function AlicateBluetooth({ unidade }: { unidade: UnidadePressao }) {
  const s = useAlicate();
  const ligada = useCorrenteNoDiagnostico();
  const [falhou, setFalhou] = useState(false);
  const [semHz, setSemHz] = useState(false);
  const [indoPara, setIndoPara] = useState<PosicaoFuncao | null>(null);
  const [avisoTroca, setAvisoTroca] = useState('');
  const [indoAuto, setIndoAuto] = useState(false);
  /** Escalas no lugar das teclas, abertas pela tecla Faixa. */
  const [faixas, setFaixas] = useState(false);
  const [indoEscala, setIndoEscala] = useState<EscalaAlicate | null>(null);
  useCamada(faixas, () => setFaixas(false));
  /** Função de outra tecla F: espera o técnico apertar no alicate. */
  const [pedido, setPedido] = useState<PosicaoFuncao | null>(null);
  const [numeros, setNumeros] = useState(numerosAbertos);
  /** Tecla F aberta para olhar as funções; null segue a que está em uso no alicate. */
  const [aberta, setAberta] = useState<TeclaF | null>(null);
  /** Última leitura antes da troca: a tecla Função só anda para a frente, e as funções do caminho não aparecem na tela. */
  const antesDaTroca = useRef<LeituraAlicate | null>(null);
  const [registro, setRegistro] = useState(false);
  const [grafico, setGrafico] = useState(false);
  const [endereco, setEndereco] = useState('');
  useEffect(() => { if (temBluetooth()) void conectarAlicateAoAbrir(); }, []);
  const relogioFalha = useRef<ReturnType<typeof setTimeout>>();
  const relogioHz = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => { clearTimeout(relogioFalha.current); clearTimeout(relogioHz.current); }, []);

  const posicao = s.estado === 'lendo' && s.leitura ? posicaoDe(s.leitura) : null;
  useEffect(() => {
    if (!pedido) return;
    if (s.estado !== 'lendo') setPedido(null);
    else if (posicao && blocoDe(posicao).includes(pedido)) { setPedido(null); void trocar(pedido, true); }
  }, [pedido, posicao, s.estado]);
  const teclaEmUso = posicao && teclaFDe(posicao);
  useEffect(() => setAberta(null), [teclaEmUso]);

  const trocar = async (alvo: PosicaoFuncao, recemChegado = false) => {
    setAvisoTroca('');
    setSemHz(false);
    const agora = MAOS.ler();
    if (agora && posicaoDe(agora) === alvo) return;
    setIndoPara(alvo);
    const aviso = await semRegistrar(() => irParaFuncao(alvo, MAOS, recemChegado));
    setIndoPara(null);
    setAvisoTroca(aviso);
  };

  if (!temBluetooth()) {
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">O alicate precisa do app com Bluetooth</h2>
        <p class="nota">Instale o APK 0.1.40 ou mais novo para ler o CMS061 pelo Bluetooth.</p>
      </section>
    );
  }

  if (grafico) return <GraficoAlicate s={s} historico={historico} unidade={unidade} aoFechar={() => setGrafico(false)} />;

  const vivo = s.leitura;
  if (s.estado !== 'lendo' || !vivo) {
    const ocupado = s.reconectando || s.estado === 'procurando' || s.estado === 'conectando' || s.estado === 'iniciando';
    const mac = enderecoBluetooth(endereco);
    const mostrarLista = !s.reconectando && (s.estado === 'procurando' || s.estado === 'erro') && s.aparelhos.length > 0;
    return (
      <>
      <section class="cartao pm-conectar">
        {ocupado
          ? (
            <>
              <p class="foto-estado" role="status"><span class="girando" aria-hidden="true" />{s.reconectando ? 'A conexão caiu. Reconectando ao alicate…' : TEXTO_ESTADO[s.estado]}</p>
              <button type="button" class="botao botao-secundario" onClick={() => void desconectarAlicate()}>Cancelar</button>
            </>
          )
          : (
            <>
              {s.erro && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{comCaminho(s.erro)}</p>}
              {s.falta === 'localizacao' && <button type="button" class="botao botao-secundario" onClick={() => void abrirLocalizacao()}>Ligar a Localização</button>}
              {s.falta === 'permissao' && <button type="button" class="botao botao-secundario" onClick={() => void abrirPermissoes()}>Abrir as permissões do app</button>}
              <p class="nota">Ligue o alicate OWON CMS061, segure a tecla Tab até o símbolo do Bluetooth aparecer no visor e toque em Conectar. Feche o iMeter antes: o alicate conversa com um aplicativo por vez.</p>
              <button type="button" class="botao botao-principal" onClick={() => void conectarAlicate()}><Icone nome="bluetooth" />Conectar ao alicate</button>
              {historico.pontos.length > 0 && <button type="button" class="botao botao-secundario" onClick={() => setGrafico(true)}>Ver o gráfico das leituras</button>}
            </>
          )}
      </section>
      {mostrarLista && (
        <section class="cartao">
          <h2 class="cartao-titulo">Qual é o seu alicate?</h2>
          <p class="nota">Trocou o nome dele? Toque no aparelho certo. O app confere se é o CMS061 e guarda para as próximas vezes. O número embaixo do nome é o endereço, o mesmo que aparece no iMeter.</p>
          <div class="ali-lista">
            {s.aparelhos.map((x) => (
              <button type="button" key={x.id} class="ali-aparelho" onClick={() => void escolherAlicate(x.id)}>
                <span><b>{x.nome || 'Sem nome'}</b><small>{x.id}</small></span><Icone nome="bluetooth" />
              </button>
            ))}
          </div>
        </section>
      )}
      {!ocupado && (
        <form class="cartao ali-endereco" onSubmit={(e) => { e.preventDefault(); if (mac) void escolherAlicate(mac); }}>
          <h2 class="cartao-titulo">Conectar pelo endereço (MAC)</h2>
          <p class="nota">Se a procura não achar, digite o endereço que aparece no iMeter embaixo do nome do alicate. O app conecta direto e guarda para as próximas vezes.</p>
          <input type="text" value={endereco} placeholder="00:00:00:00:00:00" aria-label="Endereço (MAC) do alicate" autocomplete="off" autocapitalize="characters" spellcheck={false}
            onInput={(e) => setEndereco(e.currentTarget.value)} />
          {endereco.trim() && !mac && <p class="nota">O endereço tem 12 letras e números, de 0 a 9 e de A a F.</p>}
          <button type="submit" class="botao botao-secundario" disabled={!mac}>Conectar neste endereço</button>
        </form>
      )}
      </>
    );
  }

  if (indoPara === null) antesDaTroca.current = vivo;
  const l = antesDaTroca.current ?? vivo;
  const saiuDe = posicaoDe(l);
  const daVolta = saiuDe !== null && indoPara !== null && proximaFuncao(saiuDe) !== indoPara;
  const texto = indoPara === null ? textoDoVisor(l) : '– – –';

  const apertar = async (codigo: number) => {
    const ok = await apertarTecla(codigo);
    clearTimeout(relogioFalha.current);
    setFalhou(!ok);
    if (!ok) relogioFalha.current = setTimeout(() => setFalhou(false), 4000);
    // Hz/% só alterna dentro da Frequência: se a função não mudou, explica em vez de parecer quebrado.
    clearTimeout(relogioHz.current);
    setSemHz(false);
    if (ok && codigo === 5) relogioHz.current = setTimeout(() => {
      const f = situacaoAlicate().leitura?.funcao;
      setSemHz(f !== undefined && f !== 'hz' && f !== 'duty');
    }, 1500);
  };
  const escolher = (alvo: PosicaoFuncao) => {
    if (alvo === posicao) return;
    if (posicao && blocoDe(posicao).includes(alvo)) void trocar(alvo);
    else { setAvisoTroca(''); setSemHz(false); setPedido(alvo); }
  };
  const abrirNumeros = () => {
    setNumeros(!numeros);
    try { localStorage.setItem(CHAVE_NUMEROS, numeros ? '0' : '1'); } catch { /* sem espaço */ }
  };
  const automatico = async () => {
    setAvisoTroca('');
    setSemHz(false);
    setIndoAuto(true);
    setIndoPara(posicao);
    const aviso = await semRegistrar(() => voltarAoAutomatico(MAOS));
    setIndoAuto(false);
    setIndoPara(null);
    setAvisoTroca(aviso);
  };
  const travarEscala = async (alvo: EscalaAlicate) => {
    setAvisoTroca('');
    setSemHz(false);
    setIndoEscala(alvo);
    setIndoPara(posicao);
    const aviso = await semRegistrar(() => irParaEscala(alvo, MAOS_FAIXA), `O alicate não parou em ${alvo.nome}. Confira a faixa no visor e tente de novo.`);
    setIndoEscala(null);
    setIndoPara(null);
    setAvisoTroca(aviso);
    if (!aviso) setFaixas(false);
  };
  const ocupado = indoPara !== null || indoAuto;
  /** O app está passando por outras funções; a volta do Auto conta, a troca de escala não. */
  const naFuncao = indoPara !== null && indoEscala === null;
  const escalas = l.funcao === 'duty' ? [] : escalasDe(posicaoDe(l));
  const comAuto = temAutomatico(l);
  const escala = escalaDe(l);
  const mostrado = l.valor === null ? null : l.valor / l.fator;
  const cheio = indoPara !== null ? 0 : escala && mostrado !== null ? Math.min(1, Math.abs(mostrado) / escala) : l.texto === 'OL' ? 1 : 0;
  const e = estatistica.n > 0 && l.unidade ? estatistica : null;
  const est = (v: number | null) => (v === null || l.casas > 4 ? '—' : `${fmt(v / l.fator, l.casas)} ${l.unidade}`);
  const amperes = correnteParaDiagnostico(vivo);
  const semRotulo = l.osciloscopio;
  const emUso = TECLAS_F.find((t) => t.tecla === teclaEmUso);
  const aba = TECLAS_F.find((t) => t.tecla === aberta) ?? emUso ?? TECLAS_F[0];
  const [motivo, motivoInteiro] = !ligada ? ['Desligada', 'desligada, vale o que você digitar'] : amperes !== null ? [`${fmt(amperes, 2)} A entrando`, `${fmt(amperes, 2)} A entrando sozinha`] : motivoFora(vivo);
  return (
    <div class="ali" aria-label="Alicate CMS061 ao vivo">
      <section class="ali-visor">
        <div class="ali-etiquetas">
          <span class="ali-etiqueta funcao">{indoEscala ? `Indo para ${indoEscala.nome}` : indoPara === null || indoAuto ? l.nome : `Indo para ${NOME_POSICAO[indoPara]}`}</span>
          {!semRotulo && indoPara === null && l.auto && <span class="ali-etiqueta auto">AUTO</span>}
          {!semRotulo && indoPara === null && modoManual(l) && <span class="ali-etiqueta">MANUAL</span>}
          {l.hold && <span class="ali-etiqueta">SEGURANDO</span>}
          {l.rel && <span class="ali-etiqueta">REL</span>}
          {l.max && <span class="ali-etiqueta">MÁX</span>}
          {l.min && <span class="ali-etiqueta">MÍN</span>}
          {l.inrush && <span class="ali-etiqueta pico">PICO</span>}
          {l.bateriaFraca && <span class="ali-etiqueta pico">BATERIA FRACA</span>}
          {escala !== null && indoPara === null && <span class="ali-faixa" aria-label={`Faixa ${fmt(escala, 0)} ${l.unidade}`}>{fmt(escala, 0)} {l.unidade}</span>}
        </div>
        {l.sub && indoPara === null && <p class="ali-sub">{l.sub.nome} <b>{textoDoVisor(l.sub)} {l.sub.unidade}</b></p>}
        {semRotulo
          ? <p class="ali-osc">O alicate está no osciloscópio. A onda só aparece no visor dele. Toque de leve na tecla de ligar do alicate para voltar às medições.</p>
          : (
            <button type="button" class="ali-abrir" aria-label={indoPara === null ? `${l.nome}: ${l.texto} ${l.unidade}. Abrir o gráfico` : 'Trocando de função. Abrir o gráfico'} onClick={() => setGrafico(true)}>
              <span class="ali-dica"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v16h16M7 15l4-5 3 3 5-7" /></svg>Gráfico</span>
              <span class={`ali-valor${textoDoVisor(l).length > 6 ? ' longo' : textoDoVisor(l).length > 5 ? ' medio' : ''}`}>{texto}</span>
              {l.unidade && indoPara === null && <span class="ali-unidade"><SimboloFuncao funcao={l.funcao} />{l.unidade}</span>}
            </button>
          )}
        {escala !== null && <ReguaAlicate marcas={marcasDaEscala(escala)} cheio={cheio} estourou={indoPara === null && l.texto === 'OL'} />}
        {vivo.borneErrado && <p class="ali-alerta" role="alert"><Icone nome="alerta" />Ponta no borne errado: confira as pontas do alicate.</p>}
      </section>

      <div class="ali-dupla">
        <button type="button" class="ali-recolher" aria-expanded={numeros} aria-label="Mínimo, média e máximo" onClick={abrirNumeros}><span><b>Mín e máx</b><small>{numeros ? 'Toque para fechar' : 'Toque para abrir'}</small></span><Icone nome="abaixo" /></button>
        <button type="button" role="switch" aria-checked={ligada} class={`ali-diag${ligada && amperes !== null ? ' ativa' : ''}`} aria-label={`Corrente no Diagnóstico: ${motivoInteiro}`}
          onClick={() => definirCorrenteNoDiagnostico(!ligada)}><span><b>Diagnóstico</b><small>{motivo}</small></span><i aria-hidden="true" /></button>
      </div>
      {numeros && (
        <div class="ali-grade">
          <div class="ali-numero"><small>Mínimo</small><Numero texto={est(e && e.min)} /></div>
          <div class="ali-numero"><small>Média</small><Numero texto={est(e && e.soma / e.n)} /></div>
          <div class="ali-numero"><small>Máximo</small><Numero texto={est(e && e.max)} /></div>
        </div>
      )}

      {avisoTroca && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{avisoTroca}</p>}
      {falhou && <p class="foto-aviso" role="alert"><Icone nome="alerta" />O alicate não recebeu a tecla. Tente de novo mais perto.</p>}
      {semHz && l.funcao !== 'hz' && l.funcao !== 'duty' && <p class="foto-aviso" role="status"><Icone nome="alerta" />O alicate recebeu, mas não saiu de {l.nome}. O Hz / % só alterna em Frequência: toque em Frequência primeiro.</p>}

      {deFora ? <p class="nota">As teclas ficam no celular que está com o alicate. Aqui é só para acompanhar.</p> : <>
      <div class={`ali-funcoes ${aba.tecla.toLowerCase()}`}>
        <div class="ali-fichas" role="group" aria-label="Teclas F1 a F4">
          {TECLAS_F.map((t) => (
            <button type="button" key={t.tecla} class={`${t.tecla.toLowerCase()}${t === aba ? ' aberta' : ''}${t === emUso ? ' uso' : ''}`} aria-pressed={t === aba} disabled={semRotulo}
              aria-label={`${t.tecla}: ${t.nome}${t === emUso ? ', em uso no alicate' : ''}`} onClick={() => setAberta(t === emUso ? null : t.tecla)}>
              <span><b>{t.tecla}</b>{t.tecla === 'F4' ? <SimboloPosicao posicao="cap" /> : <i>{{ F1: 'A', F2: 'V', F3: 'Ω' }[t.tecla]}</i>}</span><small>{t.nome}</small>
            </button>
          ))}
        </div>
        <div class="ali-caixa" key={aba.tecla} role="group" aria-label={`Funções de ${aba.nome}`}>
          <div>
            {aba.funcoes.map((f) => (
              <button type="button" key={f} class={`${f === posicao && !naFuncao ? 'ativa' : ''}${(naFuncao && f === indoPara) || f === pedido ? ' indo' : ''}`} aria-pressed={f === posicao && !naFuncao} disabled={ocupado || semRotulo}
                onClick={() => escolher(f)}><SimboloPosicao posicao={f} />{NOME_POSICAO[f]}</button>
            ))}
          </div>
          {!(faixas && aba === emUso && (indoAuto || !naFuncao)) && <p>{indoPara !== null ? (daVolta ? 'Trocando… o alicate só anda para a frente' : 'Trocando…') : aba === emUso ? 'O alicate está aqui: toque e o app troca' : `Toque na função e aperte ${aba.tecla} no alicate`}</p>}
        </div>
      </div>

      {faixas ? (
        <div class="ali-faixas" role="group" aria-label="Faixas">
          <p><b role="status">{indoEscala ? 'Trocando a faixa…' : indoAuto ? 'Voltando para Auto…' : 'Faixa'}</b><button type="button" onClick={() => setFaixas(false)}>Fechar</button></p>
          <button type="button" class={`${comAuto && l.auto && !ocupado ? 'ativa' : ''}${indoAuto ? ' indo' : ''}`} aria-pressed={comAuto && l.auto} disabled={ocupado || !comAuto}
            onClick={() => { if (!l.auto) void automatico(); }}>Auto</button>
          {escalas.map((x) => {
            const travada = !l.auto && naEscala(l, x);
            return (
              <button type="button" key={x.nome} class={`${travada && !ocupado ? 'ativa' : ''}${indoEscala === x ? ' indo' : ''}`} aria-pressed={travada} disabled={ocupado || naoCabe(l, x)}
                onClick={() => { if (!travada) void travarEscala(x); }}>{x.nome}</button>
            );
          })}
          {!escalas.length && <span>{l.nome}: não tem faixa para escolher.</span>}
        </div>
      ) : (
      <div class="ali-grade quatro" role="group" aria-label="Teclas do alicate">
        {TECLAS.filter((t) => t.codigo !== 1).map((t) => (
          <Fragment key={t.codigo}>
          <button type="button" class={`ali-tecla${t.codigo === 0x0d ? ' pico' : ''}${acesa(t, l) ? ' acesa' : ''}`} aria-label={t.nome} aria-pressed={t.codigo === 9 ? undefined : acesa(t, l)}
            aria-expanded={t.codigo === 2 ? false : undefined} disabled={ocupado || (t.codigo === 2 && !escalas.length)} onClick={() => { setAvisoTroca(''); if (t.codigo === 2) setFaixas(true); else void apertar(t.codigo); }}>{t.codigo === 0x0d ? 'Pico' : t.nome.replace('Máx / Mín', 'Máx/Mín')}<small>{t.codigo === 0x0d ? 'de partida' : t.codigo === 2 && comAuto && !escalas.length ? 'Só auto' : t.original}</small></button>
          {t.codigo === 2 && (
            <button type="button" class={`ali-tecla${comAuto && l.auto ? ' acesa' : ''}${indoAuto ? ' indo' : ''}`} aria-pressed={comAuto && l.auto} disabled={ocupado || !comAuto}
              onClick={() => { if (!l.auto) void automatico(); }}>Auto<small>{!comAuto ? 'Faixa única' : indoAuto ? 'Voltando…' : 'Automático'}</small></button>
          )}
          </Fragment>
        ))}
      </div>
      )}
      </>}
      <div class="ali-topo">
        <p class="bt-ao-vivo pm-status" role="status"><span class="bt-ponto" aria-hidden="true" />CMS061 · {deFora ? 'Outro celular' : 'Ao vivo'}</p>
        <button type="button" class="botao botao-pilula botao-secundario" onClick={() => void desconectarAlicate()}>{deFora ? 'Parar' : 'Desconectar'}</button>
      </div>
      {!deFora && <button type="button" class="botao botao-secundario" onClick={() => setRegistro(true)}>Registro do Bluetooth{gravandoBluetooth() ? ' (gravando)' : ''}</button>}
      {pedido && <AperteTecla alvo={pedido} aoFechar={() => setPedido(null)}
        visor={{ texto: textoDoVisor(l), unidade: l.unidade, nome: l.nome, manual: modoManual(l), escala, parte: cheio }} />}
      <RegistroBluetooth aberta={registro} aoFechar={() => setRegistro(false)} />
    </div>
  );
}
