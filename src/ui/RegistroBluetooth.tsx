/**
 * Registro do Bluetooth do alicate: o técnico aperta uma tecla no alicate e vê o sinal que chegou.
 * Continua gravando com a folha fechada, para registrar também as teclas do app.
 */
import { useEffect, useState } from 'preact/hooks';
import { RegistroAlicate, horaDaLinha, textoDoRegistro } from '../bluetooth/registroAlicate';
import { ouvirAlicate, pararDeOuvirAlicate } from './AlicateBluetooth';
import { Folha } from './comp/Folha';

let registro = new RegistroAlicate();
let canais: string[] = [];
let gravando = false;
let avisar: (() => void) | null = null;

export const gravandoBluetooth = () => gravando;

export function RegistroBluetooth({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [, redesenhar] = useState(0);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    avisar = () => redesenhar((n) => n + 1);
    return () => { avisar = null; };
  }, []);
  const comecar = async () => {
    registro = new RegistroAlicate();
    gravando = true;
    setMsg('');
    canais = await ouvirAlicate((d) => { if (registro.anotar(d)) avisar?.(); });
    avisar?.();
  };
  const parar = () => { gravando = false; pararDeOuvirAlicate(); avisar?.(); };
  const copiar = async () => {
    try { await navigator.clipboard.writeText(textoDoRegistro(registro.linhas(), canais)); setMsg('Registro copiado.'); } catch { setMsg('Não deu para copiar neste celular.'); }
  };
  const linhas = registro.linhas();
  return (
    <Folha aberta={aberta} titulo="Registro do Bluetooth" aoFechar={aoFechar} rotuloFechar="Fechar">
      <div class="ali-descobrir">
        <p>Toque em Gravar e aperte as teclas <b>no alicate</b>, uma de cada vez: F1, F2, F3 e F4. Cada mudança aparece aqui com o sinal que ele mandou.</p>
        <p class="nota">O app só escuta, não manda nada novo ao alicate. Pode fechar esta tela que ele continua gravando.</p>
        <div class="ali-registro-botoes">
          {gravando
            ? <button type="button" class="botao botao-perigo" onClick={parar}>Parar</button>
            : <button type="button" class="botao botao-principal" onClick={() => void comecar()}>{linhas.length ? 'Gravar de novo' : 'Gravar'}</button>}
          <button type="button" class="botao botao-secundario" disabled={linhas.length === 0} onClick={() => void copiar()}>Copiar</button>
        </div>
        <p class="nota" role="status">{msg || (gravando ? `Gravando: ${linhas.length} ${linhas.length === 1 ? 'sinal' : 'sinais'}` : linhas.length ? 'Gravação parada.' : '')}</p>
        {linhas.length > 0 && (
          <ol class="ali-registro">
            {[...linhas].reverse().map((l, i) => (
              <li key={linhas.length - i} class={l.de}>
                <span>{horaDaLinha(l.hora)}</span><b>{l.texto}</b><code>{l.hex}</code>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Folha>
  );
}
