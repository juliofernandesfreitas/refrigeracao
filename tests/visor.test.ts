import { describe, expect, it } from 'vitest';
import { camposDaLeitura, conferir, lerResposta, type LeituraVisor } from '../src/foto/visor';
import { idDoFluido } from '../src/core/fluidoManifold';

// Leituras das fotos do HULTER enviadas pelo Júlio (lidas à mão).
const foto = (p: Partial<LeituraVisor>): LeituraVisor => ({
  fluido: 'R134a', unidade: 'psig', pBaixa: null, pAlta: null, tl: null, th: null,
  meio: { tipo: 'outro', esquerda: null, direita: null }, ...p,
});
const evco = foto({ tl: 7.6, pBaixa: 23.5, pAlta: 1.5, meio: { tipo: 'ev_co', esquerda: -2.9, direita: -24.1 } });
const evco2 = foto({ tl: 7.2, pBaixa: 22.5, pAlta: 1.5, meio: { tipo: 'ev_co', esquerda: -3.7, direita: -24.1 } });
const funcionando = foto({ tl: 25.6, pBaixa: 31.0, pAlta: 134.5, meio: { tipo: 'ev_co', esquerda: 2.0, direita: 40.4 } });
const sh = foto({ tl: 21.0, pBaixa: 44.5, pAlta: 1.5, meio: { tipo: 'sh_sc', esquerda: 11.5, direita: null } });

describe('foto do manifold', () => {
  it('reconhece o fluido do visor', () => {
    expect(idDoFluido('R134a')).toBe('R134a');
    expect(idDoFluido('r-134A')).toBe('R134a');
    expect(idDoFluido('1348')).toBe('R134a'); // "a" de 7 segmentos lido como 8
    expect(idDoFluido('R410A')).toBe('R410A');
    expect(idDoFluido('R999')).toBeNull();
    expect(idDoFluido(null)).toBeNull();
  });

  it('confere as fotos reais pela linha do meio (Ev/Co e SH)', () => {
    for (const l of [evco, evco2, funcionando, sh]) {
      const c = conferir(l, 'R134a');
      expect(c.avisos).toEqual([]);
      expect(c.conferida).toBe(true);
    }
  });

  it('avisa quando um número foi lido errado', () => {
    const errada = { ...evco, pBaixa: 28.5 }; // 23,5 lido como 28,5
    const c = conferir(errada, 'R134a');
    expect(c.conferida).toBe(false);
    expect(c.avisos[0]).toMatch(/Evaporação/);
  });

  it('avisa quando falta pressão', () => {
    const c = conferir({ ...evco, pAlta: null }, 'R134a');
    expect(c.conferida).toBe(false);
    expect(c.avisos).toContain('Não deu para ler a pressão de alta.');
  });

  it('sem linha do meio, não diz que conferiu', () => {
    expect(conferir({ ...evco, meio: { tipo: 'outro', esquerda: null, direita: null } }, 'R134a').conferida).toBe(false);
  });

  it('gera os campos na unidade do app', () => {
    expect(camposDaLeitura(sh, 'psig')).toEqual({ pBaixa: '44,5', pAlta: '1,5', tSuccao: '21' });
    expect(camposDaLeitura(funcionando, 'bar')).toEqual({ pBaixa: '2,14', pAlta: '9,27', tSuccao: '25,6' });
    expect(camposDaLeitura(foto({ th: 35.2 }), 'psig')).toEqual({ tLiquido: '35,2' });
  });

  it('valida a resposta do leitor', () => {
    expect(lerResposta(null)).toBeNull();
    const r = lerResposta({ fluido: 'R134a', unidade: 'psig', pBaixa: 23.5, pAlta: '1.5', tl: 7.6, th: null, meio: { tipo: 'ev_co', esquerda: -2.9, direita: -24.1 } });
    expect(r?.pAlta).toBeNull();
    expect(r?.pBaixa).toBe(23.5);
    expect(r?.meio.tipo).toBe('ev_co');
    expect(lerResposta({ meio: { tipo: 'x' } })?.meio.tipo).toBe('outro');
  });
});
