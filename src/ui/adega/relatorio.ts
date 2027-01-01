/** Relatório da carga térmica para o cliente: uma folha A4 em SVG, que o app converte em PDF. */
import type { ResultadoAdega } from '../../core/adega/cargaAdega';
import type { Conferencia } from '../../core/adega/conferencia';
import type { FaixaAdega } from '../../core/adega/faixa';
import { fmt } from '../campos';
import { capacidadeOuConsultar } from './capacidade';
import type { FormAdega } from '../cargaAdega';
import { premissasDosEquipamentos, type Premissa } from './premissas';

export const LARGURA = 794, ALTURA = 1123;

/** Cores do logo da JF Refrigera: azul-marinho e laranja. */
const COR = { forte: '#2E3192', destaque: '#F58220', claro: '#EEF0FC', barra: '#F58220' };

/** Logo completo e só o símbolo, em data URI: dentro do SVG, arquivo externo não carrega. */
export interface Logos { completo: string; simbolo: string }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const cortar = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const mil = (n: number) => Math.round(n).toLocaleString('pt-BR');
const TINTA = '#1E2430', SUAVE = '#596273';
/** Quebra o texto em linhas de até `max` letras, sem partir palavra (o SVG não quebra sozinho). */
function linhas(s: string, max: number): string[] {
  const r: string[] = [''];
  for (const p of s.split(/\s+/)) {
    const i = r.length - 1;
    if (!r[i]) r[i] = p;
    else if (r[i].length + 1 + p.length <= max) r[i] += ` ${p}`;
    else r.push(p);
  }
  return r;
}
const COR_ORIGEM: Record<Premissa['origem'], [string, string]> = { informado: ['#0F7B4B', 'informado'], parte: ['#8A5A00', 'em parte'], local: ['#1565C0', 'do local'], assumido: ['#B45309', 'assumido'] };

export interface DadosRelatorio { f: FormAdega; r: ResultadoAdega; faixa: FaixaAdega; premissas: Premissa[]; conferencia: Conferencia | null; data: Date; logos: Logos; altitudeM?: number }

