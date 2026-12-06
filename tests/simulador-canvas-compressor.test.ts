import { describe, expect, it } from 'vitest';
import {
  CONSTRUCOES_COMPRESSOR, EQUIPMENT_PRESETS, PRINCIPIOS_COMPRESSOR, compressor, estadoDoCenario, todasCombinacoesCompressor,
  type CompressorConfig, type DiagnosticScenarioId, type PresetId,
} from '../src/core/simulador';
import {
  BASE_INVOLUTA, CAIXA_COMPRESSOR, FREQUENCIA_VISUAL, alcancePalheta, alturaPinoPistao, correiaEntre,
  desenharCompressorFixo, desenharCompressorMovel, involutaScroll, nomeDoCompressor, planoCompressor, prepararCompressor,
} from '../src/ui/simulador/canvas/CompressorRenderer';
import { planoLinha } from '../src/ui/simulador/canvas/LineComponentsRenderer';
import { CASCOS } from '../src/ui/simulador/canvas/SerpentineRenderer';
import { TOKENS_CLEAN, TOKENS_ESCURO, paletaFluido } from '../src/ui/simulador/canvas/SimulatorColorTokens';
import type { Retangulo } from '../src/ui/simulador/canvas/desenho';
import { criarCtxFalso } from './simulador-canvas-falso';

const dentro = (a: Retangulo, b: Retangulo, eps = 1e-9) =>
  a.x >= b.x - eps && a.y >= b.y - eps && a.x + a.w <= b.x + b.w + eps && a.y + a.h <= b.y + b.h + eps;
const sobrepoe = (a: Retangulo, b: Retangulo) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('geometria do mecanismo (funções puras)', () => {
  it('pistão: ponto morto superior r + l, inferior l − r, e desce sem saltos', () => {
    const r = 0.01, l = 0.03;
    expect(alturaPinoPistao(0, r, l)).toBeCloseTo(r + l, 12);
    expect(alturaPinoPistao(Math.PI, r, l)).toBeCloseTo(l - r, 12);
    let antes = alturaPinoPistao(0, r, l);
    for (let k = 1; k <= 50; k++) {
      const h = alturaPinoPistao((k / 50) * Math.PI, r, l);
      expect(h).toBeLessThanOrEqual(antes + 1e-12);
      antes = h;
    }
  });

  it('palhetas: a ponta da palheta encosta sempre no estator', () => {
    const R = 0.02, ox = 0.004, oy = -0.002;
    expect(alcancePalheta(1, 0, 0, 0, R)).toBeCloseTo(R, 12);
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a);
      const d = alcancePalheta(dx, dy, ox, oy, R);
      expect(Math.hypot(ox + dx * d, oy + dy * d)).toBeCloseTo(R, 10);
      expect(d).toBeGreaterThan(0);
    }
  });

  it('correia aberta: tangente às duas polias e mais longa que a distância entre elas', () => {
    const motor = { c: { x: 0.7, y: 0.5 }, r: 0.012 }, volante = { c: { x: 0.79, y: 0.5 }, r: 0.021 };
    const c = correiaEntre(motor, volante);
    for (const [pm, pv] of [[c.cimaMotor, c.cimaCompressor], [c.baixoMotor, c.baixoCompressor]] as const) {
      const ux = pv.x - pm.x, uy = pv.y - pm.y;
      // Raio até o ponto de tangência é perpendicular ao trecho reto da correia
      expect((pm.x - motor.c.x) * ux + (pm.y - motor.c.y) * uy).toBeCloseTo(0, 10);
      expect((pv.x - volante.c.x) * ux + (pv.y - volante.c.y) * uy).toBeCloseTo(0, 10);
      expect(Math.hypot(pm.x - motor.c.x, pm.y - motor.c.y)).toBeCloseTo(motor.r, 12);
    }
    expect(c.cimaMotor.y).toBeLessThan(motor.c.y);
    expect(c.baixoCompressor.y).toBeGreaterThan(volante.c.y);
    expect(c.comprimento).toBeGreaterThan(2 * (volante.c.x - motor.c.x));
  });

  it('scroll: involuta normalizada, saindo do centro até o raio externo 1', () => {
    const p = involutaScroll(72);
    expect(p).toBeInstanceOf(Float32Array);
    expect(p.length).toBe(144);
    let antes = 0;
    for (let i = 0; i < 72; i++) {
      const raio = Math.hypot(p[2 * i], p[2 * i + 1]);
      expect(raio).toBeGreaterThan(antes);
      antes = raio;
    }
    expect(antes).toBeCloseTo(1, 5);
    expect(BASE_INVOLUTA).toBeGreaterThan(0);
    expect(BASE_INVOLUTA).toBeLessThan(0.2);
  });
});

