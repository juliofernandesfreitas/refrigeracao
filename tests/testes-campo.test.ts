import { describe, expect, it } from 'vitest';
import { TestesCampo, type AjustesTestes, type LeituraCampo, type NomeTeste } from '../src/core/testesCampo';

const AJUSTES: AjustesTestes = {
  alertasAtivos: true, hpMax: 450, lpMin: 20, shMin: 3, shMax: 15, scMin: 2, scMax: 12,
  estanqLimite: 5, estanqDuracaoMin: 1, estanqLado: 'HP',
  vacuoMeta: 500, vacuoRegressivo: true, vacuoDuracaoMin: 1,
};
const T0 = 1_800_000_000_000;
const novo = (a: Partial<AjustesTestes> = {}, guardado?: string) => new TestesCampo({ ...AJUSTES, ...a }, guardado);

/** Uma leitura por segundo, de `de` a `ate` (s depois de T0), como no aparelho. */
function ler(t: TestesCampo, de: number, ate: number, valor: Partial<LeituraCampo> | ((s: number) => Partial<LeituraCampo>)) {
  for (let s = de; s <= ate; s++) {
    t.leitura(typeof valor === 'function' ? valor(s) : valor, T0 + s * 1000);
    t.tique(T0 + s * 1000);
  }
}
/** Só o relógio anda, sem leitura. */
function esperar(t: TestesCampo, de: number, ate: number) { for (let s = de; s <= ate; s++) t.tique(T0 + s * 1000); }
const estado = (t: TestesCampo, n: NomeTeste, s: number) => t.situacao(n, T0 + s * 1000).estado;
const chaves = (t: TestesCampo) => t.eventos().map((e) => e.chave);

function comecar(t: TestesCampo, n: NomeTeste, l: Partial<LeituraCampo>) {
  t.leitura(l, T0);
  expect(t.agir(n, 'iniciar', T0)).toEqual({ ok: true });
}

