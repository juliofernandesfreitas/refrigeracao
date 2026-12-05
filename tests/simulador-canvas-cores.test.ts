import { describe, expect, it } from 'vitest';
import { CENARIOS, DIAGNOSTIC_SCENARIOS, type ComponenteCircuito } from '../src/core/simulador';
import {
  COR, FASE, FASES_FLUIDO, PASSOS_DEGRADE, TOKENS_CLEAN, TOKENS_ESCURO, TOTAL_CORES, codigoFase, contraste,
  corDoAlerta, indiceCorFluido, misturar, paletaFluido, temaCanvasDoDocumento, tokensDoTema, zonaTermica,
} from '../src/ui/simulador/canvas/SimulatorColorTokens';

const QUENTES: ComponenteCircuito[] = ['compressor', 'linha_descarga', 'condensador', 'tanque_liquido', 'filtro_secador', 'visor_liquido', 'solenoide'];
const FRIAS: ComponenteCircuito[] = ['expansao', 'evaporador', 'linha_succao'];

describe('tokens de cor do simulador', () => {
  it('tema escuro: zona quente em verde-limão neon e zona fria em vermelho', () => {
    expect(TOKENS_ESCURO.alerta.quente).toBe('#D9FF00');
    expect(TOKENS_ESCURO.alerta.fria).toBe('#EF4444');
    expect(TOKENS_ESCURO.fundo).toBe('#000000');
  });

  it('tema Clean: zona quente em magenta, zona fria em âmbar, sempre com borda escura', () => {
    expect(TOKENS_CLEAN.alerta.quente).toBe('#A21CAF');
    expect(TOKENS_CLEAN.alerta.fria).toBe('#F59E0B');
    expect(TOKENS_CLEAN.alerta.borda).toBe('#1E293B');
    expect(TOKENS_CLEAN.fundo).toBe('#FFFFFF');
  });

  it('tokensDoTema devolve o conjunto certo', () => {
    expect(tokensDoTema('escuro')).toBe(TOKENS_ESCURO);
    expect(tokensDoTema('clean')).toBe(TOKENS_CLEAN);
  });

  it('lado de alta é zona quente e lado de baixa é zona fria', () => {
    for (const c of QUENTES) expect(zonaTermica(c)).toBe('quente');
    for (const c of FRIAS) expect(zonaTermica(c)).toBe('fria');
  });

  it('compressor conta como frio no retorno de líquido (carcaça gelada)', () => {
    expect(zonaTermica('compressor', DIAGNOSTIC_SCENARIOS.RETORNO_DE_LIQUIDO.efeitos)).toBe('fria');
    expect(zonaTermica('compressor', DIAGNOSTIC_SCENARIOS.CONDENSADOR_SUJO.efeitos)).toBe('quente');
  });

  it('cor do alerta pela zona', () => {
    expect(corDoAlerta(TOKENS_ESCURO, 'quente')).toBe('#D9FF00');
    expect(corDoAlerta(TOKENS_ESCURO, 'fria')).toBe('#EF4444');
    expect(corDoAlerta(TOKENS_CLEAN, 'quente')).toBe('#A21CAF');
    expect(corDoAlerta(TOKENS_CLEAN, 'fria')).toBe('#F59E0B');
  });

  it('o alerta não se confunde com o fluido da zona', () => {
    for (const t of [TOKENS_ESCURO, TOKENS_CLEAN]) {
      const quentes = [t.fluido.vaporAlta, t.fluido.liquidoAlta, t.fluido.flash];
      const frias = [t.fluido.misturaBaixa, t.fluido.vaporBaixa, t.fluido.liquidoSuccao];
      expect(quentes).not.toContain(t.alerta.quente);
      expect(frias).not.toContain(t.alerta.fria);
    }
  });

  it('contraste: alertas do escuro legíveis no preto; no Clean a borda escura garante leitura no sol', () => {
    expect(contraste(TOKENS_ESCURO.alerta.quente, TOKENS_ESCURO.fundo)).toBeGreaterThan(7);
    expect(contraste(TOKENS_ESCURO.alerta.fria, TOKENS_ESCURO.fundo)).toBeGreaterThan(4.5);
    const borda = TOKENS_CLEAN.alerta.borda!;
    expect(contraste(borda, TOKENS_CLEAN.fundo)).toBeGreaterThan(7);
    expect(contraste(TOKENS_CLEAN.alerta.quente, TOKENS_CLEAN.fundo)).toBeGreaterThan(4.5);
    expect(contraste(TOKENS_CLEAN.alerta.fria, borda)).toBeGreaterThan(4.5);
  });

  it('contraste WCAG conhecido: preto e branco = 21', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contraste('#777777', '#777777')).toBeCloseTo(1, 5);
  });

  it('sem documento (Node), o tema do desenho é o Clean', () => {
    expect(temaCanvasDoDocumento()).toBe('clean');
  });
});

