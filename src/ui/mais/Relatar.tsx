import { useEffect, useRef, useState } from 'preact/hooks';
import { Share } from '@capacitor/share';
import { Folha } from '../comp/Folha';
import { Icone } from '../comp/Icone';
import { dataHora, novoId } from '../atendimentos';
import {
  TIPOS_RELATO, apagarRelato, contextoAtual, enderecoDoChamado, filaEmJson, guardarRelato, marcarEnviado, pendentes, resumoDoRelato,
  textoDoRelato, tituloDoRelato, type ContextoRelato, type Relato, type TipoRelato,
} from '../relatos';

/** Reduz a imagem escolhida (lado maior 1280 px, JPEG) para caber na fila sem encher a memória do celular. */
export async function reduzirImagem(arquivo: File, lado = 1280, limite = 450_000): Promise<string> {
  const bmp = await createImageBitmap(arquivo);
  const esc = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * esc));
  c.height = Math.max(1, Math.round(bmp.height * esc));
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.7;
  let url = c.toDataURL('image/jpeg', q);
  while (url.length > limite && q > 0.3) { q -= 0.1; url = c.toDataURL('image/jpeg', q); }
  return url;
}

async function arquivoDaCaptura(r: Relato): Promise<File> {
  const blob = await (await fetch(r.captura!)).blob();
  return new File([blob], `relato-${r.id}.jpg`, { type: 'image/jpeg' });
}

export type ResultadoEnvio = 'enviado' | 'cancelado' | 'indisponivel';

/** Manda o relato pelo compartilhamento do celular (com a captura, se o aparelho deixar). */
export async function compartilharRelato(r: Relato): Promise<ResultadoEnvio> {
  const text = textoDoRelato(r);
  const title = tituloDoRelato(r);
  try {
    if (r.captura) {
      const arq = await arquivoDaCaptura(r);
      if (navigator.canShare?.({ files: [arq] })) { await navigator.share({ title, text, files: [arq] }); return 'enviado'; }
    }
    if (typeof navigator.share === 'function') { await navigator.share({ title, text }); return 'enviado'; }
    if ((await Share.canShare()).value) { await Share.share({ title, text, dialogTitle: 'Mandar o relato' }); return 'enviado'; }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelado';
  }
  return 'indisponivel';
}

async function copiar(texto: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(texto);
    return 'Texto copiado. Cole numa conversa ou chamado.';
  } catch {
    return 'Não deu para copiar neste celular.';
  }
}

interface FolhaProps {
  aberta: boolean;
  aoFechar: () => void;
  /** Última tela visitada antes de abrir Ajustes. */
  tela: string;
  setRelatos: (f: (l: Relato[]) => Relato[]) => void;
}

