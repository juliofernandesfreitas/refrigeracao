import { useState } from 'preact/hooks';
import { Icone } from './Icone';
import { comCaminho } from '../caminhos';
import { dicasDaTela, pendentesDaTela, useDicas, type TelaDica } from '../dicas';

/** Telas cujo cartão o técnico minimizou nesta sessão (a dica continua pendente para a próxima vez). */
const minimizadas = new Set<TelaDica>();

/** Botão `?` do cabeçalho: reabre a orientação da tela quando quiser. Some se a tela não tem dicas. */
export function BotaoAjudaDica({ tela, aberta, aoAlternar }: { tela: TelaDica | null; aberta: boolean; aoAlternar: () => void }) {
  if (!tela || dicasDaTela(tela).length === 0) return null;
  return (
    <button type="button" class="botao-painel botao-ajuda" onClick={aoAlternar} aria-pressed={aberta} aria-label="Dicas desta tela">
      <Icone nome="ajuda" tamanho={22} espessura={2.4} />
    </button>
  );
}

/**
 * Cartão de dica no topo da tela: aparece na primeira visita (se as dicas estiverem ativas), sem janela e sem travar o fluxo.
 * "Entendi" dispensa só aquela dica; a seta minimiza o cartão; o `?` do cabeçalho mostra todas as dicas da tela de novo.
 */
export function DicaContextual({ tela, reaberta, aoFecharReaberta }: { tela: TelaDica | null; reaberta: boolean; aoFecharReaberta: () => void }) {
  const dicas = useDicas();
  const [, atualizar] = useState(0);
  if (!tela) return null;

  const lista = reaberta ? dicasDaTela(tela) : dicas.dicasAtivas ? pendentesDaTela(tela, dicas.dispensadas) : [];
  if (lista.length === 0) return null;

  const minimizada = !reaberta && minimizadas.has(tela);
  const mudarMinimizada = (v: boolean) => { if (v) minimizadas.add(tela); else minimizadas.delete(tela); atualizar((n) => n + 1); };

  if (minimizada) {
    return (
      <button type="button" class="dica dica-minima" onClick={() => mudarMinimizada(false)} aria-expanded="false" aria-label={`Mostrar dica: ${lista[0].titulo}`}>
        <span class="dica-icone"><Icone nome={lista[0].icone} tamanho={18} /></span>
        <span class="dica-minima-texto">Dica: {lista[0].titulo}</span>
        <Icone nome="abaixo" tamanho={16} espessura={2.4} />
      </button>
    );
  }

  // Na primeira visita, uma dica por vez (a próxima entra quando esta for dispensada); reaberta mostra todas.
  const mostradas = reaberta ? lista : [lista[0]];
  return (
    <section class="dica" role="region" aria-label="Dica de uso">
      {mostradas.map((d) => (
        <div class="dica-item" key={d.id}>
          <span class="dica-icone"><Icone nome={d.icone} tamanho={20} /></span>
          <div class="dica-corpo">
            <h2 class="dica-titulo">{d.titulo}</h2>
            <p class="dica-texto">{comCaminho(d.texto)}</p>
          </div>
        </div>
      ))}
      <div class="dica-acoes">
        {!reaberta && lista.length > 1 && <span class="dica-contagem">1 de {lista.length}</span>}
        {!reaberta && (
          <button type="button" class="dica-ocultar" onClick={() => mudarMinimizada(true)} aria-label="Minimizar dica">
            <Icone nome="acima" tamanho={18} espessura={2.4} />
          </button>
        )}
        <button type="button" class="botao botao-principal botao-pilula" onClick={() => {
          dicas.dispensar(mostradas.map((d) => d.id));
          if (reaberta) aoFecharReaberta();
        }}>Entendi</button>
      </div>
    </section>
  );
}
