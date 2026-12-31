import { faixaSA, type Falha, type Leituras, type Indicadores } from '../core/diagnostico';
import { CONTESTACAO_VAZIA, diagnosticarContestado, type Contestacao, type DiagnosticoContestado } from '../core/contestacao';
import { useState } from 'preact/hooks';
import { FolhaContestar, NOMES_INDICADOR } from './Contestar';
import { fluido } from '../core/saturacao';
import type { Perfil } from '../core/perfis';
import type { Config } from './config';
import { Cartao, fmt } from './campos';
import { EXPLICACAO_INDICE, estiloBarraIndice, rotuloIndice } from '../core/indiceHeuristico';
import { Mostrador } from './comp/Mostrador';
import { EtiquetaEstado } from './comp/EtiquetaEstado';
import { Expansivel } from './comp/Expansivel';
import { Icone } from './comp/Icone';
import type { ArExterno } from './automatico';
import { CicloFrigorifico } from './comp/CicloFrigorifico';
import { componentesDaFalha } from './ciclo';
import { SimuladorDiagnosticoAdiado } from './simulador/adiado';

const NOMES = NOMES_INDICADOR;

/** Todas as grandezas calculadas, com a faixa de referência: [nome, valor, faixa]. */
export function grandezasDe(perfil: Perfil, l: Leituras, k: DiagnosticoContestado['calculos']): [string, string, string][] {
  const fsa = faixaSA(perfil, k);
  const mistura = fluido(l.fluido).tipo === 'mistura';
  return [
    [mistura ? 'Evaporação (orvalho)' : 'Evaporação', `${fmt(k.tEvap)} °C`, ''],
    [mistura ? 'Condensação (bolha / orvalho)' : 'Condensação', mistura ? `${fmt(k.tCondBolha)} / ${fmt(k.tCondOrvalho)} °C` : `${fmt(k.tCondBolha)} °C`, ''],
    ['SA total no compressor', `${fmt(k.saTotal)} K`, perfil.expansao === 'capilar' ? fsa.origem : textoFaixa(perfil.saTotal)],
    ...(k.saEvap !== null ? [['SA do evaporador', `${fmt(k.saEvap)} K`, textoFaixa(perfil.saEvap)] as [string, string, string]] : []),
    ...(k.saLinha !== null ? [['Ganho na linha de sucção', `${fmt(k.saLinha)} K`, ''] as [string, string, string]] : []),
    ['Sub-resfriamento', `${fmt(k.sr)} K`, textoFaixa(perfil.sr)],
    ...(k.ctoa !== null ? [['CTOA (condensação − ar)', `${fmt(k.ctoa)} K`, textoFaixa(perfil.ctoa)] as [string, string, string]] : []),
    ...(k.approach !== null ? [['Approach de líquido', `${fmt(k.approach)} K`, '3 a 6 (modernos)'] as [string, string, string]] : []),
    ...(k.dtd !== null ? [['DTD (ar − evaporação)', `${fmt(k.dtd)} K`, textoFaixa(perfil.dtd)] as [string, string, string]] : []),
    ...(k.dtAr !== null ? [['Queda de temp. do ar', `${fmt(k.dtAr)} K`, textoFaixa(perfil.dtAr)] as [string, string, string]] : []),
    ...(k.saDescarga !== null ? [['SA de descarga', `${fmt(k.saDescarga)} K`, ''] as [string, string, string]] : []),
    ...(k.correnteRel !== null ? [['Corrente / placa', `${fmt(k.correnteRel * 100, 0)} %`, '60 a 100 (a confirmar)'] as [string, string, string]] : []),
  ];
}

/** O que ainda falta medir para o diagnóstico ficar mais seguro. */
export function faltamParaSeguranca(i: Indicadores): string[] {
  const faltam: string[] = [];
  if (i.pBaixa === null) faltam.push('ar de retorno (para avaliar a pressão de baixa)');
  if (i.pAlta === null) faltam.push('ar de entrada do condensador (para avaliar a pressão de alta)');
  if (i.corrente === null) faltam.push('corrente e corrente de placa');
  return faltam;
}

/** Linha das grandezas → indicador que ela alimenta (para riscar a leitura duvidosa). */
export const INDICADOR_DA_GRANDEZA: Record<string, keyof Indicadores> = {
  'SA total no compressor': 'sa', 'SA do evaporador': 'sa', 'Sub-resfriamento': 'sr', 'CTOA (condensação − ar)': 'pAlta',
  'DTD (ar − evaporação)': 'pBaixa', 'Queda de temp. do ar': 'dtAr', 'Corrente / placa': 'corrente',
};

