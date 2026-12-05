import { useRef, useState } from 'preact/hooks';
import { useAtualizacao } from '../../atualizacao/atualizador';
import { lerBackup, montarBackup, nomeDoArquivo, restaurarBackup, type Backup } from '../backup';
import { Icone } from '../comp/Icone';

/** Entrega o texto como arquivo: compartilhar (Android), baixar (navegador) ou copiar, nessa ordem. */
async function entregar(texto: string, nativo: boolean): Promise<string> {
  const nome = nomeDoArquivo();
  const arquivo = new File([texto], nome, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [arquivo] })) {
      await navigator.share({ files: [arquivo], title: 'Dados do app Refrigeração' });
      return 'Arquivo pronto para enviar ou salvar.';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return '';
  }
  if (!nativo) {
    const url = URL.createObjectURL(arquivo);
    const a = Object.assign(document.createElement('a'), { href: url, download: nome });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return `Arquivo ${nome} baixado.`;
  }
  return copiar(texto);
}

async function copiar(texto: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(texto);
    return 'Dados copiados. Cole numa conversa ou nota para guardar.';
  } catch {
    return 'Não deu para copiar neste celular.';
  }
}

function dataCurta(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'data desconhecida' : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/** Guardar e restaurar a configuração, as faixas, as preferências e o tema deste celular. */
export function DadosExportacao() {
  const { nativo } = useAtualizacao();
  const [msg, setMsg] = useState('');
  const [colado, setColado] = useState('');
  const [achado, setAchado] = useState<Backup | null>(null);
  const [erro, setErro] = useState('');
  const arquivo = useRef<HTMLInputElement>(null);

  const texto = () => JSON.stringify(montarBackup(localStorage), null, 2);
  const conferir = (t: string) => {
    const b = lerBackup(t);
    setAchado(b);
    setErro(b ? '' : 'Isso não é uma cópia de dados deste app.');
  };
  const abrirArquivo = async (e: Event) => {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (f) conferir(await f.text());
  };

  return (
    <>
      <section class="cartao">
        <h2 class="cartao-titulo">Guardar uma cópia</h2>
        <p class="nota">Leva fluido, tipo de sistema, unidade, altitude, faixas de referência, preferências, tema e os atendimentos salvos. Serve para trocar de celular ou passar para outro técnico.</p>
        <div class="dados-acoes">
          <button type="button" class="botao botao-principal" onClick={async () => setMsg(await entregar(texto(), nativo))}>
            <Icone nome="dados" />Salvar arquivo
          </button>
          <button type="button" class="botao botao-secundario" onClick={async () => setMsg(await copiar(texto()))}>Copiar texto</button>
        </div>
        {msg && <p class="nota dados-msg" role="status">{msg}</p>}
      </section>

      <section class="cartao">
        <h2 class="cartao-titulo">Restaurar uma cópia</h2>
        <p class="nota">Troca os ajustes atuais pelos da cópia. Os atendimentos salvos se juntam aos que já estão aqui, sem apagar nenhum.</p>
        <div class="dados-acoes">
          <button type="button" class="botao botao-secundario" onClick={() => arquivo.current?.click()}>Abrir arquivo</button>
          <input ref={arquivo} type="file" accept="application/json,.json,text/plain" hidden onChange={abrirArquivo} />
        </div>
        <label class="dados-colar">
          <span class="campo-rotulo">Ou cole o texto da cópia</span>
          <textarea rows={3} value={colado} onInput={(e) => setColado((e.currentTarget as HTMLTextAreaElement).value)} />
        </label>
        {colado.trim() && !achado && (
          <button type="button" class="botao botao-secundario" onClick={() => conferir(colado)}>Conferir texto</button>
        )}
        {erro && <p class="alerta atencao"><Icone nome="alerta" />{erro}</p>}
        {achado && (
          <div class="dados-confirmar">
            <p>Cópia de {dataCurta(achado.criado)} com {Object.keys(achado.dados).length} grupo(s) de ajustes. O app reabre depois de restaurar.</p>
            <div class="dados-acoes">
              <button type="button" class="botao botao-principal" onClick={() => { restaurarBackup(localStorage, achado); location.reload(); }}>Restaurar</button>
              <button type="button" class="botao botao-secundario" onClick={() => { setAchado(null); setColado(''); }}>Cancelar</button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
