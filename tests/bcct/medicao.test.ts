/** BCCT · RSV-0087 · falha esperada (it.fails) não conta como teste que passou. */
import { describe, expect, it } from 'vitest';
import { contarTestes } from '../../tools/bcct/medicao.mjs';
import { observar, resumoMarkdown, type Historico } from '../../tools/bcct/observatorio';
import { RAIZ } from './amostras';

const saida = (linha: string) => ` Test Files  108 passed (108)\n      Tests  ${linha}\n   Duration  33.21s\n`;

describe('RSV-0087 · contagem dos testes', () => {
  it('separa a falha esperada, que o relatório JSON do vitest dá como aprovada', () => {
    expect(contarTestes(saida('1617 passed | 7 expected fail (1624)'), 1624)).toEqual({ passaram: 1617, falhas_esperadas: 7, falharam: 0, ignorados: 0 });
    expect(contarTestes(saida('2 failed | 1615 passed | 1 skipped | 7 expected fail | 3 todo (1628)'), 1628)).toEqual({ passaram: 1615, falhas_esperadas: 7, falharam: 2, ignorados: 4 });
    expect(contarTestes(saida('\u001b[32m10 passed\u001b[39m (10)'), 10)).toEqual({ passaram: 10, falhas_esperadas: 0, falharam: 0, ignorados: 0 });
  });
  it('recusa saída que não sabe ler, em vez de supor zero', () => {
    expect(() => contarTestes('sem resumo', 10)).toThrow();
    expect(() => contarTestes(saida('10 passed (10)'), 11)).toThrow();
    expect(() => contarTestes(saida('9 passed | 1 novidade (10)'), 10)).toThrow();
  });
  it('o resumo do Observatório mostra as falhas esperadas da medição', () => {
    const historico: Historico = { nota: 'teste', instantaneos: [] };
    const medicao = { data: '2099-01-01', total: 20, passaram: 13, falhas_esperadas: 7, falharam: 0, bcct: 20, adversariais: 0, arquivos: 1, duracao_s: 1, procedencia: 'teste' };
    const texto = (m: typeof medicao) => resumoMarkdown(observar({ raizRepositorio: RAIZ, historico, medicao: m }));
    expect(texto(medicao)).toContain('Na última medição, 7 dos 20 testes são falhas esperadas');
    expect(texto({ ...medicao, falhas_esperadas: 0 })).not.toContain('falhas esperadas');
  });
});
