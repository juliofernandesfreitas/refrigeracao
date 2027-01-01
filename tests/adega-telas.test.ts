import { describe, expect, it } from 'vitest';
import { calcularAdega } from '../src/core/adega/cargaAdega';
import { CIDADES } from '../src/core/adega/clima';
import { calcularFaixa } from '../src/core/adega/faixa';
import { lerFotoAdega } from '../src/foto/ia';
import { lerColeta } from '../src/ui/adega/coleta';
import { premissas, variacoes } from '../src/ui/adega/premissas';
import { ALTURA, LARGURA, relatorioSvg } from '../src/ui/adega/relatorio';
import { FORM_PADRAO, aplicarCidade, informar, paraProjeto, type FormAdega } from '../src/ui/cargaAdega';

const cheia: FormAdega = informar(FORM_PADRAO, {
  nome: 'Bar <do> Zé & "Cia"', c: '4', l: '3', a: '2,6', repDia: '24', equipW: '100',
  superficies: FORM_PADRAO.superficies.map((s) => (s.id === 'frente' ? { ...s, vidroTodo: true, lado: 'rua-sol' as const, orientacao: 'O' as const } : s)),
});

describe('relatório da adega', () => {
  const r = calcularAdega(paraProjeto(cheia, 20));
  const conferencia = { id: '1', data: '2027-01-01T12:00:00Z', nome: 'x', medida_W: 300, calculada_W: 320, fracao: 0.4, capacidade_W: 750, origemCapacidade: 'estimada' as const, ciclos: 4, horas: 3, ti_C: 13, sala_C: 26 };
  const svg = relatorioSvg({ f: cheia, r, faixa: calcularFaixa(r.qReq_W, variacoes(cheia, 20)), premissas: premissas(cheia, 20), conferencia, data: new Date(2027, 0, 1), logos: { completo: 'data:image/png;base64,AAAA', simbolo: 'data:image/png;base64,BBBB' } });
  it('escapa o nome digitado', () => {
    expect(r.ok).toBe(true);
    expect(svg).toContain('Bar &lt;do&gt; Zé &amp; &quot;Cia&quot;');
    expect(svg).not.toMatch(/NaN|undefined|Infinity/);
  });
  it('com tudo preenchido, nada passa do rodapé nem da largura', () => {
    const textos = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const corpo = textos.slice(0, -2);
    expect(Math.max(...corpo.map((t) => t[1]))).toBeLessThan(ALTURA - 50);
    expect(Math.max(...textos.map((t) => t[0]))).toBeLessThan(LARGURA);
  });
  it('leva o logo no topo e como marca d\'água', () => { expect(svg.match(/<image /g)).toHaveLength(2); expect(svg).toMatch(/<image [^>]*opacity=/); });
  it('diz se o sol pelo vidro entrou ou se falta o local', () => {
    expect(svg).toContain('falta o local da adega');
    const f = aplicarCidade(cheia, CIDADES[0]), c = calcularAdega(paraProjeto(f, 20));
    expect(relatorioSvg({ f, r: c, faixa: calcularFaixa(c.qReq_W, variacoes(f, 20)), premissas: premissas(f, 20), conferencia, data: new Date(2027, 0, 1), logos: { completo: '', simbolo: '' } })).toContain('somado pela média do dia');
  });
});

describe('entradas de fora', () => {
  it('foto: só aceita o que está no formato', () => {
    expect(lerFotoAdega({ tipo: 'outro' })).toBeNull();
    expect(lerFotoAdega({ tipo: 'placa', modelo: ' NE6210Z ', corrente_A: -1, parede: 'papel' })).toMatchObject({ modelo: 'NE6210Z', corrente_A: null, parede: null });
  });
  it('coleta: recupera a guardada e ignora a quebrada', () => {
    expect(lerColeta('{')).toBeNull();
    expect(lerColeta('{"inicio":1,"ativa":true,"amostras":[[0,1,null,null,null],[5]]}')).toEqual({ inicio: 1, ativa: true, amostras: [[0, 1, null, null, null]] });
  });
});
