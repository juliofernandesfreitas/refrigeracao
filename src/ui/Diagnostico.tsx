import { faixaSA } from '../core/diagnostico';
import type { Perfil } from '../core/perfis';
import { UNIDADES } from '../core/unidades';
import type { Config } from './config';
import { CampoNumero, fmt, lerNumero } from './campos';
import { Expansivel } from './comp/Expansivel';
import { Folha } from './comp/Folha';
import { Mostrador } from './comp/Mostrador';
import { Icone } from './comp/Icone';
import { ResultadoDiagnostico } from './ResultadoDiagnostico';
import type { ArExterno } from './automatico';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { FotoManifold } from './FotoManifold';
import { ComoMedirFolha } from './ComoMedirFolha';
import { COMO_MEDIR } from './comoMedir';
import { ManifoldBluetooth, camposDoManifold, useManifoldAoVivo } from './ManifoldBluetooth';
import { temBluetooth } from '../bluetooth/plugin';
import type { AcoesFluido } from './comp/AvisoFluido';
import { PainelManifold } from './PainelManifold';
import { definirCorrenteNoDiagnostico, useAlicate, useCorrenteNoDiagnostico } from './AlicateBluetooth';
import { correnteParaDiagnostico } from '../bluetooth/cms061';
import { BarraInstrumentos } from './BarraInstrumentos';
import { CartaoSintoma, FolhaEscolhaRelato, FolhaSintoma } from './Sintomas';
import { camposDoSintoma, falhasDoSintoma, sintoma as acharSintoma } from '../core/sintomas';

import { linhaSat } from './satLinha';
import { EXTRAS, OBRIGATORIOS, calcularResultado, type Campos } from './leituras';
import { comMedicaoAtual, diagnosticarContestado, type Contestacao } from '../core/contestacao';
import type { Leituras } from '../core/diagnostico';
import { useModoDiagnostico } from './modoDiagnostico';
import { SeletorModoDiagnostico } from './comp/SeletorModoDiagnostico';

const PASSOS = [
  'Inspeção do ar e limpeza: filtros, serpentinas, ventiladores, recirculação de ar quente. Antes de ligar o manômetro.',
  'Identificação: fluido da etiqueta, dispositivo de expansão, reservatório de líquido, inverter.',
  'Teste de pressão estática, só se houver suspeita de não condensáveis ou vazamento grande.',
  'Instale os instrumentos e espere de 10 a 20 minutos em regime estável.',
  'Registre todas as leituras ao mesmo tempo.',
  'Conversão pressão × temperatura com altitude: orvalho para SA, bolha para SR (o app faz).',
  'Análise cruzada pela matriz de falhas (o app faz).',
  'Correção e comissionamento: reparo, filtro secador novo, nitrogênio, vácuo abaixo de 500 mícrons com teste de decaimento, carga por balança.',
];

/** Rótulos curtos dos campos obrigatórios, na tela agrupada por lado do manifold. */
const CURTOS: Record<string, string> = { pBaixa: 'Pressão', tSuccao: 'Temp. sucção', pAlta: 'Pressão', tLiquido: 'Temp. líquido' };

/** Leituras extras que mais ajudam em cada tipo de sistema (o resto fica em "Outras leituras"). */
function recomendadas(perfil: Perfil): string[] {
  if (perfil.expansao === 'capilar') return ['tbuRetorno', 'tArCondensador', 'tArRetorno', 'tArInsuflamento', 'corrente', 'correnteNominal'];
  if (perfil.dtAr !== null) return ['tSaidaEvap', 'tArCondensador', 'tArRetorno', 'tArInsuflamento', 'corrente', 'correnteNominal'];
  return ['tSaidaEvap', 'tArRetorno', 'tArCondensador', 'tDescarga', 'corrente', 'correnteNominal'];
}

