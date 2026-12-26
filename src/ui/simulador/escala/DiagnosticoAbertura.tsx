/** Por que o simulador em Vulkan não abriu, com o texto pronto para copiar e mandar. */
import { useEffect, useState } from 'preact/hooks';
import { lerDiarioVulkan, type DiarioAberturaVulkan } from '../native/ponteVulkan';

const TITULO: Readonly<Record<DiarioAberturaVulkan['status'], string>> = Object.freeze({
  nada: '',
  abriu: 'A última abertura funcionou.',
  falhou: 'O simulador em Vulkan não abriu.',
  interrompida: 'Na última vez, o app fechou enquanto o simulador abria.',
});

/** O que vai para a área de transferência: o motivo visto na tela e o diário do celular. */
export function textoDiagnostico(falha: string, diario: string): string {
  return `${falha ? `Motivo na tela: ${falha}\n` : ''}${diario}`;
}

export function DiagnosticoAbertura({ falha, abrindo }: { falha: string; abrindo: boolean }) {
  const [diario, setDiario] = useState<DiarioAberturaVulkan | null>(null);
  const [verTexto, setVerTexto] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (abrindo) return;
    let vivo = true;
    void lerDiarioVulkan().then((d) => { if (vivo) { setDiario(d); setMsg(''); } });
    return () => { vivo = false; };
  }, [falha, abrindo]);
  if (!diario || diario.status === 'nada') return null;

  const texto = textoDiagnostico(falha, diario.text);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setMsg('Copiado. Cole na conversa.');
    } catch {
      setVerTexto(true);
      setMsg('Não deu para copiar. Segure o dedo no texto abaixo para selecionar.');
    }
  };
  const problema = diario.status !== 'abriu' || falha !== '';
  return (
    <div class={`simulador-diagnostico${problema ? ' simulador-diagnostico-alerta' : ''}`}>
      {problema && <p role="alert"><strong>{TITULO[diario.status === 'abriu' ? 'falhou' : diario.status]}</strong> Copie o diagnóstico e mande para quem cuida do app.</p>}
      <div class="simulador-diagnostico-acoes">
        <button type="button" class={`botao${problema ? ' botao-principal' : ''}`} onClick={() => void copiar()}>Copiar diagnóstico</button>
        <button type="button" class="botao" aria-expanded={verTexto} onClick={() => setVerTexto(!verTexto)}>{verTexto ? 'Esconder' : 'Ver'}</button>
      </div>
      {msg && <p class="ajuda" role="status">{msg}</p>}
      {verTexto && <pre class="simulador-diagnostico-texto">{texto}</pre>}
    </div>
  );
}
