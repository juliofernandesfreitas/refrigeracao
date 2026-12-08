/**
 * Barra "Instrumentos": uma luz para o manifold e outra para o vacuômetro, e um botão que conecta os dois.
 * Verde = lendo, amarela = conectando ou reconectando, vermelha = problema, cinza = desconectado.
 */
import { useEffect } from 'preact/hooks';
import { temBluetooth } from '../bluetooth/plugin';
import type { EstadoAoVivo } from '../bluetooth/manifoldAoVivo';
import { conectarManifold, conectarManifoldAoAbrir, useManifoldAoVivo } from './ManifoldBluetooth';
import { conectarVacuometro, conectarVacuometroAoAbrir, useVacuometro } from './VacuometroTesto';
import { Icone } from './comp/Icone';
import { AvisoGravando } from './Gravacoes';

type Luz = 'verde' | 'amarela' | 'vermelha' | 'cinza';

export function luzDe(estado: EstadoAoVivo, reconectando: boolean): Luz {
  if (estado === 'lendo') return 'verde';
  if (reconectando || estado === 'procurando' || estado === 'conectando' || estado === 'iniciando') return 'amarela';
  return estado === 'erro' ? 'vermelha' : 'cinza';
}

const TEXTO_LUZ: Record<Luz, string> = { verde: 'ao vivo', amarela: 'conectando', vermelha: 'sem conexão', cinza: 'desligado' };

/** Conecta os dois, um depois do outro (o Bluetooth do Android lida melhor com uma conexão por vez). */
export async function conectarInstrumentos(): Promise<void> {
  await conectarManifold();
  await conectarVacuometro();
}

interface Props {
  /** Conecta sozinho, ao abrir a tela, os instrumentos que já funcionaram antes neste celular. */
  aoAbrir?: boolean;
}

export function BarraInstrumentos({ aoAbrir = true }: Props) {
  const m = useManifoldAoVivo();
  const v = useVacuometro();
  useEffect(() => {
    if (!aoAbrir || !temBluetooth()) return;
    // Um depois do outro: duas procuras ao mesmo tempo atrapalham o Bluetooth do Android.
    void conectarManifoldAoAbrir().then(conectarVacuometroAoAbrir);
  }, []);
  if (!temBluetooth()) return null;
  const lm = luzDe(m.estado, m.reconectando);
  const lv = luzDe(v.estado, v.reconectando);
  const tudoLigado = lm === 'verde' && lv === 'verde';
  const ocupado = lm === 'amarela' || lv === 'amarela';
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
      {!tudoLigado && (
        <button type="button" class="botao botao-secundario botao-pilula instr-conectar" disabled={ocupado} onClick={() => void conectarInstrumentos()}>
          <Icone nome="bluetooth" />{ocupado ? 'Conectando…' : 'Conectar instrumentos'}
        </button>
      )}
      <AvisoGravando />
    </div>
  );
}

/** Duas luzinhas no topo de Aparelhos: manifold e vacuômetro (só aparecem se o aparelho tem Bluetooth). */
export function LuzesTopo() {
  const m = useManifoldAoVivo();
  const v = useVacuometro();
  if (!temBluetooth()) return null;
  const lm = luzDe(m.estado, m.reconectando);
  const lv = luzDe(v.estado, v.reconectando);
  return (
    <span class="luzes-topo" role="group" aria-label="Instrumentos Bluetooth">
      <span class={`luz-topo luz-${lm}`} aria-label={`Manifold: ${TEXTO_LUZ[lm]}`}><span class="instr-luz" aria-hidden="true" />Manifold</span>
      <span class={`luz-topo luz-${lv}`} aria-label={`Vacuômetro: ${TEXTO_LUZ[lv]}`}><span class="instr-luz" aria-hidden="true" />Vacuômetro</span>
    </span>
  );
}
