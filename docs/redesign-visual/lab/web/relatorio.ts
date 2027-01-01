/** Relatórios do Lab: um JSON completo, para análise, e um texto curto, para ler. */
import { ETIQ, evidencias, type Item } from './metricas';
import type { Achados } from './conferidor';
import type { Nota as NotaServidor, ResultadoServidor } from './servidor';
import { textoLeitura, type Leitura } from './legibilidade';
import type { Bruto, Info } from './ponte';
import type { ResumoBat, TesteBat } from './bateria';
import { MOTIVO, dura, resposta, type Vigilia } from './monitor';

export const ESQUEMA = 'refrigeracao-lab/1';
export type Tipo = 'disponibilidade' | 'layout' | 'avaliacao' | 'navegacao' | 'ensaio' | 'servidor' | 'monitor' | 'bateria';
export interface Relatorio { esquema: string; tipo: Tipo; quando: string; aparelho: Info | null; pagina: Record<string, unknown>; dados: unknown }
export interface LinhaLayout extends Achados { cena: string; nome: string; tema: string; letra: number; orientacao: string; largura: number; altura: number; /** Letra, contraste e botões. A partir do Lab 0.5. */ leitura?: Leitura }
export interface Nota { nota: number | null; problemas: string[]; texto: string }

export function novo(tipo: Tipo, aparelho: Info | null, dados: unknown): Relatorio {
  const d = document.documentElement;
  return { esquema: ESQUEMA, tipo, quando: new Date().toISOString(), aparelho, pagina: { largura: innerWidth, altura: innerHeight, densidade: devicePixelRatio, tela: `${screen.width} x ${screen.height}`, raiz: `${d.clientWidth} x ${d.clientHeight}`, motor: navigator.userAgent.match(/Chrome\/[\d.]+/)?.[0] ?? '' }, dados };
}
export const fmtV = (v: unknown): string => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(Math.abs(v) < 10 ? 2 : 1)).replace('.', ',').replace('-', '\u2212') : String(v));

/** Para ler: milhares de µA e µAh viram mA e mAh. O valor guardado não muda. */
export const vista = (v: unknown, un = ''): string => (typeof v === 'number' && (un === 'µA' || un === 'µAh') ? `${fmtV(Math.round(v / 1000))} m${un.slice(1)}` : `${fmtV(v)} ${un}`).trim();

const cab = (r: Relatorio, t: string) => { const a = r.aparelho ?? {}; return [`Refrigeração Lab: ${t}`, `Data: ${r.quando}`, `Aparelho: ${a.fabricante ?? '?'} ${a.modelo ?? '?'}, Android ${a.android ?? '?'} (API ${a.sdk ?? '?'})`, `WebView: ${a.webview ?? '?'}`, `Lab: ${a.labVersao ?? '?'} (${a.labCommit ?? '?'})`, `Página: ${r.pagina.largura} x ${r.pagina.altura}, densidade ${fmtV(r.pagina.densidade)}, letra do Android ${fmtV(a.escalaLetra ?? '?')}`, '']; };

