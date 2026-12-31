/**
 * BCCT · etapa L · taxonomia no registro (BCCT-12 §16, etapa L; BCCT-13 §6.3).
 *
 * Gera bcct/taxonomia/TX-nn.yaml, um arquivo por disciplina, a partir do texto do BCCT-09 (a taxonomia aprovada pelo
 * Júlio em 2026-12-09, P-01). O documento continua sendo a fonte do mapa; o registro é a forma legível por máquina dele,
 * gerada, nunca editada à mão (o teste tests/bcct/taxonomia.test.ts confere que o gerado é igual ao commitado).
 *
 * Só leitura de texto, sem avaliação de código: cabeçalhos “### TX-nn · Nome · Dn[ · núcleo]”, a tabela da seção 2
 * (área, núcleo, prioridade) e as listas de subdisciplinas:
 *
 *   - **TX-nn.m Título.** capítulos; …  [*Liga com:* …] [*No app:* …] [*Escopo:* …]
 *     - *Âncoras:* …    - *Liga com:* …    - *No app:* …    - *Escopo:* …
 *     - *Subcapítulos (D5, piloto):*
 *       - *Título do subcapítulo.* texto
 *
 * Regras do BCCT-09 respeitadas: capítulos e subcapítulos não têm código até ganharem entrada (§1.2), por isso ficam como
 * texto do nó; códigos nunca são renumerados (os do documento são copiados); o grau D é do mapa, aberto, sem máximo; o
 * grau de uma disciplina é o menor grau das subdisciplinas (§1.5, regra 1). Nenhuma contagem aqui é percentual.
 */
import { stringify } from 'yaml';

export interface Subcapitulo {
  titulo: string;
  texto?: string;
}
export interface NoTX {
  id: string;
  titulo: string;
  situacao: 'aprovada';
  grau: string;
  capitulos?: string[];
  ancoras?: string[];
  liga_com?: string[];
  no_app?: string[];
  escopo?: string;
  subcapitulos?: Subcapitulo[];
  notas?: string;
}
export interface DisciplinaTX {
  id: string;
  titulo: string;
  versao: 1;
  situacao: 'aprovada';
  area: string;
  nucleo: boolean;
  prioridade: boolean;
  grau: string;
  ancoras?: string[];
  notas?: string;
  nos: NoTX[];
  historico: { versao: number; data: string; por: string; nota: string }[];
}

export const ARQUIVO_BCCT09 = 'docs/bcct/BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md';
/** Data da geração registrada no histórico de cada disciplina (a da etapa L; regenerar não muda a data sem mudança). */
export const DATA_GERACAO = '2026-12-17';

const RE_CAB = /^### (TX-\d{2,}) · (.+?) · (D\d+)(?: · (núcleo))?\s*$/;
const RE_SUB = /^- \*\*(TX-\d{2,}\.\d+)\s+(.+?)\*\*\s*(.*)$/;
const RE_ROTULO = /\*(Âncoras gerais|Âncoras|Liga com|No app|Escopo):\*/g;
const RE_SUBCAP_CAB = /^\s{2}- \*Subcapítulos \((D\d+)[^)]*\):\*\s*$/;
const RE_SUBCAP = /^\s{4}- \*(.+?)\*\s*(.*)$/;
const RE_TX = /TX-\d{2,}(?:\.\d+)*/g;
const RE_ID_APP = /\b(?:TER|FLU|MET|CIC|DIA|EQU|SIM|PSI|CTE|ADG|SEL|CMP|CTL|VAC|ELE|IA|NOR|CLI|CON|TUB|SEG|ACH|LAC|PQ|VAL|OPO|PB|FB)-\d+\b/g;

/** Divide por “;” fora de parênteses e colchetes; tira o ponto final e os espaços. */
export function dividir(t: string): string[] {
  const out: string[] = [];
  let nivel = 0;
  let atual = '';
  for (const ch of t) {
    if (ch === '(' || ch === '[') nivel++;
    if (ch === ')' || ch === ']') nivel = Math.max(0, nivel - 1);
    if (ch === ';' && nivel === 0) {
      out.push(atual);
      atual = '';
    } else atual += ch;
  }
  out.push(atual);
  return out.map((x) => x.trim().replace(/\.$/, '').trim()).filter(Boolean);
}

/** Segmentos de uma linha: texto antes do primeiro rótulo e cada rótulo com o seu texto. */
function segmentos(linha: string): { antes: string; rotulos: { rotulo: string; texto: string }[] } {
  const marcas = [...linha.matchAll(RE_ROTULO)];
  if (!marcas.length) return { antes: linha.trim(), rotulos: [] };
  const antes = linha.slice(0, marcas[0].index).trim();
  const rotulos = marcas.map((m, i) => ({ rotulo: m[1], texto: linha.slice(m.index! + m[0].length, i + 1 < marcas.length ? marcas[i + 1].index : undefined).trim() }));
  return { antes, rotulos };
}

const unicos = (xs: string[]) => [...new Set(xs)];

/**
 * IDs de aplicação citados num texto, com as faixas escritas por extenso (“CIC-001 a CIC-011” → CIC-001 … CIC-011, só
 * entre IDs do mesmo prefixo e com o número final maior que o inicial); a largura do número é a do primeiro.
 */
