/**
 * RSV-0045 · o cartão do resultado do diagnóstico lista hipóteses, não um diagnóstico.
 *
 * O projeto não tem renderizador de tela nos testes (RSV-0044): como nos testes do ACH-27, confere-se o texto da tela.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..', 'src');
const telas = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f));

describe('título do resultado do diagnóstico', () => {
  it('é “Hipóteses de diagnóstico” quando há falha a apontar, e “Confirmado em campo” quando está normal', () => {
    const tela = readFileSync(join(SRC, 'ui/ResultadoDiagnostico.tsx'), 'utf8');
    expect(tela).toContain("<Cartao titulo={d.normal ? 'Confirmado em campo' : 'Hipóteses de diagnóstico'}>");
  });

  it('nenhuma tela apresenta o resultado como “Diagnóstico provável”', () => {
    for (const f of telas) expect(readFileSync(join(SRC, f), 'utf8'), f).not.toMatch(/diagn[óo]stico prov[áa]vel/i);
  });
});
