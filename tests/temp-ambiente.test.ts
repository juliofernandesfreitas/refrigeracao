import { describe, it, expect } from 'vitest';
import { diagnosticar, type Leituras } from '../src/core/diagnostico';
import { PERFIS_PADRAO, nomePerfil, type Perfil } from '../src/core/perfis';
import { pressaoSaturacao } from '../src/core/saturacao';
import { P_ATM_NIVEL_MAR } from '../src/core/unidades';
import { atualizarPerfis } from '../src/ui/config';

const perfil = (id: string) => PERFIS_PADRAO.find((p) => p.id === id)!;
const barg = (id: string, t: number, lado: 'bolha' | 'orvalho') => (pressaoSaturacao(id, t, lado)! - P_ATM_NIVEL_MAR) / 100;
const camara = (tArRetorno: number): Leituras => ({
  fluido: 'R404A', unidade: 'bar', altitude: 0, compressor: 'alternativo_scroll',
  pBaixa: barg('R404A', -36, 'orvalho'), pAlta: barg('R404A', 38, 'bolha'),
  tSuccao: -22, tSaidaEvap: -34, tLiquido: 36, tArRetorno, tArCondensador: 31,
});
const avisoFaixa = (p: Perfil, t: number) => diagnosticar(p, camara(t)).alertas.some((a) => a.texto.includes('fora da faixa'));

describe('temperatura da câmara', () => {
  it('congelados aceita câmara a −30 °C e vai até −40 °C por padrão', () => {
    expect(perfil('camara_congelados').tAmbiente).toEqual([-40, -18]);
    expect(nomePerfil(perfil('camara_congelados'))).toBe('Câmara fria de congelados, VET (−40 a −18 °C)');
    expect(avisoFaixa(perfil('camara_congelados'), -30)).toBe(false);
  });

  it('ar-condicionado não tem faixa e o nome fica igual', () => {
    expect(nomePerfil(perfil('ac_capilar'))).toBe(perfil('ac_capilar').nome);
  });

  it('avisa quando o ar da câmara sai da faixa que o técnico deixou (com folga de 2 K)', () => {
    const p = { ...perfil('camara_congelados'), tAmbiente: [-25, -18] as [number, number] };
    expect(avisoFaixa(p, -30)).toBe(true);
    expect(avisoFaixa(p, -26.5)).toBe(false);
    expect(avisoFaixa(perfil('camara_resfriados'), -30)).toBe(true);
  });

  it('perfil salvo por versão antiga ganha a faixa e o nome novo sem perder o que foi editado', () => {
    const antigo = { ...perfil('camara_congelados'), nome: 'Câmara fria de congelados (−18 a −25 °C), VET', sr: [1, 4] } as Perfil;
    delete (antigo as Partial<Perfil>).tAmbiente;
    const [p] = atualizarPerfis([antigo]);
    expect(p.tAmbiente).toEqual([-40, -18]);
    expect(p.nome).toBe('Câmara fria de congelados, VET');
    expect(p.sr).toEqual([1, 4]);
  });

  it('faixa editada pelo técnico é mantida', () => {
    const [p] = atualizarPerfis([{ ...perfil('camara_congelados'), tAmbiente: [-35, -28] }]);
    expect(p.tAmbiente).toEqual([-35, -28]);
  });
});
