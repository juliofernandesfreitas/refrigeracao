/**
 * Conversa com a IA sobre uma falha sugerida (abre por cima do Contestar). A IA recebe as leituras, as contas,
 * as hipóteses e o que o técnico já conferiu; responde, sugere conferências para marcar e a próxima medição.
 * Quem mexe na lista continua sendo o técnico: a sugestão só vira conferência se ele tocar.
 */
import { comCaminho } from './caminhos';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Falha, Leituras } from '../core/diagnostico';
import type { Perfil } from '../core/perfis';
import {
  LIMITES_DEBATE, alternarConferencia, comDebate, conferencia,
  type Contestacao, type DiagnosticoContestado, type MensagemDebate,
} from '../core/contestacao';
import { contextoDoDebate, mensagensParaEnviar, sugestoesValidas } from '../core/debate';
import { ErroIa, NOME_IA, debaterComIa, iaEmUso, useEscolhaIa } from '../foto/ia';
import { Folha } from './comp/Folha';

interface Props {
  falha: Falha | null;
  aoFechar: () => void;
  perfil: Perfil;
  l: Leituras;
  /** Diagnóstico com a contestação de agora. */
  d: DiagnosticoContestado;
  contestacao: Contestacao;
  aoMudar: (c: Contestacao) => void;
  relato?: string;
  arEstimado?: boolean;
}

export function FolhaDebate({ falha, aoFechar, perfil, l, d, contestacao, aoMudar, relato, arEstimado }: Props) {
  const escolha = useEscolhaIa();
  const ia = iaEmUso(escolha);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  // A resposta chega depois: usa sempre a contestação mais nova (o técnico pode ter marcado algo enquanto esperava).
  const atual = useRef(contestacao);
  atual.current = contestacao;
  const fim = useRef<HTMLDivElement>(null);
  const conversa: MensagemDebate[] = falha ? contestacao.debates?.[falha.id] ?? [] : [];

  useEffect(() => {
    if (!falha) return;
    setErro(null);
    // Primeira conversa: começa com o "outro motivo" que o técnico já escreveu.
    setTexto(conversa.length === 0 ? contestacao.outro?.trim() ?? '' : '');
  }, [falha?.id]);
  useEffect(() => { fim.current?.scrollIntoView({ block: 'end' }); }, [conversa.length, enviando]);

  if (!falha) return <Folha aberta={false} titulo="" aoFechar={aoFechar}>{null}</Folha>;
  const id = falha.id;

  const pedir = async (conv: MensagemDebate[]) => {
    if (!ia) return;
    setEnviando(true);
    setErro(null);
    try {
      const contexto = contextoDoDebate({ perfil, l, d, ct: atual.current, falha, relato, arEstimado });
      const r = await debaterComIa(ia, contexto, mensagensParaEnviar(conv));
      const resposta: MensagemDebate = { papel: 'ia', texto: r.resposta.slice(0, LIMITES_DEBATE.mensagem), conferencias: sugestoesValidas(r.conferencias, atual.current, perfil), medir: r.medir };
      aoMudar(comDebate(atual.current, id, [...conv, resposta]));
    } catch (e) {
      setErro(e instanceof ErroIa ? e.message : 'A IA não conseguiu responder agora. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  };

  const enviar = () => {
    const t = texto.trim();
    if (!t || enviando) return;
    const conv = [...conversa, { papel: 'tecnico' as const, texto: t.slice(0, LIMITES_DEBATE.mensagem) }];
    aoMudar(comDebate(atual.current, id, conv));
    setTexto('');
    void pedir(conv);
  };

  const ultima = conversa[conversa.length - 1];
  const semResposta = ultima?.papel === 'tecnico' && !enviando;

  return (
    <Folha aberta titulo={`Debater com ${ia ? NOME_IA[ia] : 'IA'}`} aoFechar={aoFechar}>
      <div class="debate">
        <p class="contestar-falha">{falha.nome}</p>
        <p class="nota ajuda">A IA recebe as leituras, as contas, as hipóteses e o que você conferiu. Ela pode errar: a decisão é sua.</p>
        {!ia && <p class="alerta atencao">Nenhuma IA está ligada no site do app. Veja em {comCaminho('Mais › Configurações')}.</p>}

        <div class="debate-conversa" aria-live="polite">
          {conversa.map((m) => (
            <div class={`debate-fala ${m.papel}`}>
              <span class="debate-quem">{m.papel === 'tecnico' ? 'Você' : ia ? NOME_IA[ia] : 'IA'}</span>
              <p>{m.texto}</p>
              {m.papel === 'ia' && m.medir && <p class="debate-medir"><strong>Medir:</strong> {m.medir}</p>}
              {m.papel === 'ia' && sugestoesValidas(m.conferencias, contestacao, perfil).map((c) => (
                <button type="button" class="chip debate-sugestao" onClick={() => aoMudar(alternarConferencia(atual.current, c))}>
                  Marcar: {conferencia(c)!.texto}
                </button>
              ))}
            </div>
          ))}
          {enviando && <p class="debate-esperando" role="status">{ia ? NOME_IA[ia] : 'A IA'} está pensando…</p>}
          {erro && (
            <div class="alerta atencao" role="alert">
              <p>{erro}</p>
            </div>
          )}
          {semResposta && <button type="button" class="botao botao-secundario" onClick={() => void pedir(conversa)}>Tentar de novo</button>}
          <div ref={fim} />
        </div>

        <label class="campo-livre debate-escrever">
          <span>{conversa.length ? 'Responder' : 'Seu argumento'}</span>
          <textarea rows={3} value={texto} maxLength={LIMITES_DEBATE.mensagem} disabled={!ia}
            placeholder="Ex.: não é falta de gás, a carga foi pesada na balança"
            onInput={(e) => setTexto((e.target as HTMLTextAreaElement).value)} />
        </label>
        <button type="button" class="botao botao-principal largura-toda" disabled={!ia || enviando || !texto.trim()} onClick={enviar}>
          {enviando ? 'Esperando a resposta…' : 'Enviar'}
        </button>
        {conversa.length > 0 && (
          <button type="button" class="botao botao-texto debate-limpar" disabled={enviando}
            onClick={() => { aoMudar(comDebate(atual.current, id, [])); setErro(null); }}>Apagar esta conversa</button>
        )}
      </div>
    </Folha>
  );
}