export function expandirFaixas(t: string): string[] {
  const out: string[] = [];
  const re = new RegExp(`(${RE_ID_APP.source})(?:\\s+a\\s+(${RE_ID_APP.source}))?`, 'g');
  for (const m of t.matchAll(re)) {
    const a = m[1];
    const b = m[2];
    const [pa, na] = [a.slice(0, a.lastIndexOf('-')), a.slice(a.lastIndexOf('-') + 1)];
    if (b && b.startsWith(`${pa}-`)) {
      const nb = b.slice(b.lastIndexOf('-') + 1);
      const ini = Number(na);
      const fim = Number(nb);
      if (fim > ini && fim - ini < 1000) {
        for (let k = ini; k <= fim; k++) out.push(`${pa}-${String(k).padStart(na.length, '0')}`);
        continue;
      }
    }
    out.push(a);
    if (b) out.push(b);
  }
  return out;
}
const semMarkdown = (t: string) => t.replace(/\*\*([^*]+)\*\*/g, '$1').trim();

/** Área, núcleo e prioridade de cada disciplina, pela tabela da seção 2 do BCCT-09. */
function tabelaDaVisaoGeral(texto: string): Map<string, { area: string; nucleo: boolean; prioridade: boolean; grau: string }> {
  const out = new Map<string, { area: string; nucleo: boolean; prioridade: boolean; grau: string }>();
  let area = '';
  for (const l of texto.split('\n')) {
    const c = l.split('|').slice(1, -1).map((x) => x.trim());
    if (c.length !== 6 || !/^TX-\d{2,}$/.test(c[1])) continue;
    const m = /^([IVXLC]+) ·/.exec(c[0]);
    if (m) area = m[1];
    out.set(c[1], { area, nucleo: c[3] === '●', prioridade: c[4] === '●', grau: (/^D\d+/.exec(c[5]) ?? [''])[0] });
  }
  return out;
}

export interface ResultadoTaxonomia {
  disciplinas: DisciplinaTX[];
  /** Divergências entre o cabeçalho de cada disciplina e a tabela da seção 2 (deveria ser vazio). */
  divergencias: string[];
}

