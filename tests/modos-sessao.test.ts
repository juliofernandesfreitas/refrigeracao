import { describe, expect, it } from 'vitest';
import { classificar, diagnosticar } from '../src/core/diagnostico';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { FLUIDOS_COMUNS } from '../src/core/saturacao';
import type { Config } from '../src/ui/config';
import { calcularResultado, type Campos } from '../src/ui/leituras';
import { ESCOLHAS_PADRAO, MODOS, lerEscolhas, versaoAtual } from '../src/ui/modos/escolhas';
import { faixaLetra } from '../src/ui/modos/letra';
import { AVALIACOES, Historico, fmt, montarSessao, psigPara, sitTxt, type EntradaSessao } from '../src/ui/modos/sessao';

const perfil = PERFIS_PADRAO.find((p) => p.id === 'camara_resfriados')!;
const cfg = { fluido: 'R404A', unidade: 'psig', altitude: '0', perfil: perfil.id, compressor: 'hermetico_refrig' } as Config;
const LEITURAS: Campos = { pBaixa: '40', pAlta: '215', tSuccao: '16', tLiquido: '34', tSaidaEvap: '3', tDescarga: '96', tArRetorno: '4', tArCondensador: '28' };
const montar = (x: Partial<EntradaSessao> & { comDiag?: boolean } = {}) => {
  const c = x.cfg ?? cfg, p = x.perfil ?? perfil, l = x.leituras ?? LEITURAS, auto = x.auto ?? {};
  const r = calcularResultado({ ...cfg, ...c }, p, l, auto);
  return montarSessao({ cfg: c, perfil: p, leituras: l, auto, resultado: r, diag: x.comDiag === false ? null : r?.d ?? null, aoVivo: false, semSinal: false, ...x });
};

describe('Modos: a sessão usa as contas do núcleo', () => {
  it('SA, SR, DTD e CTOA são os do diagnóstico, com a mesma situação', () => {
    const L = montar(), d = diagnosticar(perfil, { fluido: 'R404A', unidade: 'psig', altitude: 0, compressor: 'hermetico_refrig', pBaixa: 40, pAlta: 215, tSuccao: 16, tLiquido: 34, tSaidaEvap: 3, tDescarga: 96, tArRetorno: 4, tArCondensador: 28 });
    for (const k of AVALIACOES) expect(L.g[k].valor, k).toBe(d.calculos[k]);
    expect(L.g.saEvap.sit).toBe('acima');
    expect(L.fora.map((g) => g.id)).toEqual(['saEvap', 'saTotal', 'dtd', 'ctoa']);
    expect(L.d?.hipoteses[0].falha.id).toBe(d.hipoteses[0].falha.id);
  });

  it('a mesma medida em outra unidade dá a mesma conta', () => {
    const bar: Campos = { ...LEITURAS, pBaixa: String(psigPara(40, 'bar')).replace('.', ','), pAlta: String(psigPara(215, 'bar')).replace('.', ',') };
    const a = montar(), b = montar({ cfg: { ...cfg, unidade: 'bar' }, leituras: bar });
    expect(b.l.pBaixa).toBeCloseTo(40, 6);
    expect(b.g.pBaixa.valor).toBeCloseTo(2.758, 3);
    for (const k of AVALIACOES) expect(b.g[k].valor).toBeCloseTo(a.g[k].valor!, 6);
  });

  it('a faixa verde da pressão é onde o DTD e o CTOA mudam de situação, também com altitude', () => {
    for (const altitude of ['0', '1200']) {
      const c = { ...cfg, altitude }, L = montar({ cfg: c });
      const em = (k: 'pBaixa' | 'pAlta', psi: number) => calcularResultado(c, perfil, { ...LEITURAS, [k]: String(psi) })!.d.calculos;
      expect(em('pBaixa', L.alvoBaixa![0]).dtd).toBeCloseTo(perfil.dtd![1], 1);
      expect(em('pBaixa', L.alvoBaixa![1]).dtd).toBeCloseTo(perfil.dtd![0], 1);
      expect(em('pAlta', L.alvoAlta![0]).ctoa).toBeCloseTo(perfil.ctoa![0], 1);
      expect(em('pAlta', L.alvoAlta![1]).ctoa).toBeCloseTo(perfil.ctoa![1], 1);
      expect(classificar(em('pAlta', (L.alvoAlta![0] + L.alvoAlta![1]) / 2).ctoa, perfil.ctoa)).toBe('normal');
    }
  });

  it('todos os sistemas e fluidos comuns montam sem erro, com ou sem leitura', () => {
    for (const p of PERFIS_PADRAO) for (const { id: f } of FLUIDOS_COMUNS) for (const l of [{}, { pBaixa: '40' }, LEITURAS] as Campos[]) {
      const L = montar({ perfil: p, cfg: { ...cfg, fluido: f }, leituras: l });
      for (const g of Object.values(L.g)) expect(`${sitTxt(g)} ${fmt(g.valor)} ${g.conta} ${g.origem}`).not.toMatch(/NaN|undefined|null|Infinity/);
    }
  });
});

