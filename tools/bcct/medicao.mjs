/**
 * BCCT · contagem dos testes na saída do vitest (RSV-0087).
 *
 * O relatório JSON do vitest dá o it.fails, que é falha conhecida, como teste aprovado; a linha “Tests” da saída separa os
 * dois. Rótulo desconhecido ou soma que não fecha é erro: medição errada é pior que medição ausente.
 */
const CAMPOS = { passed: 'passaram', 'expected fail': 'falhas_esperadas', failed: 'falharam', skipped: 'ignorados', todo: 'ignorados' };

export function contarTestes(saida, total) {
  const linha = /^\s*Tests\s+(.+?)\s*\((\d+)\)\s*$/m.exec(saida.replace(/\u001b\[[0-9;]*m/g, ''));
  if (!linha) throw new Error('a saída do vitest não traz a linha “Tests”');
  const c = { passaram: 0, falhas_esperadas: 0, falharam: 0, ignorados: 0 };
  for (const parte of linha[1].split('|')) {
    const [, n, rotulo] = /^\s*(\d+)\s+(.+?)\s*$/.exec(parte) ?? [];
    if (!Object.hasOwn(CAMPOS, rotulo ?? '')) throw new Error(`contagem desconhecida na saída do vitest: “${parte.trim()}”`);
    c[CAMPOS[rotulo]] += Number(n);
  }
  const soma = Object.values(c).reduce((s, n) => s + n, 0);
  if (soma !== total || Number(linha[2]) !== total) throw new Error(`a linha “Tests” soma ${soma}, e o relatório JSON tem ${total} testes`);
  return c;
}
