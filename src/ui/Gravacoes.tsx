/**
 * Aparelhos › Gravações: o que o manifold e o vacuômetro mediram, gravado sozinho desde que conectaram até desconectarem.
 */
import { useEffect, useState } from 'preact/hooks';
import {
  casasDaUnidade, duracaoS, faixa, fmtDuracao, instrumentosDa, psiPara, tabelaDaGravacao, textoDaGravacao, ultimaLeitura,
  type Gravacao, type PontoManifold, type PontoVacuometro,
} from '../core/gravacao';
import { UNIDADES, type UnidadePressao } from '../core/unidades';
import { fmt } from './campos';
import { Folha } from './comp/Folha';
import { Icone } from './comp/Icone';
import {
  anotarGravacao, apagarGravacao, dispensarAviso, encerrarGravacao, gravarDeNovo, ligarGravacaoAutomatica, salvarGravacaoAgora, useGravacoes, verificarAgora,
} from './gravacoes';
import { desconectarManifold } from './ManifoldBluetooth';
import { desconectarVacuometro } from './VacuometroTesto';
import { INTERVALO_VERIFICACAO_S, problemasDe, type ItemAviso, type Verificacao } from '../core/avisosGravacao';

const NOME: Record<string, string> = { manifold: 'Manifold', vacuometro: 'Vacuômetro' };

function quando(ms: number): string {
  return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/** Caminho SVG de uma série, com um corte onde faltou leitura (a conexão caiu). */
function caminho(ts: readonly number[], vs: readonly (number | null)[], x: (t: number) => number, y: (v: number) => number, salto: number): string {
  let d = '', solto = true;
  vs.forEach((v, i) => {
    if (v === null || (i > 0 && ts[i] - ts[i - 1] > salto)) solto = true;
    if (v === null) return;
    d += `${solto ? 'M' : 'L'}${x(ts[i]).toFixed(1)},${y(v).toFixed(1)}`;
    solto = false;
  });
  return d;
}

const L = 320, A = 130, MX = 40, MY = 10;

/** Pressões de alta e de baixa ao longo do tempo, na unidade do app. */
function GraficoManifold({ pts, passo, u }: { pts: readonly PontoManifold[]; passo: number; u: UnidadePressao }) {
  if (pts.length < 2) return null;
  const c = casasDaUnidade(u);
  const ts = pts.map((p) => p[0]);
  const baixa = pts.map((p) => psiPara(p[1], u)), alta = pts.map((p) => psiPara(p[2], u));
  const todos = [...baixa, ...alta].filter((v): v is number => v !== null);
  if (todos.length === 0) return null;
  const lo0 = Math.min(...todos), hi0 = Math.max(...todos);
  const folga = Math.max((hi0 - lo0) * 0.08, 0.5);
  const lo = lo0 - folga, hi = hi0 + folga;
  const t0 = ts[0], t1 = Math.max(ts[ts.length - 1], t0 + 1);
  const x = (t: number) => MX + ((t - t0) / (t1 - t0)) * (L - MX - 4);
  const y = (v: number) => MY + (1 - (v - lo) / (hi - lo)) * (A - 2 * MY);
  const rot = UNIDADES.find((x) => x.id === u)?.rotulo ?? u;
  return (
    <figure class="grav-grafico">
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Pressões do manifold em ${fmtDuracao(t1 - t0)}`}>
        <path d={caminho(ts, alta, x, y, passo * 4)} class="grav-linha grav-linha-alta" />
        <path d={caminho(ts, baixa, x, y, passo * 4)} class="grav-linha grav-linha-baixa" />
        <text x={MX - 4} y={MY + 8} class="grav-texto" text-anchor="end">{fmt(hi, c)}</text>
        <text x={MX - 4} y={A - MY} class="grav-texto" text-anchor="end">{fmt(lo, c)}</text>
      </svg>
      <figcaption><span class="grav-legenda grav-legenda-alta">alta</span> <span class="grav-legenda grav-legenda-baixa">baixa</span> · {rot} · {fmtDuracao(t1 - t0)}</figcaption>
    </figure>
  );
}

/** Curva do vácuo em escala logarítmica (como se lê vácuo). */
function GraficoVacuo({ pts, passo }: { pts: readonly PontoVacuometro[]; passo: number }) {
  const validos = pts.map((p) => p[1]).filter((v): v is number => v !== null);
  if (pts.length < 2 || validos.length === 0) return null;
  const ts = pts.map((p) => p[0]);
  const lo = Math.log10(Math.max(10, Math.min(...validos) * 0.8)), hi = Math.log10(Math.min(20000, Math.max(...validos) * 1.25));
  const t0 = ts[0], t1 = Math.max(ts[ts.length - 1], t0 + 1);
  const x = (t: number) => MX + ((t - t0) / (t1 - t0)) * (L - MX - 4);
  const y = (m: number) => MY + (1 - (Math.log10(Math.max(m, 10)) - lo) / Math.max(hi - lo, 0.01)) * (A - 2 * MY);
  return (
    <figure class="grav-grafico">
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Curva do vácuo em ${fmtDuracao(t1 - t0)}`}>
        <path d={caminho(ts, pts.map((p) => p[1]), x, y, passo * 4)} class="grav-linha grav-linha-vacuo" />
        <text x={MX - 4} y={MY + 8} class="grav-texto" text-anchor="end">{Math.round(10 ** hi).toLocaleString('pt-BR')}</text>
        <text x={MX - 4} y={A - MY} class="grav-texto" text-anchor="end">{Math.round(10 ** lo).toLocaleString('pt-BR')}</text>
      </svg>
      <figcaption>Vácuo em mícrons (escala log) · {fmtDuracao(t1 - t0)}</figcaption>
    </figure>
  );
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
      <GraficoManifold pts={g.manifold} passo={g.passo} u={u} />
      <GraficoVacuo pts={g.vacuometro} passo={g.passo} />
      <Numeros g={g} u={u} />
    </>
  );
}