export const textoFaixa = (f: [number, number] | null) => (f ? `${fmt(f[0])} a ${fmt(f[1])}` : '—');

interface Props {
  d: DiagnosticoContestado;
  l: Leituras;
  perfilId: string;
  cfg: Config;
  /** Preenchido quando o ar externo veio da previsão do tempo, e não de medição. */
  arEstimado: ArExterno | null;
  /** Na tela de resultado, o painel dos mostradores continua o painel azul do topo. */
  continuo?: boolean;
  /** O que o cliente relatou: marca as hipóteses que combinam e dá acesso às causas do relato. */
  relato?: { rotulo: string; falhas: Set<string>; aoVer: () => void };
  /** O que o técnico contestou; com aoContestar, cada hipótese ganha o botão Contestar. */
  contestacao?: Contestacao;
  aoContestar?: (c: Contestacao) => void;
  /**
   * Quanto do diagnóstico aparece. 'completo' (padrão): hipóteses, contestar, simulador, tudo.
   * 'pedir': modo manual, ainda sem diagnóstico pedido (só medições e o botão Diagnosticar).
   * 'desligado': modo Instrumentação (só medições e alarmes).
   */
  motor?: 'completo' | 'pedir' | 'desligado';
  /** Modo manual: roda (ou atualiza) o diagnóstico com as leituras de agora. */
  aoDiagnosticar?: () => void;
  /** Modo manual: as leituras mudaram desde o diagnóstico que o técnico pediu. */
  desatualizado?: boolean;
}

