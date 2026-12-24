import { describe, expect, it } from 'vitest';
import { avisoDoFluido, fluidoDaConta, idDoFluido } from '../src/core/fluidoManifold';
import { temperaturaSaturacao, fluido } from '../src/core/saturacao';
import { contasDoPainel } from '../src/bluetooth/painel';
import { pacoteRelogio } from '../src/relogio/pacote';
import { Gravador, gasDaGravacao, lerGravacao, textoDaGravacao, type Gravacao } from '../src/core/gravacao';
import { verificarGravacao } from '../src/core/avisosGravacao';
import { fluidoDaGravacao, seriesManifold } from '../src/ui/new/series';
import { PERFIS_PADRAO } from '../src/core/perfis';

// O caso do Júlio: sistema com R-402B e o manifold, que não tem esse gás, deixado em R-404A.
const LEITURA = { pBaixa: 30, pAlta: 250, tBaixa: -8, tAlta: 35, fluido: 'R404A' };
const MANUAL = { fluido: 'R402B', fluidoManual: true };
const AUTO = { fluido: 'R402B', fluidoManual: false };

describe('fluido das contas', () => {
  it('do manifold por padrão; à mão vale o do app; gás desconhecido cai no do app', () => {
    expect(fluidoDaConta('R404A', { fluido: 'R402B' })).toBe('R404A');
    expect(fluidoDaConta('R404A', AUTO)).toBe('R404A');
    expect(fluidoDaConta('R404A', MANUAL)).toBe('R402B');
    expect(fluidoDaConta(null, AUTO)).toBe('R402B');
    expect(fluidoDaConta('R999', AUTO)).toBe('R402B');
    expect(idDoFluido('R402B')).toBe('R402B');
  });

  it('avisa quando o manifold e o app estão em gases diferentes', () => {
    expect(avisoDoFluido('R404A', MANUAL)).toBe('manual-diferente');
    expect(avisoDoFluido('R404A', AUTO)).toBe('app-diferente');
    expect(avisoDoFluido('R999', AUTO)).toBe('desconhecido');
    expect(avisoDoFluido('R402B', MANUAL)).toBe('nada');
    expect(avisoDoFluido(null, MANUAL)).toBe('nada');
  });
});

describe('R-402B escolhido à mão com o manifold em R-404A', () => {
  it('a tabela bate com a publicada (National Refrigerants, psia) dentro de 1 K, na bolha e no orvalho', () => {
    // [°F, líquido (bolha), vapor (orvalho)]
    const pub = [[-20, 32.5, 29.9], [0, 49.5, 46.1], [20, 72.6, 68.3], [40, 102.9, 97.8], [70, 165.0, 158.7], [100, 251.3, 243.9], [120, 324.9, 317.1]];
    for (const [f, liq, vap] of pub) {
      const t = (f - 32) / 1.8;
      expect(Math.abs(temperaturaSaturacao('R402B', liq * 6.894757, 'bolha')! - t)).toBeLessThan(1);
      expect(Math.abs(temperaturaSaturacao('R402B', vap * 6.894757, 'orvalho')! - t)).toBeLessThan(1);
    }
    expect(fluido('R402B').tipo).toBe('mistura');
  });

  it('SA pelo orvalho e SR pela bolha do R-402B, só com o que foi medido', () => {
    const c = contasDoPainel(LEITURA, MANUAL, 'psig', 0);
    expect(c.fluido).toBe('R402B');
    expect(c.tEvap!).toBeCloseTo(-18.08, 1);
    expect(c.tCond!).toBeCloseTo(40.77, 1);
    expect(c.sa!).toBeCloseTo(-8 + 18.08, 1);
    expect(c.sr!).toBeCloseTo(40.77 - 35, 1);
    expect(contasDoPainel(LEITURA, AUTO, 'psig', 0).tEvap!).toBeCloseTo(-19.3, 1);
  });

  it('o relógio recebe o fluido e as contas do escolhido à mão', () => {
    const m = { estado: 'lendo' as const, reconectando: false, aparelho: 'LMG-10W', erro: null, quando: 1000, leitura: LEITURA };
    const p = pacoteRelogio(m, null, { ...MANUAL, altitude: 0 }, 1000);
    expect(p.manifold?.fluido).toMatch(/402B/);
    expect(p.manifold?.satBaixa).toBeCloseTo(-18.1, 1);
  });

  it('a gravação guarda o escolhido à mão, com reconexão no meio, e a conta não muda depois', () => {
    let agora = 1_000_000;
    let salva: Gravacao | null = null;
    const g = new Gravador({ agora: () => agora, aoFechar: (x) => { salva = x; } });
    const ler = (s: number, manual: string | null) => { for (let i = 0; i < s; i++) { g.manifold({ estado: 'lendo', reconectando: false, leitura: LEITURA }, manual); agora += 1000; } };
    ler(10, null); // percebeu no meio do serviço: as pressões já gravadas passam a valer com o gás certo
    ler(5, 'R402B');
    g.manifold({ estado: 'erro', reconectando: true, leitura: null }, 'R402B');
    ler(5, 'R402B');
    expect(fluidoDaGravacao(g.atual(), MANUAL)).toBe('R402B');
    g.manifold({ estado: 'parado', reconectando: false, leitura: null }, 'R402B');
    const lida = lerGravacao(JSON.parse(JSON.stringify(salva)))!;
    expect(lida.fluidoManual).toBe('R402B');
    // Depois ele volta para "do manifold", ou escolhe outro à mão: a gravação continua em R-402B.
    expect(fluidoDaGravacao(lida, { fluido: 'R22', fluidoManual: true })).toBe('R402B');
    expect(seriesManifold(lida, lida.fim!, 1, 1, { fluido: 'R404A' }, 'psig', 0).fluido).toBe('R402B');
    expect(gasDaGravacao(lida)).toMatch(/402B.*escolhido à mão; manifold em .*404A/);
    expect(textoDaGravacao(lida, 'psig')).toMatch(/402B/);
  });

  it('gravação do manifold não muda quando o app passa para outro fluido à mão', () => {
    const g = lerGravacao({ id: 'x', inicio: 0, fim: 5000, fluido: 'R404A', manifold: [[0, 30, 250, -8, 35]] })!;
    expect(fluidoDaGravacao(g, MANUAL)).toBe('R404A');
  });

  it('verificação de 5 minutos calcula com o R-402B e registra a escolha sem alarme', () => {
    const manifold = Array.from({ length: 300 }, (_, i) => [i, 30, 250, -8, 35] as [number, number, number, number, number]);
    const g: Gravacao = { id: 'g', inicio: 0, fim: null, passo: 1, fluido: 'R404A', obs: '', manifold, vacuometro: [], avisos: [], camara: [] };
    const ctx = { perfil: PERFIS_PADRAO.find((p) => p.id === 'ref_baixa')!, compressor: 'hermetico_refrig' as const, altitude: 0 };
    const v = verificarGravacao(g, 300, { ...ctx, ...MANUAL });
    expect(v.itens.find((i) => /escolhido à mão/.test(i.texto))?.nivel).toBe('ok');
    expect(v.itens.some((i) => /SA 10,1 K/.test(i.texto))).toBe(true);
    const auto = verificarGravacao(g, 300, { ...ctx, ...AUTO });
    expect(auto.itens.some((i) => i.nivel === 'atencao' && /confira qual gás/.test(i.texto))).toBe(true);
    expect(auto.itens.some((i) => /SA 11,3 K/.test(i.texto))).toBe(true);
  });
});
