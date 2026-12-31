/**
 * BCCT · etapa L · painel HTML do Observatório (BCCT-10 §7.3 e §7.6, fase 2).
 *
 * Um arquivo autocontido, sem nenhuma dependência externa (nem fonte, nem script, nem folha de estilo de fora):
 * cartões, gráficos em SVG com dica ao passar o ponteiro ou ao focar com o teclado, linha do tempo, indicadores
 * históricos, comparação com o aplicativo original, mapa das disciplinas, alertas, fila de pesquisa e a tabela de dados
 * dos 21 indicadores. Modo claro e escuro (segue o sistema; o botão troca). Gerado do Observatorio; nunca editado à mão.
 *
 * Cores pela referência de visualização de dados do repositório de skills: paleta categórica nos dois modos, rampa
 * ordinal de um só matiz (clara: 250, 350, 450, 550, 650 e um passo mais escuro, conferida pelo validador da paleta;
 * escura: 600 a 100) e cores de situação sempre com ícone e texto. Não é tela do app (fase 3, só com aprovação):
 * nada daqui entra no bundle.
 */
import { FAMILIAS, ORDEM_DAS_ESCALAS, type Familia, type Indicador, type Instantaneo, type Observatorio } from './observatorio';

const esc = (t: unknown) =>
  String(t ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const fmt = (n: number) => (Number.isInteger(n) ? n.toLocaleString('pt-BR') : n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }));