/** Folha de relato: Erro ou Ideia, texto, captura opcional e o que vai junto sem o técnico digitar. */
export function FolhaRelato({ aberta, aoFechar, tela, setRelatos }: FolhaProps) {
  const [tipo, setTipo] = useState<TipoRelato>('erro');
  const [texto, setTexto] = useState('');
  const [captura, setCaptura] = useState<string | null>(null);
  const [ctx, setCtx] = useState<ContextoRelato | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [feito, setFeito] = useState<{ relato: Relato; envio: ResultadoEnvio | null } | null>(null);
  const [msg, setMsg] = useState('');
  const arquivo = useRef<HTMLInputElement>(null);
  const info = TIPOS_RELATO.find((t) => t.id === tipo)!;

  useEffect(() => {
    if (!aberta) return;
    setTipo('erro'); setTexto(''); setCaptura(null); setFeito(null); setMsg(''); setOcupado(false);
    let vivo = true;
    void contextoAtual(tela).then((c) => { if (vivo) setCtx(c); });
    return () => { vivo = false; };
  }, [aberta]);

  const escolherImagem = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    try { setCaptura(await reduzirImagem(f)); setMsg(''); } catch { setMsg('Não deu para ler essa imagem.'); }
  };

  const guardar = async (enviar: boolean) => {
    setOcupado(true);
    const agora = new Date().toISOString();
    const r: Relato = {
      id: novoId(), criado: agora, atualizado: agora, tipo, texto: texto.trim(), contexto: ctx ?? await contextoAtual(tela),
      captura, situacao: 'pendente', enviadoEm: null,
    };
    setRelatos((l) => guardarRelato(l, r));
    let envio: ResultadoEnvio | null = null;
    let final = r;
    if (enviar) {
      envio = await compartilharRelato(r);
      if (envio === 'enviado') {
        const quando = new Date().toISOString();
        final = { ...r, situacao: 'enviado', enviadoEm: quando, atualizado: quando };
        setRelatos((l) => marcarEnviado(l, r.id, quando));
      }
    }
    setFeito({ relato: final, envio });
    setOcupado(false);
  };

  const vaiJunto = ctx ? [
    ['Versão do app', ctx.build && ctx.build !== 'web' ? `${ctx.versao} (build ${ctx.build})` : ctx.versao],
    ['Dispositivo', ctx.dispositivo],
    ['Tela anterior', ctx.tela || 'não informada'],
    ['Internet', ctx.online ? 'com internet' : 'sem internet'],
  ] : [];

  return (
    <Folha aberta={aberta} titulo="Relatar problema ou ideia" aoFechar={aoFechar} rotuloFechar={feito ? 'Fechar' : 'Cancelar'}>
      {feito ? (
        <div class="relato-feito">
          <p class="relato-feito-titulo"><Icone nome="ok" />{feito.relato.situacao === 'enviado' ? 'Relato enviado' : 'Relato guardado na fila'}</p>
          <p class="nota">
            {feito.relato.situacao === 'enviado'
              ? 'Obrigado! Ele também fica em Ajustes › Relatos, marcado como enviado.'
              : feito.envio === 'cancelado'
                ? 'Você cancelou o envio. O relato está guardado na fila e dá para mandar depois, quando quiser.'
                : feito.envio === 'indisponivel'
                  ? 'Este celular não abriu o compartilhamento. O relato está guardado na fila: abra o chamado no GitHub ou copie o texto.'
                  : 'Ele fica em Ajustes › Relatos até você mandar. Funciona sem internet.'}
          </p>
          <div class="dados-acoes">
            {feito.relato.situacao !== 'enviado' && (
              <a class="botao botao-principal" href={enderecoDoChamado(feito.relato)} target="_blank" rel="noopener"
                onClick={() => { const q = new Date().toISOString(); setRelatos((l) => marcarEnviado(l, feito.relato.id, q)); setFeito({ ...feito, relato: { ...feito.relato, situacao: 'enviado', enviadoEm: q } }); }}>
                <Icone nome="enviar" />Abrir chamado no GitHub
              </a>
            )}
            <button type="button" class="botao botao-secundario" onClick={async () => setMsg(await copiar(textoDoRelato(feito.relato)))}>Copiar texto</button>
          </div>
          {msg && <p class="nota dados-msg" role="status">{msg}</p>}
        </div>
      ) : (
        <>
          <div class="chips relato-tipos" role="group" aria-label="Tipo de relato">
            {TIPOS_RELATO.map((t) => (
              <button type="button" class={`chip ${tipo === t.id ? 'ativo' : ''}`} aria-pressed={tipo === t.id} onClick={() => setTipo(t.id)}>
                <Icone nome={t.id === 'erro' ? 'alerta' : 'ia'} tamanho={16} />{t.nome}
              </button>
            ))}
          </div>
          <label class="campo-livre">
            <span class="campo-rotulo">{info.pergunta}</span>
            <textarea rows={5} value={texto} placeholder={info.dica} onInput={(e) => setTexto((e.currentTarget as HTMLTextAreaElement).value)} />
          </label>

          <div class="relato-captura">
            {captura ? (
              <>
                <img src={captura} alt="Captura de tela anexada" />
                <button type="button" class="botao botao-texto perigo" onClick={() => setCaptura(null)}><Icone nome="limpar" tamanho={18} />Tirar captura</button>
              </>
            ) : (
              <button type="button" class="botao botao-secundario largura-toda" onClick={() => arquivo.current?.click()}><Icone nome="galeria" />Anexar captura de tela (opcional)</button>
            )}
            <input ref={arquivo} type="file" accept="image/*" class="so-leitor" onChange={escolherImagem} />
          </div>
          {msg && <p class="nota ajuda" role="status">{msg}</p>}

          <details class="expansivel-simples relato-junto">
            <summary>O que vai junto, sem você digitar</summary>
            <dl class="sobre-dados">
              {vaiJunto.map(([n, v]) => <div class="sobre-dado"><dt>{n}</dt><dd>{v}</dd></div>)}
            </dl>
          </details>

          <div class="dados-acoes">
            <button type="button" class="botao botao-principal" disabled={texto.trim() === '' || ocupado} onClick={() => guardar(true)}>
              <Icone nome="enviar" />Enviar
            </button>
            <button type="button" class="botao botao-secundario" disabled={texto.trim() === '' || ocupado} onClick={() => guardar(false)}>Guardar para depois</button>
          </div>
          <p class="nota ajuda">Sem internet? "Guardar para depois" deixa o relato na fila, em Ajustes › Relatos, para mandar quando quiser.</p>
        </>
      )}
    </Folha>
  );
}

