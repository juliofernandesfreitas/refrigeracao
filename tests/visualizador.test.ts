import { describe, expect, it } from 'vitest';
import { AVISO_SITUACAO, situacaoVisualizador } from '../src/ui/visualizador';
import { FICHAS_CONSULTA } from '../src/ui/fichas';

describe('ficha Projetos (visualizador de projetos)', () => {
  it('aparece em Consulta, depois das fichas que já existiam', () => {
    expect(FICHAS_CONSULTA[0].id).toBe('pt');
    expect(FICHAS_CONSULTA.at(-1)?.id).toBe('projetos');
  });

  it('só libera o botão no app Android com a ponte e Android 11+', () => {
    expect(situacaoVisualizador(false, false, null)).toBe('web');
    expect(situacaoVisualizador(true, false, null)).toBe('apk-antigo');
    expect(situacaoVisualizador(true, true, { disponivel: false })).toBe('android-antigo');
    expect(situacaoVisualizador(true, true, { disponivel: true })).toBe('pronto');
    expect(situacaoVisualizador(true, true, null)).toBe('pronto');
  });

  it('tem aviso em português para cada caso sem visualizador', () => {
    for (const s of ['web', 'apk-antigo', 'android-antigo'] as const) expect(AVISO_SITUACAO[s].length).toBeGreaterThan(10);
  });
});