describe('paleta do fluido', () => {
  it('códigos de fase na ordem da lista', () => {
    FASES_FLUIDO.forEach((f, i) => expect(codigoFase(f)).toBe(i));
    expect(() => codigoFase('plasma' as never)).toThrow();
    expect(FASES_FLUIDO[FASE.CONDENSANDO]).toBe('condensando');
    expect(FASES_FLUIDO[FASE.EVAPORANDO]).toBe('bifasico_evaporando');
  });

  it('degradê da condensação vai do vapor ao líquido; o da evaporação, da mistura ao vapor', () => {
    for (const t of [TOKENS_ESCURO, TOKENS_CLEAN]) {
      const p = paletaFluido(t);
      expect(p.nucleo).toHaveLength(TOTAL_CORES);
      expect(p.particula).toHaveLength(TOTAL_CORES);
      expect(p.nucleo[COR.CONDENSANDO_0]).toBe(t.fluido.vaporAlta.toUpperCase());
      expect(p.nucleo[COR.CONDENSANDO_0 + PASSOS_DEGRADE - 1]).toBe(t.fluido.liquidoAlta.toUpperCase());
      expect(p.nucleo[COR.EVAPORANDO_0]).toBe(t.fluido.misturaBaixa.toUpperCase());
      expect(p.nucleo[COR.EVAPORANDO_0 + PASSOS_DEGRADE - 1]).toBe(t.fluido.vaporBaixa.toUpperCase());
      for (const c of p.nucleo) expect(c).toMatch(/^#[0-9A-F]{6}$/i);
      // Partículas mais claras que o fluido, para aparecerem dentro do tubo.
      expect(p.particula[COR.LIQUIDO_ALTA]).toBe(misturar(t.fluido.liquidoAlta, '#FFFFFF', t.realceParticula));
    }
  });

  it('índice de cor: muda aos poucos com o título', () => {
    let anterior = -1;
    for (let x = 1; x >= 0; x -= 0.05) {
      const i = indiceCorFluido(FASE.CONDENSANDO, x);
      expect(i).toBeGreaterThanOrEqual(anterior);
      expect(i).toBeGreaterThanOrEqual(COR.CONDENSANDO_0);
      expect(i).toBeLessThan(COR.CONDENSANDO_0 + PASSOS_DEGRADE);
      anterior = i;
    }
    anterior = -1;
    for (let x = 0; x <= 1; x += 0.05) {
      const i = indiceCorFluido(FASE.EVAPORANDO, x);
      expect(i).toBeGreaterThanOrEqual(anterior);
      expect(i).toBeLessThan(COR.EVAPORANDO_0 + PASSOS_DEGRADE);
      anterior = i;
    }
  });

  it('cada fase fixa tem a sua cor', () => {
    expect(indiceCorFluido(FASE.VAPOR_ALTA, 1)).toBe(COR.VAPOR_ALTA);
    expect(indiceCorFluido(FASE.LIQUIDO, 0)).toBe(COR.LIQUIDO_ALTA);
    expect(indiceCorFluido(FASE.FLASH, 0.05)).toBe(COR.FLASH);
    expect(indiceCorFluido(FASE.VAPOR_BAIXA, 1)).toBe(COR.VAPOR_BAIXA);
    expect(indiceCorFluido(FASE.LIQUIDO_SUCCAO, 0.85)).toBe(COR.LIQUIDO_SUCCAO);
    expect(indiceCorFluido(FASE.COMPRIMINDO, 1)).toBe(COR.COMPRESSAO);
  });

  it('todos os cenários usam só fases conhecidas', () => {
    expect(CENARIOS).toHaveLength(7);
    expect(FASES_FLUIDO).toHaveLength(8);
  });
});