/** Teto “redondo” para o eixo: 1, 2, 2,5 ou 5 vezes uma potência de dez. */
export function tetoRedondo(v: number): number {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

// ---------------------------------------------------------------------------------------------- gráficos

interface Barra {
  rotulo: string;
  valor: number;
  /** Passo da rampa ordinal (1 a 6) ou série categórica (s1, s2). */
  cor: string;
  dica: string;
}

/** Barras horizontais com o valor escrito na ponta (rótulo direto; a tabela de dados repete os números). */
function barrasH(titulo: string, subtitulo: string, barras: Barra[], max?: number): string {
  const lar = 340;
  const esq = 92;
  const alt = 22;
  const area = lar - esq - 36;
  const top = tetoRedondo(max ?? Math.max(1, ...barras.map((b) => b.valor)));
  const h = barras.length * alt + 8;
  const linhas = barras
    .map((b, i) => {
      const y = 4 + i * alt;
      const w = (b.valor / top) * area;
      return `<g class="marca" tabindex="0" data-dica="${esc(b.dica)}"><text class="rotulo" x="${esq - 8}" y="${y + 15}" text-anchor="end">${esc(b.rotulo)}</text><rect class="c-${b.cor}" x="${esq}" y="${y + 3}" width="${Math.max(w, b.valor > 0 ? 2 : 0).toFixed(1)}" height="${alt - 8}" rx="2"/><text class="valor" x="${(esq + Math.max(w, 0) + 6).toFixed(1)}" y="${y + 15}">${fmt(b.valor)}</text></g>`;
    })
    .join('');
  return `<figure class="grafico"><figcaption><strong>${esc(titulo)}</strong><span>${esc(subtitulo)}</span></figcaption><svg style="max-width:${lar * 1.15}px" viewBox="0 0 ${lar} ${h}" role="img" aria-label="${esc(`${titulo}: ${barras.map((b) => `${b.rotulo} ${b.valor}`).join(', ')}`)}"><line class="eixo" x1="${esq}" x2="${esq}" y1="0" y2="${h - 4}"/>${linhas}</svg></figure>`;
}

interface Serie {
  nome: string;
  valores: (number | null)[];
  cor: string;
}

/** Linha de um indicador ao longo dos instantâneos (um painel de pequenos múltiplos, cada um com a sua escala). */
function linhaTempo(titulo: string, unidade: string, xs: string[], series: Serie[], notaSemValor = 'Sem ponto onde não havia compilador (etapa J).'): string {
  const lar = 300;
  const alt = 170;
  const m = { e: 40, d: 16, t: 14, b: 34 };
  const todos = series.flatMap((s) => s.valores).filter((v): v is number => v !== null);
  const top = tetoRedondo(Math.max(1, ...todos));
  const X = (i: number) => m.e + (xs.length === 1 ? 0 : (i / (xs.length - 1)) * (lar - m.e - m.d));
  const Y = (v: number) => alt - m.b - (v / top) * (alt - m.t - m.b);
  const grade = [0, 0.5, 1].map((f) => `<line class="grade" x1="${m.e}" x2="${lar - m.d}" y1="${Y(top * f).toFixed(1)}" y2="${Y(top * f).toFixed(1)}"/><text class="tick" x="${m.e - 6}" y="${(Y(top * f) + 4).toFixed(1)}" text-anchor="end">${fmt(top * f)}</text>`).join('');
  const eixoX = xs.map((x, i) => `<text class="tick" x="${X(i).toFixed(1)}" y="${alt - m.b + 16}" text-anchor="middle">${esc(x)}</text>`).join('');
  const desenhos = series
    .map((s) => {
      let d = '';
      let novo = true;
      s.valores.forEach((v, i) => {
        if (v === null) {
          novo = true;
          return;
        }
        d += `${novo ? 'M' : 'L'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`;
        novo = false;
      });
      const pontos = s.valores
        .map((v, i) => (v === null ? '' : `<circle class="ponto c-${s.cor}" tabindex="0" cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="4" data-dica="${esc(`${s.nome} · ${xs[i]}: ${fmt(v)} ${unidade}`)}"/>`))
        .join('');
      return `<path class="traco t-${s.cor}" d="${d}"/>${pontos}`;
    })
    .join('');
  const legenda = series.length > 1 ? `<div class="legenda">${series.map((s) => `<span><i class="c-${s.cor}"></i>${esc(s.nome)}</span>`).join('')}</div>` : '';
  const semValor = series.every((s) => s.valores.some((v) => v === null)) ? `<p class="nota">${esc(notaSemValor)}</p>` : '';
  return `<figure class="grafico pequeno"><figcaption><strong>${esc(titulo)}</strong><span>${esc(unidade)}</span></figcaption>${legenda}<svg viewBox="0 0 ${lar} ${alt}" role="img" aria-label="${esc(`${titulo}: ${series.map((s) => `${s.nome} ${s.valores.map((v, i) => `${xs[i]} ${v ?? 'sem valor'}`).join(', ')}`).join('; ')}`)}">${grade}${eixoX}${desenhos}</svg>${semValor}</figure>`;
}

/** Barras agrupadas: itens do app × entradas do registro por disciplina (dois universos, nunca somados). */
function pares(titulo: string, linhas: { rotulo: string; a: number; b: number; dica: string }[], nomeA: string, nomeB: string): string {
  const lar = 1000;
  const esq = 330;
  const alt = 26;
  const curto = (t: string) => (t.length > 44 ? `${t.slice(0, 43).trimEnd()}…` : t);
  const area = lar - esq - 40;
  const top = tetoRedondo(Math.max(1, ...linhas.flatMap((l) => [l.a, l.b])));
  const h = linhas.length * alt + 26;
  const corpo = linhas
    .map((l, i) => {
      const y = 22 + i * alt;
      const wa = (l.a / top) * area;
      const wb = (l.b / top) * area;
      return `<g class="marca" tabindex="0" data-dica="${esc(l.dica)}"><text class="rotulo" x="${esq - 8}" y="${y + 14}" text-anchor="end">${esc(curto(l.rotulo))}</text><rect class="c-s1" x="${esq}" y="${y + 2}" width="${Math.max(wa, l.a ? 2 : 0).toFixed(1)}" height="9" rx="2"/><rect class="c-s2" x="${esq}" y="${y + 12}" width="${Math.max(wb, l.b ? 2 : 0).toFixed(1)}" height="9" rx="2"/><text class="valor" x="${(esq + wa + 5).toFixed(1)}" y="${y + 10}">${l.a}</text><text class="valor" x="${(esq + wb + 5).toFixed(1)}" y="${y + 21}">${l.b}</text></g>`;
    })
    .join('');
  const grade = [0, 0.25, 0.5, 0.75, 1].map((f) => `<line class="grade" x1="${(esq + f * area).toFixed(1)}" x2="${(esq + f * area).toFixed(1)}" y1="18" y2="${h}"/><text class="tick" x="${(esq + f * area).toFixed(1)}" y="12" text-anchor="middle">${fmt(top * f)}</text>`).join('');
  return `<figure class="grafico largo"><figcaption><strong>${esc(titulo)}</strong><span>Contagens; os dois universos não se somam</span></figcaption><div class="legenda"><span><i class="c-s1"></i>${esc(nomeA)}</span><span><i class="c-s2"></i>${esc(nomeB)}</span></div><svg viewBox="0 0 ${lar} ${h}" role="img" aria-label="${esc(titulo)}">${grade}${corpo}</svg></figure>`;
}

// ---------------------------------------------------------------------------------------------- blocos

const passo = (escala: readonly string[], nivel: string, inverter = false) => {
  const i = escala.indexOf(nivel);
  if (i < 0) return 'neutro';
  const n = escala.length;
  const k = inverter ? n - 1 - i : i;
  // Espalha a escala pelos seis passos da rampa, do mais claro ao mais escuro.
  return `o${n === 1 ? 6 : Math.round(1 + (k * 5) / (n - 1))}`;
};
const barrasDaEscala = (titulo: string, sub: string, m: Record<string, number>, escala: readonly string[], universo: string, inverter = false) =>
  barrasH(
    titulo,
    sub,
    Object.entries(m).map(([k, v]) => ({ rotulo: k, valor: v, cor: passo(escala, k, inverter), dica: `${titulo}, ${k}: ${v} de ${universo}` })),
  );

function cartao(rotulo: string, valor: string, detalhe: string, familia: Familia): string {
  return `<div class="cartao" data-familia="${familia}"><span class="familia">${esc(FAMILIAS[familia])}</span><span class="rotulo-cartao">${esc(rotulo)}</span><span class="numero">${esc(valor)}</span><span class="detalhe">${esc(detalhe)}</span></div>`;
}

const ICONE: Record<string, string> = { 'sem-ocorrencia': '✓', 'com-ocorrencia': '!', legado: '◆', 'nao-verificavel': '?' };
const TEXTO_SITUACAO: Record<string, string> = { 'sem-ocorrencia': 'sem ocorrência', 'com-ocorrencia': 'com ocorrência', legado: 'legado', 'nao-verificavel': 'não verificável' };
const classeSituacao = (situacao: string, gravidade: string) => (situacao === 'sem-ocorrencia' ? 'bom' : situacao === 'nao-verificavel' ? 'aviso' : gravidade === 'erro' ? 'critico' : 'serio');

function v(o: Observatorio, id: string): Indicador {
  const i = o.indicadores.find((x) => x.id === id);
  if (!i) throw new Error(`indicador ${id} ausente`);
  return i;
}

function linhaDoTempo(hs: Instantaneo[]): string {
  return `<ol class="tempo">${hs
    .map((h) => {
      const r = h.registro;
      const fatos = [
        `${r.entradas} entradas no registro${r.porTipo.tx ? ` (com ${r.porTipo.tx} disciplinas da taxonomia)` : ''}`,
        r.compilador ? `${r.erros} erros e ${r.avisos} avisos do compilador` : 'sem compilador',
        r.casos !== null ? `${r.casosPassaram} de ${r.casos} casos CV passaram` : '',
        h.testes ? `${fmt(h.testes.total)} testes no npm test (${h.testes.bcct} da BCCT, ${h.testes.adversariais} adversariais)` : 'testes não medidos',
      ].filter(Boolean);
      return `<li><span class="marco"></span><div><strong>${esc(h.rotulo)}</strong> <time>${esc(h.data.slice(0, 10))}</time> <code>${esc(h.commit.length === 40 ? h.commit.slice(0, 7) : h.commit)}</code><p>${esc(h.descricao)}</p><ul>${fatos.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div></li>`;
    })
    .join('')}</ol>`;
}

function mapa(o: Observatorio): string {
  const C = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
  const tiles = o.disciplinas
    .map((d) => {
      const dica = `${d.id} ${d.titulo} · ${d.grau} · C calculado ${d.C.nivel} (escrito ${d.Cdocumentado}) · ${d.itens.length} itens do app · ${d.entradasPrincipais.length} entradas · ${d.ancorasSemEntrada.length} de ${d.ancoras} âncoras sem entrada${d.prioridade ? ' · prioritária' : ''}`;
      return `<a class="tile ${passo(C, d.C.nivel)}" href="disciplinas/${esc(d.id)}.md" data-dica="${esc(dica)}"><span class="tx">${esc(d.id)}${d.prioridade ? ' <b title="prioritária na segunda diretriz">●</b>' : ''}</span><span class="nome">${esc(d.titulo)}</span><span class="niveis">${esc(d.C.nivel)} · ${esc(d.grau)}</span></a>`;
    })
    .join('');
  const legenda = `<div class="legenda">${C.map((c) => `<span><i class="${passo(C, c)}"></i>${c}</span>`).join('')}<span>● prioritária na segunda diretriz</span></div>`;
  return `${legenda}<div class="mapa">${tiles}</div>`;
}

function tabelaIndicadores(o: Observatorio): string {
  const botoes = `<div class="filtros" role="group" aria-label="Filtrar por família"><button type="button" data-familia="todas" aria-pressed="true">Todas</button>${(Object.keys(FAMILIAS) as Familia[]).map((f) => `<button type="button" data-familia="${f}" aria-pressed="false">${esc(FAMILIAS[f])}</button>`).join('')}</div>`;
  const linhas = o.indicadores.map((i) => `<tr data-familia="${i.familia}"><td>${esc(i.id)}</td><td>${esc(FAMILIAS[i.familia])}</td><td>${esc(i.titulo)}</td><td>${esc(i.universo)}</td><td>${esc(i.texto)}${i.nota ? `<small>${esc(i.nota)}</small>` : ''}</td><td>${esc(i.noPlano)}</td><td>${esc(i.fonte)}</td></tr>`).join('');
  return `${botoes}<div class="rolagem"><table class="dados" id="tabela-indicadores"><thead><tr><th>#</th><th>Família</th><th>Indicador</th><th>Universo</th><th>Valor calculado</th><th>No plano (2026-12-09)</th><th>Fonte</th></tr></thead><tbody>${linhas}</tbody></table></div>`;
}

// ---------------------------------------------------------------------------------------------- página

export function painelHTML(o: Observatorio): string {
  const hs = o.historico;
  const xs = hs.map((h) => h.rotulo);
  const reg = (f: (h: Instantaneo) => number | null) => hs.map((h) => (h.registro.compilador || h.registro.entradas === 0 ? f(h) : null));
  const conhecimento = (h: Instantaneo) => Object.entries(h.registro.porTipo).filter(([k]) => !['fonte', 'tx', 'opo'].includes(k)).reduce((s, [, n]) => s + n, 0);
  const i05 = v(o, 'I-05');
  const i10 = v(o, 'I-10');
  const i14 = v(o, 'I-14');
  const i16 = v(o, 'I-16');
  const i17 = v(o, 'I-17');
  const i19 = v(o, 'I-19');
  const c = o.comparacao;
  const ultimo = hs.at(-1);
  const vc1 = (i14.listas['VC1 ou mais'] ?? []).length;

  const cartoes = [
    cartao('Disciplinas', fmt(v(o, 'I-01').tamanhoDoUniverso ?? 0), `${v(o, 'I-01').valores?.D4 ?? 0} em D4 · ${v(o, 'I-01').valores?.D3 ?? 0} em D3; o mapa não tem teto`, 'mapa'),
    cartao('Subdisciplinas', fmt(v(o, 'I-02').valores?.subdisciplinas ?? 0), `${v(o, 'I-03').valores?.['D5 ou mais'] ?? 0} em D5 ou mais`, 'mapa'),
    cartao('Âncoras sem entrada', fmt(v(o, 'I-04').valores?.['âncoras sem entrada'] ?? 0), `de ${v(o, 'I-04').tamanhoDoUniverso} âncoras de pesquisa`, 'mapa'),
    cartao('Entradas de conhecimento', fmt(i05.tamanhoDoUniverso ?? 0), `${i05.valores?.['estado E3'] ?? 0} formalizadas (E3) · ${i05.valores?.['estado E2'] ?? 0} documentadas (E2)`, 'documental'),
    cartao('Fontes registradas', fmt(i10.tamanhoDoUniverso ?? 0), `${i10.valores?.direto ?? 0} de acesso direto · ${i10.valores?.alvo ?? 0} alvo`, 'documental'),
    cartao('Entradas com VC ≥ VC1', fmt(vc1), `de ${i14.tamanhoDoUniverso} entradas; validação só no escopo demonstrado`, 'cientifico'),
    cartao('Casos CV executados', fmt(ultimo?.registro.casos ?? 0), `${ultimo?.registro.casosPassaram ?? 0} passaram · ${(i14.listas['casos de validação empírica'] ?? []).length} de validação empírica`, 'cientifico'),
    cartao('Itens do app original', fmt(c.app.total), `AL: ${c.app.total} · V3: ${c.app.porV.V3 ?? 0} · V4 ou V5: ${(c.app.porV.V4 ?? 0) + (c.app.porV.V5 ?? 0)}`, 'cientifico'),
    cartao('Entradas autorizadas (A1)', fmt(c.registro.porA.A1 ?? 0), `de ${c.registro.total} entradas; o Observatório não promove`, 'governanca'),
    cartao('Pendências do Programa A', `${i16.valores?.LAC ?? 0} · ${i16.valores?.ACH ?? 0} · ${i16.valores?.PQ ?? 0}`, 'lacunas · achados · perguntas', 'pesquisa'),
    cartao('Investigações do Programa B', fmt(i17.tamanhoDoUniverso ?? 0), `${i17.valores?.['citadas por entradas do registro'] ?? 0} citadas pelo registro; situação sem campo`, 'pesquisa'),
    cartao('Contradições abertas', fmt(v(o, 'I-18').valores?.['BCCT-10 §6.1'] ?? 0), `BCCT-10 §6.1 · ${v(o, 'I-18').valores?.['contradiz no registro'] ?? 0} no registro`, 'pesquisa'),
    cartao('Oportunidades', fmt(i19.tamanhoDoUniverso ?? 0), `${i19.valores?.analisada ?? 0} analisada · nenhuma implementada sem aprovação`, 'aplicacao'),
    cartao('Documentadas sem uso', fmt(v(o, 'I-20').valores?.['E ≥ E2 e U0'] ?? 0), `de ${v(o, 'I-20').tamanhoDoUniverso} entradas com E ≥ E2`, 'aplicacao'),
    cartao('Testes (npm test)', ultimo?.testes ? fmt(ultimo.testes.total) : '—', ultimo?.testes ? `${ultimo.testes.bcct} da BCCT · ${ultimo.testes.adversariais} adversariais` : 'sem medição', 'evolucao'),
    cartao('Compilador', `${o.compilador.erros} · ${o.compilador.avisos}`, 'erros · avisos no registro atual', 'evolucao'),
  ].join('');

  const historicos = [
    linhaTempo('Entradas de conhecimento', 'entradas', xs, [{ nome: 'Entradas', valores: reg(conhecimento), cor: 's1' }]),
    linhaTempo('Fontes registradas', 'fontes', xs, [{ nome: 'Fontes', valores: reg((h) => h.registro.porTipo.fonte ?? 0), cor: 's1' }]),
    linhaTempo('Arestas do grafo', 'arestas', xs, [{ nome: 'Arestas', valores: hs.map((h) => h.registro.arestas), cor: 's1' }]),
    linhaTempo('Casos CV executados', 'casos', xs, [{ nome: 'Casos', valores: hs.map((h) => h.registro.casos), cor: 's1' }]),
    linhaTempo('Testes da BCCT', 'testes', xs, [
      { nome: 'Todos da BCCT', valores: hs.map((h) => h.testes?.bcct ?? null), cor: 's1' },
      { nome: 'Adversariais', valores: hs.map((h) => h.testes?.adversariais ?? null), cor: 's2' },
    ]),
    linhaTempo('npm test', 'testes', xs, [{ nome: 'Testes', valores: hs.map((h) => h.testes?.total ?? null), cor: 's1' }]),
    linhaTempo('Avisos do compilador', 'avisos', xs, [{ nome: 'Avisos', valores: hs.map((h) => h.registro.avisos), cor: 's1' }]),
    linhaTempo('Evidências de verificação', 'evidências', xs, [{ nome: 'Evidências', valores: hs.map((h) => h.registro.evidencias), cor: 's1' }], 'Sem ponto onde a medida não existia: sem compilador na J; evidência estruturada só desde a K+.'),
  ].join('');

  const app = [
    barrasDaEscala('Fundamentação F', `${c.app.total} itens`, c.app.porF, ORDEM_DAS_ESCALAS.F, `${c.app.total} itens`),
    barrasDaEscala('Verificação V', `${c.app.total} itens; V1 a V3 verificam, V4 e V5 validam`, c.app.porV, ORDEM_DAS_ESCALAS.V, `${c.app.total} itens`),
    barrasDaEscala('Confiabilidade', `${c.app.total} itens; A é a mais alta`, c.app.porConfiabilidade, ORDEM_DAS_ESCALAS.Conf, `${c.app.total} itens`, true),
  ].join('');
  const registro = [
    barrasDaEscala('Conteúdo E', `${c.registro.total} entradas`, c.registro.porE, ORDEM_DAS_ESCALAS.E, `${c.registro.total} entradas`),
    barrasDaEscala('Validação científica VC', `${c.registro.total} entradas`, c.registro.porVC, ORDEM_DAS_ESCALAS.VC, `${c.registro.total} entradas`),
    barrasDaEscala('Revisão R', `${c.registro.total} entradas; R1 é autorrevisão documental`, c.registro.porR, ORDEM_DAS_ESCALAS.R, `${c.registro.total} entradas`),
  ].join('');
  const porDisc = pares(
    'Itens do app original × entradas do registro, por disciplina (nó principal)',
    c.porDisciplina.filter((d) => d.itens || d.entradas).map((d) => ({ rotulo: `${d.id} ${d.titulo}`, a: d.itens, b: d.entradas, dica: `${d.id} ${d.titulo}: ${d.itens} itens do app, ${d.entradas} entradas do registro; C calculado ${d.C}, escrito ${d.Cdocumentado}` })),
    `Itens do app (de ${c.app.total})`,
    `Entradas do registro (de ${c.registro.total})`,
  );

  const alertas = o.alertas
    .map((a) => {
      const k = classeSituacao(a.situacao, a.gravidade);
      return `<tr><td>${esc(a.id)}</td><td>${esc(a.alerta)}</td><td>${esc(a.gravidade)}</td><td><span class="situacao ${k}"><b aria-hidden="true">${ICONE[a.situacao]}</b>${esc(TEXTO_SITUACAO[a.situacao])}</span></td><td>${a.ocorrencias.length}${a.ocorrencias.length ? `<details><summary>ver</summary>${esc(a.ocorrencias.join('; '))}</details>` : ''}</td><td><small>${esc(a.como)}</small></td></tr>`;
    })
    .join('');

  const fila = (xs2: Observatorio['fila']['programaA'], n: number) => `<ol class="fila">${xs2.slice(0, n).map((x) => `<li><strong>${esc(x.id)}</strong> ${esc(x.titulo)}<small>${esc(x.porque)}</small></li>`).join('')}</ol>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Observatório de Conhecimento Científico e Técnico · BCCT</title>
<style>
:root { color-scheme: light; --surface-1:#ffffff; --surface-2:#f6f6f6; --text-primary:#191919; --text-secondary:#666666; --grid:#e7e7e7; --borda:#dcdcdc;
  --s1:#257de0; --s2:#f47230; --o1:#84b9f3; --o2:#519ced; --o3:#257de0; --o4:#1b64be; --o5:#0f4a96; --o6:#0b3068;
  --bom:#0aac23; --aviso:#fbb315; --serio:#f18a59; --critico:#dc3c3d; }
@media (prefers-color-scheme: dark) { :root:where(:not([data-theme="light"])) { color-scheme: dark; --surface-1:#191919; --surface-2:#222222; --text-primary:#efefef; --text-secondary:#9c9c9c; --grid:#303030; --borda:#3a3a3a;
  --s1:#338ced; --s2:#e76624; --o1:#1757ac; --o2:#2370cd; --o3:#338ced; --o4:#6aabf1; --o5:#9dc8f7; --o6:#cce3fd; } }
:root[data-theme="dark"] { color-scheme: dark; --surface-1:#191919; --surface-2:#222222; --text-primary:#efefef; --text-secondary:#9c9c9c; --grid:#303030; --borda:#3a3a3a;
  --s1:#338ced; --s2:#e76624; --o1:#1757ac; --o2:#2370cd; --o3:#338ced; --o4:#6aabf1; --o5:#9dc8f7; --o6:#cce3fd; }
* { box-sizing: border-box; }
body { margin:0; background:var(--surface-1); color:var(--text-primary); font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }
header, main { max-width:1180px; margin:0 auto; padding:0 20px; }
header { padding-top:28px; display:flex; gap:16px; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; }
h1 { font-size:26px; margin:0 0 4px; } h2 { font-size:20px; margin:40px 0 6px; } h3 { font-size:16px; margin:20px 0 6px; }
p.sub, .nota, small { color:var(--text-secondary); } small { display:block; font-size:12.5px; }
nav { position:sticky; top:0; background:var(--surface-1); border-bottom:1px solid var(--borda); z-index:2; }
nav ul { max-width:1180px; margin:0 auto; padding:8px 20px; display:flex; gap:14px; flex-wrap:wrap; list-style:none; font-size:14px; }
a { color:var(--s1); }
button { font:inherit; color:var(--text-primary); background:var(--surface-2); border:1px solid var(--borda); border-radius:6px; padding:5px 12px; cursor:pointer; }
button[aria-pressed="true"] { border-color:var(--s1); box-shadow: inset 0 0 0 1px var(--s1); }
.regras { background:var(--surface-2); border-radius:8px; padding:10px 16px 10px 32px; margin:16px 0 0; font-size:14px; }
.cartoes { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:12px; margin-top:12px; }
.cartao { border:1px solid var(--borda); border-radius:10px; padding:12px 14px; display:flex; flex-direction:column; gap:2px; }
.familia { font-size:11.5px; text-transform:uppercase; letter-spacing:.06em; color:var(--text-secondary); }
.rotulo-cartao { font-weight:600; } .numero { font-size:28px; font-weight:650; font-variant-numeric:tabular-nums; } .detalhe { font-size:13px; color:var(--text-secondary); }
.graficos { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:16px 20px; }
.grafico { margin:0; } .grafico.largo { grid-column:1/-1; } figcaption { display:flex; flex-direction:column; margin-bottom:4px; } figcaption span { font-size:12.5px; color:var(--text-secondary); }
svg { width:100%; height:auto; display:block; overflow:visible; }
svg text { fill:var(--text-primary); font-size:12px; } svg .tick, svg .rotulo { fill:var(--text-secondary); } svg .valor { font-variant-numeric:tabular-nums; }
.grade { stroke:var(--grid); stroke-width:1; } .eixo { stroke:var(--borda); }
.traco { fill:none; stroke-width:2; } .t-s1 { stroke:var(--s1); } .t-s2 { stroke:var(--s2); }
.ponto { stroke:var(--surface-1); stroke-width:2; }
.c-s1, i.c-s1 { fill:var(--s1); background:var(--s1); } .c-s2, i.c-s2 { fill:var(--s2); background:var(--s2); }
.c-o1 { fill:var(--o1); } .c-o2 { fill:var(--o2); } .c-o3 { fill:var(--o3); } .c-o4 { fill:var(--o4); } .c-o5 { fill:var(--o5); } .c-o6 { fill:var(--o6); } .c-neutro { fill:var(--text-secondary); }
.o1 { background:var(--o1); } .o2 { background:var(--o2); } .o3 { background:var(--o3); } .o4 { background:var(--o4); } .o5 { background:var(--o5); } .o6 { background:var(--o6); }
.marca:focus, .ponto:focus, .tile:focus { outline:2px solid var(--text-primary); outline-offset:2px; }
.marca:hover rect { opacity:.85; }
.legenda { display:flex; gap:14px; flex-wrap:wrap; font-size:13px; color:var(--text-secondary); margin:4px 0; }
.legenda i { display:inline-block; width:12px; height:12px; border-radius:3px; margin-right:5px; vertical-align:-1px; }
.tempo { list-style:none; padding:0; margin:12px 0 0; display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:0; position:relative; }
.tempo > li { position:relative; padding:22px 14px 0 0; border-top:2px solid var(--grid); }
.tempo .marco { position:absolute; top:-8px; left:0; width:14px; height:14px; border-radius:50%; background:var(--s1); border:3px solid var(--surface-1); }
.tempo time { color:var(--text-secondary); font-size:13px; } .tempo code { font-size:12px; color:var(--text-secondary); }
.tempo p { margin:4px 0; font-size:13.5px; } .tempo ul { margin:0; padding-left:16px; font-size:13px; color:var(--text-secondary); }
.mapa { display:grid; grid-template-columns:repeat(auto-fill,minmax(132px,1fr)); gap:6px; margin-top:8px; }
.tile { display:flex; flex-direction:column; gap:2px; padding:8px; border-radius:7px; text-decoration:none; color:#fff; min-height:86px; }
.tile.o1, .tile.o2 { color:#0b1f3a; } :root[data-theme="dark"] .tile.o4, :root[data-theme="dark"] .tile.o5, :root[data-theme="dark"] .tile.o6 { color:#0b1f3a; }
@media (prefers-color-scheme: dark) { :root:where(:not([data-theme="light"])) .tile.o4, :root:where(:not([data-theme="light"])) .tile.o5, :root:where(:not([data-theme="light"])) .tile.o6 { color:#0b1f3a; } :root:where(:not([data-theme="light"])) .tile.o1, :root:where(:not([data-theme="light"])) .tile.o2 { color:#fff; } }
:root[data-theme="dark"] .tile.o1, :root[data-theme="dark"] .tile.o2 { color:#fff; }
.tile .tx { font-weight:700; font-size:13px; } .tile .nome { font-size:12px; line-height:1.25; } .tile .niveis { margin-top:auto; font-size:11.5px; opacity:.9; }
.tile b { font-weight:400; }
.duas { display:grid; grid-template-columns:repeat(auto-fit,minmax(340px,1fr)); gap:24px; }
.rolagem { overflow-x:auto; }
table { border-collapse:collapse; width:100%; font-size:13.5px; } th, td { text-align:left; vertical-align:top; padding:7px 8px; border-bottom:1px solid var(--grid); } th { font-weight:600; position:sticky; top:0; background:var(--surface-1); }
td small { margin-top:3px; } td:first-child { white-space:nowrap; }
.situacao { display:inline-flex; align-items:center; gap:6px; white-space:nowrap; } .situacao b { display:inline-grid; place-items:center; width:18px; height:18px; border-radius:50%; color:#191919; font-size:12px; }
.situacao.bom b { background:var(--bom); } .situacao.aviso b { background:var(--aviso); } .situacao.serio b { background:var(--serio); } .situacao.critico b { background:var(--critico); color:#fff; }
.filtros { display:flex; gap:6px; flex-wrap:wrap; margin:8px 0; }
.fila { padding-left:22px; } .fila li { margin-bottom:6px; }
#dica { position:fixed; pointer-events:none; background:var(--text-primary); color:var(--surface-1); font-size:12.5px; padding:6px 9px; border-radius:6px; max-width:340px; z-index:10; display:none; }
footer { max-width:1180px; margin:40px auto; padding:0 20px; color:var(--text-secondary); font-size:13px; }
</style>
</head>
<body>
<header>
  <div>
    <h1>Observatório de Conhecimento Científico e Técnico</h1>
    <p class="sub">BCCT · registro científico do app de refrigeração · data de referência ${esc(o.dataDeReferencia)} · gerado por <code>tools/bcct/observatorio.ts</code>, nunca editado à mão</p>
  </div>
  <button type="button" id="tema" aria-label="Trocar entre modo claro e escuro">Modo escuro</button>
</header>
<nav aria-label="Seções"><ul><li><a href="#resumo">Resumo</a></li><li><a href="#tempo">Linha do tempo</a></li><li><a href="#historico">Indicadores históricos</a></li><li><a href="#comparacao">Comparação com o app original</a></li><li><a href="#mapa">Disciplinas</a></li><li><a href="#alertas">Alertas</a></li><li><a href="#fila">Fila de pesquisa</a></li><li><a href="#dados">Tabela de dados</a></li></ul></nav>
<main>
<ul class="regras">${o.regras.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>

<section id="resumo"><h2>Resumo</h2><p class="nota">Cada cartão é uma contagem com o seu universo. As famílias (mapa, documental, científico, governança, pesquisa, aplicação, evolução) não se somam.</p>
<div class="cartoes">${cartoes}</div></section>

<section id="tempo"><h2>Linha do tempo</h2><p class="nota">Da etapa J ao estado atual. Os instantâneos antigos são medições gravadas por commit (historico.json); o último é o registro como está agora.</p>
${linhaDoTempo(hs)}</section>

<section id="historico"><h2>Indicadores históricos</h2><p class="nota">Pequenos múltiplos, cada um com a sua escala. Testes medidos num contêiner de nuvem; as durações não descrevem o celular.</p>
<div class="graficos">${historicos}</div></section>

<section id="comparacao"><h2>Comparação com o aplicativo original</h2><p class="nota">${esc(c.app.universo)} × ${esc(c.registro.universo)}. São escalas diferentes (F não é E; V não é VC): ficam lado a lado e nunca se somam.</p>
<div class="duas"><div><h3>App original · itens do inventário</h3><div class="graficos">${app}</div></div><div><h3>Registro científico · entradas</h3><div class="graficos">${registro}</div></div></div>
<div class="graficos">${porDisc}</div></section>

<section id="mapa"><h2>Disciplinas · nível C calculado</h2><p class="nota">O nível mais alto entre os itens do app e as entradas com nó principal na disciplina (BCCT-10 §1.5). C5 do app sem entrada formalizada é dívida, não mérito. Cada quadro abre a página da disciplina.</p>
${mapa(o)}</section>

<section id="alertas"><h2>Alertas (BCCT-10 §7.4)</h2><p class="nota">Situação com ícone e texto. “Legado” é dívida conhecida, anterior à governança, visível até uma decisão do Júlio.</p>
<div class="rolagem"><table><thead><tr><th>ID</th><th>Alerta</th><th>Gravidade</th><th>Situação</th><th>Ocorrências</th><th>Como se confere</th></tr></thead><tbody>${alertas}</tbody></table></div></section>

<section id="fila"><h2>Fila de pesquisa (BCCT-11 §4.1)</h2><p class="nota">As dez primeiras de cada programa. Lista inteira, com os critérios por linha, em fila-de-pesquisa.md. A ordem é sugestão calculada; quem decide é o Júlio.</p>
<div class="duas"><div><h3>Programa A</h3>${fila(o.fila.programaA, 10)}</div><div><h3>Programa B</h3>${fila(o.fila.programaB, 10)}</div></div></section>

<section id="dados"><h2>Tabela de dados · os 21 indicadores</h2>${tabelaIndicadores(o)}</section>
</main>
<footer>Relatórios: resumo.md · disciplinas/ · diferencas.md · fila-de-pesquisa.md · observatorio.json. Nenhum número aqui é percentual de uma disciplina ou da ciência. Verificação não é validação.</footer>
<div id="dica" role="tooltip"></div>
<script>
(function () {
  var raiz = document.documentElement, botao = document.getElementById('tema');
  function escuro() { var t = raiz.getAttribute('data-theme'); return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
  function rotulo() { botao.textContent = escuro() ? 'Modo claro' : 'Modo escuro'; }
  botao.addEventListener('click', function () { raiz.setAttribute('data-theme', escuro() ? 'light' : 'dark'); rotulo(); });
  rotulo();
  var dica = document.getElementById('dica');
  function mostrar(el, x, y) { dica.textContent = el.getAttribute('data-dica'); dica.style.display = 'block';
    var w = dica.offsetWidth, h = dica.offsetHeight; dica.style.left = Math.min(x + 12, innerWidth - w - 8) + 'px'; dica.style.top = Math.max(8, y - h - 10) + 'px'; }
  function alvo(e) { return e.target.closest ? e.target.closest('[data-dica]') : null; }
  document.addEventListener('mousemove', function (e) { var el = alvo(e); if (el) mostrar(el, e.clientX, e.clientY); else dica.style.display = 'none'; });
  document.addEventListener('focusin', function (e) { var el = alvo(e); if (!el) return; var r = el.getBoundingClientRect(); mostrar(el, r.left, r.top); });
  document.addEventListener('focusout', function () { dica.style.display = 'none'; });
  var botoes = document.querySelectorAll('.filtros button'), linhas = document.querySelectorAll('#tabela-indicadores tbody tr');
  botoes.forEach(function (b) { b.addEventListener('click', function () { var f = b.getAttribute('data-familia');
    botoes.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    linhas.forEach(function (l) { l.hidden = f !== 'todas' && l.getAttribute('data-familia') !== f; }); }); });
})();
</script>
</body>
</html>
`;
}
