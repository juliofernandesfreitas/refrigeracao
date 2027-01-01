/** Tema Manifold › Serviços › Histórico: atendimentos salvos e gravações dos instrumentos na mesma lista. */
import { cls } from '../comp/familia';
import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { duracaoS, fmtDuracao, instrumentosDa, type Gravacao } from '../../core/gravacao';
import { fluido } from '../../core/saturacao';
import type { Atendimento } from '../atendimentos';
import type { Config } from '../config';
import { FolhaGravacao } from '../Gravacoes';
import { useGravacoes } from '../gravacoes';
import { FolhaAtendimento } from '../mais/Atendimentos';
import { TemperaturaInterna } from '../relatorio/TemperaturaInterna';
import { fmtN } from '../new/AoVivo';
import { diaCurto, juntarHistorico, segundosGravados } from './historico';
import { Linha, Lista } from './pecas';

const nomeFluido = (id: string) => { try { return fluido(id).rotulo; } catch { return id; } };
const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { timeStyle: 'short' });
const APARELHO: Record<string, string> = { manifold: 'Manifold', vacuometro: 'Vacuômetro', alicate: 'Alicate' };
const nomeDaGravacao = (g: Gravacao) => g.obs.trim() || `Gravação: ${instrumentosDa(g).map((i) => APARELHO[i].toLowerCase()).join(' e ')}`;

/** Uma visita ou gravação pronta para mostrar. */
export interface EntradaHistorico {
  id: string; titulo: string; dia: string; hora: string; gravado: string; abrir: () => void;
  /** Só nos atendimentos: a conclusão salva, com SA e SR. */
  visita: { conclusao: string; normal: boolean | null; sa: string; sr: string } | null;
}
export function HistoricoManifold({ atendimentos, cfg, telaOcupada, aoContinuar, aoApagar, aoRelatorio, salvarVisita, verGravacaoAtual, Entradas }: {
  atendimentos: Atendimento[]; cfg: Config;
  telaOcupada: (id: string) => boolean; aoContinuar: (a: Atendimento) => void; aoApagar: (id: string) => void;
  verGravacaoAtual: () => void;
  aoRelatorio: (id: string) => void;
  salvarVisita: () => void;
  /** Outro desenho para a lista. Vazio, carregamento e janelas são os mesmos. */
  Entradas?: (x: { itens: EntradaHistorico[] }) => ComponentChildren;
}) {
  const { lista: gravacoes, atual, carregada } = useGravacoes();
  const itens = useMemo(() => juntarHistorico(atendimentos, gravacoes), [atendimentos, gravacoes]);
  const [abertoId, setAbertoId] = useState<string | null>(null);
  const [gravacaoId, setGravacaoId] = useState<string | null>(null);
  const aberto = itens.find((i) => i.id === abertoId);
  const resumo = (a: Atendimento) => {
    if (!a.resumo) return nomeFluido(a.contexto.fluido);
    return `${a.resumo.normal ? 'Dentro das faixas' : a.resumo.falha ?? 'Fora das faixas'}. SA ${fmtN(a.resumo.sa)} K, SR ${fmtN(a.resumo.sr)} K`;
  };
  const entrada = (i: (typeof itens)[number]): EntradaHistorico => {
    const a = i.atendimento, s = segundosGravados(i), base = { id: i.id, dia: diaCurto(i.quando), hora: hora(i.quando), gravado: s > 0 ? fmtDuracao(s) : '' };
    if (!a) return { ...base, titulo: nomeDaGravacao(i.gravacoes[0]), visita: null, abrir: () => setGravacaoId(i.id) };
    const r = a.resumo;
    return { ...base, titulo: a.local || 'Sem local', abrir: () => setAbertoId(i.id), visita: { conclusao: !r ? nomeFluido(a.contexto.fluido) : r.normal ? 'Dentro das faixas' : r.falha ?? 'Fora das faixas', normal: r ? r.normal : null, sa: r ? fmtN(r.sa) : '', sr: r ? fmtN(r.sr) : '' } };
  };
  return (
    <>
      {atual && <Lista><Linha icone="grafico" titulo="Gravando agora" sub={`Desde ${hora(atual.inicio)}. Toque para ver gráficos e tabela`} aoTocar={verGravacaoAtual} /></Lista>}
      <TemperaturaInterna />
      <button type="button" class="botao botao-secundario largura-toda" onClick={salvarVisita}>Salvar visita</button>
      {!carregada && itens.length === 0 && <p class="nota">Carregando o histórico…</p>}
      {carregada && itens.length === 0 && !atual && (
        <div class={cls('mf-vazio')}>
          <h2>Nada salvo ainda</h2>
          <p>Salve um atendimento em Medir, ou conecte o manifold, o vacuômetro ou o alicate: a gravação aparece aqui sozinha.</p>
        </div>
      )}
      {Entradas ? itens.length > 0 && <Entradas itens={itens.map(entrada)} /> : (
      <Lista>
        {itens.map((i) => {
          const s = segundosGravados(i);
          const gravado = s > 0 ? `${fmtDuracao(s)} de gravação` : '';
          return i.atendimento
            ? <Linha key={i.id} titulo={i.atendimento.local || 'Sem local'} sub={<>{resumo(i.atendimento)}{gravado && <><br />{gravado}</>}</>} valor={diaCurto(i.quando)} aoTocar={() => setAbertoId(i.id)} />
            : <Linha key={i.id} titulo={nomeDaGravacao(i.gravacoes[0])} sub={`${hora(i.quando)}, ${fmtDuracao(duracaoS(i.gravacoes[0]))}`} valor={diaCurto(i.quando)} aoTocar={() => setGravacaoId(i.id)} />;
        })}
      </Lista>
      )}
      <FolhaAtendimento aberto={aberto?.atendimento ?? undefined} cfg={cfg} telaOcupada={telaOcupada} aoContinuar={aoContinuar} aoApagar={aoApagar} aoRelatorio={aoRelatorio} aoFechar={() => setAbertoId(null)}
        extra={aberto && aberto.gravacoes.length > 0 ? (
          <Lista>{aberto.gravacoes.map((g) => <Linha key={g.id} icone="grafico" titulo="Gravação da visita" sub={`${hora(g.inicio)}, ${fmtDuracao(duracaoS(g))}`} aoTocar={() => setGravacaoId(g.id)} />)}</Lista>
        ) : undefined} />
      <FolhaGravacao aberta={gravacoes.find((g) => g.id === gravacaoId) ?? null} unidade={cfg.unidade} aoFechar={() => setGravacaoId(null)} />
    </>
  );
}
