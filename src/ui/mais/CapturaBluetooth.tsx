import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Capacitor } from '@capacitor/core';
import { BleClient } from '@capacitor-community/bluetooth-le';
import { Share } from '@capacitor/share';
import { Captura, MAC_PADRAO, linhaDoRegistro, textoDaCaptura, type Ble, type Caracteristica, type Snapshot } from '../../bluetooth/captura';
import { VERSAO_ATUAL } from '../novidades';
import { Icone } from '../comp/Icone';

/** O plugin de Bluetooth só existe no APK novo; APKs antigos e o navegador não têm. */
const temBluetooth = () => (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('BluetoothLe'))
  // Só para ver a tela no navegador durante o desenvolvimento (npm run dev, endereço com ?bt).
  || (import.meta.env.DEV && location.search.includes('bt'));

const ble: Ble = {
  initialize: () => BleClient.initialize(),
  isEnabled: () => BleClient.isEnabled(),
  requestEnable: () => BleClient.requestEnable(),
  requestLEScan: (op, cb) => BleClient.requestLEScan(op, cb),
  stopLEScan: () => BleClient.stopLEScan(),
  connect: (id, aoDesconectar, op) => BleClient.connect(id, aoDesconectar, op),
  disconnect: (id) => BleClient.disconnect(id),
  getServices: (id) => BleClient.getServices(id),
  read: (id, s, c) => BleClient.read(id, s, c),
  write: (id, s, c, v) => BleClient.write(id, s, c, v),
  writeWithoutResponse: (id, s, c, v) => BleClient.writeWithoutResponse(id, s, c, v),
  startNotifications: (id, s, c, cb) => BleClient.startNotifications(id, s, c, cb),
};

/** A captura continua viva se o técnico sair e voltar para esta tela. */
let capturaGlobal: Captura | null = null;
let ouvinte: ((s: Snapshot) => void) | null = null;
function captura(): Captura {
  capturaGlobal ??= new Captura(ble, (s) => ouvinte?.(s));
  return capturaGlobal;
}

async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

async function compartilhar(texto: string): Promise<boolean> {
  try {
    if (Capacitor.isPluginAvailable('Share')) {
      await Share.share({ title: 'Captura Bluetooth do manifold', text: texto, dialogTitle: 'Mandar a captura' });
      return true;
    }
    if (typeof navigator.share === 'function') {
      await navigator.share({ title: 'Captura Bluetooth do manifold', text: texto });
      return true;
    }
  } catch { /* cancelado */ }
  return false;
}

const MOSTRAR = 150;

