import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Folha } from '../comp/Folha';
import { Icone } from '../comp/Icone';
import type { DadosLinkVisita } from '../linkProfundo';
import { entendeuAlgo, interpretarDitado, ouvir, pararDeOuvir } from '../ditado';
import {
  apagarVisita, diaDe, diaPorExtenso, duracao, guardarVisita, horaDe, instanteDe, linkMaps, linkWaze, minutosEntre, moverVisita,
  novaVisita, proximaOrdem, resumoDoDia, situacao, somarDias, tempoNoLocal, textoDoDia, visitasDoDia, type Visita,
} from '../agenda';

interface Props {
  agenda: Visita[];
  setAgenda: (f: (l: Visita[]) => Visita[]) => void;
  /** Dados de um link externo "Nova visita": abre o formulário preenchido (sem salvar) e depois é consumido. */
  link?: DadosLinkVisita | null;
  aoConsumirLink?: () => void;
}

async function copiar(texto: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(texto);
    return 'Texto copiado. Cole numa conversa ou nota.';
  } catch {
    return 'Não deu para copiar neste celular.';
  }
}

/** Relógio que anda a cada 30 s enquanto alguém está "no local", para o tempo contar sozinho na tela. */
function useAgora(ligado: boolean): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    if (!ligado) return;
    setAgora(new Date());
    const t = setInterval(() => setAgora(new Date()), 30000);
    const volta = () => { if (document.visibilityState === 'visible') setAgora(new Date()); };
    document.addEventListener('visibilitychange', volta);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', volta); };
  }, [ligado]);
  return agora;
}

