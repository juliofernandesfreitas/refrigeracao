import { describe, expect, it } from 'vitest';
import { Diario } from '../src/transmissao/registro';

const T = 1_800_000_000_000;
/** Um segundo por vez, com o que chegou em cada um. */
function rodar(d: Diario, de: number, ate: number, o: { nova?: boolean; confirma?: boolean; ligado?: boolean } = {}) {
  for (let s = de; s <= ate; s++) { d.olhar({ nova: o.nova ?? true, ligado: o.ligado ?? true }, T + s * 1000); if (o.confirma ?? true) d.confirmou(T + s * 1000); }
}
const textos = (d: Diario) => d.ver().map((l) => l.texto);

describe('diário da transmissão', () => {
  it('tudo certo: não escreve nada', () => {
    const d = new Diario(); d.comecou(T); rodar(d, 1, 600);
    expect(textos(d)).toEqual([]);
  });
  it('app segurado pelo Android: culpa só o app, com o tempo', () => {
    const d = new Diario(); d.comecou(T); rodar(d, 1, 10); rodar(d, 190, 220);
    expect(textos(d)).toEqual(['O Android segurou o app por 3 min 0 s']);
  });
  it('Bluetooth parado com o app andando', () => {
    const d = new Diario(); d.comecou(T); rodar(d, 1, 10); rodar(d, 11, 40, { nova: false }); rodar(d, 41, 45);
    expect(textos(d)).toEqual(['Parou de chegar leitura do Bluetooth', 'Leituras do Bluetooth voltaram depois de 31 s']);
  });
  it('internet parada com as leituras chegando', () => {
    const d = new Diario(); d.comecou(T); rodar(d, 1, 10); rodar(d, 11, 60, { confirma: false }); rodar(d, 61, 70);
    expect(textos(d)).toEqual(['A internet parou de confirmar os envios', 'A internet voltou depois de 51 s']);
  });
  it('sem instrumento ligado não reclama de leitura nem do sinal de vida a cada 10 s', () => {
    const d = new Diario(); d.comecou(T);
    for (let s = 1; s <= 120; s++) { d.olhar({ nova: false, ligado: false }, T + s * 1000); if (s % 10 === 0) d.confirmou(T + s * 1000); }
    expect(textos(d)).toEqual([]);
  });
  it('guarda as últimas 200 linhas', () => {
    const d = new Diario(); for (let i = 0; i < 250; i++) d.anotar(`x${i}`, T);
    expect(d.ver()).toHaveLength(200); expect(textos(d)[0]).toBe('x50');
  });
});
