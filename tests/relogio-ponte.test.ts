import { describe, expect, it, vi } from 'vitest';

// Imita o plugin do Capacitor: um Proxy que devolve um método para QUALQUER nome, inclusive `then`.
// Se o objeto for devolvido direto de uma função async, o await nunca termina.
vi.mock('@capacitor/core', () => {
  const chamadas: string[] = [];
  const plugin = new Proxy({}, {
    get: (_, nome) => (..._a: unknown[]) => { chamadas.push(String(nome)); return new Promise(() => {}); },
  });
  return {
    Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true },
    registerPlugin: () => plugin,
    chamadas,
  };
});

describe('ponteRelogio', () => {
  it('termina de carregar mesmo com o Proxy do Capacitor (não trava no then)', async () => {
    const { ponteRelogio } = await import('../src/relogio/ponte');
    const tempo = new Promise((r) => setTimeout(() => r('travou'), 500));
    const r = await Promise.race([ponteRelogio().then((p) => (p ? 'ok' : 'null')), tempo]);
    expect(r).toBe('ok');
    const core = (await import('@capacitor/core')) as unknown as { chamadas: string[] };
    expect(core.chamadas).not.toContain('then');
  });
});