describe('estanqueidade', () => {
  it('aprova quando a queda fica dentro do limite', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 59, { hp: 298 });
    expect(estado(t, 'estanqueidade', 59)).toBe('rodando');
    ler(t, 60, 60, { hp: 298 });
    expect(t.situacao('estanqueidade', T0 + 90_000)).toMatchObject({ estado: 'aprovado', inicial: 300, atual: 298, decorridoMs: 60_000, falhas: 0, inicio: T0 });
    expect(t.eventos()[0]).toMatchObject({ chave: 'estanq.fim', nivel: 'Ok', titulo: 'Estanqueidade aprovada', detalhe: 'ΔP: -2,0 psi' });
  });

  it('reprova quando a queda passa do limite e avisa a queda uma vez só', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 60, { hp: 290 });
    expect(estado(t, 'estanqueidade', 60)).toBe('reprovado');
    expect(chaves(t)).toEqual(['estanq.fim', 'estanq.queda']);
    expect(t.eventos()[0]).toMatchObject({ nivel: 'Perigo', titulo: 'Estanqueidade reprovada' });
  });

  it('não começa sem leitura nos últimos 5 s', () => {
    const t = novo();
    expect(t.agir('estanqueidade', 'iniciar', T0).ok).toBe(false);
    t.leitura({ hp: 300 }, T0);
    expect(t.agir('estanqueidade', 'iniciar', T0 + 5001).ok).toBe(false);
    expect(t.situacao('estanqueidade', T0 + 5001).estado).toBe('pronto');
    expect(t.agir('estanqueidade', 'iniciar', T0 + 5000).ok).toBe(true);
  });

  it('não começa quando o instrumento está ligado sem valor', () => {
    const t = novo();
    t.leitura({ hp: 300 }, T0);
    t.leitura({ hp: null }, T0 + 1000);
    expect(t.agir('estanqueidade', 'iniciar', T0 + 1000).ok).toBe(false);
  });

  it('buraco de 5 s não é falha', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 20, { hp: 300 });
    ler(t, 25, 60, { hp: 300 });
    expect(t.situacao('estanqueidade', T0 + 60_000)).toMatchObject({ estado: 'aprovado', falhas: 0, falhaMs: 0 });
  });

  it('falha de 10 % exatos ainda aprova', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 20, { hp: 300 });
    esperar(t, 21, 25);
    ler(t, 26, 60, { hp: 300 });
    expect(t.situacao('estanqueidade', T0 + 60_000)).toMatchObject({ estado: 'aprovado', falhas: 1, falhaMs: 6000 });
  });

  it('falha acima de 10 % é inconclusivo', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 20, { hp: 300 });
    ler(t, 27, 60, { hp: 300 });
    expect(t.situacao('estanqueidade', T0 + 60_000)).toMatchObject({ estado: 'inconclusivo', maiorFalhaMs: 7000 });
    expect(t.eventos()[0]).toMatchObject({ chave: 'estanq.inconclusivo', nivel: 'Aviso', titulo: 'Teste inconclusivo', detalhe: 'Faltou leitura por 7 s' });
  });

  it('falha acima de 10 % com queda comprovada é reprovado', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 20, { hp: 300 });
    ler(t, 40, 60, { hp: 280 });
    expect(estado(t, 'estanqueidade', 60)).toBe('reprovado');
  });

  it('sem leitura no fim, espera e julga com a que voltar em até 2 min', () => {
    const t = novo({ estanqDuracaoMin: 30 });
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 1794, { hp: 299 });
    esperar(t, 1795, 1859);
    expect(estado(t, 'estanqueidade', 1859)).toBe('rodando');
    expect(t.situacao('estanqueidade', T0 + 1_859_000)).toMatchObject({ semLeitura: true, decorridoMs: 1_800_000 });
    ler(t, 1860, 1860, { hp: 299 });
    expect(estado(t, 'estanqueidade', 1860)).toBe('aprovado');
  });

  it('sem leitura por 2 min depois do fim é inconclusivo', () => {
    const t = novo({ estanqDuracaoMin: 30 });
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 1794, { hp: 299 });
    esperar(t, 1795, 1919);
    expect(estado(t, 'estanqueidade', 1919)).toBe('rodando');
    esperar(t, 1920, 1920);
    expect(estado(t, 'estanqueidade', 1920)).toBe('inconclusivo');
  });

  it('sinal perdido depois de a queda já ter passado do limite é reprovado', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 30, { hp: 280 });
    esperar(t, 31, 180);
    expect(estado(t, 'estanqueidade', 180)).toBe('reprovado');
  });

  it('instrumento ligado sem o valor conta como falha', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 60, (s) => ({ hp: s > 20 && s < 28 ? null : 300 }));
    expect(estado(t, 'estanqueidade', 60)).toBe('inconclusivo');
  });

  it('a pausa não conta como falha nem como tempo', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 30, { hp: 300 });
    expect(t.agir('estanqueidade', 'pausar', T0 + 30_000).ok).toBe(true);
    esperar(t, 31, 629);
    expect(t.situacao('estanqueidade', T0 + 629_000)).toMatchObject({ estado: 'pausado', decorridoMs: 30_000, semLeitura: false });
    expect(t.agir('estanqueidade', 'retomar', T0 + 630_000).ok).toBe(true);
    ler(t, 631, 659, { hp: 300 });
    expect(estado(t, 'estanqueidade', 659)).toBe('rodando');
    ler(t, 660, 660, { hp: 300 });
    expect(t.situacao('estanqueidade', T0 + 660_000)).toMatchObject({ estado: 'aprovado', falhas: 0 });
  });

  it('retomar sem o instrumento não aprova com a leitura de antes da pausa', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 58, { hp: 300 });
    t.agir('estanqueidade', 'pausar', T0 + 58_000);
    t.agir('estanqueidade', 'retomar', T0 + 600_000);
    esperar(t, 601, 604);
    expect(estado(t, 'estanqueidade', 604)).toBe('rodando');
  });

  it('trocar o lado no meio não mistura as pressões', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300, lp: 80 });
    t.mudarAjustes({ ...AJUSTES, estanqLado: 'LP' });
    ler(t, 1, 60, { hp: 299, lp: 80 });
    expect(t.situacao('estanqueidade', T0 + 60_000)).toMatchObject({ estado: 'aprovado', atual: 299 });
  });

  it('zerar volta para pronto; iniciar de novo com o teste andando é recusado', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    expect(t.agir('estanqueidade', 'iniciar', T0 + 1000).ok).toBe(false);
    expect(t.algumRodando()).toBe(true);
    expect(t.agir('estanqueidade', 'zerar', T0 + 2000).ok).toBe(true);
    expect(t.situacao('estanqueidade', T0 + 2000)).toMatchObject({ estado: 'pronto', inicial: null, atual: null, decorridoMs: 0, inicio: null });
    expect(t.algumRodando()).toBe(false);
  });
});