/** A primeira folha: resultado, equipamento e dados usados. */
export function relatorioSvg(e: DadosRelatorio): string {
  const { f, r, faixa } = e, p = COR;
  const fe = r.fechamento!, s = r.selecao;
  // fundo (caixas), depois a marca d'água, depois textos e barras: a marca aparece na folha toda sem cobrir nada.
  const fundo: string[] = [], o: string[] = [];
  const t = (x: number, y: number, texto: string, tam: number, cor = TINTA, extra = '') => o.push(`<text x="${x}" y="${y}" font-size="${tam}" fill="${cor}" ${extra}>${esc(texto)}</text>`);
  const caixa = (x: number, y: number, w: number, h: number, cor: string, raio = 10, camada = fundo) => camada.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${raio}" fill="${cor}"/>`);
  const N = 'font-weight="700"', D = 'text-anchor="end"';
  const titulo = (y: number, texto: string) => { caixa(40, y - 14, 5, 18, p.destaque, 2); t(54, y, texto, 16, p.forte, N); };

  caixa(0, 0, LARGURA, ALTURA, '#FFFFFF', 0);
  const imagem = (href: string, x: number, y: number, w: number, h: number, extra = '') => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`;
  o.push(imagem(e.logos.completo, 40, 10, 182, 92));
  caixa(0, 112, LARGURA, 6, p.destaque, 0);
  caixa(0, 112, LARGURA / 2, 6, p.forte, 0);
  t(246, 48, 'Carga térmica da adega', 28, p.forte, N);
  t(246, 74, cortar(f.nome.trim() || 'Estudo de dimensionamento', 48), 16);
  t(246, 97, e.data.toLocaleDateString('pt-BR'), 14);

  caixa(40, 142, 714, 118, p.claro, 14);
  t(62, 172, 'Capacidade necessária', 14, SUAVE);
  t(62, 216, `${mil(r.qReq_W)} W`, 42, p.forte, N);
  t(62, 244, `${mil(r.qReq_W * 3.412)} BTU/h`, 16, TINTA);
  t(420, 172, 'Faixa, pelos dados ainda assumidos', 14, SUAVE);
  t(420, 208, faixa.pesos.length ? `${mil(faixa.min_W)} a ${mil(faixa.max_W)} W` : 'Todos os dados que pesam foram informados', faixa.pesos.length ? 26 : 15, TINTA, N);
  t(420, 244, faixa.pesos.length ? cortar(`Pesa mais: ${faixa.pesos.slice(0, 2).map((x) => x.nome.toLowerCase()).join(' e ')}`, 48) : `${fmt(r.volumeM3, 1)} m³`, 14, SUAVE);

  titulo(296, 'De onde vem o calor');
  const parcelas = fe.parcelas.filter((x) => x.kJ_dia > 0).sort((a, b) => b.kJ_dia - a.kJ_dia).slice(0, 6);
  const maior = Math.max(1, ...parcelas.map((x) => x.kJ_dia));
  parcelas.forEach((x, i) => {
    const y = 322 + i * 25;
    t(40, y, cortar(x.nome.replace(/ \(.*/, ''), 34), 13.5);
    caixa(280, y - 12, Math.max(3, (370 * x.kJ_dia) / maior), 15, p.barra, 4, o);
    t(754, y, `${mil(x.kJ_dia / 86.4)} W · ${fmt((100 * x.kJ_dia) / fe.Q24h_kJ_dia, 0)}%`, 13, TINTA, `${D} ${N}`);
  });
  let y = 322 + parcelas.length * 25 + 2;
  t(40, y, 'Médias de 24 h. A capacidade acima já conta as horas de funcionamento e a segurança.', 12, SUAVE);

  y += 36;
  if (s) {
    titulo(y, 'Equipamento indicado');
    const minimo = (kW: number) => capacidadeOuConsultar(kW, (x) => `≥ ${mil(x * 1000)} W`, 'consultar fabricante');
    const cards: [string, string, string][] = [
      ['Evaporador', minimo(s.evaporador.capCatalogo_kW), `evaporação a ${fmt(s.tEvap_C, 1)} °C`],
      ['Compressor', `${mil(s.compressor.min_kW * 1000)} a ${mil(s.compressor.max_kW * 1000)} W`, `${f.fluido}, condensação a ${fmt(s.tCond_C, 0)} °C`],
      ['Condensador', s.ok ? minimo(s.condensador.capCatalogo_kW) : 'consultar fabricante', 'catálogo com ar a 27 °C'],
    ];
    cards.forEach(([a, b, c], i) => { const x = 40 + i * 242; caixa(x, y + 14, 230, 78, p.claro); caixa(x, y + 14, 5, 78, p.barra, 2); t(x + 18, y + 36, a, 13, SUAVE); t(x + 18, y + 60, b, 19, p.forte, N); t(x + 18, y + 80, c, 12.5, SUAVE); });
    y += 128;
  }

  titulo(y, 'Dados usados');
  const col = Math.ceil(e.premissas.length / 2);
  e.premissas.forEach((x, i) => {
    const cx = i < col ? 40 : 404, cy = y + 24 + (i % col) * 32;
    const [cor, nome] = COR_ORIGEM[x.origem];
    t(cx, cy, x.nome, 12.5, TINTA, N);
    t(cx + 350, cy, nome, 11.5, cor, `${D} ${N}`);
    t(cx, cy + 15, cortar(x.valor, 58), 12, SUAVE);
  });
  y += 24 + col * 32 + 22;

  if (e.conferencia) {
    const c = e.conferencia;
    titulo(y, 'Conferência com a adega funcionando');
    t(40, y + 24, `Medido ${mil(c.medida_W)} W · calculado nas mesmas condições ${mil(c.calculada_W)} W · em ${new Date(c.data).toLocaleDateString('pt-BR')}`, 13.5, TINTA, N);
    t(40, y + 42, `Compressor ligado ${fmt(c.fracao * 100, 0)}% do tempo em ${fmt(c.horas, 1)} h; capacidade ${c.origemCapacidade === 'fabricante' ? 'do fabricante' : 'estimada'}. Amostra, não o dia todo.`, 12, SUAVE);
    y += 74;
  }
  const notas = [
    ...(r.sol ? ['o sol pelo vidro está somado pela média do dia; no pico ele é maior. Proteja o vidro.'] : []),
    ...(r.avisos.some((a) => a.codigo === 'vidro_sol') ? ['há vidro com sol direto que não está somado: falta o local da adega.'] : []),
    ...(r.vidros.some((v) => v.r.resultado === 'condensa') ? ['o vidro escolhido pode suar por fora nas condições de projeto.'] : []),
  ];
  notas.forEach((n, i) => t(40, y + i * 18, `Atenção: ${n}`, 13, '#B42318', N));

  caixa(0, ALTURA - 46, LARGURA, 46, p.claro, 0);
  t(40, ALTURA - 26, 'Estimativa de projeto pelo método ASHRAE (Refrigeration, cap. 24). "Assumido" é valor do app: confirme antes de comprar o equipamento.', 11, SUAVE);
  t(40, ALTURA - 11, 'Capacidades no ponto de trabalho: confirme no catálogo do fabricante. Avisos e premissas dos equipamentos na página seguinte.', 11, SUAVE);
  const marca = imagem(e.logos.simbolo, 117, 330, 560, 555, 'opacity="0.10"');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="0 0 ${LARGURA} ${ALTURA}" font-family="Roboto, Arial, sans-serif">${fundo.join('')}${marca}${o.join('')}</svg>`;
}

