/**
 * Folha "Contestar" de uma hipótese do Diagnóstico: por que o app sugeriu, o que o técnico conferiu em campo
 * e as leituras que ele acha duvidosas. Cada toque refaz a lista na hora (core/contestacao.ts).
 */
import { useState } from 'preact/hooks';
import type { Calculos, Falha, Indicadores, Leituras } from '../core/diagnostico';
import type { Perfil } from '../core/perfis';
import {
  LEITURAS_DUVIDOSAS, NOTA_EFEITO, alternarConferencia, conferenciasDaFalha, marcarDuvidosa,
  type Contestacao, type DiagnosticoContestado, type Efeito, type IdDuvidosa,
} from '../core/contestacao';
import { Folha } from './comp/Folha';
import { fmt } from './campos';
import { FolhaDebate } from './DebateIa';
import { NOME_IA, iaEmUso, useEscolhaIa } from '../foto/ia';

export const NOMES_INDICADOR: Record<keyof Indicadores, string> = {
  pBaixa: 'Pressão de baixa', pAlta: 'Pressão de alta', sa: 'Superaquecimento', sr: 'Sub-resfriamento',
  corrente: 'Corrente', dtAr: 'Queda de temp. do ar',
};

const ROTULO_EFEITO: Record<Efeito, string> = { descarta: 'Descarta', enfraquece: 'Enfraquece', reforca: 'Reforça', confirma: 'Confirma' };

const FEMININO = new Set<keyof Indicadores>(['pBaixa', 'pAlta', 'corrente', 'dtAr']);
const estado = (k: keyof Indicadores, e: string) => (FEMININO.has(k) ? e.replace(/o$/, 'a') : e);

/** O número por trás de cada indicador, como a tela mostra. */
function valorDoIndicador(k: keyof Indicadores, c: Calculos): string {
  switch (k) {
    case 'pBaixa': return c.dtd !== null ? `DTD ${fmt(c.dtd)}\u00a0K` : '';
    case 'pAlta': return c.ctoa !== null ? `CTOA ${fmt(c.ctoa)}\u00a0K` : '';
    case 'sa': return c.saEvap !== null ? `${fmt(c.saEvap)}\u00a0K no evaporador` : c.saTotal !== null ? `${fmt(c.saTotal)}\u00a0K` : '';
    case 'sr': return c.sr !== null ? `${fmt(c.sr)}\u00a0K` : '';
    case 'corrente': return c.correnteRel !== null ? `${fmt(c.correnteRel * 100, 0)}\u00a0% da placa` : '';
    case 'dtAr': return c.dtAr !== null ? `${fmt(c.dtAr)}\u00a0K` : '';
  }
}

export function textoIndicador(k: keyof Indicadores, e: string, c: Calculos): string {
  const v = valorDoIndicador(k, c);
  return `${NOMES_INDICADOR[k]} ${estado(k, e)}${v ? ` (${v})` : ''}`;
}

interface Props {
  falha: Falha | null;
  aoFechar: () => void;
  perfil: Perfil;
  /** Diagnóstico sem contestação (para mostrar por que o app sugeriu). */
  original: DiagnosticoContestado;
  /** Diagnóstico com a contestação de agora. */
  atual: DiagnosticoContestado;
  contestacao: Contestacao;
  aoMudar: (c: Contestacao) => void;
  /** Leituras do atendimento (vão para o debate com a IA). */
  l: Leituras;
  relato?: string;
  arEstimado?: boolean;
}

