import { describe, expect, it } from 'vitest';
import { avaliarDecaimento, avaliarN2, converterPressao, fmtDuracao, pressaoEsperadaN2, somarPonto, type PontoVacuo } from '../src/core/vacuo';
import {
  SERVICO_VAZIO, esperadaNoPonto, extremosN2, iniciarVacuo, isolarBomba, lerServico, marcarN2Fim, marcarN2Inicio, registrarManifold, registrarMicrons, resultadoDecaimento,
  servicoVazio, textoVacuo, terminarDecaimento,
} from '../src/ui/vacuo';
import { lerLista, textoDoAtendimento, type Atendimento } from '../src/ui/atendimentos';

const t0 = new Date('2026-12-07T13:00:00-03:00');
const mais = (seg: number) => new Date(t0.getTime() + seg * 1000);

describe('nitrogênio corrigido pela temperatura', () => {
  it('pressão absoluta acompanha a temperatura absoluta (nível do mar)', () => {
    // 150 psig a 30 °C → 25 °C: (150 + 14,696) × 298,15/303,15 − 14,696
    const p = pressaoEsperadaN2(150, 30, 25, 'psig', 0);
    expect(p).toBeCloseTo((150 + 14.696) * (298.15 / 303.15) - 14.696, 2);
    expect(p).toBeCloseTo(147.28, 1);
  });

  it('mesma temperatura: esperada igual à do início', () => {
    expect(pressaoEsperadaN2(10, 22, 22, 'bar', 900)).toBeCloseTo(10, 6);
  });

  it('caiu só pelo frio: não acusa vazamento', () => {
    const i = { pressao: 150, temperatura: 30, quando: t0.toISOString(), fonte: 'manifold' as const };
    const f = { pressao: 147.4, temperatura: 25, quando: mais(1800).toISOString(), fonte: 'manifold' as const };
    const r = avaliarN2(i, f, 'psig', 0, 1);
    expect(r.situacao).toBe('ok');
    expect(r.diferencaBruta).toBeCloseTo(-2.6, 6);
    expect(r.minutos).toBe(30);
  });

  it('caiu além do esperado: acusa', () => {
    const i = { pressao: 150, temperatura: 25, quando: t0.toISOString(), fonte: 'manifold' as const };
    const f = { pressao: 147, temperatura: 25, quando: mais(600).toISOString(), fonte: 'manifold' as const };
    const r = avaliarN2(i, f, 'psig', 0, 1);
    expect(r.situacao).toBe('caiu');
    expect(r.queda).toBeCloseTo(3, 6);
  });

  it('tolerância em psi vale em bar', () => {
    const i = { pressao: 10, temperatura: 25, quando: t0.toISOString(), fonte: 'digitado' as const };
    const f = { pressao: 9.95, temperatura: 25, quando: mais(60).toISOString(), fonte: 'digitado' as const };
    // 0,05 bar = 0,73 psi: dentro de 1 psi
    expect(avaliarN2(i, f, 'bar', 0, 1).situacao).toBe('ok');
    expect(converterPressao(1, 'psig', 'bar')).toBeCloseTo(0.0689, 4);
  });
});

describe('decaimento', () => {
  const curva = (f: (min: number) => number, minutos = 10): PontoVacuo[] =>
    Array.from({ length: minutos * 12 + 1 }, (_, i) => [i * 5, f((i * 5) / 60)]);

  it('abaixo do limite passa', () => {
    expect(avaliarDecaimento(400, 700, 1000).resultado).toBe('passou');
  });

  it('subida que estabiliza = umidade', () => {
    const p = curva((m) => 400 + 1200 * (1 - Math.exp(-m / 1.5)));
    expect(avaliarDecaimento(400, p[p.length - 1][1], 1000, p).resultado).toBe('umidade');
  });

  it('subida constante = vazamento', () => {
    const p = curva((m) => 400 + 150 * m);
    expect(avaliarDecaimento(400, p[p.length - 1][1], 1000, p).resultado).toBe('vazamento');
  });

  it('sem curva só diz que reprovou', () => {
    expect(avaliarDecaimento(400, 1500, 1000).resultado).toBe('reprovado');
  });

  it('curva não cresce sem limite', () => {
    let p: PontoVacuo[] = [];
    for (let i = 0; i < 1000; i++) p = somarPonto(p, [i * 5, 500], 100);
    expect(p.length).toBeLessThanOrEqual(100);
    expect(p[0][0]).toBe(0);
    expect(p[p.length - 1][0]).toBe(999 * 5);
  });

  it('formata a duração', () => {
    expect(fmtDuracao(65)).toBe('01:05');
    expect(fmtDuracao(3725)).toBe('1:02:05');
  });
});

