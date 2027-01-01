/**
 * Aparelhos › Gravações: o que o manifold e o vacuômetro mediram, gravado sozinho desde que conectaram até desconectarem.
 */
import { comCaminho } from './caminhos';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  casasDaUnidade, duracaoS, faixa, fmtDuracao, fmtRelogio, gasDaGravacao, instrumentosDa, psiPara, tabelaDaGravacao, textoDaGravacao, ultimaLeitura,
  type Gravacao,
} from '../core/gravacao';
import { GraficosDaGravacao, TabelaDatalog } from './GravacaoGraficos';
import { CampoNumero, lerNumero } from './campos';
import { UNIDADES, type UnidadePressao } from '../core/unidades';
import { fmt } from './campos';
import { Folha } from './comp/Folha';
import { TemperaturaInterna } from './relatorio/TemperaturaInterna';
import { Icone } from './comp/Icone';
import {
  anotarGravacao, anotarTemperaturaCamara, apagarGravacao, dispensarAviso, encerrarGravacao, gravarDeNovo, ligarGravacaoAutomatica, salvarGravacaoAgora, useGravacoes, verificarAgora,
} from './gravacoes';
import { desconectarManifold } from './ManifoldBluetooth';
import { desconectarVacuometro } from './VacuometroTesto';
import { desconectarAlicate } from './AlicateBluetooth';
import { INTERVALO_VERIFICACAO_S, ehDiagnostico, problemasDe, problemasOperacionais, sugestoesDeDiagnostico, type ItemAviso, type Verificacao } from '../core/avisosGravacao';

const NOME: Record<string, string> = { manifold: 'Manifold', vacuometro: 'Vacuômetro', alicate: 'Alicate' };