export function textoDisponibilidade(r: Relatorio, itens: Item[], bruto: Record<string, Bruto>): string {
  const ev = evidencias(bruto), l = cab(r, 'disponibilidade das métricas');
  l.push('Evidências de quadro', ...ev.linhas.map((x) => `- ${x.nome} (${x.texto}): ${x.porSegundo == null ? 'sem resposta' : `${fmtV(x.porSegundo)} por segundo`}`), ev.conclusao, '');
  for (const [k, [nome]] of Object.entries(ETIQ)) {
    const g = itens.filter((i) => i.etiqueta === k); if (!g.length) continue;
    l.push(`${nome} (${g.length})`, ...g.map((i) => `- ${i.nome}: ${i.etiqueta === 'indisponivel' ? i.motivo : `${vista(i.valor, i.un)}${i.amostras && i.amostras > 1 ? `, ${i.amostras} amostras` : ''}`}`), '');
  }
  return l.join('\n');
}
export function textoLayout(r: Relatorio, linhas: LinhaLayout[]): string {
  const ruins = linhas.filter((x) => x.sobrepostos.length || x.cortados.length), l = cab(r, 'conferência de layout');
  l.push(`${linhas.length} telas conferidas, ${ruins.length} com texto sobreposto ou cortado.`, '');
  for (const x of ruins) l.push(`${x.nome}, ${x.tema}, letra ${Math.round(x.letra * 100)}%, ${x.orientacao}, ${x.largura} x ${x.altura}`, ...x.sobrepostos.map((s) => `- sobreposto: ${s}`), ...x.cortados.map((s) => `- cortado: ${s}`));
  const lei = linhas.filter((x) => x.leitura); if (lei.length) l.push('', 'Letra, contraste e botões', ...lei.flatMap((x) => [`${x.nome}, ${x.tema}, letra ${Math.round(x.letra * 100)}%`, ...textoLeitura(x.leitura!).map((t) => `- ${t}`), ...x.leitura!.menores.map((t) => `- letra pequena: ${t}`), ...x.leitura!.fracos.map((t) => `- contraste fraco: ${t}`)]));
  const alvos = new Map<string, Set<string>>(); linhas.forEach((x) => x.alvos.forEach((a) => (alvos.get(x.nome) ?? alvos.set(x.nome, new Set()).get(x.nome)!).add(a)));
  if (alvos.size) l.push('', 'Alvos de toque menores que 48 dp (56 dp nas ações de campo)', ...[...alvos].map(([n, s]) => `- ${n}: ${[...s].join('; ')}`));
  return l.join('\n');
}
export function textoAvaliacao(r: Relatorio, notas: Record<string, Nota>, nome: (id: string) => string, versoes: string[]): string {
  const l = cab(r, 'avaliação das versões'); l.push(`${versoes.filter((v) => notas[v]?.nota != null).length} de ${versoes.length} versões com nota.`, ''); for (const [id, n] of Object.entries(notas)) l.push(`${nome(id)}: ${n.nota == null ? 'sem nota' : `nota ${n.nota} de 5`}${n.problemas.length ? `; ${n.problemas.join(', ')}` : ''}${n.texto ? `; "${n.texto}"` : ''}`);
  return l.join('\n');
}
export function textoServidor(r: Relatorio, s: ResultadoServidor, ver: Record<NotaServidor, string>, sel: Record<NotaServidor, string>, redes: Record<string, string>): string {
  const l = cab(r, 'teste do servidor'); l.push(`${ver[s.veredito]}. Rede: ${redes[s.rede] ?? s.rede}.${s.interrompido ? ' Interrompido.' : ''}`, '');
  for (const [n, p] of [['Servidor do relógio', s.relogio], ['Atualização', s.atualizacao]] as const) if (p) l.push(n, ...p.linhas.map((x) => `- [${sel[x.nota]}] ${x.nome}: ${x.texto}`), ...(p.volta?.ms ? [`- P95 das leituras: ${p.volta.ms.p95 == null ? 'poucas amostras' : `${Math.round(p.volta.ms.p95)} ms`}`] : []), '');
  l.push('Mede do celular ao servidor e de volta. Não prova que o relógio recebe.'); return l.join('\n');
}
export function textoMonitor(r: Relatorio, s: Vigilia): string {
  const l = cab(r, 'monitor da transmissão'), h = (t: number) => new Date(t).toLocaleTimeString('pt-BR'), x = resposta(s);
  l.push(x.parou ? (s.leituras ? `O sinal parou depois de ${dura(x.ms)}: ${MOTIVO[x.parou.motivo]}.` : `Nenhuma leitura nova chegou: ${MOTIVO[x.parou.motivo]}.`) : s.leituras ? `Sem parada em ${dura(x.ms)}.` : 'Nenhuma leitura nova chegou.');
  if (s.fim?.motivo === 'interrompido') l.push('O Lab foi fechado com o monitor ligado.');
  l.push(`Monitor ligado de ${h(s.ini)} a ${h(s.fim?.t ?? s.agora)}. ${s.leituras} leituras${s.leituras > 1 ? `, maior espera ${dura(s.maiorIntervaloMs)}` : ''}.`, '');
  if (s.paradas.length) l.push('Paradas', ...s.paradas.map((p) => `- ${h(p.de)}: ${p.ate ? `${dura(p.ate - p.de)} sem sinal, voltou às ${h(p.ate)}` : 'não voltou'}; ${MOTIVO[p.motivo]}`), '');
  if (s.semMedida.length) l.push('Transmissão no ar, mas instrumentos sem medida', ...s.semMedida.map((p) => `- ${h(p.de)} ${p.ate ? `até ${h(p.ate)}` : 'em diante'}`), '');
  if (s.naoVisto.length) l.push('Não observado: o Android pausou o Lab', ...s.naoVisto.map((p) => `- ${h(p.de)} até ${h(p.ate)}`), '');
  return l.join('\n');
}
export function textoBateria(r: Relatorio, t: TesteBat, x: ResumoBat): string {
  const l = cab(r, 'teste de bateria'), n = (v: number | null, un: string) => (v == null ? 'sem leitura' : `${fmtV(v)} ${un}`);
  l.push(`${t.tela === 'app' ? 'Aplicativo real' : 'Tela vazia'}, brilho ${Math.round(t.brilho * 100)}%, ${fmtV(Math.round(x.minutos))} de ${t.minutos} min, ${t.leituras.length} leituras.`, ...(x.parcial.length ? [`Parcial: ${x.parcial.join('; ')}.`] : []), '', `- Gasto: ${n(x.mAh, 'mAh')}, ${n(x.mWh, 'mWh')}${x.origem ? ` (pela ${x.origem})` : ''}`, `- Potência média: ${n(x.watts, 'W')}`, `- Autonomia estimada neste ritmo: ${n(x.autonomiaH, 'horas')}`, `- Nível: ${n(x.nivelIni, '%')} a ${n(x.nivelFim, '%')}`, `- Temperatura: ${n(x.tempIni, '°C')} no começo, ${n(x.tempMax, '°C')} no máximo`, `- Pior estado térmico: ${n(x.estadoMax, 'de 6')}`, '', 'Mede o celular inteiro, não só o aplicativo.');
  return l.join('\n');
}
export function textoNavegacao(r: Relatorio, itens: { nome: string; ok: boolean; detalhe: string }[]): string { return [...cab(r, 'navegação do Android'), ...itens.map((i) => `- ${i.nome}: ${i.ok ? 'aconteceu' : 'ainda não aconteceu'}${i.detalhe ? ` (${i.detalhe})` : ''}`)].join('\n'); }