/** Mais › Agenda do dia: visitas na ordem da rota, com Maps/Waze, chegada e saída e o tempo de cada serviço. */
export function Agenda({ agenda, setAgenda, link, aoConsumirLink }: Props) {
  const hoje = diaDe(new Date());
  const [dia, setDia] = useState(hoje);
  const [editando, setEditando] = useState<Visita | null>(null);
  /** Ao abrir a folha pelo botão de voz, já começa a escutar. */
  const [ditarAoAbrir, setDitarAoAbrir] = useState(false);
  const [msg, setMsg] = useState('');
  const visitas = visitasDoDia(agenda, dia);
  const agora = useAgora(visitas.some((v) => situacao(v) === 'no-local'));
  const r = resumoDoDia(visitas);
  const texto = textoDoDia(dia, visitas, agora);
  const compartilhar = typeof navigator.share === 'function';
  // A próxima da rota: a primeira que ainda não teve chegada (só faz sentido hoje).
  const proxima = dia === hoje ? visitas.find((v) => situacao(v) === 'pendente')?.id : undefined;

  // Link externo: abre "Nova visita" preenchida e consome o pedido, para girar a tela ou voltar não reabrir nem apagar edições.
  useEffect(() => {
    if (!link) return;
    const d = link.dia || dia;
    setDia(d);
    setMsg('');
    setEditando({ ...novaVisita(d, proximaOrdem(agenda, d)), cliente: link.cliente, endereco: link.endereco, servico: link.servico, hora: link.hora, obs: link.obs });
    aoConsumirLink?.();
  }, [link]);

  const trocar = (id: string, m: Partial<Visita>) =>
    setAgenda((l) => l.map((v) => (v.id === id ? { ...v, ...m, atualizado: new Date().toISOString() } : v)));
  const irPara = (d: string) => { setDia(d); setMsg(''); };

  return (
    <>
      <div class="agenda-dia" role="group" aria-label="Escolher o dia">
        <button type="button" class="botao-info" aria-label="Dia anterior" onClick={() => irPara(somarDias(dia, -1))}><Icone nome="esquerda" /></button>
        <div class="agenda-dia-nome">
          <strong>{dia === hoje ? 'Hoje' : dia === somarDias(hoje, 1) ? 'Amanhã' : dia === somarDias(hoje, -1) ? 'Ontem' : diaPorExtenso(dia).split(',')[0]}</strong>
          <small>{diaPorExtenso(dia)}</small>
        </div>
        <button type="button" class="botao-info" aria-label="Próximo dia" onClick={() => irPara(somarDias(dia, 1))}><Icone nome="direita" /></button>
      </div>
      {dia !== hoje && <button type="button" class="botao botao-texto agenda-hoje" onClick={() => irPara(hoje)}>Voltar para hoje</button>}

      {visitas.length > 0 && (
        <div class="agenda-resumo" aria-label="Resumo do dia">
          <span><b>{r.feitas}<small>/{r.total}</small></b>feitas</span>
          <span><b>{r.feitas ? duracao(r.emServico) : '–'}</b>em serviço</span>
          <span><b>{r.entreVisitas ? duracao(r.entreVisitas) : '–'}</b>entre visitas</span>
        </div>
      )}

      {visitas.length === 0 && (
        <section class="cartao">
          <h2 class="cartao-titulo">{dia === hoje ? 'Nenhuma visita hoje' : 'Nenhuma visita neste dia'}</h2>
          <p class="nota">Ponha os clientes na ordem da rota. Em cada um, o endereço abre no Maps ou no Waze, e os botões <strong>Cheguei</strong> e <strong>Saí</strong> marcam o tempo do serviço para cobrar e planejar.</p>
        </section>
      )}

      <ol class="agenda-lista">
        {visitas.map((v, i) => {
          const s = situacao(v);
          return (
            <li class={`cartao visita visita-${s}${v.id === proxima ? ' visita-proxima' : ''}`}>
              <div class="visita-topo">
                <span class="visita-num" aria-hidden="true">{s === 'feita' ? <Icone nome="ok" tamanho={16} espessura={3} /> : i + 1}</span>
                <div class="visita-nome">
                  <strong>{v.cliente || 'Sem nome'}</strong>
                  {v.servico && <span>{v.servico}</span>}
                </div>
                {v.hora && <span class="visita-hora" aria-label={`Combinado às ${v.hora}`}>{v.hora}</span>}
              </div>
              {v.endereco && <p class="visita-endereco"><Icone nome="local" tamanho={16} />{v.endereco}</p>}
              {v.id === proxima && <p class="visita-selo">Próxima da rota</p>}

              {s === 'no-local' && (
                <p class="visita-tempo ativo" role="status">No local desde {horaDe(v.chegada)} · <b>{duracao(tempoNoLocal(v, agora))}</b></p>
              )}
              {s === 'feita' && (
                <p class="visita-tempo">{horaDe(v.chegada)} às {horaDe(v.saida)} · <b>{duracao(minutosEntre(v.chegada, v.saida))}</b></p>
              )}

              <div class="visita-acoes">
                {v.endereco && s !== 'feita' && (
                  <>
                    <a class="botao botao-secundario" href={linkMaps(v.endereco)} target="_blank" rel="noopener">Maps</a>
                    <a class="botao botao-secundario" href={linkWaze(v.endereco)} target="_blank" rel="noopener">Waze</a>
                  </>
                )}
                {s === 'pendente' && (
                  <button type="button" class="botao botao-principal visita-marcar" onClick={() => trocar(v.id, { chegada: new Date().toISOString() })}>Cheguei</button>
                )}
                {s === 'no-local' && (
                  <button type="button" class="botao botao-principal visita-marcar sair" onClick={() => trocar(v.id, { saida: new Date().toISOString() })}>Saí</button>
                )}
              </div>

              <div class="visita-rodape">
                <button type="button" class="botao-info" aria-label="Subir na rota" disabled={i === 0}
                  onClick={() => setAgenda((l) => moverVisita(l, v.id, -1))}><Icone nome="acima" tamanho={18} /></button>
                <button type="button" class="botao-info" aria-label="Descer na rota" disabled={i === visitas.length - 1}
                  onClick={() => setAgenda((l) => moverVisita(l, v.id, 1))}><Icone nome="abaixo" tamanho={18} /></button>
                {s === 'no-local' && <button type="button" class="botao botao-texto" onClick={() => trocar(v.id, { chegada: null })}>Desfazer chegada</button>}
                {s === 'feita' && <button type="button" class="botao botao-texto" onClick={() => trocar(v.id, { saida: null })}>Desfazer saída</button>}
                <button type="button" class="botao botao-texto visita-editar" onClick={() => setEditando(v)}>Editar</button>
              </div>
            </li>
          );
        })}
      </ol>

      <div class="agenda-nova">
        <button type="button" class="botao botao-principal"
          onClick={() => { setDitarAoAbrir(false); setEditando(novaVisita(dia, proximaOrdem(agenda, dia))); }}>
          <Icone nome="adicionar" />Nova visita
        </button>
        <button type="button" class="botao botao-secundario" aria-label="Nova visita por voz"
          onClick={() => { setDitarAoAbrir(true); setEditando(novaVisita(dia, proximaOrdem(agenda, dia))); }}>
          <Icone nome="microfone" />Por voz
        </button>
      </div>

      {visitas.length > 0 && (
        <section class="cartao agenda-enviar">
          <h2 class="cartao-titulo">Enviar o dia</h2>
          <p class="nota">Lista com chegada, saída e tempo de cada cliente e o total do dia. Serve para cobrar e para conferir as horas depois.</p>
          <div class="dados-acoes">
            <a class="botao botao-secundario" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener">
              <Icone nome="enviar" />WhatsApp
            </a>
            {compartilhar && (
              <button type="button" class="botao botao-secundario"
                onClick={() => navigator.share({ title: 'Agenda do dia', text: texto }).catch(() => undefined)}>Compartilhar</button>
            )}
            <button type="button" class="botao botao-secundario" onClick={async () => setMsg(await copiar(texto))}>Copiar texto</button>
          </div>
          {msg && <p class="nota dados-msg" role="status">{msg}</p>}
        </section>
      )}

      <FolhaVisita visita={editando} ditarAoAbrir={ditarAoAbrir} existe={!!editando && agenda.some((v) => v.id === editando.id)} aoFechar={() => setEditando(null)}
        aoSalvar={(v) => { setAgenda((l) => guardarVisita(l, v)); setEditando(null); if (v.dia !== dia) irPara(v.dia); }}
        aoApagar={(id) => { setAgenda((l) => apagarVisita(l, id)); setEditando(null); }} />
    </>
  );
}