describe('vácuo', () => {
  it('regressivo aprova na meta e reprova acima dela', () => {
    const a = novo();
    comecar(a, 'vacuo', { micron: 900 });
    ler(a, 1, 60, { micron: 450 });
    expect(estado(a, 'vacuo', 60)).toBe('aprovado');
    expect(a.eventos()[0]).toMatchObject({ chave: 'vacuo.fim', nivel: 'Ok', titulo: 'Evacuação concluída', detalhe: '450 mícron · meta 500' });
    expect(chaves(a)).toEqual(['vacuo.fim', 'vacuo.meta']);

    const b = novo();
    comecar(b, 'vacuo', { micron: 900 });
    ler(b, 1, 60, { micron: 900 });
    expect(estado(b, 'vacuo', 60)).toBe('reprovado');
    expect(b.eventos()[0]).toMatchObject({ chave: 'vacuo.fim', nivel: 'Aviso' });
  });

  it('leitura velha acima da meta não comprova nada: inconclusivo', () => {
    const t = novo();
    comecar(t, 'vacuo', { micron: 900 });
    ler(t, 1, 30, { micron: 900 });
    esperar(t, 31, 180);
    expect(estado(t, 'vacuo', 180)).toBe('inconclusivo');
    expect(t.eventos()[0].chave).toBe('vacuo.inconclusivo');
  });

  it('progressivo não termina sozinho, nem sem leitura', () => {
    const t = novo({ vacuoRegressivo: false });
    comecar(t, 'vacuo', { micron: 900 });
    ler(t, 1, 100, { micron: 450 });
    esperar(t, 101, 400);
    expect(t.situacao('vacuo', T0 + 400_000)).toMatchObject({ estado: 'rodando', decorridoMs: 400_000 });
  });
});

describe('app fechado e reaberto', () => {
  it('continua o teste e soma o tempo fechado como falha', () => {
    const t = novo({ estanqDuracaoMin: 30 });
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 60, { hp: 300 });
    const u = novo({ estanqDuracaoMin: 30 }, t.guardar());
    expect(estado(u, 'estanqueidade', 100)).toBe('rodando');
    u.leitura({ hp: 300 }, T0 + 100_000);
    expect(u.situacao('estanqueidade', T0 + 100_000)).toMatchObject({ estado: 'rodando', falhas: 1, falhaMs: 40_000, inicial: 300, decorridoMs: 100_000 });
  });

  it('reaberto 1 h depois do fim: inconclusivo, com ou sem leitura nova', () => {
    const t = novo();
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 30, { hp: 300 });
    const semLeitura = novo({}, t.guardar());
    semLeitura.tique(T0 + 3_600_000);
    expect(estado(semLeitura, 'estanqueidade', 3600)).toBe('inconclusivo');
    const comLeitura = novo({}, t.guardar());
    comLeitura.leitura({ hp: 300 }, T0 + 3_600_000);
    expect(estado(comLeitura, 'estanqueidade', 3600)).toBe('inconclusivo');
  });

  it('guarda os eventos; o alarme que continua depois de reabrir avisa de novo', () => {
    const t = novo({ hpMax: 350 });
    t.leitura({ hp: 360 }, T0);
    const u = novo({ hpMax: 350 }, t.guardar());
    expect(u.eventos()).toEqual(t.eventos());
    // Sem saber o que houve com o app fechado, calar seria pior que repetir.
    u.leitura({ hp: 480 }, T0 + 3_600_000);
    expect(u.eventos().map((e) => e.detalhe)).toEqual(['480,0 psi', '360,0 psi']);
  });

  it.each(['', '{', 'null', '[]', '{"testes":{"estanqueidade":{"estado":"rodando"}}}', '{"testes":7,"eventos":"x","ativas":3}'])('guardado estragado (%s) começa pronto', (g) => {
    const t = novo({}, g);
    t.tique(T0);
    for (const n of ['estanqueidade', 'vacuo'] as const) expect(t.situacao(n, T0).estado).toBe('pronto');
    expect(t.eventos()).toEqual([]);
  });
});

