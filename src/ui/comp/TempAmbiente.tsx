import { useEffect, useState } from 'preact/hooks';
import type { Faixa, Perfil } from '../../core/perfis';
import { lerNumero } from '../campos';

/** Número para a caixa: inteiro sem casas (−30), fração com vírgula (−2,5). */
function paraCaixa(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
}

/** Lê o que foi digitado aceitando também o sinal de menos tipográfico (−). */
function ler(s: string): number | undefined {
  return lerNumero(s.replace('−', '-'));
}

/**
 * Faixa de temperatura da câmara ou do ambiente (°C), da mais fria à mais quente, com tecla ±
 * em cada caixa: o teclado numérico do Android nem sempre tem sinal de menos.
 */
export function TempAmbiente({ perfil, aoMudar }: { perfil: Perfil; aoMudar: (f: Faixa) => void }) {
  const f = perfil.tAmbiente;
  // Texto de cada caixa fica aqui enquanto digita ("-", "-3", ...); só vira número salvo quando dá para ler.
  const [textos, setTextos] = useState<[string, string]>(() => (f ? [paraCaixa(f[0]), paraCaixa(f[1])] : ['', '']));
  useEffect(() => {
    if (!f) return;
    setTextos((t) => [ler(t[0]) === f[0] ? t[0] : paraCaixa(f[0]), ler(t[1]) === f[1] ? t[1] : paraCaixa(f[1])]);
  }, [f?.[0], f?.[1], perfil.id]);
  if (!f) return null;
  const digitar = (i: 0 | 1, texto: string) => {
    const t: [string, string] = [...textos] as [string, string];
    t[i] = texto;
    setTextos(t);
    const n = ler(texto);
    if (n === undefined) return;
    const nova: Faixa = [...f] as Faixa;
    nova[i] = n;
    aoMudar(nova);
  };
  const trocarSinal = (i: 0 | 1) => {
    const t = textos[i].trim();
    digitar(i, t.startsWith('-') || t.startsWith('−') ? t.slice(1) : '-' + t);
  };
  const caixa = (i: 0 | 1, rotulo: string) => (
    <label class="temp-amb-caixa">
      <span class="temp-amb-rotulo">{rotulo}</span>
      <span class="temp-amb-linha">
        <button type="button" class="campo-sinal" aria-label={`Trocar sinal da temperatura ${rotulo.toLowerCase()}`} onClick={() => trocarSinal(i)}>±</button>
        <input type="text" inputMode="decimal" autocomplete="off" aria-label={`Temperatura ${rotulo.toLowerCase()}, °C`} value={textos[i]}
          onInput={(e) => digitar(i, (e.target as HTMLInputElement).value)}
          onBlur={() => setTextos([paraCaixa(f[0]), paraCaixa(f[1])])} />
        <span class="campo-unidade">°C</span>
      </span>
    </label>
  );
  return (
    <div class="temp-amb" role="group" aria-label="Temperatura da câmara ou ambiente">
      <span class="temp-amb-titulo">Temperatura da câmara ou ambiente</span>
      <div class="temp-amb-caixas">
        {caixa(0, 'Mais fria')}
        {caixa(1, 'Mais quente')}
      </div>
    </div>
  );
}