interface ListaProps {
  lista: Relato[];
  setLista: (f: (l: Relato[]) => Relato[]) => void;
}

/** Ajustes › Relatos: a fila de relatos, do mais novo para o mais antigo, para mandar, copiar ou apagar. */
export function Relatos({ lista, setLista }: ListaProps) {
  const [msg, setMsg] = useState('');
  const [apagando, setApagando] = useState<string | null>(null);
  const fila = pendentes(lista);

  if (lista.length === 0) {
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">Nenhum relato</h2>
        <p class="nota">Em Ajustes, toque em <strong>Relatar problema ou ideia</strong>. Os relatos ficam aqui até você mandar.</p>
      </section>
    );
  }

  const enviar = async (r: Relato) => {
    const res = await compartilharRelato(r);
    if (res === 'enviado') setLista((l) => marcarEnviado(l, r.id, new Date().toISOString()));
    else setMsg(res === 'cancelado' ? 'Envio cancelado. O relato continua na fila.' : 'Este celular não abriu o compartilhamento: use o chamado no GitHub ou copie o texto.');
  };

  return (
    <>
      <p class="introducao">{fila.length === 0 ? 'Tudo enviado.' : fila.length === 1 ? '1 relato na fila para enviar.' : `${fila.length} relatos na fila para enviar.`}</p>
      {fila.length > 1 && (
        <button type="button" class="botao botao-secundario largura-toda" onClick={async () => {
          try {
            if (typeof navigator.share === 'function') await navigator.share({ title: 'Relatos do app Refrigeração', text: filaEmJson(fila) });
            else await Share.share({ title: 'Relatos do app Refrigeração', text: filaEmJson(fila), dialogTitle: 'Mandar a fila' });
            const q = new Date().toISOString();
            setLista((l) => fila.reduce((acc, r) => marcarEnviado(acc, r.id, q), l));
          } catch { setMsg('Envio cancelado. Os relatos continuam na fila.'); }
        }}>Enviar a fila inteira (JSON)</button>
      )}
      {msg && <p class="nota dados-msg" role="status">{msg}</p>}
      <div class="atendimentos">
        {lista.map((r) => (
          <details class="relato-item">
            <summary>
              <span class="atendimento-topo">
                <strong><span class={`relato-tipo relato-${r.tipo}`}>{r.tipo === 'erro' ? 'Erro' : 'Ideia'}</span> {resumoDoRelato(r)}</strong>
                <small>{dataHora(r.criado)}</small>
              </span>
              <span class={`atendimento-resultado ${r.situacao === 'enviado' ? 'ok' : 'falha'}`}>{r.situacao === 'enviado' ? 'Enviado' : 'Na fila'}</span>
            </summary>
            <pre class="atendimento-texto">{textoDoRelato(r).replace(/[#*]/g, '')}</pre>
            {r.captura && <img class="relato-img" src={r.captura} alt="Captura de tela do relato" />}
            <div class="dados-acoes">
              {r.situacao === 'pendente' && <button type="button" class="botao botao-principal" onClick={() => enviar(r)}><Icone nome="enviar" />Enviar</button>}
              <a class="botao botao-secundario" href={enderecoDoChamado(r)} target="_blank" rel="noopener"
                onClick={() => setLista((l) => marcarEnviado(l, r.id, new Date().toISOString()))}>Chamado no GitHub</a>
              <button type="button" class="botao botao-secundario" onClick={async () => setMsg(await copiar(textoDoRelato(r)))}>Copiar texto</button>
            </div>
            <div class="atendimento-apagar">
              {apagando === r.id ? (
                <>
                  <span>Apagar este relato do celular?</span>
                  <button type="button" class="botao botao-perigo" onClick={() => { setLista((l) => apagarRelato(l, r.id)); setApagando(null); }}>Apagar</button>
                  <button type="button" class="botao botao-secundario" onClick={() => setApagando(null)}>Não</button>
                </>
              ) : (
                <button type="button" class="botao botao-texto perigo" onClick={() => setApagando(r.id)}><Icone nome="limpar" tamanho={18} />Apagar relato</button>
              )}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