function quando(ms: number): string {
  return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/** Menor, maior e último de cada leitura. */
function Numeros({ g, u }: { g: Gravacao; u: UnidadePressao }) {
  const c = casasDaUnidade(u);
  const rot = UNIDADES.find((x) => x.id === u)?.rotulo ?? u;
  const linhas: { nome: string; f: ReturnType<typeof faixa>; conv: (v: number) => number; casas: number; uni: string }[] = [];
  if (g.manifold.length > 0) {
    const p = (v: number) => psiPara(v, u)!;
    linhas.push({ nome: 'Baixa', f: faixa(g.manifold.map((x) => x[1])), conv: p, casas: c, uni: rot });
    linhas.push({ nome: 'Alta', f: faixa(g.manifold.map((x) => x[2])), conv: p, casas: c, uni: rot });
    linhas.push({ nome: 'Pinça baixa', f: faixa(g.manifold.map((x) => x[3])), conv: (v) => v, casas: 1, uni: '°C' });
    linhas.push({ nome: 'Pinça alta', f: faixa(g.manifold.map((x) => x[4])), conv: (v) => v, casas: 1, uni: '°C' });
  }
  if (g.vacuometro.length > 0) {
    linhas.push({ nome: 'Vácuo', f: faixa(g.vacuometro.map((x) => x[1])), conv: (v) => v, casas: 0, uni: 'µ' });
    linhas.push({ nome: 'Ar', f: faixa(g.vacuometro.map((x) => x[3])), conv: (v) => v, casas: 1, uni: '°C' });
  }
  if (g.alicate?.length) linhas.push({ nome: 'Corrente', f: faixa(g.alicate.map((x) => x[1])), conv: (v) => v, casas: 2, uni: 'A' });
  if (g.camara.length > 0) linhas.push({ nome: 'Câmara', f: faixa(g.camara.map((x) => x[1])), conv: (v) => v, casas: 1, uni: '°C' });
  const mostrar = linhas.filter((l) => l.f);
  if (mostrar.length === 0) return null;
  return (
    <table class="grav-tabela">
      <thead><tr><th /><th>Menor</th><th>Maior</th><th>Última</th></tr></thead>
      <tbody>
        {mostrar.map((l) => (
          <tr>
            <th scope="row">{l.nome} <small>{l.uni}</small></th>
            <td>{fmt(l.conv(l.f!.menor), l.casas)}</td>
            <td>{fmt(l.conv(l.f!.maior), l.casas)}</td>
            <td>{fmt(l.conv(l.f!.ultimo), l.casas)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Graficos({ g, u }: { g: Gravacao; u: UnidadePressao }) {
  return (
    <>
      <GraficosDaGravacao g={g} u={u} />
      <Numeros g={g} u={u} />
    </>
  );
}

const MARCA: Record<ItemAviso['nivel'], string> = { problema: '!', atencao: '!', ok: '✓' };

function ListaAviso({ itens }: { itens: readonly ItemAviso[] }) {
  return (
    <ul class="grav-avisos">
      {itens.map((i) => (
        <li class={`grav-aviso-item nivel-${i.nivel}`}>
          <span class="grav-marca" aria-label={i.nivel === 'ok' ? 'Tudo certo' : i.nivel === 'problema' ? 'Possível problema' : 'Atenção'}>{MARCA[i.nivel]}</span>
          <span><small>{NOME[i.instrumento]}</small>{comCaminho(i.texto)}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Os itens de uma verificação: ! vermelho = possível problema, ! amarelo = atenção, ✓ = tudo certo.
 * Os alarmes e limites vêm primeiro; o que o motor de diagnóstico sugere fica num bloco à parte, para não se misturar com eles.
 */
export function ItensAviso({ itens }: { itens: readonly ItemAviso[] }) {
  const sugestoes = itens.filter(ehDiagnostico);
  if (sugestoes.length === 0) return <ListaAviso itens={itens} />;
  const alarmes = itens.filter((i) => !ehDiagnostico(i));
  return (
    <>
      {alarmes.length > 0 && <ListaAviso itens={alarmes} />}
      <div class="grav-sugestao" role="group" aria-label="Sugestão do diagnóstico">
        <span class="grav-sugestao-titulo">Sugestão do diagnóstico</span>
        <ListaAviso itens={sugestoes} />
      </div>
    </>
  );
}

/** Todas as verificações da gravação, da mais nova para a mais antiga. */
function HistoricoAvisos({ g }: { g: Gravacao }) {
  const lista = g.avisos.filter((v) => v.itens.length > 0).slice().reverse();
  if (lista.length === 0) return null;
  return (
    <details class="grav-historico" open={problemasDe(lista[0]) > 0}>
      <summary>Verificações a cada 5 minutos ({lista.length})</summary>
      {lista.map((v) => (
        <div class="grav-verificacao">
          <strong>{new Date(g.inicio + v.t * 1000).toLocaleTimeString('pt-BR', { timeStyle: 'short' })} · {fmtDuracao(v.t)} de gravação</strong>
          <ItensAviso itens={v.itens} />
        </div>
      ))}
    </details>
  );
}

async function copiar(texto: string, ok: string): Promise<string> {
  try { await navigator.clipboard.writeText(texto); return ok; } catch { return 'Não deu para copiar neste celular.'; }
}

/** Relógio que anda enquanto grava (a duração muda mesmo sem leitura nova). */
function useAgora(ativo: boolean): number {
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    if (!ativo) return;
    const id = setInterval(() => setAgora(Date.now()), 5000);
    return () => clearInterval(id);
  }, [ativo]);
  return agora;
}

/** A gravação em andamento muda a cada segundo; os gráficos e a tabela só se refazem a cada `ms`. */
function useCongelado<T>(valor: T | null, ms = 5000): T | null {
  const ref = useRef<{ v: T | null; em: number }>({ v: valor, em: 0 });
  const agora = Date.now();
  if (valor === null) ref.current = { v: null, em: 0 };
  else if (ref.current.v === null || agora - ref.current.em >= ms) ref.current = { v: valor, em: agora };
  return ref.current.v;
}

/** Campo para anotar à mão a temperatura de dentro da câmara; cada anotação entra no datalog, na tabela e no gráfico. */
export function CamaraAnotar({ atual, aoAnotar }: { atual: Gravacao; aoAnotar?: () => void }) {
  const [texto, setTexto] = useState('');
  const [msg, setMsg] = useState('');
  const ultima = atual.camara.at(-1) ?? null;
  const valor = lerNumero(texto);
  const anotar = () => {
    if (valor === undefined) return;
    if (anotarTemperaturaCamara(valor)) {
      setMsg(`Anotado: ${fmt(valor)} °C`);
      setTexto('');
      aoAnotar?.();
    } else setMsg('Não está gravando agora.');
  };
  return (
    <div class="grav-camara">
      <CampoNumero rotulo="Temperatura dentro da câmara" unidade="°C" valor={texto} onValor={(v) => { setTexto(v); setMsg(''); }}
        formato="linha" sequencia={false} ajuda={ultima ? `Última: ${fmt(ultima[1])} °C, há ${fmtDuracao((Date.now() - atual.inicio) / 1000 - ultima[0])}` : 'Leia o termômetro da câmara e anote'} />
      <button type="button" class="botao botao-principal largura-toda" disabled={valor === undefined} onClick={anotar}>
        <Icone nome="ok" />Anotar agora
      </button>
      {msg && <p class="nota dados-msg" role="status">{msg}</p>}
      {atual.camara.length > 0 && (
        <ul class="grav-camara-lista">
          {[...atual.camara].reverse().slice(0, 8).map((p) => (
            <li><span>{fmtRelogio(p[0])}</span><strong>{fmt(p[1])} °C</strong></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Gravacoes({ unidade, aoSalvarVisita }: { unidade: UnidadePressao; aoSalvarVisita: () => void }) {
  const { lista, atual, automatica, carregada } = useGravacoes();
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const aberta = lista.find((g) => g.id === abertaId) ?? null;

  return (
    <>
      <section class="cartao">
        <label class="grav-chave">
          <input type="checkbox" checked={automatica} onChange={(e) => ligarGravacaoAutomatica((e.target as HTMLInputElement).checked)} />
          <span>
            <strong>Gravar sozinho</strong>
            <small>Ao conectar o manifold, o vacuômetro ou o alicate (com corrente na garra), o app começa a gravar as leituras. Ao desconectar, salva aqui. Se a conexão cair e voltar em até 2 minutos, continua na mesma gravação.</small>
          </span>
        </label>
      </section>

      <GravandoAgora unidade={unidade} />

      {!atual && <TemperaturaInterna />}
      <button type="button" class="botao botao-secundario largura-toda" onClick={aoSalvarVisita}>Salvar visita</button>

      {!carregada && lista.length === 0 && !atual && <p class="nota">Carregando as gravações…</p>}

      {carregada && lista.length === 0 && !atual && (
        <section class="cartao">
          <h2 class="cartao-titulo">Nenhuma gravação ainda</h2>
          <p class="nota">Conecte o manifold, o vacuômetro ou o alicate. A gravação aparece aqui quando você desconectar.</p>
        </section>
      )}

      {lista.length > 0 && (
        <>
          <p class="introducao">{lista.length === 1 ? '1 gravação salva neste celular.' : `${lista.length} gravações salvas neste celular.`}</p>
          <div class="atendimentos">
            {lista.map((g) => {
              const v = faixa(g.vacuometro.map((p) => p[1]));
              const b = faixa(g.manifold.map((p) => p[1])), a = faixa(g.manifold.map((p) => p[2]));
              const c = casasDaUnidade(unidade);
              return (
                <button type="button" class="atendimento" onClick={() => setAbertaId(g.id)}>
                  <span class="atendimento-topo">
                    <strong>{g.obs.trim() || instrumentosDa(g).map((i) => NOME[i]).join(' e ')}</strong>
                    <small>{quando(g.inicio)}</small>
                  </span>
                  <span class="atendimento-sub">
                    {fmtDuracao(duracaoS(g))}{g.obs.trim() ? ` · ${instrumentosDa(g).map((i) => NOME[i]).join(' e ')}` : ''}{gasDaGravacao(g) ? ` · ${gasDaGravacao(g)}` : ''}{g.deOutroCelular && ' · de outro celular'}
                  </span>
                  {(b || a) && (
                    <span class="atendimento-resultado">
                      Baixa {b ? `${fmt(psiPara(b.ultimo, unidade), c)}` : '—'} · Alta {a ? `${fmt(psiPara(a.ultimo, unidade), c)}` : '—'} {UNIDADES.find((x) => x.id === unidade)?.rotulo} (no fim)
                    </span>
                  )}
                  {g.avisos.some((v) => problemasDe(v) > 0) && (
                    <span class="atendimento-resultado falha">! {g.avisos.reduce((n, v) => n + problemasDe(v), 0)} avisos nas verificações</span>
                  )}
                  {g.vacuometro.length > 0 && (
                    <span class="atendimento-resultado">{v ? `Vácuo: menor ${Math.round(v.menor).toLocaleString('pt-BR')} µ` : 'Vácuo acima de 20.000 µ'}</span>
                  )}
                </button>
              );
            })}
          </div>
          <p class="nota ajuda">Cada gravação guarda uma leitura por segundo, do começo ao fim, e fica no celular até você apagar. Elas não vão na cópia de dados: mande a tabela ou o resumo de cada uma.</p>
        </>
      )}

      <FolhaGravacao aberta={aberta} unidade={unidade} aoFechar={() => setAbertaId(null)} />
    </>
  );
}

/** A gravação em andamento: gráficos, temperatura da câmara, tabela, verificações e parar de gravar. Encerrada, oferece gravar de novo. */
export function GravandoAgora({ unidade, ondeFica = 'na lista abaixo', encerrarFica = 'Encerrar atendimento na barra de baixo' }: {
  unidade: UnidadePressao;
  /** Onde a gravação encerrada fica guardada e onde se encerra tudo (mudam no tema Manifold). */
  ondeFica?: string; encerrarFica?: string;
}) {
  const { atual, pausado } = useGravacoes();
  const vivo = useCongelado(atual);
  useAgora(!!atual);
  return (
    <>
      {atual && (
        <section class="cartao grav-atual" aria-live="polite">
          <h2 class="cartao-titulo"><span class="grav-ponto" aria-hidden="true" />Gravando agora</h2>
          <p class="nota">
            Desde {new Date(atual.inicio).toLocaleTimeString('pt-BR', { timeStyle: 'short' })} · {fmtDuracao(Math.max(0, (Date.now() - atual.inicio) / 1000))}
            {instrumentosDa(atual).length > 0 && <> · {instrumentosDa(atual).map((i) => NOME[i]).join(' e ')}</>}
            {' '}· uma leitura por segundo
          </p>
          {vivo && <Graficos g={vivo} u={unidade} />}
          <CamaraAnotar atual={atual} />
          {vivo && (
            <details class="grav-datalog-aberto">
              <summary>Datalog até agora (tabela)</summary>
              <TabelaDatalog g={vivo} u={unidade} />
            </details>
          )}
          {/* As verificações olham só o manifold e o vacuômetro. */}
          {atual.manifold.length + atual.vacuometro.length > 0 && (<>
            <p class="nota ajuda">A cada 5 minutos o app olha as leituras e mostra na tela os possíveis problemas. Próxima verificação em {fmtDuracao(Math.max(0, (atual.avisos.at(-1)?.t ?? 0) + INTERVALO_VERIFICACAO_S - (Date.now() - atual.inicio) / 1000))}.</p>
            <button type="button" class="botao botao-texto" onClick={verificarAgora}>Verificar agora</button>
            <HistoricoAvisos g={atual} />
          </>)}
          <button type="button" class="botao botao-principal largura-toda" onClick={encerrarGravacao}>
            <Icone nome="ok" />Parar de gravar e salvar
          </button>
          <p class="nota ajuda">Os instrumentos continuam conectados; a próxima gravação começa quando você conectar de novo ou tocar em Gravar de novo. Para encerrar tudo, use {encerrarFica}.</p>
          <button type="button" class="botao botao-secundario largura-toda" onClick={salvarGravacaoAgora}>Salvar e começar outra</button>
          <p class="nota ajuda">Separa um serviço do outro sem parar de gravar.</p>
        </section>
      )}

      {!atual && pausado && (
        <section class="cartao">
          <h2 class="cartao-titulo">Gravação encerrada</h2>
          <p class="nota">Salva {ondeFica}. Os instrumentos continuam conectados, mas o app não está gravando.</p>
          <button type="button" class="botao botao-secundario largura-toda" onClick={gravarDeNovo}><span class="grav-ponto" aria-hidden="true" />Gravar de novo</button>
        </section>
      )}
    </>
  );
}

/** Uma gravação salva: gráficos, datalog, verificações, anotação, mandar e apagar. */
export function FolhaGravacao({ aberta, unidade, aoFechar }: { aberta: Gravacao | null; unidade: UnidadePressao; aoFechar: () => void }) {
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [msg, setMsg] = useState('');
  const [obs, setObs] = useState('');
  useEffect(() => { setObs(aberta?.obs ?? ''); setConfirmarApagar(false); setMsg(''); }, [aberta?.id]);
  const texto = aberta ? textoDaGravacao(aberta, unidade) : '';
  const compartilhar = typeof navigator.share === 'function';
  return (
    <Folha aberta={!!aberta} titulo="Gravação" aoFechar={aoFechar} rotuloFechar="Fechar">
      {aberta && (
        <>
          <p class="nota">
            {quando(aberta.inicio)} até {new Date(aberta.fim ?? ultimaLeitura(aberta)).toLocaleTimeString('pt-BR', { timeStyle: 'short' })} · {fmtDuracao(duracaoS(aberta))}
            {gasDaGravacao(aberta) ? ` · gás: ${gasDaGravacao(aberta)}` : ''}
          </p>
          <Graficos g={aberta} u={unidade} />
          <TabelaDatalog g={aberta} u={unidade} />
          <HistoricoAvisos g={aberta} />
          <label class="campo-livre">
            <span>Local ou observação</span>
            <input type="text" value={obs} placeholder="Ex.: Padaria Central, câmara de congelados"
              onInput={(e) => setObs((e.target as HTMLInputElement).value)} onBlur={() => anotarGravacao(aberta.id, obs.trim())} />
          </label>
          <div class="dados-acoes">
            <a class="botao botao-secundario" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener">
              <Icone nome="enviar" />WhatsApp
            </a>
            {compartilhar && (
              <button type="button" class="botao botao-secundario"
                onClick={() => navigator.share({ title: 'Gravação dos instrumentos', text: texto }).catch(() => undefined)}>Compartilhar</button>
            )}
            <button type="button" class="botao botao-secundario" onClick={async () => setMsg(await copiar(texto, 'Resumo copiado.'))}>Copiar resumo</button>
            <button type="button" class="botao botao-secundario"
              onClick={async () => setMsg(await copiar(tabelaDaGravacao(aberta, unidade), 'Datalog copiado: cole numa planilha (uma linha por segundo).'))}>
              Copiar datalog
            </button>
            {compartilhar && (
              <button type="button" class="botao botao-secundario"
                onClick={() => navigator.share({ title: 'Datalog dos instrumentos', text: tabelaDaGravacao(aberta, unidade) }).catch(() => undefined)}>Mandar datalog</button>
            )}
          </div>
          {msg && <p class="nota dados-msg" role="status">{msg}</p>}
          <div class="atendimento-apagar">
            {confirmarApagar ? (
              <>
                <span>Apagar esta gravação do celular?</span>
                <button type="button" class="botao botao-perigo" onClick={() => { apagarGravacao(aberta.id); aoFechar(); }}>Apagar</button>
                <button type="button" class="botao botao-secundario" onClick={() => setConfirmarApagar(false)}>Não</button>
              </>
            ) : (
              <button type="button" class="botao botao-texto perigo" onClick={() => setConfirmarApagar(true)}><Icone nome="limpar" tamanho={18} />Apagar gravação</button>
            )}
          </div>
        </>
      )}
    </Folha>
  );
}

/** Aviso curto embaixo das luzes dos instrumentos: "Gravando · 12 min", com o ! da última verificação. */
export function AvisoGravando() {
  const { atual, pausado } = useGravacoes();
  const [aberto, setAberto] = useState(false);
  useAgora(!!atual);
  if (!atual && pausado) {
    return (
      <p class="grav-aviso" role="status">
        Gravação encerrada e salva.
        <button type="button" class="grav-encerrar" onClick={gravarDeNovo}>Gravar de novo</button>
      </p>
    );
  }
  if (!atual) return null;
  const ultima = [...atual.avisos].reverse().find((v) => v.itens.length > 0) ?? null;
  const n = problemasDe(ultima);
  return (
    <>
      <p class="grav-aviso" role="status">
        <span class="grav-ponto" aria-hidden="true" />Gravando · {fmtDuracao(Math.max(0, (Date.now() - atual.inicio) / 1000))}
        {ultima && (
          <button type="button" class={`grav-selo ${n > 0 ? 'com-problema' : 'tudo-certo'}`} onClick={() => setAberto(true)}>
            {n > 0 ? `! ${n === 1 ? '1 aviso' : `${n} avisos`}` : '✓ tudo certo'}
          </button>
        )}
      </p>
      <Folha aberta={aberto && !!ultima} titulo="Última verificação" aoFechar={() => setAberto(false)} rotuloFechar="Fechar">
        {ultima && <>
          <p class="nota">{new Date(atual.inicio + ultima.t * 1000).toLocaleTimeString('pt-BR', { timeStyle: 'short' })}, olhando os 5 minutos anteriores.</p>
          <ItensAviso itens={ultima.itens} />
          <p class="nota ajuda">{comCaminho('São sinais para conferir, não um laudo. Confirme no Diagnóstico antes de mexer no sistema.')}</p>
        </>}
      </Folha>
    </>
  );
}

/**
 * Aviso ao vivo, em qualquer tela: a cada 5 minutos com um instrumento conectado, sobe um cartão com os possíveis problemas.
 * Com algo a conferir, fica até tocar em Entendi; com tudo certo, some sozinho depois de alguns segundos.
 */
export function AlertaAoVivo() {
  const { avisoNovo } = useGravacoes();
  const [detalhe, setDetalhe] = useState(false);
  const n = problemasDe(avisoNovo);
  // Alarmes e limites chamam a atenção (vibram); a sugestão do diagnóstico aparece, mas sem vibrar.
  const alarmes = problemasOperacionais(avisoNovo);
  const sugestoes = sugestoesDeDiagnostico(avisoNovo);
  useEffect(() => {
    if (!avisoNovo || n > 0) return;
    const id = setTimeout(dispensarAviso, 8000);
    return () => clearTimeout(id);
  }, [avisoNovo]);
  useEffect(() => {
    if (avisoNovo && alarmes > 0) try { navigator.vibrate?.([200, 100, 200]); } catch { /* sem vibração */ }
  }, [avisoNovo]);
  if (!avisoNovo) return null;
  const graves = avisoNovo.itens.filter((i) => i.nivel === 'problema' && !ehDiagnostico(i)).length;
  // O mais grave primeiro: possível problema, depois atenção, depois o que está certo.
  const ordem = { problema: 0, atencao: 1, ok: 2 } as const;
  const itens = [...avisoNovo.itens].sort((a, b) => (ordem[a.nivel] + (ehDiagnostico(a) ? 10 : 0)) - (ordem[b.nivel] + (ehDiagnostico(b) ? 10 : 0)));
  const mostrar = detalhe ? itens : itens.filter((i) => i.nivel !== 'ok').slice(0, 1);
  const titulo = alarmes > 0
    ? `${alarmes === 1 ? 'Possível problema' : `${alarmes} possíveis problemas`} nos últimos 5 min`
    : sugestoes > 0 ? 'Verificação de 5 min: sugestão do diagnóstico' : 'Verificação de 5 min: tudo certo';
  return (
    <div class={`grav-alerta ${graves > 0 ? 'nivel-problema' : n > 0 ? 'nivel-atencao' : 'nivel-ok'}`} role="alert">
      <div class="grav-alerta-topo">
        <span class="grav-alerta-icone" aria-hidden="true">{n > 0 ? '!' : '✓'}</span>
        <strong>{titulo}</strong>
      </div>
      {(n > 0 || detalhe) && <ItensAviso itens={mostrar} />}
      <div class="grav-alerta-acoes">
        {!detalhe && avisoNovo.itens.length > mostrar.length && (
          <button type="button" class="botao botao-secundario" onClick={() => setDetalhe(true)}>Ver tudo ({avisoNovo.itens.length})</button>
        )}
        <button type="button" class="botao botao-principal" onClick={() => { setDetalhe(false); dispensarAviso(); }}>Entendi</button>
      </div>
    </div>
  );
}

interface PropsBarraColeta {
  /** Leva para Aparelhos › Gravações. */
  aoVerGravacoes: () => void;
  /** Abre "Salvar atendimento" do Diagnóstico; ausente quando não há leituras na tela. */
  aoSalvarDiagnostico?: () => void;
  /** Salvar a visita quando não há leitura digitada. */
  aoSalvarVisita?: () => void;
  /** Onde a gravação fica guardada, como o técnico acha (muda no tema Manifold). */
  ondeFica?: string;
  /** Tema Manifold: desenha a própria faixa no lugar desta barra; tocar nela abre as verificações e a câmara. */
  faixa?: (p: PropsFaixa) => ComponentChildren;
  /** Com `faixa`: abre a gravação em andamento (gráficos e tabela). */
  aoVerAtual?: () => void;
}

export interface PropsFaixa {
  /** Segundos de gravação. */
  segundos: number;
  /** Possíveis problemas na última verificação de 5 minutos. */
  avisos: number;
  abrir: () => void;
  encerrar: () => void;
}

/**
 * Barra fixa acima da navegação, em todas as telas, enquanto a coleta está gravando:
 * "Gravando · 12 min" e o botão Encerrar atendimento (para a gravação, salva e desconecta os instrumentos).
 */
export function BarraColeta({ aoVerGravacoes, aoSalvarDiagnostico, aoSalvarVisita, ondeFica = 'Aparelhos › Gravações', faixa: desenhar, aoVerAtual }: PropsBarraColeta) {
  const { atual, lista } = useGravacoes();
  const [folha, setFolha] = useState<'fechada' | 'confirmar' | 'pronto'>('fechada');
  const [idSalva, setIdSalva] = useState<string | null>(null);
  const [camaraAberta, setCamaraAberta] = useState(false);
  useAgora(!!atual);
  const visivel = !!atual;
  useEffect(() => {
    document.body.classList.toggle('gravando', visivel);
    return () => document.body.classList.remove('gravando');
  }, [visivel]);

  const encerrar = async (desconectar: boolean) => {
    const id = atual?.id;
    encerrarGravacao();
    if (desconectar) { await desconectarManifold(); await desconectarVacuometro(); await desconectarAlicate(); }
    setFolha('pronto');
    setIdSalva(id ?? null);
  };
  const gravada = idSalva ? lista.find((g) => g.id === idSalva) ?? null : null;

  const ultima = atual ? [...atual.avisos].reverse().find((v) => v.itens.length > 0) ?? null : null;
  const n = problemasDe(ultima);
  return (
    <>
      {atual && desenhar && desenhar({
        segundos: Math.max(0, (Date.now() - atual.inicio) / 1000), avisos: n, abrir: () => setCamaraAberta(true), encerrar: () => setFolha('confirmar'),
      })}
      {atual && !desenhar && (
        <div class="grav-barra" role="region" aria-label="Coleta de dados">
          <button type="button" class="grav-barra-texto" onClick={() => setCamaraAberta(true)} aria-label="Anotar a temperatura de dentro da câmara">
            <span class="grav-ponto" aria-hidden="true" />
            <span class="grav-barra-linhas">
              <span><strong>Gravando</strong> · {fmtDuracao(Math.max(0, (Date.now() - atual.inicio) / 1000))}{n > 0 && <span class="grav-barra-avisos"> · ! {n}</span>}</span>
              <small>{atual.camara.length > 0 ? `Câmara ${fmt(atual.camara[atual.camara.length - 1][1])} °C · anotar` : 'Anotar temperatura da câmara'}</small>
            </span>
          </button>
          <button type="button" class="botao grav-barra-botao" onClick={() => setFolha('confirmar')}>Encerrar atendimento</button>
        </div>
      )}
      <Folha aberta={camaraAberta && !!atual} titulo={desenhar ? 'Gravação' : 'Temperatura da câmara'} aoFechar={() => setCamaraAberta(false)} rotuloFechar="Fechar">
        {atual && (
          <>
            {desenhar && ultima && (
              <>
                <p class="nota">Verificação das {new Date(atual.inicio + ultima.t * 1000).toLocaleTimeString('pt-BR', { timeStyle: 'short' })}, olhando os 5 minutos anteriores.</p>
                <ItensAviso itens={ultima.itens} />
              </>
            )}
            {desenhar && aoVerAtual && (
              <button type="button" class="botao botao-secundario largura-toda" onClick={() => { setCamaraAberta(false); aoVerAtual(); }}>Ver gráficos e tabela</button>
            )}
            <p class="nota">Anote de vez em quando a temperatura que o termômetro da câmara mostra. Cada anotação entra no datalog, na tabela e no gráfico de temperaturas.</p>
            <CamaraAnotar atual={atual} aoAnotar={() => setCamaraAberta(false)} />
          </>
        )}
      </Folha>
      <Folha aberta={folha !== 'fechada'} titulo={folha === 'pronto' ? 'Atendimento encerrado' : 'Encerrar atendimento?'}
        aoFechar={() => setFolha('fechada')} rotuloFechar={folha === 'pronto' ? 'Pronto' : 'Cancelar'}>
        {folha === 'confirmar' && atual && (
          <>
            <p class="nota">
              Para a coleta de dados e salva a gravação: {fmtDuracao(Math.max(0, (Date.now() - atual.inicio) / 1000))} de{' '}
              {instrumentosDa(atual).map((i) => NOME[i].toLowerCase()).join(' e ') || 'leituras'}.
            </p>
            <button type="button" class="botao botao-principal largura-toda" onClick={() => void encerrar(true)}>
              <Icone nome="ok" />Encerrar e desconectar os instrumentos
            </button>
            <button type="button" class="botao botao-secundario largura-toda grav-folha-botao" onClick={() => void encerrar(false)}>
              Só parar de gravar (continuar vendo ao vivo)
            </button>
          </>
        )}
        {folha === 'pronto' && (
          <>
            <p class="nota">
              {gravada ? `Gravação salva em ${ondeFica} (${fmtDuracao(duracaoS(gravada))}).` : 'A coleta foi encerrada. Foi curta demais (menos de 10 segundos) para virar gravação.'}
            </p>
            {gravada && (
              <button type="button" class="botao botao-principal largura-toda" onClick={() => { setFolha('fechada'); aoVerGravacoes(); }}>
                Ver a gravação
              </button>
            )}
            {!aoSalvarDiagnostico && aoSalvarVisita && (
              <button type="button" class="botao botao-secundario largura-toda grav-folha-botao" onClick={() => { setFolha('fechada'); aoSalvarVisita(); }}>
                Salvar a visita
              </button>
            )}
            {aoSalvarDiagnostico && (
              <>
                <button type="button" class="botao botao-secundario largura-toda grav-folha-botao" onClick={() => { setFolha('fechada'); aoSalvarDiagnostico(); }}>
                  {comCaminho('Salvar também as leituras do Diagnóstico')}
                </button>
                <p class="nota ajuda">{comCaminho('O Diagnóstico tem leituras na tela. Salve como atendimento para abrir de novo depois.')}</p>
              </>
            )}
          </>
        )}
      </Folha>
    </>
  );
}