describe('plano do compressor: 7 princípios × 3 construções', () => {
  const todas = todasCombinacoesCompressor();

  it('as 21 combinações cabem no quadrado, com o mecanismo dentro da carcaça', () => {
    expect(todas).toHaveLength(21);
    for (const c of todas) {
      const p = planoCompressor(c);
      expect(p.caixa).toEqual(CAIXA_COMPRESSOR);
      expect(dentro(p.mecanismo, p.caixa)).toBe(true);
      expect(dentro(p.carter, p.caixa)).toBe(true);
      if (p.motorInterno) expect(dentro(p.motorInterno, p.caixa)).toBe(true);
      expect(dentro(p.caixa, p.caixaTotal)).toBe(true);
      expect(dentro(p.caixaTotal, { x: 0, y: 0, w: 1, h: 1 })).toBe(true);
      expect(p.frequencia).toBe(FREQUENCIA_VISUAL[c.principio]);
      expect(p.rotulos[0].texto).toBe('Compressor');
      expect(nomeDoCompressor(p)).toMatch(/^Compressor /);
    }
  });

  it('hermético: soldado, com bornes e sem parafusos; semi: parafusado com caixa elétrica; aberto: selo, polias, correia e motor externo', () => {
    for (const pr of PRINCIPIOS_COMPRESSOR) {
      const h = planoCompressor(compressor(pr, 'hermetico'));
      expect(h.solda).not.toBeNull();
      expect(h.terminal).not.toBeNull();
      expect(h.parafusos).toHaveLength(0);
      expect(h.caixaEletrica).toBeNull();
      expect(h.acionamento).toBeNull();

      const s = planoCompressor(compressor(pr, 'semi_hermetico'));
      expect(s.solda).toBeNull();
      expect(s.parafusos.length).toBeGreaterThanOrEqual(4);
      expect(s.caixaEletrica).not.toBeNull();
      expect(s.visorOleo).not.toBeNull();
      expect(s.acionamento).toBeNull();

      const a = planoCompressor(compressor(pr, 'aberto'));
      expect(a.motorInterno).toBeNull();
      expect(a.acionamento).not.toBeNull();
      const ac = a.acionamento!;
      expect(ac.motor.x + ac.motor.w).toBeLessThan(ac.poliaMotor.c.x + ac.poliaMotor.r + 1e-9);
      expect(ac.poliaMotor.c.x).toBeLessThan(ac.volante.c.x);
      expect(ac.volante.c.x).toBeLessThan(a.caixa.x);
      expect(ac.selo.x).toBeLessThan(a.caixa.x);
      expect(a.rotulos.map((r) => r.texto)).toContain('motor elétrico');
    }
  });

  it('linear não tem motor rotativo dentro (a bobina move o pistão)', () => {
    for (const c of CONSTRUCOES_COMPRESSOR) expect(planoCompressor(compressor('linear', c)).motorInterno).toBeNull();
    expect(planoCompressor(compressor('alternativo', 'hermetico')).motorInterno).not.toBeNull();
  });

  it('retorno de líquido sobe o óleo do cárter; condensador sujo marca a descarga quente', () => {
    const c = compressor('alternativo', 'semi_hermetico');
    const normal = planoCompressor(c), retorno = planoCompressor(c, ['liquido_na_succao']);
    expect(retorno.retornoLiquido).toBe(true);
    expect(retorno.nivelOleo).toBeGreaterThan(normal.nivelOleo);
    expect(planoCompressor(c, ['descarga_quente']).descargaQuente).toBe(true);
    expect(normal.retornoLiquido || normal.descargaQuente).toBe(false);
  });

  it('não cobre as peças da linha, os trocadores nem as etiquetas das sondas, em nenhum equipamento', () => {
    for (const id of Object.keys(EQUIPMENT_PRESETS) as PresetId[]) {
      const pre = EQUIPMENT_PRESETS[id];
      const e = estadoDoCenario('NORMAL', { fluido: pre.fluidoId, expansao: pre.expansao, compressor: pre.compressor });
      const linha = planoLinha(e, pre.acessorios);
      for (const c of todas) {
        const p = planoCompressor(c);
        const corpo = p.acionamento ? [p.caixa, p.acionamento.motor] : [p.caixaTotal];
        for (const k of corpo) {
          for (const peca of linha.pecas) expect(sobrepoe(k, peca.caixa), `${id} ${c.principio}/${c.construcao} × ${peca.id}`).toBe(false);
          expect(sobrepoe(k, CASCOS.condensador)).toBe(false);
          expect(sobrepoe(k, CASCOS.evaporador)).toBe(false);
          for (const s of linha.sondas) {
            const larg = 0.024 + 0.015 * s.texto.length;
            const etq = { x: s.etiqueta.x - larg / 2, y: s.etiqueta.y - 0.02, w: larg, h: 0.04 };
            expect(sobrepoe(k, etq), `${c.principio}/${c.construcao} × sonda ${s.id}`).toBe(false);
          }
        }
      }
    }
  });
});