describe('alertas', () => {
  it('avisa ao entrar na condição, uma vez, e de novo depois de sair', () => {
    const t = novo({ hpMax: 350 });
    t.leitura({ hp: 360 }, T0);
    t.leitura({ hp: 365 }, T0 + 1000);
    expect(t.eventos()).toHaveLength(1);
    expect(t.eventos()[0]).toMatchObject({ chave: 'hpMax', nivel: 'Perigo', titulo: 'Pressão alta (HP)', detalhe: '360,0 psi', valor: '360,0 psi', limite: 'limite: 350,0', momento: T0 });
    t.leitura({ hp: 300 }, T0 + 2000);
    t.leitura({ hp: 400 }, T0 + 61_000);
    const [b, a] = t.eventos();
    expect(t.eventos()).toHaveLength(2);
    expect(b.id).not.toBe(a.id);
  });

  it('desligado não avisa; guarda só os 10 mais novos', () => {
    const t = novo({ hpMax: 350, alertasAtivos: false });
    t.leitura({ hp: 360 }, T0);
    expect(t.eventos()).toEqual([]);
    t.mudarAjustes({ ...AJUSTES, hpMax: 350 });
    for (let i = 0; i < 24; i++) t.leitura({ hp: i % 2 ? 300 : 360 }, T0 + i * 60_000);
    expect(t.eventos()).toHaveLength(10);
    expect(t.eventos()[0].momento).toBe(T0 + 22 * 60_000);
  });

  it('leitura tremendo em cima do limite avisa uma vez só', () => {
    const t = novo();
    for (let s = 0; s < 300; s++) t.leitura({ hp: s % 2 ? 450 : 450.1, sh: s % 2 ? 15.4 : 14.8 }, T0 + s * 1000);
    expect(chaves(t).sort()).toEqual(['hpMax', 'shMax']);
  });

  it('oscilando muito, avisa no máximo uma vez por minuto, e não esquece o que continua fora', () => {
    const t = novo();
    for (let s = 0; s < 180; s++) t.leitura({ sh: s % 4 < 2 ? 18 : 12 }, T0 + s * 1000);
    expect(t.eventos()).toHaveLength(3);
    const u = novo();
    u.leitura({ hp: 460 }, T0);
    u.leitura({ hp: 300 }, T0 + 1000);
    for (let s = 2; s <= 70; s++) u.leitura({ hp: 470 }, T0 + s * 1000);
    expect(u.eventos().map((e) => e.momento)).toEqual([T0 + 60_000, T0]);
  });

  it('alarme não empurra para fora o resultado do teste', () => {
    const t = novo({ hpMax: 350 });
    comecar(t, 'estanqueidade', { hp: 300 });
    ler(t, 1, 60, { hp: 300 });
    for (let i = 0; i < 40; i++) t.leitura({ hp: i % 2 ? 300 : 360 }, T0 + 120_000 + i * 60_000);
    expect(t.eventos()).toHaveLength(10);
    expect(chaves(t).at(-1)).toBe('estanq.fim');
  });

  it('superaquecimento leva a sigla', () => {
    const t = novo();
    t.leitura({ sh: 1.5, sc: null }, T0);
    expect(t.eventos()[0]).toMatchObject({ chave: 'shMin', nivel: 'Aviso', titulo: 'Superaquecimento baixo', detalhe: 'SH: 1,5 K', limite: 'mín.: 3,0' });
  });
});
