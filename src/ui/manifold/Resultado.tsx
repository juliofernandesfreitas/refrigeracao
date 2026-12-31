/**
 * Tema Manifold › Resultado: a causa mais provável em destaque, SA e SR, como confirmar e o que mais pode ser.
 * As contas e as hipóteses são as mesmas do Resultado dos outros temas; aqui só muda a ordem e a forma.
 */
import { cls } from '../comp/familia';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { diagnosticarContestado, CONTESTACAO_VAZIA, type Contestacao, type DiagnosticoContestado } from '../../core/contestacao';
import type { Estado, Falha, Indicadores, Leituras } from '../../core/diagnostico';
import { fmt } from '../campos';
import { comCaminho } from '../caminhos';
import type { Config } from '../config';
import type { ArExterno } from '../automatico';
import { componentesDaFalha } from '../ciclo';
import { FolhaContestar, NOMES_INDICADOR } from '../Contestar';
import { INDICADOR_DA_GRANDEZA, faltamParaSeguranca, grandezasDe } from '../ResultadoDiagnostico';
import { SimuladorDiagnosticoAdiado } from '../simulador/adiado';
import { CicloFrigorifico } from '../comp/CicloFrigorifico';
import { Icone } from '../comp/Icone';
import { fmtN } from '../new/AoVivo';
import type { LadoMedido } from './contas';
import { Linha, Lista, ParSaSr, Situacao } from './pecas';

/** Bloco que abre no lugar. O conteúdo só é montado quando abre (o simulador é pesado). */
function Abre({ titulo, resumo, children }: { titulo: string; resumo?: string; children: () => ComponentChildren }) {
  const [aberto, setAberto] = useState(false);
  return (
    <details class={cls('mf-abre')} open={aberto} onToggle={(e) => setAberto((e.currentTarget as HTMLDetailsElement).open)}>
      <summary><span>{titulo}</span>{resumo && <small>{resumo}</small>}<Icone nome="direita" tamanho={18} /></summary>
      {aberto && <div class={cls('mf-abre-corpo')}>{children()}</div>}
    </details>
  );
}

const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

interface Props {
  d: DiagnosticoContestado;
  l: Leituras;
  cfg: Config;
  /** Os dois lados, com SA, SR e faixas. */
  lados: { baixa: LadoMedido; alta: LadoMedido };
  arEstimado: ArExterno | null;
  relato?: { rotulo: string; falhas: Set<string>; aoVer: () => void };
  contestacao?: Contestacao;
  aoContestar: (c: Contestacao) => void;
  /** 'pedir': modo manual, ainda sem diagnóstico pedido. 'desligado': modo Instrumentação. */
  motor: 'completo' | 'pedir' | 'desligado';
  aoDiagnosticar?: () => void;
  desatualizado: boolean;
  /** Comparação com a última visita do mesmo aparelho. */
  comparacao?: ComponentChildren;
  salvo: boolean;
  aoSalvar: () => void;
  abrirLeituras: () => void;
  /** Outro desenho para a conclusão com SA e SR. O resto da tela é o mesmo. */
  Topo?: (x: ConclusaoDoResultado) => ComponentChildren;
}
export interface ConclusaoDoResultado { cima: string; titulo: string; tom: 'ok' | 'fora' | 'medicao'; lados: Props['lados']; demais: { nome: string; estado: Estado }[] }