export function ResultadoDiagnostico({ d, l, perfilId, cfg, arEstimado, continuo = false, relato, contestacao, aoContestar, motor = 'completo', aoDiagnosticar, desatualizado = false }: Props) {
  const comMotor = motor === 'completo';
  const k = d.calculos;
  const perfil = cfg.perfis.find((p) => p.id === perfilId)!;
  const [contestando, setContestando] = useState<Falha | null>(null);
  // Sem contestação: o que as leituras sozinhas dizem (para a folha mostrar por que o app sugeriu).
  const original = d.contestado ? diagnosticarContestado(perfil, l, null) : d;
  const fora = new Set(d.foraDaConta);
  const fsa = faixaSA(perfil, k);
  const faixa = textoFaixa;
  const linhas = grandezasDe(perfil, l, k);
  const conhecidos = (Object.keys(d.indicadores) as (keyof Indicadores)[]).filter((x) => d.indicadores[x] !== null);
  const faltam = faltamParaSeguranca(d.indicadores);

  const rotuloSA = fsa.origem === 'SA do evaporador' ? 'SA do evaporador' : 'Superaquecimento';
  const outros = conhecidos.filter((x) => x !== 'sa' && x !== 'sr');
  const principal = comMotor && !d.normal && d.hipoteses.length > 0 ? d.hipoteses[0] : null;
  const ciclo = principal ? componentesDaFalha(principal.falha.id) : { partes: [], onde: '' };

  return (
    <div class="resultado" id="resultado">
      <section class={`painel-resultado${continuo ? ' continuo' : ''}`} aria-label="Superaquecimento e sub-resfriamento">
        <div class="painel-mostradores">
          <Mostrador tamanho="grande" rotulo={rotuloSA} valor={fsa.valor} unidade="K" faixa={fsa.faixa} estado={d.indicadores.sa}
            legenda={fora.has('sa') ? 'duvidosa, fora da conta' : fsa.faixa ? `faixa ${faixa(fsa.faixa)}` : undefined} />
          <Mostrador tamanho="grande" rotulo="Sub-resfriamento" valor={k.sr} unidade="K" faixa={perfil.sr} estado={d.indicadores.sr}
            legenda={fora.has('sr') ? 'duvidosa, fora da conta' : perfil.sr ? `faixa ${faixa(perfil.sr)}` : undefined} />
        </div>
        {outros.length > 0 && (
          <div class="indicadores">
            {outros.map((x) => <EtiquetaEstado estado={d.indicadores[x]!} nome={NOMES[x]} />)}
          </div>
        )}
      </section>

      {k.avisosLeitura.length > 0 && (
        <div class="alerta atencao" role="status">
          <Icone nome="alerta" />
          <div>{k.avisosLeitura.map((a) => <p>{a}</p>)}</div>
        </div>
      )}

      {d.alertas.map((a) => (
        <div class={`alerta ${a.nivel}`} role="status">
          <Icone nome="alerta" />
          <p>{a.texto}</p>
        </div>
      ))}

      {comMotor && d.normal && (
        <div class="veredito ok">
          <span class="veredito-icone"><Icone nome="ok" espessura={3} /></span>
          <div>
            <h2>Leituras dentro das faixas</h2>
            <p>Dentro das faixas do tipo de sistema escolhido.{faltam.length > 0 ? ` Para mais segurança, informe: ${faltam.join('; ')}.` : ''}</p>
          </div>
        </div>
      )}

      {comMotor && d.estabilizando && (
        <div class="alerta atencao" role="status">
          <Icone nome="alerta" />
          <p>O sistema ainda está estabilizando: espere firmar e confira as leituras de novo antes de mexer na carga.</p>
        </div>
      )}

      {comMotor && d.rebates.length > 0 && (
        <div class="alerta atencao rebate" role="status">
          <Icone nome="alerta" />
          <div>{d.rebates.map((r) => <p>{r}</p>)}</div>
        </div>
      )}

      {motor === 'pedir' && aoDiagnosticar && (
        <Cartao titulo="Diagnóstico">
          <div class="diag-sob-demanda">
            <p class="nota">Modo manual: o diagnóstico só roda quando você pedir. As medições e os alarmes acima já estão calculados.</p>
            <button type="button" class="botao botao-principal" onClick={aoDiagnosticar}>Diagnosticar</button>
          </div>
        </Cartao>
      )}

      {motor === 'completo' && aoDiagnosticar && desatualizado && (
        <div class="alerta atencao" role="status">
          <Icone nome="alerta" />
          <div class="diag-sob-demanda">
            <p>As leituras mudaram desde que você pediu o diagnóstico. O que está abaixo é do momento do pedido.</p>
            <button type="button" class="botao botao-secundario" onClick={aoDiagnosticar}>Atualizar diagnóstico</button>
          </div>
        </div>
      )}

      {comMotor && (!d.normal || d.hipoteses.length > 0) && (
        <Cartao titulo={d.normal ? 'Confirmado em campo' : 'Hipóteses de diagnóstico'}>
          {d.hipoteses.length === 0 && <p>{d.descartadas.length > 0 ? 'Nenhuma outra falha da tabela explica as leituras. Confira as leituras; a causa pode estar fora do ciclo.' : 'O padrão não bate com nenhuma falha da tabela. Confira as leituras e complete as extras.'}</p>}
          {d.hipoteses.map((h, i) => (
            <div class="hipotese">
              <div class="hipotese-topo">
                <span class="hipotese-posicao">{i + 1}</span>
                <h3>{h.falha.nome}</h3>
                <span class="hipotese-pontos" title={EXPLICACAO_INDICE}>{rotuloIndice(h.pontuacao)}</span>
              </div>
              {h.confirmada && <span class="hipotese-relato"><Icone nome="ok" tamanho={14} espessura={3} />Confirmado em campo</span>}
              {relato?.falhas.has(h.falha.id) && <span class="hipotese-relato"><Icone nome="ok" tamanho={14} espessura={3} />Combina com o relato do cliente</span>}
              <span class="hipotese-barra" aria-hidden="true"><span style={estiloBarraIndice(h.pontuacao)} /></span>
              {h.contrariam.length > 0 && <p class="nota">Não combina: {h.contrariam.map((x) => NOMES[x].toLowerCase()).join(', ')}.</p>}
              {h.motivos.filter((m) => m.efeito !== 'confirma').map((m) => (
                <p class="nota hipotese-motivo">{m.efeito === 'reforca' ? 'Sobe' : 'Desce'}: {m.texto.charAt(0).toLowerCase()}{m.texto.slice(1)}.</p>
              ))}
              <Expansivel titulo="Como confirmar" aberto={i === 0}>
                <p>{h.falha.confirmar}</p>
              </Expansivel>
              {aoContestar && (
                <button type="button" class="botao botao-secundario hipotese-contestar" onClick={() => setContestando(h.falha)}>Contestar</button>
              )}
            </div>
          ))}
          {d.hipoteses.length > 0 && <p class="nota hipotese-indice">{EXPLICACAO_INDICE}</p>}
          {d.foraDaConta.length > 0 && <p class="nota">Fora da conta (duvidosas): {d.foraDaConta.map((x) => NOMES[x].toLowerCase()).join(', ')}.</p>}
          {faltam.length > 0 && <p class="nota">Para um diagnóstico mais seguro, informe: {faltam.join('; ')}.</p>}
        </Cartao>
      )}

      {comMotor && d.descartadas.length > 0 && (
        <Cartao titulo="Descartadas por você">
          {d.descartadas.map((x) => (
            <div class="descartada">
              <div>
                <strong>{x.falha.nome}</strong>
                <p class="nota">{x.motivos.map((m) => m.texto).join('; ')}.</p>
              </div>
              {aoContestar && <button type="button" class="botao botao-texto" onClick={() => setContestando(x.falha)}>Rever</button>}
            </div>
          ))}
        </Cartao>
      )}

      {comMotor && aoContestar && (
        <FolhaContestar falha={contestando} aoFechar={() => setContestando(null)} perfil={perfil} original={original} atual={d}
          contestacao={contestacao ?? CONTESTACAO_VAZIA} aoMudar={aoContestar} l={l} relato={relato?.rotulo} arEstimado={!!arEstimado} />
      )}

      {comMotor && relato && (
        <section class="cartao sintoma-cartao escolhido">
          <span class="sintoma-rotulo">Relato do cliente</span>
          <strong class="sintoma-nome">{relato.rotulo}</strong>
          <p class="nota ajuda">
            {d.normal
              ? 'O ciclo está dentro das faixas: a causa do relato pode estar fora dele (dreno, elétrica, ventilação, uso). Veja a lista de causas.'
              : d.hipoteses.some((h) => relato.falhas.has(h.falha.id))
                ? 'As hipóteses marcadas acima combinam com o que o cliente contou.'
                : 'Nenhuma hipótese das leituras está entre as causas comuns deste relato. Confira as leituras e as outras causas.'}
          </p>
          <button type="button" class="botao botao-secundario sintoma-ver" onClick={relato.aoVer}>
            Causas e o que medir primeiro<Icone nome="direita" tamanho={18} />
          </button>
        </section>
      )}

      {comMotor && <SimuladorDiagnosticoAdiado perfil={perfil} leituras={l} cfg={cfg} />}

      <Cartao titulo={principal ? 'Onde olhar no sistema' : 'Ciclo do sistema'}>
        <CicloFrigorifico expansao={perfil.expansao} suspeitos={ciclo.partes}
          valores={{ evaporacao: `Evap. ${fmt(k.tEvap)} °C`, condensacao: `Cond. ${fmt(k.tCondBolha)} °C`, sa: `SA ${fmt(fsa.valor)} K`, sr: `SR ${fmt(k.sr)} K` }}
          descricao={principal
            ? `Ciclo frigorífico com ${principal.falha.nome.toLowerCase()} marcado em vermelho. ${ciclo.onde}`
            : 'Ciclo frigorífico: compressor, condensador, filtro secador, expansão e evaporador.'} />
        {principal
          ? <p class="ciclo-legenda"><span class="ciclo-ponto suspeito" aria-hidden="true" /><span><strong>{principal.falha.nome}:</strong> {ciclo.onde}</span></p>
          : <p class="nota ajuda">Linha vermelha: lado de alta. Linha azul: lado de baixa. Nenhuma peça suspeita.</p>}
      </Cartao>

      {arEstimado && (
        <p class="nota-estimado"><Icone nome="sol" tamanho={16} />Ar externo estimado pela previsão do tempo ({fmt(arEstimado.valor)} °C às {arEstimado.hora}). Meça à sombra para confirmar o CTOA e a pressão de alta.</p>
      )}

      <section class="cartao cartao-lista">
        <h2 class="cartao-titulo">Todas as grandezas</h2>
        <dl class="grandezas">
          {linhas.map(([a, b, c]) => (
            <div class={`grandeza${fora.has(INDICADOR_DA_GRANDEZA[a]) ? ' fora-da-conta' : ''}`}>
              <dt>{a}{c && <span class="grandeza-faixa">{c}</span>}{fora.has(INDICADOR_DA_GRANDEZA[a]) && <span class="grandeza-faixa">duvidosa, fora da conta</span>}</dt>
              <dd>{b}</dd>
            </div>
          ))}
        </dl>
      </section>

      {comMotor
        ? <p class="nota centro">Resultado provável. A decisão final é do técnico.</p>
        : <p class="nota centro">{motor === 'desligado' ? 'Modo Instrumentação: só medições e alarmes, sem sugestão de falha.' : 'Medições e alarmes calculados das leituras.'}</p>}
    </div>
  );
}
