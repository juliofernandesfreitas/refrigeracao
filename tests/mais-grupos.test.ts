import { describe, expect, it } from 'vitest';
import { GRUPO_INICIAL, alternarGrupo } from '../src/ui/mais/grupos';

describe('grupos compactos do menu Mais', () => {
  it('começa com todos os grupos fechados', () => {
    expect(GRUPO_INICIAL).toBe(null);
  });
  it('abre somente o grupo selecionado e fecha o anterior', () => {
    const primeiro = alternarGrupo(GRUPO_INICIAL, 'manifold');
    expect(primeiro).toBe('manifold');
    const segundo = alternarGrupo(primeiro, 'consulta');
    expect(segundo).toBe('consulta');
    expect(alternarGrupo(segundo, 'app')).toBe('app');
  });
  it('fecha o grupo quando ele é tocado novamente', () => {
    expect(alternarGrupo('consulta', 'consulta')).toBe(null);
  });
  it('inclui Configurações na seleção exclusiva e recolhe ao retocar', () => {
    expect(alternarGrupo('app', 'configuracoes')).toBe('configuracoes');
    expect(alternarGrupo('configuracoes', 'configuracoes')).toBe(null);
    expect(alternarGrupo('configuracoes', 'manifold')).toBe('manifold');
  });
});
