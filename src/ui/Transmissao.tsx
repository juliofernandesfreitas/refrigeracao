import { useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import { encerrarTransmissao, iniciarTransmissao, useTransmissao } from '../transmissao';
import { linkDe } from '../transmissao/link';
import { HORAS } from '../transmissao/sessao';
import { Icone } from './comp/Icone';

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

/** Aparelhos › Transmitir: abre, compartilha e encerra a transmissão das leituras. */
export function TransmissaoTela() {
  const s = useTransmissao();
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
        <p class="nota">Outra pessoa acompanha o manifold, o vacuômetro e o alicate pelo navegador, sem instalar nada. Ela só vê.</p>
        <div class="transm-horas" role="radiogroup" aria-label="Por quanto tempo">
          {HORAS.map((h) => (
            <button type="button" key={h} role="radio" aria-checked={h === horas} class={`botao ${h === horas ? 'botao-principal' : 'botao-secundario'}`} disabled={abrindo} onClick={() => setHoras(h)}>{h === 1 ? '1 hora' : `${h} horas`}</button>
          ))}
        </div>
        <button type="button" class="botao botao-principal transm-iniciar" disabled={abrindo} onClick={() => { setRecado(''); void iniciarTransmissao(horas); }}>
          <Icone nome="transmitir" />{abrindo ? 'Abrindo…' : 'Transmitir leituras'}
        </button>
      </section>
      <p class="nota">Vão só as leituras. Cliente, endereço e localização não vão. Mantenha o app aberto e com internet.</p>
    </>
  );
}

/** Lembrete em qualquer tela de que as leituras estão indo para fora. */
export function FaixaTransmissao({ aoAbrir }: { aoAbrir: () => void }) {
  const s = useTransmissao();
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
