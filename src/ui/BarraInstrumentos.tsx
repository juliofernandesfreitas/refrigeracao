/**
 * Barra "Instrumentos": uma luz para o manifold, uma para o vacuômetro e uma para o alicate, e um botão que conecta os três.
 * Verde = lendo, amarela = conectando ou reconectando, vermelha = problema, cinza = desconectado.
 */
import { useEffect } from 'preact/hooks';
import { podeUsarOsProprios } from '../bluetooth/origem';
import { temBluetooth } from '../bluetooth/plugin';
import type { EstadoAoVivo } from '../bluetooth/manifoldAoVivo';
import { conectarManifold, conectarManifoldAoAbrir, useManifoldAoVivo } from './ManifoldBluetooth';
import { conectarVacuometro, conectarVacuometroAoAbrir, useVacuometro } from './VacuometroTesto';
import { conectarAlicate, conectarAlicateAoAbrir, useAlicate } from './AlicateBluetooth';
import { Icone } from './comp/Icone';
import { AvisoGravando } from './Gravacoes';

type Luz = 'verde' | 'amarela' | 'vermelha' | 'cinza';

export function luzDe(estado: EstadoAoVivo, reconectando: boolean): Luz {
  if (estado === 'lendo') return 'verde';
  if (reconectando || estado === 'procurando' || estado === 'conectando' || estado === 'iniciando') return 'amarela';
  return estado === 'erro' ? 'vermelha' : 'cinza';
}

const TEXTO_LUZ: Record<Luz, string> = { verde: 'ao vivo', amarela: 'conectando', vermelha: 'sem conexão', cinza: 'desligado' };

/** Conecta os três, um depois do outro (o Bluetooth do Android lida melhor com uma conexão por vez). */
export async function conectarInstrumentos(): Promise<void> {
  if (!(await podeUsarOsProprios())) return;
  await conectarManifold();
  await conectarVacuometro();
  await conectarAlicate();
}

interface Props {
  /** Conecta sozinho, ao abrir a tela, os instrumentos que já funcionaram antes neste celular. */
  aoAbrir?: boolean;
}

export function BarraInstrumentos({ aoAbrir = true }: Props) {
  const m = useManifoldAoVivo();
  const v = useVacuometro();
  const a = useAlicate();
  useEffect(() => {
    if (!aoAbrir || !temBluetooth()) return;
    // Um depois do outro: várias procuras ao mesmo tempo atrapalham o Bluetooth do Android.
    void conectarManifoldAoAbrir().then(conectarVacuometroAoAbrir).then(conectarAlicateAoAbrir);
  }, []);
  if (!temBluetooth()) return null;
  const lm = luzDe(m.estado, m.reconectando);
  const lv = luzDe(v.estado, v.reconectando);
  const la = luzDe(a.estado, a.reconectando);
  const tudoLigado = [lm, lv, la].every((l) => l === 'verde');
  const ocupado = [lm, lv, la].includes('amarela');
  const item = (nome: string, luz: Luz, aoTocar: () => void) => (
    <button type="button" class={`instr-item luz-${luz}`} onClick={aoTocar} disabled={luz === 'verde' || luz === 'amarela'}
      aria-label={`${nome}: ${TEXTO_LUZ[luz]}${luz === 'verde' || luz === 'amarela' ? '' : '. Toque para conectar'}`}>
      <span class="instr-luz" aria-hidden="true" />
      <span class="instr-nome">{nome}</span>
      <span class="instr-estado">{TEXTO_LUZ[luz]}</span>
    </button>
  );
  return (
    <div class="instr" role="group" aria-label="Instrumentos Bluetooth">
      {item('Manifold', lm, () => void conectarManifold())}
      {item('Vacuômetro', lv, () => void conectarVacuometro())}
      {item('Alicate', la, () => void conectarAlicate())}
      {!tudoLigado && (
        <button type="button" class="botao botao-secundario botao-pilula instr-conectar" disabled={ocupado} onClick={() => void conectarInstrumentos()}>
          <Icone nome="bluetooth" />{ocupado ? 'Conectando…' : 'Conectar instrumentos'}
        </button>
      )}
      <AvisoGravando />
    </div>
  );
}

/** Luzinhas no topo de Aparelhos: manifold, vacuômetro e alicate (só aparecem se o aparelho tem Bluetooth). */
export function LuzesTopo() {
  const m = useManifoldAoVivo();
  const v = useVacuometro();
  const a = useAlicate();
  if (!temBluetooth()) return null;
  const lm = luzDe(m.estado, m.reconectando);
  const lv = luzDe(v.estado, v.reconectando);
  const la = luzDe(a.estado, a.reconectando);
  return (
    <span class="luzes-topo" role="group" aria-label="Instrumentos Bluetooth">
      <span class={`luz-topo luz-${lm}`} aria-label={`Manifold: ${TEXTO_LUZ[lm]}`}><span class="instr-luz" aria-hidden="true" />Manifold</span>
      <span class={`luz-topo luz-${lv}`} aria-label={`Vacuômetro: ${TEXTO_LUZ[lv]}`}><span class="instr-luz" aria-hidden="true" />Vácuo</span>
      <span class={`luz-topo luz-${la}`} aria-label={`Alicate: ${TEXTO_LUZ[la]}`}><span class="instr-luz" aria-hidden="true" />Alicate</span>
    </span>
  );
}