describe('desenho do compressor', () => {
  const casos: [CompressorConfig, DiagnosticScenarioId][] = todasCombinacoesCompressor().flatMap((c) =>
    (['NORMAL', 'RETORNO_DE_LIQUIDO', 'CONDENSADOR_SUJO'] as const).map((id) => [c, id] as [CompressorConfig, DiagnosticScenarioId]));

  const desenhar = (c: CompressorConfig, id: DiagnosticScenarioId, tema = TOKENS_ESCURO, tempos = [0, 0.13, 0.4, 1.7]) => {
    const e = estadoDoCenario(id, { fluido: 'R404A', expansao: EQUIPMENT_PRESETS.camara_fria_resfriados.expansao, compressor: c });
    const r = prepararCompressor(planoCompressor(c, e.efeitos), 600, tema, paletaFluido(tema));
    const fixo = criarCtxFalso(600);
    desenharCompressorFixo(fixo.ctx, r);
    const moveis = tempos.map((t) => {
      const f = criarCtxFalso(600);
      desenharCompressorMovel(f.ctx, r, t);
      return f;
    });
    return { fixo, moveis };
  };

  const semNaN = (args: readonly unknown[]) => args.every((a) => typeof a !== 'number' || Number.isFinite(a));

  it('as 21 combinações × normal, retorno de líquido e condensador sujo desenham sem erro e sem números inválidos', () => {
    for (const [c, id] of casos) {
      for (const tema of [TOKENS_ESCURO, TOKENS_CLEAN]) {
        const { fixo, moveis } = desenhar(c, id, tema);
        for (const f of [fixo, ...moveis]) {
          expect(f.chamadas.every((ch) => semNaN(ch.a)), `${c.principio}/${c.construcao} ${id}`).toBe(true);
          // Sem elipse nem imagem: o quadro do motor conta só as pás dos ventiladores e as 2 camadas
          expect(f.contar('ellipse')).toBe(0);
          expect(f.contar('drawImage')).toBe(0);
          expect(f.contar('save')).toBe(f.contar('restore'));
        }
      }
    }
  });

  it('partes fixas: rótulo com princípio e construção; aberto avisa o motor elétrico', () => {
    const { fixo } = desenhar(compressor('scroll', 'hermetico'), 'NORMAL');
    expect(fixo.textos()).toEqual(expect.arrayContaining(['Compressor', 'Scroll · hermético']));
    const aberto = desenhar(compressor('parafuso', 'aberto'), 'NORMAL').fixo;
    expect(aberto.textos()).toContain('motor elétrico');
  });

  it('o mecanismo se mexe com o tempo, em todos os princípios', () => {
    for (const pr of PRINCIPIOS_COMPRESSOR) {
      const { moveis } = desenhar(compressor(pr, 'hermetico'), 'NORMAL', TOKENS_ESCURO, [0, 0.21]);
      expect(JSON.stringify(moveis[0].chamadas), pr).not.toBe(JSON.stringify(moveis[1].chamadas));
    }
  });

  it('aberto: a correia anda (tracejado com deslocamento diferente a cada instante)', () => {
    const { moveis } = desenhar(compressor('alternativo', 'aberto'), 'NORMAL', TOKENS_ESCURO, [0, 0.3]);
    const d0 = moveis[0].atribuidos('lineDashOffset'), d1 = moveis[1].atribuidos('lineDashOffset');
    expect(d0.length).toBeGreaterThan(0);
    expect(d0[0]).not.toBe(d1[0]);
  });

  it('retorno de líquido: selo LÍQUIDO! piscando, gotas e espuma; condensador sujo: selo QUENTE', () => {
    const r = desenhar(compressor('alternativo', 'semi_hermetico'), 'RETORNO_DE_LIQUIDO');
    expect(r.moveis[0].textos()).toContain('LÍQUIDO!');
    expect(r.moveis[0].atribuidos('fillStyle')).toContain(TOKENS_ESCURO.alerta.fria);
    const alfas = r.moveis.map((m) => m.atribuidos('globalAlpha').join(','));
    expect(new Set(alfas).size).toBeGreaterThan(1);
    const q = desenhar(compressor('scroll', 'hermetico'), 'CONDENSADOR_SUJO');
    expect(q.moveis[0].textos()).toContain('QUENTE');
    expect(q.moveis[0].atribuidos('fillStyle')).toContain(TOKENS_ESCURO.alerta.quente);
    const n = desenhar(compressor('scroll', 'hermetico'), 'NORMAL');
    expect(n.moveis[0].textos()).not.toContain('QUENTE');
    expect(n.moveis[0].textos()).not.toContain('LÍQUIDO!');
  });

  it('o quadro do compressor não aloca: mesmos tracejados e mesma involuta', () => {
    const c = compressor('scroll', 'aberto');
    const r = prepararCompressor(planoCompressor(c), 600, TOKENS_ESCURO, paletaFluido(TOKENS_ESCURO));
    const f = criarCtxFalso(600);
    desenharCompressorMovel(f.ctx, r, 0.1);
    desenharCompressorMovel(f.ctx, r, 0.2);
    const tracos = f.chamadas.filter((ch) => ch.m === 'setLineDash').map((ch) => ch.a[0]);
    expect(tracos.length).toBeGreaterThan(0);
    expect(tracos.filter((t) => t === r.tracoCorreia).length).toBeGreaterThan(0);
    expect(new Set(tracos).size).toBeLessThanOrEqual(2);
  });
});
