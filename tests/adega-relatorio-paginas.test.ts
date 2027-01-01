import { describe, expect, it } from 'vitest';
import { montarPdfComJpeg, montarPdfDePaginas } from '../src/core/diagramas/exportar';
import { calcularFaixa } from '../src/core/adega/faixa';
import { CIDADES } from '../src/core/adega/clima';
import { premissas, variacoes } from '../src/ui/adega/premissas';
import { ALTURA, LARGURA, relatorioPaginas, relatorioSvg } from '../src/ui/adega/relatorio';
import { FORM_PADRAO, aplicarCidade, calcularFormulario, informar, type FormAdega } from '../src/ui/cargaAdega';

const base = informar(FORM_PADRAO, { c: '3', l: '2', a: '2,4' });
const conferencia = { id: '1', data: '2027-01-01T12:00:00Z', nome: 'x', medida_W: 300, calculada_W: 320, fracao: 0.4, capacidade_W: 750, origemCapacidade: 'estimada' as const, ciclos: 4, horas: 3, ti_C: 13, sala_C: 26 };
const montar = (f: FormAdega, extra: string[] = []) => {
  const r = calcularFormulario(f, 0);
  r.avisos.push(...extra.map((texto, i) => ({ nivel: 'aviso' as const, codigo: `x${i}`, texto })));
  const e = { f, r, faixa: calcularFaixa(r.qReq_W, variacoes(f, 0)), premissas: premissas(f, 0), conferencia, data: new Date(2027, 0, 1), logos: { completo: '', simbolo: '' } };
  return { r, e, paginas: relatorioPaginas(e) };
};
/** Texto corrido da página: as linhas quebradas voltam a formar a frase. */
const corrido = (svg: string) => [...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(' ')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const anexo = (paginas: string[]) => corrido(paginas.slice(1).join(''));
const dentroDaFolha = (paginas: string[]) => {
  for (const svg of paginas) {
    const t = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
    expect(Math.max(...t.slice(0, -2).map((p) => p[1]))).toBeLessThan(ALTURA - 50);
    expect(Math.max(...t.map((p) => p[0]))).toBeLessThan(LARGURA);
  }
};

describe('relatório: avisos e premissas dos equipamentos (M9)', () => {
  it('a primeira página é a de sempre e aponta para a segunda', () => {
    const { e, paginas } = montar(base);
    expect(paginas).toHaveLength(2);
    expect(paginas[0]).toBe(relatorioSvg(e));
    expect(corrido(paginas[0])).toContain('na página seguinte');
  });

  it('leva todos os avisos da carga e da seleção, não só três', () => {
    const { r, paginas } = montar({ ...base, salaUr: '85', tAmbCond: '38', dtProj: '4' });
    const textos = [...new Set([...r.avisos, ...r.selecao!.avisos].map((a) => a.texto))];
    expect(textos.length).toBeGreaterThan(3);
    for (const t of textos) expect(anexo(paginas)).toContain(t.replace(/\s+/g, ' '));
    expect(anexo(paginas)).toContain(`Avisos deste dimensionamento (${textos.length})`);
  });

  it('fora do domínio, o motivo vai escrito e nada sai como NaN', () => {
    const { paginas } = montar({ ...base, altitude: '2500' });
    expect(anexo(paginas)).toContain('Acima de 2.134 m de altitude: consulte o fabricante.');
    expect(anexo(paginas)).toContain('altitude fora da tabela');
    expect(paginas.join('')).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('diz de onde vêm os ventiladores', () => {
    expect(anexo(montar(base).paginas)).toMatch(/Ventiladores do evaporador assumido estimados pelo app em 73,1 W por kW de capacidade, ligados 24 h: \d+ W na média do dia/);
    const cat = informar(base, { ventModo: 'catalogo', ventW: '60', ventH: '18' });
    expect(anexo(montar(cat).paginas)).toContain('Ventiladores do evaporador informado 60 W ligados 18 h/dia (catálogo, digitado)');
  });

  it('rastreia as premissas da seleção e quem as informou', () => {
    const t = anexo(montar(base).paginas);
    expect(t).toContain('DT do evaporador assumido projeto 8 K; catálogo 8 K');
    expect(t).toContain('Condensação assumido ar na condensadora a 32 °C + 11 K = 43 °C');
    expect(t).toContain('Fluido e compressor assumido R-134a; potência elétrica do compressor não informada');
    expect(t).toMatch(/Fatores da seleção assumido altitude × 1 \(Heatcraft\); ar na condensadora ÷ 0,932 \(referência R-404A\); rejeição de calor × 1,17 \(tabela a 43 °C\); compressor de 1,05 a 1,15 × a carga \(adega, a confirmar\)/);
    const meu = informar(base, { dtProj: '7', dtCat: '7', tAmbCond: '30', ctoa: '10', wElet: '280', fluido: 'R-600a' });
    const u = anexo(montar(meu).paginas);
    expect(u).toContain('DT do evaporador informado projeto 7 K; catálogo 7 K');
    expect(u).toContain('Condensação informado ar na condensadora a 30 °C + 10 K = 40 °C');
    expect(u).toContain('Fluido e compressor informado R-600a; potência elétrica do compressor 280 W');
    expect(anexo(montar(aplicarCidade(base, CIDADES[0])).paginas)).toContain('Condensação do local');
  });

  it('leva o balanço de umidade, com a origem do SHR (PET-AD-004)', () => {
    const t = anexo(montar(base).paginas);
    expect(t).toMatch(/Balanço de umidade \(por dia\) assumido Entram \d+,\d\d kg de água por dia/);
    expect(t).toContain('Climatizador de adega (SHR 0,92, estimativa típica)');
    const meu = anexo(montar(informar(base, { climQs: '900', climQl: '300' })).paginas);
    expect(meu).toContain('Balanço de umidade (por dia) informado');
    expect(meu).toContain('Seu equipamento (SHR 0,75, pelas capacidades informadas)');
    expect(anexo(montar(informar(base, { climShr: '85' })).paginas)).toContain('O SHR vai de 0 a 1');
    dentroDaFolha(montar(informar(base, { climShr: '0,9', climQs: '900', climQl: '300' })).paginas);
  });

  it('muitos avisos continuam em outra página, sem perder nenhum nem passar do rodapé', () => {
    const extra = Array.from({ length: 45 }, (_, i) => `Aviso de teste número ${i + 1}: ${'confira a entrada do equipamento antes de comprar '.repeat(3).trim()}.`);
    const { paginas } = montar(base, extra);
    expect(paginas.length).toBeGreaterThan(2);
    for (const t of extra) expect(anexo(paginas)).toContain(t);
    dentroDaFolha(paginas);
    expect(corrido(paginas[paginas.length - 1])).toContain(`Página ${paginas.length} de ${paginas.length}`);
  });

  it('a primeira página cheia (sol, vidro suando e conferência) não passa do rodapé', () => {
    const f = aplicarCidade(informar(base, { salaUr: '95', repDia: '24', equipW: '100', superficies: base.superficies.map((s) => (s.id === 'frente' ? { ...s, vidroTodo: true, vidro: 'monolitico' as const, lado: 'rua-sol' as const, orientacao: 'O' as const } : s)) }), CIDADES[0]);
    dentroDaFolha(montar(f).paginas);
  });
});

describe('PDF de várias páginas', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const pagina = { jpeg, largura: 1588, altura: 2246 };
  const texto = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join('');
  it('tem uma folha por imagem e a tabela de posições aponta para cada objeto', () => {
    const pdf = texto(montarPdfDePaginas([pagina, pagina, pagina], 'Carga termica'));
    expect(pdf).toContain('/Count 3');
    expect(pdf.match(/\/Type \/Page /g)).toHaveLength(3);
    const linhas = [...pdf.matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    linhas.forEach((pos, i) => expect(pdf.slice(pos, pos + 12)).toMatch(new RegExp(`^${i + 1} 0 obj`)));
    expect(pdf).toContain(`/Size ${linhas.length + 1} `);
  });
  it('com uma página só, o arquivo do diagrama continua igual', () => {
    expect(montarPdfComJpeg(jpeg, 1588, 2246, 'x')).toEqual(montarPdfDePaginas([pagina], 'x'));
  });
});
