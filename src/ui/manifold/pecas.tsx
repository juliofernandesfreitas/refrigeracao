/** Peças do tema Manifold: topo, fichas sublinhadas, linhas que abrem outra tela, estado e grade de ferramentas. */
import { cls } from '../comp/familia';
import type { ComponentChildren } from 'preact';
import type { Estado } from '../../core/diagnostico';
import { Icone, type NomeIcone } from '../comp/Icone';
import { TEXTO_ESTADO } from '../comp/EtiquetaEstado';
import type { Ferramenta, OpcaoFerramenta } from './telas';

const ICONE_ESTADO: Record<Estado, NomeIcone> = { baixo: 'desce', normal: 'ok', alto: 'sobe' };

/** Alto, baixo ou normal: seta (ou certo), palavra e cor, nunca só a cor. */
export function Situacao({ estado, texto = TEXTO_ESTADO[estado].palavra }: { estado: Estado; texto?: string }) {
  return <span class={cls(`mf-estado ${estado === 'normal' ? 'ok' : 'fora'}`)}><Icone nome={ICONE_ESTADO[estado]} tamanho={18} espessura={3} />{texto}</span>;
}

/** Fichas de uma aba, sublinhadas (Pressões, Vácuo, Elétrica). */
export function Fichas<T extends string>({ rotulo, fichas, ativa, aoEscolher }: {
  rotulo: string; fichas: readonly { id: T; nome: string }[]; ativa: T; aoEscolher: (id: T) => void;
}) {
  return (
    <div class={cls('mf-fichas')} role="tablist" aria-label={rotulo}>
      {fichas.map((f) => <button type="button" role="tab" key={f.id} aria-selected={ativa === f.id} onClick={() => aoEscolher(f.id)}>{f.nome}</button>)}
    </div>
  );
}

/** Linha que abre outra tela ou folha: título, explicação curta embaixo e o valor à direita. */
export function Linha({ icone, titulo, sub, valor, aviso, aoTocar }: {
  icone?: NomeIcone; titulo: ComponentChildren; sub?: ComponentChildren; valor?: ComponentChildren; aviso?: boolean; aoTocar: () => void;
}) {
  return (
    <button type="button" class={cls('mf-linha')} onClick={aoTocar}>
      {icone && <Icone nome={icone} tamanho={24} espessura={2} />}
      <span class={cls('mf-linha-texto')}>
        <span>{titulo}{aviso && <span class={cls('mf-ponto')} aria-label="Novidade não vista" />}</span>
        {sub && <small>{sub}</small>}
      </span>
      {valor !== undefined && valor !== '' && <span class={cls('mf-linha-valor')}>{valor}</span>}
      <Icone nome="direita" tamanho={18} />
    </button>
  );
}

export function Lista({ children }: { children: ComponentChildren }) {
  return <div class={cls('mf-lista')}>{children}</div>;
}

/** Quebra os nomes compridos na sílaba certa (com a letra do celular grande eles não cabem inteiros). */
const comHifen = (nome: string) => nome.replace('Compressores', 'Compres­sores').replace('Controladores', 'Controla­dores');

/** Grade de ferramentas: três por linha; em tela muito estreita viram linhas. */
export function Grade({ itens, aoAbrir }: { itens: readonly OpcaoFerramenta[]; aoAbrir: (id: Ferramenta) => void }) {
  return (
    <div class={cls('mf-grade')}>
      {itens.map((f) => (
        <button type="button" key={f.id} aria-label={f.nome} onClick={() => aoAbrir(f.id)}>
          <Icone nome={f.icone} tamanho={24} espessura={2} /><span>{comHifen(f.nome)}</span>
        </button>
      ))}
    </div>
  );
}

/** SA e SR lado a lado, com a cor de cada lado. */
export function ParSaSr({ itens }: { itens: readonly { lado: 'baixa' | 'alta'; rotulo: string; valor: string; estado: Estado | null; nota?: string }[] }) {
  return (
    <div class={cls('mf-par')}>
      {itens.map((i) => (
        <div class={i.lado} key={i.lado}>
          <small>{i.rotulo}</small>
          <b>{i.valor}</b>
          {i.estado && <Situacao estado={i.estado} />}
          {i.nota && <span class={cls('mf-faixa')}>{i.nota}</span>}
        </div>
      ))}
    </div>
  );
}
