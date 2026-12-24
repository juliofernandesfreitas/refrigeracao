/**
 * Descobrir teclas: manda ao alicate o toque demorado de cada tecla, um por vez, para achar o que troca a função como F1 a F4.
 * O app compara a função antes e depois; o que só aparece no visor (luz, menu) o técnico anota.
 */
import { useState } from 'preact/hooks';
import { teclasParaDescobrir, type LeituraAlicate } from '../bluetooth/cms061';
import { apertarTecla, situacaoAlicate } from './AlicateBluetooth';
import { Folha } from './comp/Folha';

interface Teste { antes: string; depois: string; nota: string }
/** Fica na memória enquanto o app está aberto: fechar a folha não perde o que já foi testado. */
let guardados: Record<number, Teste> = {};
/** Tempo para o alicate trocar de função e mandar leitura nova. */
const ESPERA_MS = 1500;

const nomeDa = (c: number) => teclasParaDescobrir().find((t) => t.codigo === c)?.nome ?? String(c);

function resumo(l: LeituraAlicate | null): string {
  if (!l) return 'sem leitura';
  const marcas = [l.auto && 'AUTO', l.hold && 'HOLD', l.rel && 'REL', l.min && 'MIN', l.max && 'MAX', l.inrush && 'INRUSH'].filter(Boolean);
  return [l.nome, l.unidade, ...marcas].filter(Boolean).join(' ');
}

export function textoDosTestes(t: Record<number, Teste>): string {
  const linhas = Object.entries(t).map(([c, x]) => `${nomeDa(Number(c))}: ${x.antes === x.depois ? `não mudou (${x.antes})` : `${x.antes} → ${x.depois}`}${x.nota.trim() ? ` | ${x.nota.trim()}` : ''}`);
  return ['Teclas do CMS061, toque demorado', ...linhas].join('\n');
}

export function DescobrirTeclas({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [comecou, setComecou] = useState(false);
  const [testes, setTestes] = useState(guardados);
  const [enviando, setEnviando] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const guardar = (c: number, p: Partial<Teste>) => {
    guardados = { ...guardados, [c]: { ...(guardados[c] ?? { antes: '', depois: '', nota: '' }), ...p } };
    setTestes(guardados);
  };
  const enviar = async (c: number) => {
    setMsg('');
    setEnviando(c);
    const antes = resumo(situacaoAlicate().leitura);
    const ok = await apertarTecla(c, true);
    if (ok) {
      await new Promise((r) => setTimeout(r, ESPERA_MS));
      const s = situacaoAlicate();
      guardar(c, { antes, depois: s.estado === 'lendo' ? resumo(s.leitura) : 'desconectou' });
    } else setMsg('O alicate não recebeu a tecla. Confira a conexão.');
    setEnviando(null);
  };
  const copiar = async () => {
    try { await navigator.clipboard.writeText(textoDosTestes(testes)); setMsg('Resultado copiado.'); } catch { setMsg('Não deu para copiar neste celular.'); }
  };
  return (
    <Folha aberta={aberta} titulo="Descobrir teclas" aoFechar={aoFechar} rotuloFechar="Fechar">
      {!comecou ? (
        <div class="ali-descobrir">
          <p><b>Antes de começar:</b> tire as pontas de prova e deixe a garra sem nenhum fio.</p>
          <p>O app manda o toque demorado de cada tecla, como se você segurasse o botão, para ver se algum troca a função como F1 a F4. O fabricante não explica o que cada um faz: algum pode mudar uma configuração do alicate.</p>
          <button type="button" class="botao botao-principal" onClick={() => setComecou(true)}>Alicate livre, começar</button>
        </div>
      ) : (
        <div class="ali-descobrir">
          <p class="nota">Toque em uma tecla por vez e olhe o visor do alicate. Anote o que o app não vê, como luz ou menu.</p>
          {teclasParaDescobrir().map(({ codigo: c, nome }) => {
            const t = testes[c];
            const mudou = t && t.antes !== t.depois;
            return (
              <div class={`ali-codigo${mudou ? ' mudou' : ''}`} key={c}>
                <button type="button" class="botao botao-secundario" disabled={enviando !== null} onClick={() => void enviar(c)}>{enviando === c ? 'Enviando…' : nome}</button>
                <span role="status">{!t ? 'Não testado' : mudou ? `${t.antes} → ${t.depois}` : 'Não mudou a leitura'}</span>
                {t && <input type="text" value={t.nota} placeholder="O que mudou no visor?" aria-label={`Anotação da tecla ${nome}`} onInput={(e) => guardar(c, { nota: e.currentTarget.value })} />}
              </div>
            );
          })}
          {msg && <p class="nota" role="status">{msg}</p>}
          <button type="button" class="botao botao-principal" disabled={Object.keys(testes).length === 0} onClick={() => void copiar()}>Copiar resultado</button>
        </div>
      )}
    </Folha>
  );
}