interface FolhaProps {
  visita: Visita | null;
  existe: boolean;
  ditarAoAbrir?: boolean;
  aoFechar: () => void;
  aoSalvar: (v: Visita) => void;
  aoApagar: (id: string) => void;
}

/** Folha para pôr ou corrigir uma visita: cliente, endereço, serviço, hora combinada, observação e as horas marcadas. */
function FolhaVisita({ visita, existe, ditarAoAbrir, aoFechar, aoSalvar, aoApagar }: FolhaProps) {
  const [f, setF] = useState({ cliente: '', endereco: '', servico: '', hora: '', obs: '', dia: '', chegada: '', saida: '' });
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [erro, setErro] = useState('');
  const [ouvindo, setOuvindo] = useState(false);
  const [ouvido, setOuvido] = useState('');
  const [parcial, setParcial] = useState('');
  /** Aviso da voz, mostrado logo abaixo do botão (o erro do Salvar fica lá embaixo e passava despercebido). */
  const [erroVoz, setErroVoz] = useState('');
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  /** Escuta uma frase e preenche os campos que entendeu (os outros ficam como estão). */
  const ditar = async () => {
    if (ouvindo) return;
    setOuvindo(true); setErro(''); setErroVoz(''); setOuvido(''); setParcial('');
    const r = await ouvir((t) => { if (vivo.current) setParcial(t); });
    if (!vivo.current) return;
    setOuvindo(false); setParcial('');
    if ('erro' in r) { setErroVoz(r.erro); return; }
    if (!r.texto) { setErroVoz('Não ouvi nada. Toque em Ditar e fale logo em seguida.'); return; }
    const d = interpretarDitado(r.texto);
    setOuvido(r.texto);
    if (!entendeuAlgo(d)) { setErroVoz('Não entendi. Tente: "cliente Padaria Central, serviço preventiva, amanhã às 14 horas".'); return; }
    setF((x) => ({
      ...x,
      cliente: d.cliente || x.cliente, endereco: d.endereco || x.endereco, servico: d.servico || x.servico,
      dia: d.dia || x.dia, hora: d.hora || x.hora, obs: d.obs ? (x.obs ? `${x.obs}\n${d.obs}` : d.obs) : x.obs,
    }));
  };
  useLayoutEffect(() => {
    if (!visita) return;
    setF({
      cliente: visita.cliente, endereco: visita.endereco, servico: visita.servico, hora: visita.hora, obs: visita.obs,
      dia: visita.dia, chegada: horaDe(visita.chegada), saida: horaDe(visita.saida),
    });
    setConfirmarApagar(false); setErro(''); setErroVoz(''); setOuvido('');
    if (ditarAoAbrir && !existe) void ditar();
  }, [visita?.id]);
  if (!visita) return null;
  const campo = (k: keyof typeof f) => (e: Event) => setF((x) => ({ ...x, [k]: (e.currentTarget as HTMLInputElement).value }));

  const salvar = () => {
    if (!f.cliente.trim() && !f.endereco.trim()) { setErro('Ponha pelo menos o cliente ou o endereço.'); return; }
    const dia = /^\d{4}-\d{2}-\d{2}$/.test(f.dia) ? f.dia : visita.dia;
    // As horas marcadas valem no dia em que a chegada foi marcada (a visita pode ter sido mudada de dia depois).
    const diaMarcado = visita.chegada ? diaDe(new Date(visita.chegada)) : dia;
    const chegada = instanteDe(diaMarcado, f.chegada);
    let saida = instanteDe(diaMarcado, f.saida);
    // Saída antes da chegada: o serviço passou da meia-noite.
    if (chegada && saida && saida < chegada) saida = instanteDe(somarDias(diaMarcado, 1), f.saida);
    if (saida && !chegada) { setErro('Para ter saída, marque também a chegada.'); return; }
    aoSalvar({
      ...visita,
      dia,
      ordem: dia === visita.dia ? visita.ordem : Date.now(),
      cliente: f.cliente.trim(), endereco: f.endereco.trim(), servico: f.servico.trim(), hora: f.hora, obs: f.obs.trim(),
      chegada, saida, atualizado: new Date().toISOString(),
    });
  };

  return (
    <Folha aberta titulo={existe ? 'Editar visita' : 'Nova visita'} aoFechar={aoFechar} rotuloFechar="Cancelar">
      {!existe && (
        <>
          <button type="button" class={`botao ${ouvindo ? 'botao-principal' : 'botao-secundario'} largura-toda`} onClick={ouvindo ? pararDeOuvir : ditar}>
            <Icone nome="microfone" />{ouvindo ? 'Ouvindo… toque para terminar' : 'Ditar a visita'}
          </button>
          {ouvindo && <p class="nota ajuda" role="status">{parcial ? `“${parcial}”` : 'Fale agora: cliente, endereço, serviço, dia e hora.'}</p>}
          {erroVoz && <p class="nota visita-erro" role="alert">{erroVoz}</p>}
          {ouvido && <p class="nota ajuda" role="status">Ouvi: “{ouvido}”. Confira os campos abaixo.</p>}
        </>
      )}
      <label class="campo-livre">
        <span class="campo-rotulo">Cliente</span>
        <input type="text" value={f.cliente} autocomplete="off" enterKeyHint="next" placeholder="Ex.: Padaria Central" onInput={campo('cliente')} />
      </label>
      <label class="campo-livre">
        <span class="campo-rotulo">Endereço</span>
        <input type="text" value={f.endereco} autocomplete="off" enterKeyHint="next" placeholder="Rua, número, bairro, cidade" onInput={campo('endereco')} />
      </label>
      <label class="campo-livre">
        <span class="campo-rotulo">Serviço</span>
        <input type="text" value={f.servico} autocomplete="off" enterKeyHint="next" placeholder="Ex.: preventiva, split 12 mil" onInput={campo('servico')} />
      </label>
      <div class="visita-campos-lado">
        <label class="campo-livre">
          <span class="campo-rotulo">Dia</span>
          <input type="date" value={f.dia} onInput={campo('dia')} />
        </label>
        <label class="campo-livre">
          <span class="campo-rotulo">Hora combinada</span>
          <input type="time" value={f.hora} onInput={campo('hora')} />
        </label>
      </div>
      {existe && (
        <div class="visita-campos-lado">
          <label class="campo-livre">
            <span class="campo-rotulo">Chegada</span>
            <input type="time" value={f.chegada} onInput={campo('chegada')} />
          </label>
          <label class="campo-livre">
            <span class="campo-rotulo">Saída</span>
            <input type="time" value={f.saida} onInput={campo('saida')} />
          </label>
        </div>
      )}
      <label class="campo-livre">
        <span class="campo-rotulo">Observação</span>
        <textarea rows={2} value={f.obs} placeholder="Portão, contato, peça para levar" onInput={campo('obs')} />
      </label>
      {existe && <p class="nota ajuda">Esqueceu de marcar na hora? Corrija a chegada e a saída aqui. Apagar a hora desmarca.</p>}
      {erro && <p class="nota visita-erro" role="alert">{erro}</p>}
      <div class="dados-acoes">
        <button type="button" class="botao botao-principal" onClick={salvar}>Salvar</button>
      </div>
      {existe && (
        <div class="atendimento-apagar">
          {confirmarApagar ? (
            <>
              <span>Apagar esta visita?</span>
              <button type="button" class="botao botao-perigo" onClick={() => aoApagar(visita.id)}>Apagar</button>
              <button type="button" class="botao botao-secundario" onClick={() => setConfirmarApagar(false)}>Não</button>
            </>
          ) : (
            <button type="button" class="botao botao-texto perigo" onClick={() => setConfirmarApagar(true)}><Icone nome="limpar" tamanho={18} />Apagar visita</button>
          )}
        </div>
      )}
    </Folha>
  );
}