describe('serviço em andamento', () => {
  it('vácuo: menor, meta (avisa uma vez) e um ponto a cada 5 s', () => {
    let s = iniciarVacuo(SERVICO_VAZIO, 500, t0);
    let r = registrarMicrons(s, 5000, mais(0));
    s = r.s; expect(r.aviso).toBeNull();
    r = registrarMicrons(s, 4000, mais(2));
    s = r.s; expect(s.curva.length).toBe(1); expect(s.menor).toBe(4000);
    r = registrarMicrons(s, 480, mais(600));
    s = r.s; expect(r.aviso).toBe('meta'); expect(s.metaEm).toBe(mais(600).toISOString());
    r = registrarMicrons(s, 450, mais(610));
    expect(r.aviso).toBeNull();
    expect(r.s.curva.length).toBe(3);
  });

  it('fora de faixa conta como 20.000', () => {
    const s = registrarMicrons(iniciarVacuo(SERVICO_VAZIO, 500, t0), null, mais(0)).s;
    expect(s.menor).toBe(20000);
  });

  it('decaimento termina sozinho no fim do tempo', () => {
    let s = isolarBomba(iniciarVacuo(SERVICO_VAZIO, 500, t0), 420, 10, 1000, mais(900));
    for (let seg = 5; seg < 600; seg += 5) s = registrarMicrons(s, 420 + seg / 2, mais(900 + seg)).s;
    expect(s.decaimento?.fim).toBeUndefined();
    const r = registrarMicrons(s, 720, mais(1500));
    expect(r.aviso).toBe('decaimento');
    expect(r.s.decaimento?.micronsFim).toBe(720);
    expect(resultadoDecaimento(r.s.decaimento)?.resultado).toBe('passou');
  });

  it('decaimento digitado (sem vacuômetro)', () => {
    const s = terminarDecaimento(isolarBomba(SERVICO_VAZIO, 450, 10, 1000, t0), 1800, mais(600));
    expect(s.vacuoInicio).toBe(t0.toISOString());
    expect(resultadoDecaimento(s.decaimento)?.resultado).toBe('reprovado');
  });

  it('lê o que foi guardado e descarta lixo', () => {
    expect(lerServico(null)).toEqual(SERVICO_VAZIO);
    expect(servicoVazio(lerServico({ n2Inicio: { pressao: 'x' } }))).toBe(true);
    const s = marcarN2Inicio(SERVICO_VAZIO, { pressao: 150, temperatura: 28, quando: t0.toISOString(), fonte: 'manifold' }, 'psig', 1);
    expect(lerServico(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});

describe('comprovante no atendimento', () => {
  const n2 = marcarN2Fim(
    marcarN2Inicio(SERVICO_VAZIO, { pressao: 150, temperatura: 30, quando: t0.toISOString(), fonte: 'manifold' }, 'psig', 1),
    { pressao: 145, temperatura: 30, quando: mais(1800).toISOString(), fonte: 'manifold' },
  );
  let s = iniciarVacuo(n2, 500, mais(2000));
  s = registrarMicrons(s, 480, mais(3000)).s;
  s = terminarDecaimento(isolarBomba(s, 480, 10, 1000, mais(3100)), 650, mais(3700));

  it('texto com nitrogênio, meta e decaimento', () => {
    const t = textoVacuo(s, 0).join('\n');
    expect(t).toContain('Nitrogênio, início: 150,0 psig a 30,0 °C');
    expect(t).toContain('depois de 30 min');
    expect(t).toContain('caiu 5,0 psig além do esperado, provável vazamento');
    expect(t).toContain('meta de 500 µ atingida');
    expect(t).toContain('Resultado do decaimento: passou');
  });

  it('entra no atendimento salvo e no texto enviado', () => {
    const a: Atendimento = {
      id: 'x', criado: t0.toISOString(), atualizado: t0.toISOString(), local: 'Câmara 2', obs: '',
      contexto: { fluido: 'R404A', perfil: 'camara_congelados', compressor: '', unidade: 'psig', altitude: '850' } as unknown as Atendimento['contexto'],
      leituras: {}, estatica: { pressao: '', temperatura: '' }, resumo: null, resumoEstatica: null, vacuo: s,
    };
    const [lido] = lerLista(JSON.stringify([a]));
    expect(lido.vacuo).toEqual(s);
    const texto = textoDoAtendimento(lido, 'Câmara');
    expect(texto).toContain('*Vácuo e estanqueidade*');
    expect(texto).toContain('Resultado do decaimento: passou');
  });

  it('atendimento antigo sem vácuo continua igual', () => {
    const [lido] = lerLista(JSON.stringify([{ id: 'y', contexto: { fluido: 'R410A', unidade: 'psig', altitude: '0' }, leituras: {} }]));
    expect(lido.vacuo).toBeUndefined();
  });
});

describe('decaimento começado cedo', () => {
  it('isolou acima do limite: pede mais vácuo, não fala em vazamento', () => {
    expect(avaliarDecaimento(2400, 1400, 1000).resultado).toBe('cedo');
  });
});

describe('acompanhamento do manifold no nitrogênio', () => {
  const inicio = marcarN2Inicio(SERVICO_VAZIO, { pressao: 150, temperatura: 30, quando: t0.toISOString(), fonte: 'manifold' }, 'psig', 1, 'alta');
  const leitura = (pAlta: number, tAlta: number | null = 30) => ({ pBaixa: 140, pAlta, tBaixa: 29, tAlta });

  it('guarda uma leitura a cada 10 s, só durante o teste', () => {
    let s = registrarManifold(inicio, leitura(150), mais(1));
    s = registrarManifold(s, leitura(149.9), mais(5));
    s = registrarManifold(s, leitura(149.8), mais(12));
    expect(s.monitor).toEqual([[1, 140, 150, 29, 30], [12, 140, 149.8, 29, 30]]);
    expect(registrarManifold(SERVICO_VAZIO, leitura(150), mais(20))).toBe(SERVICO_VAZIO);
    const fim = marcarN2Fim(s, { pressao: 149, temperatura: 30, quando: mais(60).toISOString(), fonte: 'manifold' });
    expect(registrarManifold(fim, leitura(148), mais(70))).toBe(fim);
  });

  it('converte para a unidade do teste', () => {
    const emBar = marcarN2Inicio(SERVICO_VAZIO, { pressao: 10, temperatura: 30, quando: t0.toISOString(), fonte: 'manifold' }, 'bar', 1, 'baixa');
    const s = registrarManifold(emBar, { pBaixa: 145.04, pAlta: null, tBaixa: null, tAlta: null }, mais(0));
    expect(s.monitor[0][1]).toBeCloseTo(10, 1);
    expect(s.monitor[0][2]).toBeNull();
  });

  it('linha esperada usa a pinça do lado; extremos e texto', () => {
    let s = registrarManifold(inicio, leitura(150, 30), mais(0));
    s = registrarManifold(s, leitura(147.3, 25), mais(600));
    expect(esperadaNoPonto(s, s.monitor[1], 0)).toBeCloseTo(147.28, 1);
    expect(extremosN2(s)).toEqual({ menor: 147.3, maior: 150 });
    s = marcarN2Fim(s, { pressao: 147.3, temperatura: 25, quando: mais(600).toISOString(), fonte: 'manifold' });
    expect(lerServico(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(textoVacuo(s, 0).join('\n')).toContain('Acompanhado pelo manifold (lado de alta): 2 leituras, menor 147,3 psig, maior 150,0 psig');
  });
});