const MARCA: Record<ItemAviso['nivel'], string> = { problema: '!', atencao: '!', ok: '✓' };

/** Os itens de uma verificação: ! vermelho = possível problema, ! amarelo = atenção, ✓ = tudo certo. */
export function ItensAviso({ itens }: { itens: readonly ItemAviso[] }) {
  return (
    <ul class="grav-avisos">
      {itens.map((i) => (
        <li class={`grav-aviso-item nivel-${i.nivel}`}>
          <span class="grav-marca" aria-label={i.nivel === 'ok' ? 'Tudo certo' : i.nivel === 'problema' ? 'Possível problema' : 'Atenção'}>{MARCA[i.nivel]}</span>
          <span><small>{NOME[i.instrumento]}</small>{i.texto}</span>
        </li>
      ))}
    </ul>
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

export function Gravacoes({ unidade }: { unidade: UnidadePressao }) {
  const { lista, atual, automatica, pausado } = useGravacoes();
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [msg, setMsg] = useState('');
  const [obs, setObs] = useState('');
  useAgora(!!atual);
  const aberta = lista.find((g) => g.id === abertaId) ?? null;
  const abrir = (g: Gravacao | null) => { setAbertaId(g?.id ?? null); setObs(g?.obs ?? ''); setConfirmarApagar(false); setMsg(''); };
  const texto = aberta ? textoDaGravacao(aberta, unidade) : '';
  const compartilhar = typeof navigator.share === 'function';

  return (
    <>
      <section class="cartao">
        <label class="grav-chave">
          <input type="checkbox" checked={automatica} onChange={(e) => ligarGravacaoAutomatica((e.target as HTMLInputElement).checked)} />
          <span>
            <strong>Gravar sozinho</strong>
            <small>Ao conectar o manifold ou o vacuômetro, o app começa a gravar as leituras. Ao desconectar, salva aqui. Se a conexão cair e voltar em até 2 minutos, continua na mesma gravação.</small>
          </span>
        </label>
      </section>

      {atual && (
        <section class="cartao grav-atual" aria-live="polite">
          <h2 class="cartao-titulo"><span class="grav-ponto" aria-hidden="true" />Gravando agora</h2>
          <p class="nota">
            Desde {new Date(atual.inicio).toLocaleTimeString('pt-BR', { timeStyle: 'short' })} · {fmtDuracao(Math.max(0, (Date.now() - atual.inicio) / 1000))}
            {instrumentosDa(atual).length > 0 && <> · {instrumentosDa(atual).map((i) => NOME[i]).join(' e ')}</>}
            {' '}· um ponto a cada {atual.passo} s
          </p>
          <Graficos g={atual} u={unidade} />
          <p class="nota ajuda">A cada 5 minutos o app olha as leituras e mostra na tela os possíveis problemas. Próxima verificação em {fmtDuracao(Math.max(0, (atual.avisos.at(-1)?.t ?? 0) + INTERVALO_VERIFICACAO_S - (Date.now() - atual.inicio) / 1000))}.</p>
          <button type="button" class="botao botao-texto" onClick={verificarAgora}>Verificar agora</button>
          <HistoricoAvisos g={atual} />
          <button type="button" class="botao botao-principal largura-toda" onClick={encerrarGravacao}>
            <Icone nome="ok" />Parar de gravar e salvar
          </button>
          <p class="nota ajuda">Os instrumentos continuam conectados; a próxima gravação começa quando você conectar de novo ou tocar em Gravar de novo. Para encerrar tudo, use Encerrar atendimento na barra de baixo.</p>
          <button type="button" class="botao botao-secundario largura-toda" onClick={salvarGravacaoAgora}>Salvar e começar outra</button>
          <p class="nota ajuda">Separa um serviço do outro sem parar de gravar.</p>
        </section>
      )}

      {!atual && pausado && (
        <section class="cartao">
          <h2 class="cartao-titulo">Gravação encerrada</h2>
          <p class="nota">Salva na lista abaixo. Os instrumentos continuam conectados, mas o app não está gravando.</p>
          <button type="button" class="botao botao-secundario largura-toda" onClick={gravarDeNovo}><span class="grav-ponto" aria-hidden="true" />Gravar de novo</button>
        </section>
      )}

      {lista.length === 0 && !atual && (
        <section class="cartao">
          <h2 class="cartao-titulo">Nenhuma gravação ainda</h2>
          <p class="nota">Conecte o manifold ou o vacuômetro (em Ao vivo ou Vacuômetro). A gravação aparece aqui quando você desconectar.</p>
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
                <button type="button" class="atendimento" onClick={() => abrir(g)}>
                  <span class="atendimento-topo">
                    <strong>{g.obs.trim() || instrumentosDa(g).map((i) => NOME[i]).join(' e ')}</strong>
                    <small>{quando(g.inicio)}</small>
                  </span>
                  <span class="atendimento-sub">
                    {fmtDuracao(duracaoS(g))}{g.obs.trim() ? ` · ${instrumentosDa(g).map((i) => NOME[i]).join(' e ')}` : ''}{g.fluido ? ` · ${g.fluido}` : ''}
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
          <p class="nota ajuda">Se o espaço do celular encher, as gravações mais antigas saem primeiro.</p>
        </>
      )}

      <Folha aberta={!!aberta} titulo="Gravação" aoFechar={() => abrir(null)} rotuloFechar="Fechar">
        {aberta && (
          <>
            <p class="nota">
              {quando(aberta.inicio)} até {new Date(aberta.fim ?? ultimaLeitura(aberta)).toLocaleTimeString('pt-BR', { timeStyle: 'short' })} · {fmtDuracao(duracaoS(aberta))}
              {aberta.fluido ? ` · gás no manifold: ${aberta.fluido}` : ''}
            </p>
            <Graficos g={aberta} u={unidade} />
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
                onClick={async () => setMsg(await copiar(tabelaDaGravacao(aberta, unidade), 'Tabela copiada: cole numa planilha (uma leitura por linha).'))}>
                Copiar tabela
              </button>
            </div>
            {msg && <p class="nota dados-msg" role="status">{msg}</p>}
            <div class="atendimento-apagar">
              {confirmarApagar ? (
                <>
                  <span>Apagar esta gravação do celular?</span>
                  <button type="button" class="botao botao-perigo" onClick={() => { apagarGravacao(aberta.id); abrir(null); }}>Apagar</button>
                  <button type="button" class="botao botao-secundario" onClick={() => setConfirmarApagar(false)}>Não</button>
                </>
              ) : (
                <button type="button" class="botao botao-texto perigo" onClick={() => setConfirmarApagar(true)}><Icone nome="limpar" tamanho={18} />Apagar gravação</button>
              )}
            </div>
          </>
        )}
      </Folha>
    </>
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
          <p class="nota ajuda">São sinais para conferir, não um laudo. Confirme no Diagnóstico antes de mexer no sistema.</p>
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
  useEffect(() => {
    if (!avisoNovo || n > 0) return;
    const id = setTimeout(dispensarAviso, 8000);
    return () => clearTimeout(id);
  }, [avisoNovo]);
  useEffect(() => {
    if (avisoNovo && n > 0) try { navigator.vibrate?.([200, 100, 200]); } catch { /* sem vibração */ }
  }, [avisoNovo]);
  if (!avisoNovo) return null;
  const graves = avisoNovo.itens.filter((i) => i.nivel === 'problema').length;
  // O mais grave primeiro: possível problema, depois atenção, depois o que está certo.
  const ordem = { problema: 0, atencao: 1, ok: 2 } as const;
  const itens = [...avisoNovo.itens].sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
  const mostrar = detalhe ? itens : itens.filter((i) => i.nivel !== 'ok').slice(0, 1);
  return (
    <div class={`grav-alerta ${graves > 0 ? 'nivel-problema' : n > 0 ? 'nivel-atencao' : 'nivel-ok'}`} role="alert">
      <div class="grav-alerta-topo">
        <span class="grav-alerta-icone" aria-hidden="true">{n > 0 ? '!' : '✓'}</span>
        <strong>{n > 0 ? `${n === 1 ? 'Possível problema' : `${n} possíveis problemas`} nos últimos 5 min` : 'Verificação de 5 min: tudo certo'}</strong>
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
}

/**
 * Barra fixa acima da navegação, em todas as telas, enquanto a coleta está gravando:
 * "Gravando · 12 min" e o botão Encerrar atendimento (para a gravação, salva e desconecta os instrumentos).
 */
export function BarraColeta({ aoVerGravacoes, aoSalvarDiagnostico }: PropsBarraColeta) {
  const { atual, lista } = useGravacoes();
  const [folha, setFolha] = useState<'fechada' | 'confirmar' | 'pronto'>('fechada');
  const [idSalva, setIdSalva] = useState<string | null>(null);
  useAgora(!!atual);
  const visivel = !!atual;
  useEffect(() => {
    document.body.classList.toggle('gravando', visivel);
    return () => document.body.classList.remove('gravando');
  }, [visivel]);

  const encerrar = async (desconectar: boolean) => {
    const id = atual?.id;
    encerrarGravacao();
    if (desconectar) { await desconectarManifold(); await desconectarVacuometro(); }
    setFolha('pronto');
    setIdSalva(id ?? null);
  };
  const gravada = idSalva ? lista.find((g) => g.id === idSalva) ?? null : null;

  const ultima = atual ? [...atual.avisos].reverse().find((v) => v.itens.length > 0) ?? null : null;
  const n = problemasDe(ultima);
  return (
    <>
      {atual && (
        <div class="grav-barra" role="region" aria-label="Coleta de dados">
          <span class="grav-barra-texto">
            <span class="grav-ponto" aria-hidden="true" />
            <span><strong>Gravando</strong> · {fmtDuracao(Math.max(0, (Date.now() - atual.inicio) / 1000))}{n > 0 && <span class="grav-barra-avisos"> · ! {n}</span>}</span>
          </span>
          <button type="button" class="botao grav-barra-botao" onClick={() => setFolha('confirmar')}>Encerrar atendimento</button>
        </div>
      )}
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
              {gravada ? `Gravação salva em Aparelhos › Gravações (${fmtDuracao(duracaoS(gravada))}).` : 'A coleta foi encerrada. Foi curta demais (menos de 10 segundos) para virar gravação.'}
            </p>
            {gravada && (
              <button type="button" class="botao botao-principal largura-toda" onClick={() => { setFolha('fechada'); aoVerGravacoes(); }}>
                Ver a gravação
              </button>
            )}
            {aoSalvarDiagnostico && (
              <>
                <button type="button" class="botao botao-secundario largura-toda grav-folha-botao" onClick={() => { setFolha('fechada'); aoSalvarDiagnostico(); }}>
                  Salvar também as leituras do Diagnóstico
                </button>
                <p class="nota ajuda">O Diagnóstico tem leituras na tela. Salve como atendimento para abrir de novo depois.</p>
              </>
            )}
          </>
        )}
      </Folha>
    </>
  );
}
