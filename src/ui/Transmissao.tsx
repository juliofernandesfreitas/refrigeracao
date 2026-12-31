import { useRef, useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import { acompanhar, encerrarTransmissao, iniciarTransmissao, instrumentosLigados, linhasDoDiario, pararDeAcompanhar, useAcompanhar, usePerguntaDaOrigem, useTransmissao } from '../transmissao';
import { codigoNoTexto } from '../transmissao/acompanhar';
import { diarioEmTexto } from '../transmissao/registro';
import { linkDe } from '../transmissao/link';
import { tempo } from '../transmissao/pagina/estado';
import { HORAS } from '../transmissao/sessao';
import { Folha } from './comp/Folha';
import { Icone } from './comp/Icone';
import { lerCodigoDaFoto } from './FormEquipamento';

const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

async function copiar(texto: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
}

/** Manda o link pelo compartilhamento do celular; sem ele, copia. Devolve o que dizer ao técnico. */
async function compartilhar(link: string): Promise<string> {
  const text = `Acompanhe as leituras ao vivo: ${link}`;
  try {
    if (typeof navigator.share === 'function') { await navigator.share({ text }); return ''; }
    const { Share } = await import('@capacitor/share');
    if ((await Share.canShare()).value) { await Share.share({ text, dialogTitle: 'Mandar o link' }); return ''; }
  } catch (e) { if ((e as Error).name === 'AbortError' || /cancel/i.test(String(e))) return ''; }
  return (await copiar(link)) ? 'Link copiado.' : 'Não deu para compartilhar neste celular. Use o código QR.';
}

/** Quadrado sempre preto no branco, para a câmera ler também no tema escuro. */
function Qr({ texto }: { texto: string }) {
  const q = qrcode(0, 'M');
  q.addData(texto);
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return (
    <svg class="transm-qr" viewBox={`-4 -4 ${n + 8} ${n + 8}`} role="img" aria-label="Código QR com o link da transmissão" shape-rendering="crispEdges">
      <rect x="-4" y="-4" width={n + 8} height={n + 8} fill="#fff" /><path d={d} fill="#000" />
    </svg>
  );
}

/** Lê o QR code de uma foto: com o leitor do Android quando há; senão, com o jsQR, carregado só aqui. */
async function lerQr(arquivo: File): Promise<string | null> {
  const doAndroid = await lerCodigoDaFoto(arquivo);
  if (doAndroid) return doAndroid;
  try {
    const foto = await createImageBitmap(arquivo);
    const esc = Math.min(1, 1200 / Math.max(foto.width, foto.height));
    const c = document.createElement('canvas');
    c.width = Math.round(foto.width * esc);
    c.height = Math.round(foto.height * esc);
    const g = c.getContext('2d')!;
    g.drawImage(foto, 0, 0, c.width, c.height);
    const { default: jsQR } = await import('jsqr');
    return jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data ?? null;
  } catch { return null; }
}

/** Trazer para este app as leituras de outro celular, pelo link que ele mandou. */
function CartaoAcompanhar() {
  const s = useAcompanhar();
  const [link, setLink] = useState('');
  const [aviso, setAviso] = useState('');
  /** Código esperando a pessoa concordar em desligar os instrumentos daqui. */
  const [espera, setEspera] = useState<string | null>(null);
  const foto = useRef<HTMLInputElement>(null);
  const abrir = (texto: string, semCodigo: string) => {
    const codigo = codigoNoTexto(texto);
    setAviso(codigo ? '' : semCodigo);
    if (!codigo) return;
    if (instrumentosLigados()) setEspera(codigo); else { setLink(''); void acompanhar(codigo); }
  };
  const daFoto = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const arq = input.files?.[0];
    input.value = '';
    if (!arq) return;
    setAviso('Lendo a foto…');
    abrir((await lerQr(arq)) ?? '', 'Não achei o QR code nessa foto. Chegue mais perto, sem reflexo, ou cole o link.');
  };

  if (s.fase !== 'parada') {
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">Leituras de outro celular</h2>
        <p class="nota" role="status">{s.fase === 'abrindo' ? 'Abrindo…' : !s.conectado ? 'Este celular está sem internet. As leituras voltam sozinhas.'
          : s.atraso !== null ? 'O outro celular parou de mandar medições. Esperando voltar…' : 'As leituras estão chegando. O painel, o gráfico e o diagnóstico usam elas.'}</p>
        <button type="button" class="botao transm-encerrar transm-iniciar" onClick={pararDeAcompanhar}>Parar de acompanhar</button>
      </section>
    );
  }
  return (
    <>
      {s.aviso && <p class="transm-recado ok" role="status">{s.aviso}</p>}
      {s.erro && <p class="transm-recado erro" role="alert">{s.erro}</p>}
      <section class="cartao">
        <h2 class="cartao-titulo">Acompanhar outro celular</h2>
        <p class="nota">Recebeu um link de leituras? Abra aqui e o app mostra como se os instrumentos estivessem neste celular.</p>
        {espera ? (
          <>
            <p class="transm-recado atencao" role="alert">Os instrumentos deste celular estão ligados. Para acompanhar o outro, o app desliga estes.</p>
            <div class="transm-botoes">
              <button type="button" class="botao botao-principal" onClick={() => { const c = espera; setEspera(null); setLink(''); void acompanhar(c); }}>Desligar e acompanhar</button>
              <button type="button" class="botao botao-secundario" onClick={() => setEspera(null)}>Ficar com os meus</button>
            </div>
          </>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); abrir(link, 'Esse texto não tem um link de leituras. Copie a mensagem inteira e cole aqui.'); }}>
            <label class="campo-livre">
              <span class="campo-rotulo">Link recebido</span>
              <input type="text" value={link} autocomplete="off" autocapitalize="off" spellcheck={false} placeholder="Cole aqui o link ou a mensagem" onInput={(e) => setLink(e.currentTarget.value)} />
            </label>
            <div class="transm-botoes">
              <button type="submit" class="botao botao-principal" disabled={!link.trim()}>Acompanhar</button>
              <button type="button" class="botao botao-secundario" onClick={() => foto.current?.click()}><Icone nome="camera" />Fotografar o QR code</button>
            </div>
            <input ref={foto} type="file" accept="image/*" capture="environment" class="so-leitor" aria-label="Foto do QR code" onChange={(e) => void daFoto(e)} />
            {aviso && <p class="nota" role="status">{aviso}</p>}
          </form>
        )}
      </section>
    </>
  );
}