/** Lê o BCCT-09 e monta as disciplinas com os nós (subdisciplinas). */
export function lerTaxonomia(texto: string): ResultadoTaxonomia {
  const visao = tabelaDaVisaoGeral(texto);
  const divergencias: string[] = [];
  const disciplinas: DisciplinaTX[] = [];
  const linhas = texto.split('\n');
  let d: DisciplinaTX | null = null;
  let no: NoTX | null = null;
  let emSubcap = false;
  let grauSubcap = '';
  const notasDisciplina: string[] = [];
  const fecharDisciplina = () => {
    if (!d) return;
    if (notasDisciplina.length) d.notas = notasDisciplina.join('\n\n');
    notasDisciplina.length = 0;
    disciplinas.push(d);
    d = null;
    no = null;
  };
  const aplicarRotulo = (alvo: NoTX, rotulo: string, t: string) => {
    if (rotulo === 'Âncoras') alvo.ancoras = [...(alvo.ancoras ?? []), ...dividir(semMarkdown(t))];
    else if (rotulo === 'Liga com') {
      const ids = unicos([...t.matchAll(RE_TX)].map((m) => m[0]));
      if (ids.length) alvo.liga_com = unicos([...(alvo.liga_com ?? []), ...ids]);
      const resto = t.replace(RE_TX, '').replace(/[\s,.;e]+/g, '');
      if (resto) alvo.notas = [alvo.notas, `Liga com: ${semMarkdown(t)}`].filter(Boolean).join(' ');
    } else if (rotulo === 'No app') {
      const ids = unicos(expandirFaixas(t));
      if (ids.length) alvo.no_app = unicos([...(alvo.no_app ?? []), ...ids]);
      const resto = t.replace(RE_ID_APP, '').replace(/[\s,.;e]+/g, '');
      if (resto) alvo.notas = [alvo.notas, `No app: ${semMarkdown(t)}`].filter(Boolean).join(' ');
    } else if (rotulo === 'Escopo') alvo.escopo = [alvo.escopo, semMarkdown(t).replace(/\.$/, '')].filter(Boolean).join(' ');
  };
  for (const linha of linhas) {
    if (/^#{1,3} /.test(linha) && !RE_CAB.test(linha)) {
      fecharDisciplina();
      continue;
    }
    const cab = RE_CAB.exec(linha);
    if (cab) {
      fecharDisciplina();
      const v = visao.get(cab[1]);
      if (!v) divergencias.push(`${cab[1]}: não está na tabela da seção 2`);
      else {
        if (v.grau !== cab[3]) divergencias.push(`${cab[1]}: grau ${cab[3]} no cabeçalho, ${v.grau} na tabela`);
        if (v.nucleo !== (cab[4] === 'núcleo')) divergencias.push(`${cab[1]}: núcleo diverge entre cabeçalho e tabela`);
      }
      d = { id: cab[1], titulo: cab[2], versao: 1, situacao: 'aprovada', area: v?.area ?? '', nucleo: cab[4] === 'núcleo', prioridade: v?.prioridade ?? false, grau: cab[3], nos: [], historico: [] };
      emSubcap = false;
      continue;
    }
    if (!d) continue;
    const dd: DisciplinaTX = d;
    const sub = RE_SUB.exec(linha);
    if (sub) {
      if (!sub[1].startsWith(`${dd.id}.`)) divergencias.push(`${sub[1]} aparece na seção de ${dd.id}`);
      const n: NoTX = { id: sub[1], titulo: sub[2].replace(/\.$/, '').trim(), situacao: 'aprovada', grau: dd.grau };
      // Rótulo dentro de parênteses (“(*Liga com:* TX-39.4)”): liga o nó e fica no texto do capítulo, sem cortar a linha.
      let resto = sub[3];
      for (const m of resto.matchAll(/\(\*Liga com:\*\s*([^)]*)\)/g)) {
        const ids = [...m[1].matchAll(RE_TX)].map((x) => x[0]);
        if (ids.length) n.liga_com = unicos([...(n.liga_com ?? []), ...ids]);
      }
      resto = resto.replace(/\(\*Liga com:\*\s*([^)]*)\)/g, '(liga com $1)');
      const s = segmentos(resto);
      if (s.antes) n.capitulos = dividir(semMarkdown(s.antes));
      for (const r of s.rotulos) aplicarRotulo(n, r.rotulo, r.texto);
      dd.nos.push(n);
      no = n;
      emSubcap = false;
      continue;
    }
    const sc = RE_SUBCAP_CAB.exec(linha);
    if (sc && no) {
      emSubcap = true;
      grauSubcap = sc[1];
      (no as NoTX).grau = grauSubcap;
      continue;
    }
    const sci = emSubcap ? RE_SUBCAP.exec(linha) : null;
    if (sci && no) {
      const n = no as NoTX;
      const texto = sci[2].trim();
      n.subcapitulos = [...(n.subcapitulos ?? []), { titulo: sci[1].replace(/\.$/, '').trim(), ...(texto ? { texto: semMarkdown(texto) } : {}) }];
      for (const m of texto.matchAll(/\*Liga com:\*\s*([^*]+)/g)) {
        const ids = [...m[1].matchAll(RE_TX)].map((x) => x[0]);
        if (ids.length) n.liga_com = unicos([...(n.liga_com ?? []), ...ids]);
      }
      continue;
    }
    if (/^\s{2}- /.test(linha) && no) {
      emSubcap = false;
      const s = segmentos(linha.replace(/^\s{2}- /, ''));
      // Sublinha sem rótulo: capítulos em lista (formato de TX-30), um grupo por linha.
      if (s.antes) no.capitulos = [...(no.capitulos ?? []), ...dividir(semMarkdown(s.antes))];
      for (const r of s.rotulos) aplicarRotulo(no, r.rotulo, r.texto);
      continue;
    }
    if (linha.trim() && !linha.startsWith('-') && !/^\s/.test(linha) && linha.trim() !== '---') {
      const s = segmentos(linha);
      const ag = s.rotulos.find((r) => r.rotulo === 'Âncoras gerais');
      if (ag) dd.ancoras = [...(dd.ancoras ?? []), ...dividir(semMarkdown(ag.texto))];
      if (s.antes) notasDisciplina.push(semMarkdown(s.antes));
    }
  }
  fecharDisciplina();
  for (const x of disciplinas) {
    x.historico = [
      {
        versao: 1,
        data: DATA_GERACAO,
        por: 'Claude Code (gerado por tools/bcct/taxonomia.ts)',
        nota: `Gerado do ${ARQUIVO_BCCT09} (versão 2.1). Situação “aprovada”: decisão P-01 do Júlio, 2026-12-09 (BCCT-00 §7), que aprovou as 58 disciplinas e as 542 subdisciplinas. O documento é a fonte do mapa; este arquivo é gerado, não editado à mão.`,
      },
    ];
    const graus = x.nos.map((n) => Number(n.grau.slice(1)));
    if (graus.length && `D${Math.min(...graus)}` !== x.grau) divergencias.push(`${x.id}: grau ${x.grau}, mas o menor grau das subdisciplinas é D${Math.min(...graus)}`);
  }
  return { disciplinas, divergencias };
}

/** YAML de uma disciplina, com cabeçalho de arquivo gerado. Ordem dos campos fixa. */
export function yamlDaDisciplina(d: DisciplinaTX): string {
  const ordem = { id: d.id, titulo: d.titulo, versao: d.versao, situacao: d.situacao, area: d.area, nucleo: d.nucleo, prioridade: d.prioridade, grau: d.grau, ...(d.ancoras ? { ancoras: d.ancoras } : {}), ...(d.notas ? { notas: d.notas } : {}), nos: d.nos, historico: d.historico };
  return `# Gerado por tools/bcct/taxonomia.ts a partir do BCCT-09. Não editar à mão: mude o documento e regenere (npm run bcct:gerar).\n${stringify(ordem, { lineWidth: 0 })}`;
}