export function ResultadoManifold({ d, l, cfg, lados, arEstimado, relato, contestacao, aoContestar, motor, aoDiagnosticar, desatualizado, comparacao, salvo, aoSalvar, abrirLeituras, Topo }: Props) {
  const [contestando, setContestando] = useState<Falha | null>(null);
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const k = d.calculos;
  const comMotor = motor === 'completo';
  const primeira = comMotor && !d.normal ? d.hipoteses[0] : undefined;
  const outras = comMotor ? d.hipoteses.filter((h) => h !== primeira) : [];
  const faltam = faltamParaSeguranca(d.indicadores);
  const fora = new Set(d.foraDaConta);
  const nomes = (x: readonly (keyof Indicadores)[]) => x.map((i) => NOMES_INDICADOR[i].toLowerCase()).join(', ');
  const demais = (Object.keys(d.indicadores) as (keyof Indicadores)[]).filter((x) => d.indicadores[x] !== null && x !== 'sa' && x !== 'sr');
  const ciclo = primeira ? componentesDaFalha(primeira.falha.id) : { partes: [], onde: '' };

  const [cima, titulo] = !comMotor ? ['Medições', motor === 'desligado' ? 'Só medição e alarmes' : 'Leituras prontas']
    : primeira ? [primeira.confirmada ? 'Confirmado em campo' : 'Mais provável', primeira.falha.nome]
      : d.normal ? ['Resultado', 'Leituras dentro das faixas']
        : ['Resultado', 'Nenhuma falha da tabela combina'];

  const detalhes = (h: DiagnosticoContestado['hipoteses'][number]) => (
    <>
      {relato?.falhas.has(h.falha.id) && <p class={cls('mf-combina')}><Icone nome="ok" tamanho={16} espessura={3} />Combina com o relato do cliente</p>}
      {h.contrariam.length > 0 && <p class="nota">Não combina: {nomes(h.contrariam)}.</p>}
      {h.motivos.filter((m) => m.efeito !== 'confirma').map((m) => <p class="nota">{m.efeito === 'reforca' ? 'Sobe' : 'Desce'}: {minuscula(m.texto)}.</p>)}
    </>
  );

  return (
    <div class={cls('mf-resultado')}>
      {Topo ? <Topo cima={cima} titulo={titulo} tom={!comMotor ? 'medicao' : d.normal ? 'ok' : 'fora'} lados={lados} demais={demais.map((x) => ({ nome: NOMES_INDICADOR[x], estado: d.indicadores[x]! }))} /> : (
        <>
          <div>
            <p class="nota">{cima}</p>
            <h2 class={cls('mf-titular')}>{titulo}</h2>
          </div>
          <ParSaSr itens={(['baixa', 'alta'] as const).map((lado) => {
            const x = lados[lado];
            return {
              lado, rotulo: x.rotulo, valor: x.delta === null ? '–' : `${fmtN(x.delta)} K`, estado: x.estado,
              nota: x.duvidosa ? 'duvidosa, fora da conta' : x.faixa ? `faixa ${x.faixa.map((v) => fmtN(v, v % 1 === 0 ? 0 : 1)).join(' a ')}` : undefined,
            };
          })} />
          {demais.length > 0 && (
            <ul class={cls('mf-demais')}>{demais.map((x) => <li>{NOMES_INDICADOR[x]} <Situacao estado={d.indicadores[x]!} /></li>)}</ul>
          )}
        </>
      )}

      {motor === 'completo' && aoDiagnosticar && desatualizado && (
        <div class="alerta atencao" role="status">
          <Icone nome="alerta" />
          <div>
            <p>As leituras mudaram desde que você pediu o diagnóstico. O que está aqui é do momento do pedido.</p>
            <button type="button" class={cls('mf-sec larga')} onClick={aoDiagnosticar}>Atualizar diagnóstico</button>
          </div>
        </div>
      )}
      {k.avisosLeitura.length > 0 && <div class="alerta atencao" role="status"><Icone nome="alerta" /><div>{k.avisosLeitura.map((a) => <p>{a}</p>)}</div></div>}
      {d.alertas.map((a) => <div class={`alerta ${a.nivel}`} role="status"><Icone nome="alerta" /><p>{comCaminho(a.texto)}</p></div>)}
      {comMotor && d.estabilizando && (
        <div class="alerta atencao" role="status"><Icone nome="alerta" /><p>O sistema ainda está estabilizando: espere firmar e confira as leituras de novo antes de mexer na carga.</p></div>
      )}
      {comMotor && d.rebates.length > 0 && <div class="alerta atencao rebate" role="status"><Icone nome="alerta" /><div>{d.rebates.map((r) => <p>{r}</p>)}</div></div>}

      {motor === 'pedir' && aoDiagnosticar && (
        <>
          <p class="nota">Modo manual: o diagnóstico só roda quando você pedir. As medições e os alarmes já estão calculados.</p>
          <button type="button" class={cls('mf-acao centro')} onClick={aoDiagnosticar}>Diagnosticar</button>
        </>
      )}
      {primeira && (
        <section class={cls('mf-confirmar')}>
          <h3>Como confirmar</h3>
          <p>{primeira.falha.confirmar}</p>
          {detalhes(primeira)}
        </section>
      )}
      {comMotor && !d.normal && !primeira && (
        <p>{d.descartadas.length > 0 ? 'Confira as leituras; a causa pode estar fora do ciclo.' : 'Confira as leituras e complete as extras.'}</p>
      )}
      {comMotor && d.normal && <p>Dentro das faixas do tipo de sistema escolhido.</p>}

      {motor !== 'pedir' && <button type="button" class={cls('mf-acao centro')} onClick={aoSalvar}>{salvo ? 'Salvar alterações' : 'Salvar atendimento'}</button>}
      <div class={cls('mf-dupla')}>
        {primeira && <button type="button" class={cls('mf-sec')} onClick={() => setContestando(primeira.falha)}>Contestar</button>}
        {motor === 'pedir' && <button type="button" class={cls('mf-sec')} onClick={aoSalvar}>{salvo ? 'Salvar alterações' : 'Salvar atendimento'}</button>}
        <button type="button" class={cls('mf-sec')} onClick={abrirLeituras}>Medir mais</button>
      </div>
      {comMotor && faltam.length > 0 && <p class="nota">Para um resultado mais seguro, informe: {faltam.join('; ')}.</p>}
      {comMotor && d.foraDaConta.length > 0 && <p class="nota">Fora da conta (duvidosas): {nomes(d.foraDaConta)}.</p>}

      <Lista>
        {comMotor && relato && <Linha titulo="Relato do cliente" sub={d.normal
          ? 'O ciclo está nas faixas: a causa pode estar fora dele'
          : d.hipoteses.some((h) => relato.falhas.has(h.falha.id)) ? 'Combina com o resultado' : 'Não combina com o resultado'} valor={relato.rotulo} aoTocar={relato.aoVer} />}
        {outras.length > 0 && (
          <Abre titulo={d.normal ? 'Confirmado em campo' : 'Também pode ser'} resumo={outras.length === 1 ? '1 causa' : `${outras.length} causas`}>
            {() => outras.map((h) => (
              <section class={cls('mf-hipotese')}>
                <h3>{h.falha.nome}</h3>
                {h.confirmada && <p class={cls('mf-combina')}><Icone nome="ok" tamanho={16} espessura={3} />Confirmado em campo</p>}
                <p>{h.falha.confirmar}</p>
                {detalhes(h)}
                <button type="button" class={cls('mf-sec')} onClick={() => setContestando(h.falha)}>Contestar</button>
              </section>
            ))}
          </Abre>
        )}
        {comMotor && d.descartadas.length > 0 && (
          <Abre titulo="Descartadas por você" resumo={String(d.descartadas.length)}>
            {() => d.descartadas.map((x) => (
              <section class={cls('mf-hipotese')}>
                <h3>{x.falha.nome}</h3>
                <p class="nota">{x.motivos.map((m) => m.texto).join('; ')}.</p>
                <button type="button" class={cls('mf-sec')} onClick={() => setContestando(x.falha)}>Rever</button>
              </section>
            ))}
          </Abre>
        )}
        <Abre titulo="Ver no ciclo">
          {() => (
            <>
              <CicloFrigorifico expansao={perfil.expansao} suspeitos={ciclo.partes}
                valores={{ evaporacao: `Evap. ${fmt(k.tEvap)} °C`, condensacao: `Cond. ${fmt(k.tCondBolha)} °C`, sa: `SA ${fmt(lados.baixa.delta)} K`, sr: `SR ${fmt(k.sr)} K` }}
                descricao={primeira ? `Ciclo frigorífico com ${primeira.falha.nome.toLowerCase()} marcado em vermelho. ${ciclo.onde}` : 'Ciclo frigorífico: compressor, condensador, filtro secador, expansão e evaporador.'} />
              {primeira && <p>{ciclo.onde}</p>}
              {comMotor && <SimuladorDiagnosticoAdiado perfil={perfil} leituras={l} cfg={cfg} />}
            </>
          )}
        </Abre>
        <Abre titulo="Todas as grandezas">
          {() => (
            <dl class="grandezas">
              {grandezasDe(perfil, l, k).map(([a, b, c]) => {
                const riscada = fora.has(INDICADOR_DA_GRANDEZA[a]);
                return (
                  <div class={`grandeza${riscada ? ' fora-da-conta' : ''}`}>
                    <dt>{a}{c && <span class="grandeza-faixa">{c}</span>}{riscada && <span class="grandeza-faixa">duvidosa, fora da conta</span>}</dt>
                    <dd>{b}</dd>
                  </div>
                );
              })}
            </dl>
          )}
        </Abre>
      </Lista>
      {arEstimado && (
        <p class="nota-estimado"><Icone nome="sol" tamanho={16} />Ar externo estimado pela previsão do tempo ({fmt(arEstimado.valor)} °C às {arEstimado.hora}). Meça à sombra para confirmar a condensação e a pressão de alta.</p>
      )}
      {comparacao}
      {comMotor && <p class="nota">Resultado provável. A decisão final é do técnico.</p>}
      {comMotor && (
        <FolhaContestar falha={contestando} aoFechar={() => setContestando(null)} perfil={perfil} original={d.contestado ? diagnosticarContestado(perfil, l, null) : d}
          atual={d} contestacao={contestacao ?? CONTESTACAO_VAZIA} aoMudar={aoContestar} l={l} relato={relato?.rotulo} arEstimado={!!arEstimado} />
      )}
    </div>
  );
}