/** Pediu um instrumento daqui enquanto acompanha outro celular: os dois juntos misturariam as leituras. */
export function PerguntaDaOrigem() {
  const p = usePerguntaDaOrigem();
  return (
    <Folha aberta={p.aberta} titulo="Usar os instrumentos daqui?" aoFechar={() => p.responder(false)} rotuloFechar="Fechar">
      <p class="nota">Você está vendo as leituras de outro celular. Para ligar os instrumentos deste, o app para de acompanhar o outro.</p>
      <div class="transm-botoes">
        <button type="button" class="botao botao-principal" onClick={() => p.responder(true)}>Usar os daqui</button>
        <button type="button" class="botao botao-secundario" onClick={() => p.responder(false)}>Continuar acompanhando</button>
      </div>
    </Folha>
  );
}

/** O que aconteceu com a transmissão, para descobrir por que ela parou. */
function DiarioDaTransmissao() {
  const [aberto, setAberto] = useState(false);
  const [aviso, setAviso] = useState('');
  const linhas = linhasDoDiario();
  if (linhas.length === 0) return null;
  return (
    <section class="cartao">
      <h2 class="cartao-titulo">Diário da transmissão</h2>
      <p class="nota">Se a transmissão parar, copie e mande: ele mostra se quem parou foi o Bluetooth, o app ou a internet. Não leva leituras nem o link.</p>
      <div class="transm-botoes">
        <button type="button" class="botao botao-secundario" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{aberto ? 'Fechar o diário' : 'Ver o diário'}</button>
        <button type="button" class="botao botao-secundario" onClick={() => void copiar(diarioEmTexto(linhasDoDiario())).then((ok) => setAviso(ok ? 'Diário copiado.' : 'Não deu para copiar neste celular.'))}>Copiar o diário</button>
      </div>
      {aviso && <p class="nota" role="status">{aviso}</p>}
      {aberto && <pre class="transm-diario">{diarioEmTexto(linhas.slice(-40).reverse())}</pre>}
    </section>
  );
}

