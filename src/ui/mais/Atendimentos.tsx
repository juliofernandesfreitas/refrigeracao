import { comCaminho } from '../caminhos';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { fluido } from '../../core/saturacao';
import type { Config } from '../config';
import { fmt } from '../campos';
import { Folha } from '../comp/Folha';
import { Icone } from '../comp/Icone';
import { nomePerfil } from '../../core/perfis';
import { contarLeituras, dataHora, textoDoAtendimento, type Atendimento } from '../atendimentos';

interface Props {
  lista: Atendimento[];
  cfg: Config;
  /** O que está na tela agora tem leituras que ainda não foram salvas neste atendimento. */
  telaOcupada: (id: string) => boolean;
  aoContinuar: (a: Atendimento) => void;
  aoApagar: (id: string) => void;
  /** Abre a folha do relatório em PDF daquela visita. */
  aoRelatorio: (id: string) => void;
}

function nomeFluido(id: string) {
  try { return fluido(id).rotulo; } catch { return id; }
}

export const nomeDoSistema = (cfg: Config) => (id: string) => { const p = cfg.perfis.find((x) => x.id === id); return p ? nomePerfil(p) : id; };

async function copiar(texto: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(texto);
    return 'Texto copiado. Cole numa conversa ou nota.';
  } catch {
    return 'Não deu para copiar neste celular.';
  }
}

/** Mais › Atendimentos salvos: lista do mais novo para o mais antigo; tocar abre a ficha. */
export function Atendimentos({ lista, cfg, telaOcupada, aoContinuar, aoApagar, aoRelatorio }: Props) {
  const [abertoId, setAbertoId] = useState<string | null>(null);
  const aberto = lista.find((a) => a.id === abertoId);
  const nomeSistema = nomeDoSistema(cfg);

  if (lista.length === 0) {
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">Nenhum atendimento salvo</h2>
        <p class="nota">{comCaminho('No fim do Resultado do Diagnóstico, ou na tela Estática,')} toque em <strong>Salvar atendimento</strong>. Ele aparece aqui para abrir de novo, continuar ou enviar.</p>
      </section>
    );
  }

  return (
    <>
      <p class="introducao">{lista.length === 1 ? '1 atendimento salvo neste celular.' : `${lista.length} atendimentos salvos neste celular.`}</p>
      <div class="atendimentos">
        {lista.map((a) => (
          <button type="button" class="atendimento" onClick={() => setAbertoId(a.id)}>
            <span class="atendimento-topo">
              <strong>{a.local || 'Sem local'}</strong>
              <small>{dataHora(a.atualizado)}</small>
            </span>
            <span class="atendimento-sub">{nomeFluido(a.contexto.fluido)} · {nomeSistema(a.contexto.perfil)} · {contarLeituras(a)} leituras</span>
            {a.resumo && (
              <span class={`atendimento-resultado ${a.resumo.normal ? 'ok' : 'falha'}`}>
                SA {fmt(a.resumo.sa)} K · SR {fmt(a.resumo.sr)} K · {a.resumo.normal ? 'dentro das faixas' : a.resumo.falha ?? 'fora das faixas'}
              </span>
            )}
            {!a.resumo && a.resumoEstatica && <span class="atendimento-resultado">Só pressão estática</span>}
          </button>
        ))}
      </div>

      <FolhaAtendimento aberto={aberto} cfg={cfg} telaOcupada={telaOcupada} aoContinuar={aoContinuar} aoApagar={aoApagar} aoRelatorio={aoRelatorio} aoFechar={() => setAbertoId(null)} />
    </>
  );
}

/** Um atendimento salvo: o texto dele, continuar, mandar e apagar. */
export function FolhaAtendimento({ aberto, cfg, telaOcupada, aoContinuar, aoApagar, aoRelatorio, aoFechar, extra }: Omit<Props, 'lista'> & {
  aberto: Atendimento | undefined;
  aoFechar: () => void;
  /** Aparece embaixo do texto (ex.: a gravação feita na mesma visita). */
  extra?: ComponentChildren;
}) {
  const [confirmarTroca, setConfirmarTroca] = useState(false);
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { setConfirmarTroca(false); setConfirmarApagar(false); setMsg(''); }, [aberto?.id]);
  const texto = aberto ? textoDoAtendimento(aberto, nomeDoSistema(cfg)(aberto.contexto.perfil)) : '';
  const compartilhar = typeof navigator.share === 'function';
  return (
    <Folha aberta={!!aberto} titulo={aberto?.local || 'Atendimento'} aoFechar={aoFechar} rotuloFechar="Fechar">
      {aberto && (
        <>
          <pre class="atendimento-texto">{texto.replace(/\*/g, '')}</pre>
          {extra}
          <button type="button" class="botao botao-principal largura-toda" onClick={() => aoRelatorio(aberto.id)}>
            <Icone nome="prancheta" />Relatório em PDF
          </button>
          {confirmarTroca ? (
            <div class="dados-confirmar">
              <p>As leituras que estão na tela agora ainda não foram salvas e serão trocadas por este atendimento.</p>
              <div class="dados-acoes">
                <button type="button" class="botao botao-principal" onClick={() => aoContinuar(aberto)}>Trocar e continuar</button>
                <button type="button" class="botao botao-secundario" onClick={() => setConfirmarTroca(false)}>Cancelar</button>
              </div>
            </div>
          ) : (
            <button type="button" class="botao botao-principal largura-toda"
              onClick={() => (telaOcupada(aberto.id) ? setConfirmarTroca(true) : aoContinuar(aberto))}>
              <Icone nome="diagnostico" />Continuar este atendimento
            </button>
          )}
          <p class="nota ajuda">{comCaminho('Volta as leituras para o Diagnóstico e a Estática, com o fluido, o sistema, a unidade e a altitude deste atendimento.')}</p>
          <div class="dados-acoes">
            <a class="botao botao-secundario" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener">
              <Icone nome="enviar" />WhatsApp
            </a>
            {compartilhar && (
              <button type="button" class="botao botao-secundario"
                onClick={() => navigator.share({ title: 'Atendimento', text: texto }).catch(() => undefined)}>Compartilhar</button>
            )}
            <button type="button" class="botao botao-secundario" onClick={async () => setMsg(await copiar(texto))}>Copiar texto</button>
          </div>
          {msg && <p class="nota dados-msg" role="status">{msg}</p>}
          <div class="atendimento-apagar">
            {confirmarApagar ? (
              <>
                <span>Apagar este atendimento do celular?</span>
                <button type="button" class="botao botao-perigo" onClick={() => { aoApagar(aberto.id); aoFechar(); }}>Apagar</button>
                <button type="button" class="botao botao-secundario" onClick={() => setConfirmarApagar(false)}>Não</button>
              </>
            ) : (
              <button type="button" class="botao botao-texto perigo" onClick={() => setConfirmarApagar(true)}><Icone nome="limpar" tamanho={18} />Apagar atendimento</button>
            )}
          </div>
        </>
      )}
    </Folha>
  );
}
