/** Página do visitante: só lê a sessão do link. Não entra com conta e não tem nenhum comando de escrita. */
import { initializeApp } from 'firebase/app';
import { connectDatabaseEmulator, getDatabase, goOffline, onValue, ref } from 'firebase/database';
import { EMULADOR, FIREBASE, PORTA_BANCO } from '../config';
import { codigoDoEndereco } from '../link';
import { Painel, tempo, type Visto } from './estado';

const el = (id: string) => document.getElementById(id)!;
const mostrar = (id: string, sim: boolean) => { el(id).hidden = !sim; };
const fmt = (x: unknown): string => (typeof x === 'number' && Number.isFinite(x) ? x.toLocaleString('pt-BR', { maximumFractionDigits: 4 }) : typeof x === 'string' ? x : '--');
const AVISOS: Record<string, string> = {
  HOLD: 'Valor congelado no alicate (HOLD)', MAX: 'Mostrando o máximo (MAX)', MIN: 'Mostrando o mínimo (MIN)', REL: 'Valor relativo (REL)',
  BORNE: 'Ponta no borne errado', BATERIA: 'Bateria do alicate fraca', INRUSH: 'Corrente de partida (INRUSH)',
};

const painel = new Painel();
let expira: number | null = null;
let diferenca = 0;
let conectado = false;
let jaConectou = false;
let acabou = false;
let parar = () => { /* ainda não ligou */ };

function escrever(id: 'manifold' | 'vacuometro' | 'alicate', v: Visto<object>) {
  const s = el(id);
  s.hidden = v.frescor === 'desligado';
  s.className = v.frescor;
  s.querySelector('.selo')!.textContent = v.frescor === 'viva' ? 'Ao vivo' : v.frescor === 'atrasada' ? `há ${tempo(v.idade!)}` : v.idade === null ? 'Sem leitura' : `Sem leitura há ${tempo(v.idade)}`;
  const d = (v.dados ?? {}) as Record<string, unknown>;
  // Só textContent: nada do que chega vira HTML.
  s.querySelectorAll<HTMLElement>('[data-v]').forEach((c) => {
    const k = c.dataset.v!;
    if (k === 'avisos') {
      const a = Array.isArray(d.avisos) ? d.avisos.map((x) => AVISOS[String(x)] ?? '').filter(Boolean) : [];
      c.hidden = a.length === 0;
      c.textContent = a.join(' · ');
    } else if (k === 'fluido' || k === 'unidade') c.textContent = d[k] ? fmt(d[k]) : '';
    else if (k === 'funcao') c.textContent = d[k] ? fmt(d[k]) : 'Medição';
    else if (k === 'micron' && v.dados && d[k] === null) c.textContent = '> 20.000';
    else c.textContent = fmt(d[k]);
  });
}

function encerrar() {
  if (acabou) return;
  acabou = true;
  parar();
  for (const id of ['manifold', 'vacuometro', 'alicate'] as const) escrever(id, { frescor: 'desligado', dados: null, idade: null });
  for (const id of ['faixa', 'vazio', 'nota']) mostrar(id, false);
  mostrar('fim', true);
  el('titulo').textContent = 'Transmissão encerrada';
  el('prazo').textContent = '';
}

function desenhar() {
  if (acabou) return;
  const agora = Date.now() + diferenca;
  if (expira !== null && agora >= expira) { encerrar(); return; }
  const r = painel.retrato(agora);
  escrever('manifold', r.manifold);
  escrever('vacuometro', r.vacuometro);
  escrever('alicate', r.alicate);
  const nenhum = [r.manifold, r.vacuometro, r.alicate].every((v) => v.frescor === 'desligado');
  const faixa = !conectado && jaConectou ? 'Este celular está sem conexão. As leituras podem ter mudado.'
    : r.semSinal ? `O celular do técnico não manda nada há ${tempo(r.idade!)}.` : '';
  el('faixa').textContent = faixa;
  mostrar('faixa', faixa !== '');
  mostrar('vazio', nenhum && r.idade !== null && faixa === '');
  mostrar('nota', expira !== null);
  if (expira !== null) el('prazo').textContent = `Disponível até ${new Date(expira - diferenca).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

function abrir(codigo: string) {
  const banco = getDatabase(initializeApp(FIREBASE));
  if (EMULADOR) connectDatabaseEmulator(banco, '127.0.0.1', PORTA_BANCO);
  const paradas = [
    onValue(ref(banco, '.info/serverTimeOffset'), (x) => { diferenca = Number(x.val()) || 0; desenhar(); }),
    onValue(ref(banco, '.info/connected'), (x) => { conectado = x.val() === true; jaConectou ||= conectado; desenhar(); }),
    // Encerrou: o banco cancela a escuta (sem permissão) ou entrega vazio. Os dois são o fim.
    onValue(ref(banco, `assistir/${codigo}`), (x) => {
      const s = x.val() as { expira?: unknown; leitura?: unknown } | null;
      if (!s || typeof s.expira !== 'number') { encerrar(); return; }
      expira = s.expira;
      painel.receber(s.leitura);
      desenhar();
    }, encerrar),
  ];
  const relogio = setInterval(desenhar, 1000);
  document.addEventListener('visibilitychange', desenhar);
  parar = () => { clearInterval(relogio); paradas.forEach((p) => p()); goOffline(banco); };
}

// Colar outro link na mesma aba só muda o "#", sem recarregar.
window.addEventListener('hashchange', () => location.reload());
const codigo = codigoDoEndereco(location.hash);
if (codigo) abrir(codigo); else encerrar();
