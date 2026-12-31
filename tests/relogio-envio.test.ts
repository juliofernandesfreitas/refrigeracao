import { expect, it, vi } from 'vitest';

const falso = vi.hoisted(() => ({
  soltar: [] as (() => void)[], pacotes: [] as string[], ligado: [] as boolean[], servico: [] as string[], comando: (_: { json: string }) => {},
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true },
  registerPlugin: (nome: string) => nome === 'SegundoPlano'
    ? { ligar: async () => { falso.servico.push('ligar'); }, desligar: async () => { falso.servico.push('desligar'); } }
    : {
      recebeComandos: async () => {},
      addListener: async (evento: string, f: typeof falso.comando) => { if (evento === 'comando') falso.comando = f; },
      enviarLeituras: ({ json, ligado }: { json: string; ligado: boolean }) => new Promise((ok) => {
        falso.pacotes.push(json); falso.ligado.push(ligado);
        falso.soltar.push(() => ok({ enviados: 1, perto: 1 }));
      }),
    },
}));

it('comando no meio de um envio é respondido logo depois, e o teste segura o app vivo sem instrumento', async () => {
  vi.useFakeTimers();
  const { iniciarPonteRelogio } = await import('../src/relogio/ponte');
  iniciarPonteRelogio(() => ({ fluido: 'R410A', altitude: 0 }));
  await vi.advanceTimersByTimeAsync(1000);
  expect(falso.pacotes).toHaveLength(1);

  const cmd = (id: string, acao: string) => falso.comando({ json: JSON.stringify({
    id, t: Date.now(), tipo: 'teste', teste: 'vacuo', acao,
    ajustes: { alertasAtivos: true, hpMax: 450, lpMin: 20, shMin: 3, shMax: 15, scMin: 2, scMax: 12, estanqLimite: 5, estanqDuracaoMin: 15, estanqLado: 'HP', vacuoMeta: 500, vacuoRegressivo: false, vacuoDuracaoMin: 30 },
  }) });
  cmd('k1', 'iniciar');
  expect(falso.pacotes).toHaveLength(1);
  falso.soltar[0]();
  await vi.advanceTimersByTimeAsync(0); // sem esperar o temporizador, que o Android adia com a tela apagada
  expect(JSON.parse(falso.pacotes[1]).testes.ultimoComando).toEqual({ id: 'k1', ok: true });
  // Sem instrumento nem teste, o celular não abre conexão com o servidor à toa.
  expect(falso.ligado).toEqual([false, true]);
  expect(falso.servico).toEqual(['ligar']);

  cmd('k2', 'zerar');
  expect(falso.servico).toEqual(['ligar', 'desligar']);
  vi.useRealTimers();
});