interface Props {
  cfg: Config;
  leituras: Campos;
  setLeituras: (f: (x: Campos) => Campos) => void;
  arExterno: ArExterno | null;
  /** Trocar o fluido das contas a partir do manifold (seguir o aparelho ou escolher à mão). */
  fluido: AcoesFluido;
  /** Tela de resultado aberta (como no protótipo): mostra só o resultado. */
  resultadoAberto: boolean;
  abrirResultado: () => void;
  fecharResultado: () => void;
  /** Aparece acima das leituras (ex.: aviso de atendimento salvo sendo continuado). */
  topo?: ComponentChildren;
  /** Aparece no fim do resultado (ex.: cartão para salvar o atendimento). */
  fimResultado?: ComponentChildren;
  /** O que o cliente relatou (id do sintoma). */
  sintoma?: string;
  setSintoma: (id: string | undefined) => void;
  /** O que o técnico contestou nas hipóteses (vale até limpar as leituras). */
  contestacao?: Contestacao;
  setContestacao: (c: Contestacao) => void;
  /** Modo manual: as leituras do momento em que o técnico pediu o diagnóstico (null = ainda não pediu). */
  pedido: Leituras | null;
  setPedido: (l: Leituras | null) => void;
}

export function Diagnostico({ cfg, leituras: c, setLeituras: setC, arExterno, fluido, resultadoAberto, abrirResultado, fecharResultado, topo, fimResultado, sintoma, setSintoma, contestacao, setContestacao, pedido, setPedido }: Props) {
  const [modo] = useModoDiagnostico();
  const [foto, setFoto] = useState<File | null>(null);
  const [folhaSintoma, setFolhaSintoma] = useState(false);
  const [folhaRelato, setFolhaRelato] = useState(false);
  const [folhaBt, setFolhaBt] = useState(false);
  const [explicar, setExplicar] = useState<string | null>(null);
  const [folhaBaixa, setFolhaBaixa] = useState(false);
  const [folhaAlta, setFolhaAlta] = useState(false);
  const bt = useManifoldAoVivo();
  const comBluetooth = temBluetooth();
  // Conectado ao manifold pelo Bluetooth: as leituras entram sozinhas e se atualizam a cada segundo.
  const camposBt = comBluetooth && bt.estado === 'lendo' && bt.leitura ? camposDoManifold(bt.leitura, cfg) : null;
  useEffect(() => {
    if (camposBt && Object.entries(camposBt).some(([k, v]) => c[k] !== v)) setC((x) => ({ ...x, ...camposBt }));
  }, [bt.quando, cfg.unidade]);
  // Alicate ligado em corrente AC: a corrente entra sozinha, uma vez por segundo, enquanto a chave estiver ligada.
  const alicate = useAlicate();
  const correnteLigada = useCorrenteNoDiagnostico();
  const amperes = comBluetooth && correnteLigada && alicate.estado === 'lendo' && alicate.leitura ? correnteParaDiagnostico(alicate.leitura) : null;
  useEffect(() => {
    if (amperes === null) return;
    const texto = fmt(amperes, 2);
    if (c.corrente !== texto) setC((x) => ({ ...x, corrente: texto }));
  }, [Math.floor((alicate.quando ?? 0) / 1000), amperes === null]);
  // Instrumentação: nada do diagnóstico aparece nem é calculado (o relato do cliente continua guardado no atendimento).
  const relato = modo === 'instrumentacao' ? undefined : acharSintoma(sintoma);
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;
  // Valores automáticos entram só quando o campo está vazio; o que o técnico digita sempre vale.
  const auto: Campos = arExterno ? { tArCondensador: fmt(arExterno.valor) } : {};
  const campo = (k: string) => c[k] || auto[k] || '';
  const mudar = (k: string) => (v: string) => {
    // Digitou a corrente à mão com o alicate ligado: vale o que o técnico digitou.
    if (k === 'corrente' && amperes !== null) definirCorrenteNoDiagnostico(false);
    setC((x) => ({ ...x, [k]: v }));
  };

  const num = (k: string) => lerNumero(campo(k));
  // Só no modo automático o motor de hipóteses roda a cada leitura; nos outros, a conta é só de medição (SA, SR, faixas, alarmes).
  const resultado = calcularResultado(cfg, perfil, c, auto, contestacao, modo === 'automatico');
  // Modo manual: o diagnóstico do momento do pedido; só é refeito quando o técnico pede de novo ou contesta.
  const diagPedido = useMemo(() => (modo === 'manual' && pedido ? diagnosticarContestado(perfil, pedido, contestacao) : null),
    [modo, pedido, contestacao, perfil]);

  const faltam = OBRIGATORIOS.filter((o) => num(o.k) === undefined).length;
  const arEstimado = !c.tArCondensador && auto.tArCondensador !== undefined;
  // Com relato do cliente, as leituras que ajudam a confirmar as causas dele sobem para o topo.
  const doRelato = relato ? camposDoSintoma(relato, perfil).filter((k) => EXTRAS.some((e) => e.k === k)) : [];
  const idsRec = [...new Set([...doRelato, ...recomendadas(perfil)])].slice(0, Math.max(6, Math.min(8, doRelato.length)));
  const rec = idsRec.map((k) => EXTRAS.find((e) => e.k === k)!);
  const outras = EXTRAS.filter((e) => !idsRec.includes(e.k));
  const preenchidas = (lista: typeof EXTRAS) => lista.filter((e) => (c[e.k] ?? '') !== '').length;

  const campoExtra = (e: (typeof EXTRAS)[number]) => (
    <CampoNumero formato="linha" rotulo={e.rotulo} unidade={e.unidade} valor={c[e.k] ?? ''} onValor={mudar(e.k)}
      ajuda={e.k === 'corrente' && amperes !== null ? 'Ao vivo do alicate. Digite para usar outro valor.' : e.ajuda} negativo={e.unidade !== 'A'} aoExplicar={COMO_MEDIR[e.k] ? () => setExplicar(e.k) : undefined}
      sugestao={auto[e.k] ? { valor: auto[e.k], origem: `Previsão do tempo às ${arExterno!.hora} (estimado)` } : undefined} />
  );

  const lado = (titulo: string, classe: string, nota: string, ks: [string, string], esclarecer?: { termo: string; aoAbrir: () => void }) => (
    <section class={`lado ${classe}`}>
      <div class="lado-topo">
        <span class="lado-marca" aria-hidden="true" />
        <h2>{titulo}</h2>
        {esclarecer && (
          <button type="button" class="campo-explicar" onClick={esclarecer.aoAbrir}
            aria-label={`O que é ${titulo.toLowerCase()}: ${esclarecer.termo}`}>?</button>
        )}
      </div>
      <div class="lado-campos">
        {ks.map((k) => {
          const o = OBRIGATORIOS.find((x) => x.k === k)!;
          return <CampoNumero rotulo={CURTOS[k]} unidade={o.tipo === 'p' ? uni : '°C'} valor={c[k] ?? ''} onValor={mudar(k)}
            aoExplicar={() => setExplicar(k)} rodape={o.tipo === 'p' ? linhaSat(cfg, c[k] ?? '', k === 'pBaixa' ? 'baixa' : 'alta') : ''} />;
        })}
      </div>
      <p class="lado-nota">{nota}</p>
    </section>
  );

  const fsa = resultado ? faixaSA(perfil, resultado.d.calculos) : null;
  const rotuloSA = fsa && fsa.origem === 'SA do evaporador' ? 'SA evaporador' : 'SA total';
  const escolherFoto = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = ''; // deixa escolher a mesma foto de novo
    if (f) setFoto(f);
  };
  const botaoFoto = (rotulo: string, icone: 'camera' | 'galeria', classe: string, camera: boolean) => (
    <label class={`botao ${classe} foto-escolher`}>
      <Icone nome={icone} />{rotulo}
      <input type="file" accept="image/*" capture={camera ? 'environment' : undefined} class="so-leitor" onChange={escolherFoto} />
    </label>
  );

  // Sem as quatro leituras não há resultado: a tela de resultado fecha sozinha.
  useEffect(() => { if (resultadoAberto && !resultado) fecharResultado(); }, [resultadoAberto, resultado === null]);

  if (resultadoAberto && resultado) {
    const motor = modo === 'automatico' ? 'completo' : modo === 'instrumentacao' ? 'desligado' : diagPedido ? 'completo' : 'pedir';
    const mostrado = diagPedido && pedido ? { d: comMedicaoAtual(diagPedido, resultado.d), l: pedido } : resultado;
    const desatualizado = modo === 'manual' && !!pedido && JSON.stringify(pedido) !== JSON.stringify(resultado.l);
    return (
      <>
        <ResultadoDiagnostico {...mostrado} perfilId={perfil.id} cfg={cfg} arEstimado={arEstimado ? arExterno : null} continuo
          relato={relato ? { rotulo: relato.rotulo, falhas: falhasDoSintoma(relato, perfil), aoVer: () => setFolhaSintoma(true) } : undefined}
          contestacao={contestacao} aoContestar={setContestacao}
          motor={motor} desatualizado={desatualizado} aoDiagnosticar={modo === 'manual' ? () => setPedido(resultado.l) : undefined} />
        <section class="cartao fechar-servico">
          <h2 class="cartao-titulo">Antes de fechar o serviço</h2>
          <p class="nota ajuda">Faltou alguma leitura ou quer conferir de novo? Volte às leituras: tudo que você digitou continua lá.</p>
          <button type="button" class="botao botao-principal" onClick={fecharResultado}>Medir mais</button>
        </section>
        {fimResultado}
        {relato && <FolhaSintoma aberta={folhaSintoma} sintoma={relato} perfil={perfil} aoFechar={() => setFolhaSintoma(false)} />}
      </>
    );
  }

  return (
    <>
      {topo}
      <SeletorModoDiagnostico compacto />
      {/* Recolhido por padrão; o conteúdo continua montado (o <details> só esconde), então a conexão automática dos instrumentos segue igual. */}
      <Expansivel classe="cartao foto-entrada" titulo="Ler do manifold digital" resumo={bt.estado === 'lendo' ? 'Ao vivo' : undefined}>
        <p class="nota ajuda">Tire uma foto do visor, escolha na galeria o print da tela do app do manifold ou leia direto pelo Bluetooth, e o app preenche pressões e temperaturas.</p>
        <div class="foto-entrada-botoes">
          {botaoFoto('Tirar foto', 'camera', 'botao-principal', true)}
          {botaoFoto('Da galeria', 'galeria', 'botao-secundario', false)}
          {comBluetooth && (
            <button type="button" class="botao botao-secundario foto-bluetooth" onClick={() => setFolhaBt(true)}>
              <Icone nome="bluetooth" />{bt.estado === 'lendo' ? 'Bluetooth: ao vivo' : 'Ler pelo Bluetooth (Elitech)'}
            </button>
          )}
        </div>
        {comBluetooth && <BarraInstrumentos />}
        {camposBt && (
          <p class="nota ajuda">Ao vivo: os campos abaixo se atualizam sozinhos a cada segundo.</p>
        )}
      </Expansivel>
      {/* O aviso de erro do Bluetooth fica fora do card para não ficar escondido quando ele está recolhido. */}
      {comBluetooth && bt.estado === 'erro' && bt.erro && bt.leitura && (
        <p class="foto-aviso" role="alert"><Icone nome="alerta" />{bt.erro}</p>
      )}
      {camposBt && <PainelManifold cfg={cfg} fluido={fluido} />}
      {comBluetooth && (
        <ManifoldBluetooth cfg={cfg} aberta={folhaBt} aoFechar={() => setFolhaBt(false)} fluido={fluido} />
      )}
      <FotoManifold cfg={cfg} arquivo={foto} aoFechar={() => setFoto(null)} aoTrocarFluido={(id) => fluido.aoMudar({ fluido: id, fluidoManual: false })}
        aoPreencher={(campos) => { setC((x) => ({ ...x, ...campos })); setFoto(null); }} />

      {lado('Baixa pressão', 'lado-baixa', `${OBRIGATORIOS[0].ajuda}; temperatura ${OBRIGATORIOS[1].ajuda.toLowerCase()}.`, ['pBaixa', 'tSuccao'], { termo: 'linha de sucção', aoAbrir: () => setFolhaBaixa(true) })}
      {lado('Alta pressão', 'lado-alta', `${OBRIGATORIOS[2].ajuda}; temperatura na ${OBRIGATORIOS[3].ajuda.toLowerCase()}.`, ['pAlta', 'tLiquido'], { termo: 'linha de líquido', aoAbrir: () => setFolhaAlta(true) })}

      {modo !== 'instrumentacao' && (
        <>
          <CartaoSintoma atual={relato} aoAbrirLista={() => setFolhaRelato(true)}
            aoVer={() => setFolhaSintoma(true)} aoLimpar={() => setSintoma(undefined)} />
          <FolhaEscolhaRelato aberta={folhaRelato} aoFechar={() => setFolhaRelato(false)}
            aoEscolher={(s) => { setSintoma(s.id); setFolhaRelato(false); setFolhaSintoma(true); }} />
          <FolhaSintoma aberta={folhaSintoma} sintoma={relato} perfil={perfil} aoFechar={() => setFolhaSintoma(false)} />
        </>
      )}

      <section class="cartao cartao-lista">
        <h2 class="cartao-titulo">{relato ? 'Leituras que ajudam neste relato' : 'Leituras que ajudam neste sistema'}</h2>
        {rec.map(campoExtra)}
        <Expansivel titulo="Outras leituras" resumo={`${preenchidas(outras)} de ${outras.length}`}>
          {outras.map(campoExtra)}
        </Expansivel>
      </section>
      <Folha aberta={folhaBaixa} titulo="Linha de sucção" aoFechar={() => setFolhaBaixa(false)} rotuloFechar="Entendi">
        <div class="como-medir">
          <p class="como-medir-oque">Baixa pressão é o lado da linha de sucção: a tubulação mais grossa, que volta para o compressor. No split, é a linha grossa, na válvula de serviço da condensadora.</p>
          <p class="como-medir-oque">É nesse trecho que se lê a pressão (manômetro azul) e a Temp. sucção, a cerca de 15 cm antes do compressor.</p>
        </div>
      </Folha>
      <Folha aberta={folhaAlta} titulo="Linha de líquido" aoFechar={() => setFolhaAlta(false)} rotuloFechar="Entendi">
        <div class="como-medir">
          <p class="como-medir-oque">Alta pressão é o lado da linha de líquido: a tubulação mais fina, que sai do condensador (ou do tanque de líquido). No split, é a linha fina, na válvula de serviço da condensadora.</p>
          <p class="como-medir-oque">É nesse trecho que se lê a pressão (manômetro vermelho) e a Temp. líquido, na saída do condensador, antes do filtro secador.</p>
        </div>
      </Folha>
      <ComoMedirFolha leitura={explicar} rotulo={[...OBRIGATORIOS, ...EXTRAS].find((e) => e.k === explicar)?.rotulo ?? ''}
        aoFechar={() => setExplicar(null)} />

      <Expansivel classe="cartao" titulo="Protocolo em 8 passos">
        <ol class="passos">{PASSOS.map((p) => <li>{p}</li>)}</ol>
      </Expansivel>

      {!resultado && <p class="nota ajuda centro espera">Preencha as quatro leituras do manifold para ver o resultado.</p>}

      <button type="button" class={`barra-resultado ${resultado ? 'completa' : ''}`} onClick={abrirResultado} disabled={!resultado}
        aria-label={resultado ? 'Ver o resultado completo' : `Faltam ${faltam} de 4 leituras`}>
        {resultado && fsa ? (
          <>
            <Mostrador rotulo={rotuloSA} valor={fsa.valor} unidade="K" faixa={fsa.faixa} estado={resultado.d.indicadores.sa} />
            <Mostrador rotulo="Sub-resfr." valor={resultado.d.calculos.sr} unidade="K" faixa={perfil.sr} estado={resultado.d.indicadores.sr} />
            <span class="barra-resultado-seta"><Icone nome="direita" /></span>
          </>
        ) : (
          <span class="barra-resultado-falta">
            <span class="pontos-progresso" aria-hidden="true">
              {OBRIGATORIOS.map((o) => <span class={num(o.k) !== undefined ? 'cheio' : ''} />)}
            </span>
            Faltam {faltam} de 4 leituras
          </span>
        )}
      </button>
    </>
  );
}