/** Mais › Captura Bluetooth: grava o que o manifold manda pelo Bluetooth para descobrir como ler direto no app. */
export function CapturaBluetooth() {
  const disponivel = temBluetooth();
  const c = disponivel ? captura() : null;
  const [s, setS] = useState<Snapshot | null>(() => c?.snapshot() ?? null);
  const [marca, setMarca] = useState('');
  const [aviso, setAviso] = useState('');
  const [envio, setEnvio] = useState({ carac: '', hex: '' });
  const campoMarca = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!c) return;
    ouvinte = setS;
    setS(c.snapshot());
    return () => { ouvinte = null; };
  }, []);

  const graveis = useMemo(() => s?.caracteristicas.filter((x) => x.props.includes('write') || x.props.includes('writeWithoutResponse')) ?? [], [s?.caracteristicas]);

  if (!c || !s) {
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">Precisa do app novo</h2>
        <p class="nota">A captura usa o Bluetooth do celular e só funciona no APK com Bluetooth (a partir desta versão). Instale o APK novo e abra esta tela de novo.</p>
      </section>
    );
  }

  const texto = () => textoDaCaptura(s, c.comecou, VERSAO_ATUAL);
  const notificacoes = s.registros.filter((r) => r.tipo === 'notificacao').reduce((n, r) => n + (r.repeticoes ?? 1), 0);
  const marcar = () => {
    c.marcar(marca);
    setMarca('');
    campoMarca.current?.focus();
  };
  const enviar = async () => {
    const alvo = graveis.find((x: Caracteristica) => x.uuid === envio.carac) ?? graveis[0];
    if (!alvo) return;
    const ok = await c.enviar(alvo, envio.hex);
    setAviso(ok ? 'Enviado.' : 'Não foi: confira os bytes (ex. 01 A0 FF).');
  };

  return (
    <>
      <section class="cartao captura">
        <h2 class="cartao-titulo">Como fazer</h2>
        <ol class="passos-numerados">
          <li>Ligue o manifold e feche o app AI Tools (o manifold só aceita um celular conectado por vez).</li>
          <li>Toque em Procurar e depois em Conectar no manifold (o seu aparece em primeiro: {MAC_PADRAO}).</li>
          <li>Com as mangueiras ligadas, anote de vez em quando o que o visor mostra, por exemplo "LP 36.5 HP 198.5 TL 8.8 TH 36.8", e toque em Marcar. Mude as pressões e anote de novo.</li>
          <li>Depois de 2 ou 3 minutos, toque em Compartilhar ou Copiar e mande a captura para mim aqui na conversa.</li>
        </ol>
      </section>

      <section class="cartao captura">
        <h2 class="cartao-titulo">Aparelho</h2>
        {s.conectado
          ? (
            <div class="captura-conectado">
              <p><Icone nome="ok" /> Conectado em <b>{s.conectado.nome || 'aparelho sem nome'}</b> ({s.conectado.id})</p>
              <p class="nota">{s.caracteristicas.length} características · {notificacoes} pacotes recebidos</p>
              <button type="button" class="botao botao-secundario" onClick={() => void c.desconectar()}>Desconectar</button>
            </div>
          )
          : (
            <>
              <div class="captura-acoes">
                {s.estado === 'procurando'
                  ? <button type="button" class="botao botao-secundario" onClick={() => void c.pararProcura()}><span class="girando" aria-hidden="true" />Parar de procurar</button>
                  : <button type="button" class="botao botao-principal" disabled={s.estado === 'conectando'} onClick={() => void c.procurar()}>{s.estado === 'conectando' ? 'Conectando…' : 'Procurar'}</button>}
              </div>
              {s.aparelhos.length > 0 && (
                <ul class="captura-aparelhos">
                  {s.aparelhos.slice(0, 12).map((a) => (
                    <li class={a.alvo ? 'alvo' : ''}>
                      <div>
                        <b>{a.nome || 'Sem nome'}</b>{a.alvo && <span class="captura-selo">manifold</span>}
                        <p class="nota">{a.id}{a.rssi !== null ? ` · sinal ${a.rssi} dBm` : ''}</p>
                      </div>
                      <button type="button" class={`botao ${a.alvo ? 'botao-principal' : 'botao-secundario'}`} disabled={s.estado === 'conectando'}
                        onClick={() => void c.conectar(a.id)}>Conectar</button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
      </section>

      <section class="cartao captura">
        <h2 class="cartao-titulo">Marcar o que o visor mostra</h2>
        <div class="captura-marca">
          <input ref={campoMarca} type="text" class="captura-campo" value={marca} placeholder="LP 36.5 HP 198.5 TL 8.8 TH 36.8"
            aria-label="O que o visor do manifold mostra agora" onInput={(e) => setMarca((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => { if (e.key === 'Enter') marcar(); }} />
          <button type="button" class="botao botao-principal" disabled={!marca.trim()} onClick={marcar}>Marcar</button>
        </div>
      </section>

      <section class="cartao captura">
        <h2 class="cartao-titulo">Mandar a captura</h2>
        <p class="nota">{s.registros.length} linhas gravadas.</p>
        <div class="captura-acoes">
          <button type="button" class="botao botao-principal" disabled={s.registros.length === 0}
            onClick={async () => setAviso((await compartilhar(texto())) ? '' : 'Não deu para compartilhar. Use Copiar.')}>
            <Icone nome="enviar" />Compartilhar
          </button>
          <button type="button" class="botao botao-secundario" disabled={s.registros.length === 0}
            onClick={async () => setAviso((await copiar(texto())) ? 'Copiado. Cole aqui na conversa com o Claude.' : 'Não deu para copiar.')}>
            Copiar
          </button>
          <button type="button" class="botao botao-texto" disabled={s.registros.length === 0} onClick={() => { c.limpar(); setAviso(''); }}>
            <Icone nome="limpar" />Limpar
          </button>
        </div>
        {aviso && <p class="nota" role="status">{aviso}</p>}
      </section>

      {Object.keys(s.ultimos).length > 0 && (
        <section class="cartao captura">
          <h2 class="cartao-titulo">Último pacote de cada canal</h2>
          <ul class="captura-ultimos">
            {Object.entries(s.ultimos).map(([k, v]) => <li><b>{k}</b><code>{v}</code></li>)}
          </ul>
        </section>
      )}

      {graveis.length > 0 && (
        <details class="cartao captura">
          <summary class="cartao-titulo">Enviar bytes (teste avançado)</summary>
          <p class="nota">Só use se eu pedir: alguns manifolds precisam de um comando para começar a mandar as leituras.</p>
          <select class="captura-campo" value={envio.carac || graveis[0].uuid} aria-label="Característica"
            onChange={(e) => setEnvio((x) => ({ ...x, carac: (e.target as HTMLSelectElement).value }))}>
            {graveis.map((g) => <option value={g.uuid}>{g.uuid}</option>)}
          </select>
          <div class="captura-marca">
            <input type="text" class="captura-campo" value={envio.hex} placeholder="01 A0 FF" aria-label="Bytes em hexadecimal"
              onInput={(e) => setEnvio((x) => ({ ...x, hex: (e.target as HTMLInputElement).value }))} />
            <button type="button" class="botao botao-secundario" disabled={!envio.hex.trim()} onClick={() => void enviar()}>Enviar</button>
          </div>
        </details>
      )}

      <section class="cartao captura">
        <h2 class="cartao-titulo">Registro</h2>
        {s.registros.length === 0
          ? <p class="nota">Nada gravado ainda.</p>
          : (
            <pre class="captura-registro">
              {s.registros.slice(-MOSTRAR).reverse().map((r) => `${linhaDoRegistro(r)}\n`).join('')}
            </pre>
          )}
      </section>
    </>
  );
}