/** Folhas seguintes: todos os avisos da carga e da seleção e as premissas dos equipamentos. */
function folhasDeAvisos(e: DadosRelatorio, altitudeM: number): string[] {
  const p = COR, N = 'font-weight="700"', D = 'text-anchor="end"';
  const folhas: string[][] = [];
  let o: string[] = [], y = 0;
  const t = (x: number, cy: number, texto: string, tam: number, cor = TINTA, extra = '') => o.push(`<text x="${x}" y="${cy}" font-size="${tam}" fill="${cor}" ${extra}>${esc(texto)}</text>`);
  const caixa = (x: number, cy: number, w: number, h: number, cor: string, raio = 10) => o.push(`<rect x="${x}" y="${cy}" width="${w}" height="${h}" rx="${raio}" fill="${cor}"/>`);
  const novaFolha = () => {
    o = []; folhas.push(o);
    t(40, 48, 'Avisos e premissas dos equipamentos', 22, p.forte, N);
    t(40, 72, `${cortar(e.f.nome.trim() || 'Estudo de dimensionamento', 48)} · ${e.data.toLocaleDateString('pt-BR')}`, 13, SUAVE);
    caixa(0, 88, LARGURA / 2, 5, p.forte, 0); caixa(LARGURA / 2, 88, LARGURA / 2, 5, p.destaque, 0);
    y = 128;
  };
  /** Abre outra folha quando o bloco não cabe acima do rodapé. */
  const caber = (altura: number) => { if (y + altura > ALTURA - 64) novaFolha(); };
  const titulo = (texto: string) => { caber(60); caixa(40, y - 14, 5, 18, p.destaque, 2); t(54, y, texto, 16, p.forte, N); y += 28; };

  novaFolha();
  const todos = [...e.r.avisos, ...(e.r.selecao?.avisos ?? [])];
  const avisos = todos.filter((a, i) => todos.findIndex((b) => b.texto === a.texto) === i).sort((a, b) => Number(b.nivel === 'erro') - Number(a.nivel === 'erro'));
  titulo(`Avisos deste dimensionamento (${avisos.length})`);
  if (!avisos.length) { t(54, y, 'Nenhum aviso.', 12.5, SUAVE); y += 22; }
  for (const a of avisos) {
    const partes = linhas(a.texto, 100);
    caber(partes.length * 17 + 8);
    caixa(42, y - 9, 8, 8, a.nivel === 'erro' ? '#B42318' : p.destaque, 4);
    for (const parte of partes) { t(60, y, parte, 12.5, a.nivel === 'erro' ? '#B42318' : TINTA, a.nivel === 'erro' ? N : ''); y += 17; }
    y += 8;
  }

  y += 18;
  titulo('Premissas dos equipamentos');
  for (const x of premissasDosEquipamentos(e.f, altitudeM, e.r)) {
    const partes = x.valor.split('\n').flatMap((v) => linhas(v, 108)), [cor, nome] = COR_ORIGEM[x.origem];
    caber(partes.length * 16 + 30);
    t(40, y, x.nome, 12.5, TINTA, N);
    t(754, y, nome, 11.5, cor, `${D} ${N}`);
    for (const parte of partes) { y += 16; t(40, y, parte, 12, SUAVE); }
    y += 24;
  }

  const total = folhas.length + 1;
  return folhas.map((conteudo, i) => {
    o = conteudo;
    const marca = `<image href="${e.logos.simbolo}" x="117" y="330" width="560" height="555" opacity="0.10"/>`;
    const inicio = o.length;
    t(754, ALTURA - 11, `Página ${i + 2} de ${total}`, 11, SUAVE, D);
    t(40, ALTURA - 26, 'Estimativa de projeto. "Assumido" é valor do app: confirme antes de comprar o equipamento.', 11, SUAVE);
    const rodape = `<rect x="0" y="${ALTURA - 46}" width="${LARGURA}" height="46" rx="0" fill="${p.claro}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="0 0 ${LARGURA} ${ALTURA}" font-family="Roboto, Arial, sans-serif"><rect width="${LARGURA}" height="${ALTURA}" fill="#FFFFFF"/>${marca}${o.slice(0, inicio).join('')}${rodape}${o.slice(inicio).join('')}</svg>`;
  });
}

/** O relatório inteiro, uma folha por SVG. */
export function relatorioPaginas(e: DadosRelatorio): string[] {
  // A altitude que vale é a da conta: a digitada no formulário ou a geral do aparelho.
  return [relatorioSvg(e), ...folhasDeAvisos(e, e.altitudeM ?? 0)];
}