describe('Modos: leitura incompleta', () => {
  it('sem nada, tudo é traço e nada é avaliado', () => {
    const L = montar({ leituras: {} });
    expect(L.origem).toBe('vazio');
    expect(Object.values(L.g).every((g) => g.valor === null && g.sit === null)).toBe(true);
    expect(fmt(L.g.sr.valor)).toBe('–');
    expect(sitTxt(L.g.sr)).toBe('falta leitura');
    expect([L.fora.length, L.avaliadas, L.completo]).toEqual([0, 0, false]);
  });
  it('pressão fora da tabela do fluido é dita, em vez de "falta leitura"', () => {
    const L = montar({ leituras: { ...LEITURAS, pAlta: '2000' } });
    expect(L.g.tBolha.valor).toBeNull();
    expect(sitTxt(L.g.sr)).toBe('fora da tabela do fluido');
    expect(sitTxt(L.g.saTotal)).toMatch(/acima/);
  });
  it('com um lado só, já mostra a evaporação e o SA total, sem inventar o SA do evaporador', () => {
    const L = montar({ leituras: { pBaixa: '40', tSuccao: '16', tSaidaEvap: '3' } });
    expect(L.c.tEvap).toBeLessThan(0);
    expect(L.g.saTotal.valor).toBeCloseTo(16 - L.c.tEvap!, 1);
    expect(L.g.saEvap.valor).toBeNull();
    expect(L.g.tBolha.valor).toBeNull();
  });
  it('o ar da previsão do tempo entra e é dito que é estimado', () => {
    const { tArCondensador: _, ...sem } = LEITURAS, L = montar({ leituras: sem, auto: { tArCondensador: '30' } });
    expect(L.l.tArCondensador).toBe(30);
    expect(L.g.tExterno.conta).toMatch(/previsão do tempo/);
  });
  it('leitura marcada como duvidosa aparece, mas não é avaliada', () => {
    const r = calcularResultado(cfg, perfil, LEITURAS, {}, { conferencias: [], duvidosas: { sa: 'pinça solta' } });
    const L = montarSessao({ cfg, perfil, leituras: LEITURAS, auto: {}, resultado: r, diag: r!.d, aoVivo: false, semSinal: false });
    expect(L.g.saEvap.valor).not.toBeNull();
    expect(L.g.saEvap.sit).toBeNull();
    expect(sitTxt(L.g.saEvap)).toBe('marcada duvidosa');
  });
  it('sem pedido de diagnóstico, nenhuma hipótese vaza para a tela', () => {
    const r = calcularResultado(cfg, perfil, LEITURAS, {}, null, false);
    expect(montarSessao({ cfg, perfil, leituras: LEITURAS, auto: {}, resultado: r, diag: r!.d, aoVivo: false, semSinal: false }).d).toBeNull();
    expect(montar({ comDiag: false }).d).toBeNull();
  });
  it('perfil capilar usa o SA alvo quando há bulbo úmido, e a faixa do perfil sem ele', () => {
    const p = PERFIS_PADRAO.find((x) => x.id === 'ac_capilar')!, base = { pBaixa: '118', pAlta: '400', tSuccao: '14', tLiquido: '35', tArCondensador: '35' }, c = { ...cfg, fluido: 'R410A' };
    expect(montar({ perfil: p, cfg: c, leituras: base }).g.saTotal.faixa).toEqual(p.saTotal);
    const L = montar({ perfil: p, cfg: c, leituras: { ...base, tbuRetorno: '19' } });
    expect(L.g.saTotal.faixa![1] - L.g.saTotal.faixa![0]).toBeCloseTo(6);
    expect(L.g.saTotal.origem).toMatch(/SA alvo/);
  });
});

describe('Modos: origem e curva', () => {
  it('diz de onde vem a leitura', () => {
    expect(montar({ aoVivo: true }).origem).toBe('aoVivo');
    expect(montar({ semSinal: true }).semSinal).toBe(true);
    expect(montar().origem).toBe('digitado');
    expect(montar({ leituras: {}, semSinal: true }).origem).toBe('vazio');
  });
  it('a curva só anda com leitura nova ao vivo, guarda um minuto e recomeça com outro fluido', () => {
    const h = new Historico(), L = montar({ aoVivo: true });
    for (let i = 0; i < 80; i++) h.somar(L, i);
    h.somar(L, 79); h.somar(montar(), 200);
    expect(h.pontos).toHaveLength(60);
    expect(h.somar(montar({ aoVivo: true, cfg: { ...cfg, fluido: 'R290' } }), 300)).toHaveLength(1);
  });
});

describe('Modos: escolhas e letra', () => {
  it('guardado estragado ou antigo volta ao padrão, sem perder o que vale', () => {
    expect(lerEscolhas(null)).toEqual(ESCOLHAS_PADRAO);
    expect(lerEscolhas('x{')).toEqual(ESCOLHAS_PADRAO);
    expect(lerEscolhas('{"modo":"outro","versao":{"inst":"a2","sup":"zz"},"identidade":"propria"}')).toEqual({ ...ESCOLHAS_PADRAO, versao: { inst: 'a2' }, identidade: 'propria' });
  });
  it('os cinco modos e as nove versões confirmados pelo Júlio', () => {
    expect(MODOS.map((m) => [m.nome, m.versoes.map((v) => v.id).sort().join()])).toEqual([['Instrumentação', 'a1,a2'], ['Supervisório', 'c1,c2,h'], ['Atendimento', 'd'], ['Engenharia', 'e'], ['Foco', 'i1,i2']]);
    expect(versaoAtual(ESCOLHAS_PADRAO)).toBe('a1');
  });
  it('a letra nunca sai menor que a pedida, até 130%', () => { expect([1, 1.1, 1.15, 1.2, 1.5].map(faixaLetra)).toEqual([100, 115, 115, 130, 130]); });
});
