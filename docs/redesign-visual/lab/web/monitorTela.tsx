/** Tela do Monitor da transmissão. */
import { useEffect, useState } from 'preact/hooks';
import { codigoNoTexto } from '../../../../src/transmissao/acompanhar';
import { MOTIVO, dura, resposta, vigiar, type Vigiando, type Vigilia } from './monitor';
import { Exportar, Pagina, grava, le } from './pecas';
import { aparelho, type Info } from './ponte';
import { novo, textoMonitor } from './relatorio';

const K = 'lab.monitor.v1', hora = (t: number) => new Date(t).toLocaleTimeString('pt-BR');
let atual: Vigiando | null = null;
const frase = (t: string) => `${t[0].toUpperCase()}${t.slice(1)}.`;
/** Voltar do Android com o monitor ligado: para e guarda, em vez de sair no meio. */
export const pararMonitor = () => { if (!atual) return false; atual.parar(); return true; };
/** Ficou guardado sem fim: o Lab foi fechado com o monitor ligado. */
const abreGuardado = (): Vigilia | null => { const s = le<Vigilia | null>(K, null); if (s && !s.fim) { s.fim = { t: s.agora, motivo: 'interrompido' }; grava(K, s); } return s; };

export function Monitor({ voltar, info, lerInfo }: { voltar: () => void; info: Info | null; lerInfo: () => Promise<Info | null> }) {
  const [s, setS] = useState<Vigilia | null>(abreGuardado), [and, setA] = useState(false), [link, setL] = useState(''), [erro, setE] = useState('');
  useEffect(() => () => { atual?.parar(); }, []);
  const acende = (ligar: boolean) => aparelho.telaAcesa({ ligar }).catch(() => {});
  const acabou = () => { atual = null; setA(false); void acende(false); void lerInfo(); };
  const comeca = async () => {
    const c = codigoNoTexto(link); if (!c) { setE('Não achei o código da transmissão. Cole o link inteiro, como ele chegou.'); return; }
    setE(''); setA(true); setS(null); await acende(true); let sig = '';
    atual = vigiar(c, (n) => { setS(n); const x = JSON.stringify([n.paradas, n.fim, n.semMedida.length, Math.floor((n.agora - n.ini) / 10_000)]); if (x !== sig) { sig = x; grava(K, n); } if (n.fim) acabou(); }, (m) => { setE(m); setS(null); acabou(); }, (globalThis as { __labMonitorPasso?: number }).__labMonitorPasso);
  };
  const r = s && resposta(s), ap = s?.paradas.at(-1), fora = !!ap && ap.ate === null;
  const cartao = s && r && <p class={`sv-v sv-${r.parou ? (r.parou.motivo === 'internet' || r.parou.motivo === 'verificando' ? 'aviso' : 'falha') : 'ok'}`} role="status"><small>{r.parou ? (s.leituras ? 'O sinal parou depois de' : 'Nenhuma leitura nova chegou') : s.leituras ? 'Com sinal há' : 'Esperando a primeira leitura nova'}</small>{(r.parou ? !!s.leituras : true) && <b class="mt-t">{dura(r.parou || s.fim ? r.ms : s.agora - s.ini)}</b>}<small>{r.parou ? `${frase(MOTIVO[r.parou.motivo])}${and && !fora ? ' O sinal voltou.' : ''}` : s.ultima ? `Última leitura às ${hora(s.ultima)}` : ''}</small></p>;
  const fatos = s && <><dl class="lab-dl"><dt>Monitor ligado</dt><dd>{hora(s.ini)}{s.fim ? ` até ${hora(s.fim.t)}` : ''}, {dura((s.fim?.t ?? s.agora) - s.ini)}</dd><dt>Leituras recebidas</dt><dd>{s.leituras}{s.ultima ? `, a última às ${hora(s.ultima)}` : ''}</dd><dt>Maior espera entre duas</dt><dd>{s.leituras > 1 ? (s.maiorIntervaloMs < 1000 ? 'menos de 1 s' : dura(s.maiorIntervaloMs)) : 'sem leitura'}</dd><dt>Prazo da transmissão</dt><dd>{s.expira ? new Date(s.expira).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'sem leitura'}</dd></dl>
    {s.paradas.length > 0 && <><h2>Paradas</h2><ul class="lab-lin">{s.paradas.map((p) => <li><strong>{hora(p.de)}{p.ate ? `, voltou às ${hora(p.ate)}, ${dura(p.ate - p.de)} sem sinal` : s.fim ? ', não voltou' : ', ainda sem sinal'}</strong><span>{frase(MOTIVO[p.motivo])}</span></li>)}</ul></>}
    {s.semMedida.length > 0 && <><h2>Instrumentos sem medida</h2><p>A transmissão continuou, mas nenhum instrumento mandava medida que valesse.</p><ul class="lab-lin">{s.semMedida.map((p) => <li><strong>{hora(p.de)}{p.ate ? ` até ${hora(p.ate)}` : ' em diante'}</strong></li>)}</ul></>}
    {s.naoVisto.length > 0 && <><h2>Trechos não observados</h2><p>O Android pausou o Lab. O que aconteceu aqui não conta contra a transmissão.</p><ul class="lab-lin">{s.naoVisto.map((p) => <li><strong>{hora(p.de)} até {hora(p.ate)}</strong></li>)}</ul></>}</>;
  if (and) return <Pagina titulo="Monitor da transmissão" voltar={() => pararMonitor()}>{cartao ?? <p class="sv-p" role="status">Abrindo a transmissão</p>}<div class="lab-exp"><button class="ts-ap" onClick={() => pararMonitor()}>Parar o monitor</button></div>{fatos}<p class="lab-nota">Deixe o Lab aberto. A tela fica acesa. Sem leitura nova por 15 segundos, o sinal é dado como parado; o monitor continua, para anotar se ele volta.</p></Pagina>;
  return <Pagina titulo="Monitor da transmissão" voltar={voltar}>
    <p>Acompanha uma transmissão do aplicativo e mostra quanto tempo ela leva para parar de mandar sinal, e por quê.</p>
    <ol class="ts-ck"><li>No aplicativo Refrigeração, comece a transmitir e copie o link.</li><li>Cole o link aqui.</li><li>Para testar com a tela bloqueada, use o Lab em outro celular. No mesmo celular, ele testa o aplicativo em segundo plano.</li></ol>
    <label class="mt-l"><span>Link da transmissão</span><textarea rows={2} value={link} onInput={(e) => setL(e.currentTarget.value)} autocomplete="off" spellcheck={false} /></label>
    <div class="lab-exp"><button class="lab-forte" onClick={comeca}>Começar a vigiar</button></div>{erro && <p role="status" class="lab-erro">{erro}</p>}
    {s && <><h2>Último resultado</h2>{cartao}{s.fim?.motivo === 'interrompido' && <p class="ts-aviso">O Lab foi fechado com o monitor ligado. Vale só o que está aqui.</p>}{fatos}<Exportar tipo="monitor" faz={() => { const x = novo('monitor', info, s); return [x, textoMonitor(x, s)]; }} /></>}
    <p class="lab-nota">O Lab só lê. Não grava no servidor, e o link não é guardado nem vai ao relatório.</p>
  </Pagina>;
}