/** Aparelhos › Transmitir: abre, compartilha e encerra a transmissão das leituras. */
export function TransmissaoTela() {
  const s = useTransmissao();
  const acompanhando = useAcompanhar().fase !== 'parada';
  const [horas, setHoras] = useState<number>(HORAS[0]);
  const [recado, setRecado] = useState('');
  const link = s.codigo ? linkDe(s.codigo) : '';
  const contar = async (p: Promise<string>) => setRecado(await p);

  if (s.fase === 'ativa' && s.expira !== null) {
    return (
      <>
        <section class="cartao">
          <h2 class="cartao-titulo">Transmitindo até {hora(s.expira)}</h2>
          <p class="nota" role="status">{!s.conectado ? 'Este celular está sem internet. As leituras voltam sozinhas quando a conexão voltar.'
            : s.enviadoEm ? 'As leituras estão indo para o link.' : 'Aguardando a primeira confirmação do servidor…'}</p>
          <Qr texto={link} />
          <div class="transm-botoes">
            <button type="button" class="botao botao-principal" onClick={() => void contar(compartilhar(link))}><Icone nome="enviar" />Mandar o link</button>
            <button type="button" class="botao botao-secundario" onClick={() => void contar(copiar(link).then((ok) => (ok ? 'Link copiado.' : 'Não deu para copiar neste celular.')))}>Copiar o link</button>
            <button type="button" class="botao transm-encerrar" onClick={() => { setRecado(''); void encerrarTransmissao(); }}>Encerrar a transmissão</button>
          </div>
          {recado && <p class="nota" role="status">{recado}</p>}
        </section>
        <p class="nota">Quem tiver o link vê as leituras até você encerrar, mesmo que o receba de outra pessoa.</p>
        <DiarioDaTransmissao />
      </>
    );
  }
  if (s.fase === 'encerrando') {
    return (
      <section class="cartao" role="status">
        <h2 class="cartao-titulo">Encerramento pendente</h2>
        <p class="nota">Falta o servidor confirmar{s.expira !== null && `. Sem confirmação, o link para sozinho às ${hora(s.expira)}`}. Deixe o app aberto com internet; se fechar, ele termina na próxima vez que abrir.</p>
      </section>
    );
  }
  if (acompanhando) return <><CartaoAcompanhar /><p class="nota">Aqui é só para ver: nada muda no outro celular. Para transmitir os seus instrumentos, pare de acompanhar antes.</p></>;
  const abrindo = s.fase === 'abrindo';
  return (
    <>
      {s.aviso && <p class="transm-recado ok" role="status">{s.aviso}</p>}
      {s.erro && <p class="transm-recado erro" role="alert">{s.erro}</p>}
      {s.contaRecusada && (
        <section class="cartao">
          <h2 class="cartao-titulo">Autorizar este celular</h2>
          <p class="nota">Cadastre esta conta em "tecnicos", no banco do Firebase:</p>
          <p class="transm-conta">{s.contaRecusada}</p>
          <button type="button" class="botao botao-secundario" onClick={() => void contar(copiar(s.contaRecusada!).then((ok) => (ok ? 'Conta copiada.' : 'Não deu para copiar neste celular.')))}>Copiar a conta</button>
          {recado && <p class="nota" role="status">{recado}</p>}
        </section>
      )}
      <section class="cartao">
        <h2 class="cartao-titulo">Mostrar as leituras em outro celular</h2>
        <p class="nota">Outra pessoa acompanha o manifold, o vacuômetro e o alicate pelo navegador, sem instalar nada, ou dentro deste mesmo app. Ela só vê.</p>
        <div class="transm-horas" role="radiogroup" aria-label="Por quanto tempo">
          {HORAS.map((h) => (
            <button type="button" key={h} role="radio" aria-checked={h === horas} class={`botao ${h === horas ? 'botao-principal' : 'botao-secundario'}`} disabled={abrindo} onClick={() => setHoras(h)}>{h === 1 ? '1 hora' : `${h} horas`}</button>
          ))}
        </div>
        <button type="button" class="botao botao-principal transm-iniciar" disabled={abrindo} onClick={() => { setRecado(''); void iniciarTransmissao(horas); }}>
          <Icone nome="transmitir" />{abrindo ? 'Abrindo…' : 'Transmitir leituras'}
        </button>
      </section>
      <p class="nota">Vão as leituras, o gás e a altitude usada nas contas. Cliente, endereço e localização não vão. Mantenha o app aberto e com internet.</p>
      {!abrindo && <CartaoAcompanhar />}
      {!abrindo && <DiarioDaTransmissao />}
    </>
  );
}

/** Lembrete em qualquer tela de que as leituras estão indo para fora. */
export function FaixaTransmissao({ aoAbrir }: { aoAbrir: () => void }) {
  const s = useTransmissao();
  const a = useAcompanhar();
  if (a.fase === 'ativa') {
    const problema = !a.conectado ? 'Outro celular: sem internet aqui' : a.atraso === null ? '' : Number.isFinite(a.atraso) ? `Outro celular: última leitura há ${tempo(a.atraso)}` : 'Outro celular: sem leitura';
    return (
      <div class={`transm-faixa ${problema ? 'parada' : 'de-fora'}`} role="region" aria-label="Leituras de outro celular">
        <button type="button" class="transm-faixa-texto" onClick={aoAbrir}><Icone nome="transmitir" tamanho={20} />{problema || 'Leituras de outro celular'}</button>
        <button type="button" class="transm-faixa-encerrar" onClick={pararDeAcompanhar} aria-label="Parar de acompanhar">Parar</button>
      </div>
    );
  }
  if (s.expira === null || (s.fase !== 'ativa' && s.fase !== 'encerrando')) return null;
  const ativa = s.fase === 'ativa';
  return (
    <div class={`transm-faixa${ativa && s.conectado ? '' : ' parada'}`} role="region" aria-label="Transmissão">
      <button type="button" class="transm-faixa-texto" onClick={aoAbrir}>
        <Icone nome="transmitir" tamanho={20} />{!ativa ? 'Encerramento pendente' : s.conectado ? `Transmitindo até ${hora(s.expira)}` : 'Transmissão sem internet'}
      </button>
      {ativa && <button type="button" class="transm-faixa-encerrar" onClick={() => void encerrarTransmissao()} aria-label="Encerrar a transmissão">Encerrar</button>}
    </div>
  );
}