export function FolhaContestar({ falha, aoFechar, perfil, original, atual, contestacao: ct, aoMudar, l, relato, arEstimado }: Props) {
  const [debatendo, setDebatendo] = useState(false);
  const escolha = useEscolhaIa(false);
  const ia = iaEmUso(escolha);
  if (!falha) return <Folha aberta={false} titulo="" aoFechar={aoFechar}>{null}</Folha>;
  const falas = ct.debates?.[falha.id]?.length ?? 0;
  const h0 = original.hipoteses.find((h) => h.falha.id === falha.id);
  const k = original.calculos;
  const agora = atual.descartadas.some((d) => d.falha.id === falha.id) ? 'Descartada por você'
    : atual.hipoteses.find((h) => h.falha.id === falha.id)?.confirmada ? 'Confirmada em campo'
      : (() => {
        const i = atual.hipoteses.findIndex((h) => h.falha.id === falha.id);
        return i >= 0 ? `${i + 1}ª da lista, ${fmt(atual.hipoteses[i].pontuacao * 100, 0)}%` : 'Saiu da lista (nota abaixo de 40%)';
      })();
  const confs = conferenciasDaFalha(falha.id, perfil);
  // Só as leituras que entraram na conta (ou já marcadas) podem ser duvidosas.
  const duvidaveis = LEITURAS_DUVIDOSAS.filter((d) => ct.duvidosas[d.id] !== undefined
    || d.tira.some((x) => original.indicadores[x] !== null));

  return (
    <Folha aberta titulo="Contestar" aoFechar={aoFechar}>
      <div class="contestar">
        <p class="contestar-falha">{falha.nome}</p>
        <p class="contestar-agora" role="status">Agora: <strong>{agora}</strong></p>

        <h3 class="contestar-titulo">Por que o app sugeriu</h3>
        {h0 ? (
          <ul class="contestar-porque">
            {h0.combinam.map((x) => <li class="combina">Combina: {textoIndicador(x, original.indicadores[x]!, k)}</li>)}
            {h0.contrariam.map((x) => <li class="contraria">Não combina: {textoIndicador(x, original.indicadores[x]!, k)}</li>)}
            {falha.id === 'restricao' && k.quedaFiltro !== null && k.quedaFiltro > 2 && <li class="combina">Combina: queda de {fmt(k.quedaFiltro)} K no filtro secador</li>}
          </ul>
        ) : <p class="nota">As leituras sozinhas não apontavam esta falha.</p>}

        <h3 class="contestar-titulo">O que você conferiu em campo</h3>
        {confs.map((c) => {
          const marcada = ct.conferencias.includes(c.id);
          const ef = c.efeitos[falha.id]!;
          const outras = Object.entries(c.efeitos).filter(([f]) => f !== falha.id).length;
          return (
            <label class={`contestar-item${marcada ? ' marcado' : ''}`}>
              <input type="checkbox" checked={marcada} onChange={() => aoMudar(alternarConferencia(ct, c.id))} />
              <span>
                {c.texto}
                <span class={`contestar-efeito efeito-${ef}`}>{ROTULO_EFEITO[ef]}{outras ? ' (mexe em outras também)' : ''}</span>
                {marcada && NOTA_EFEITO[c.id] && <span class="contestar-nota">{NOTA_EFEITO[c.id]}</span>}
                {marcada && c.semReservatorio && perfil.comReservatorio && <span class="contestar-nota">Com reservatório o visor não conta.</span>}
              </span>
            </label>
          );
        })}

        <h3 class="contestar-titulo">Leitura duvidosa</h3>
        <p class="nota ajuda">Toque no motivo: a leitura sai da conta. Toque de novo para voltar.</p>
        {duvidaveis.map((d) => {
          const motivo = ct.duvidosas[d.id];
          return (
            <div class={`contestar-duvida${motivo ? ' marcado' : ''}`}>
              <span class="contestar-duvida-nome">{d.nome}{motivo ? ': fora da conta' : ''}</span>
              <div class="chips">
                {d.motivos.map((m) => (
                  <button type="button" class={`chip${motivo === m ? ' ativo' : ''}`} aria-pressed={motivo === m}
                    onClick={() => aoMudar(marcarDuvidosa(ct, d.id as IdDuvidosa, motivo === m ? null : m))}>{m}</button>
                ))}
              </div>
              {motivo && d.nota && <p class="contestar-nota">{d.nota}</p>}
            </div>
          );
        })}

        <h3 class="contestar-titulo">Para toda a lista</h3>
        <label class={`contestar-item${ct.estabilizando ? ' marcado' : ''}`}>
          <input type="checkbox" checked={!!ct.estabilizando} onChange={() => {
            const { estabilizando: _, ...resto } = ct;
            aoMudar(ct.estabilizando ? resto : { ...resto, estabilizando: true });
          }} />
          <span>O sistema ligou há menos de 15 minutos ou o ambiente ainda está baixando</span>
        </label>
        <label class="campo-livre contestar-outro">
          <span>Outro motivo</span>
          <textarea rows={3} value={ct.outro ?? ''} placeholder="O que você viu e o app não sabe"
            onInput={(e) => {
              const v = (e.target as HTMLTextAreaElement).value;
              const { outro: _, ...resto } = ct;
              aoMudar(v ? { ...resto, outro: v } : resto);
            }} />
        </label>
        <p class="nota ajuda">O outro motivo fica guardado no atendimento e vai junto quando você debate com a IA.</p>

        <h3 class="contestar-titulo">Debater com IA</h3>
        <p class="nota ajuda">Para o que a lista não cobre: escreva seu argumento e a IA responde com base nas leituras. Precisa de internet.</p>
        <button type="button" class="botao botao-secundario largura-toda" onClick={() => setDebatendo(true)}>
          {falas ? `Continuar o debate (${falas} ${falas === 1 ? 'fala' : 'falas'})` : `Debater com ${ia ? NOME_IA[ia] : 'IA'}`}
        </button>
      </div>
      <FolhaDebate falha={debatendo ? falha : null} aoFechar={() => setDebatendo(false)} perfil={perfil} l={l} d={atual}
        contestacao={ct} aoMudar={aoMudar} relato={relato} arEstimado={arEstimado} />
    </Folha>
  );
}
