import { describe, expect, it } from 'vitest';
import { lerBackup, montarBackup, nomeDoArquivo, restaurarBackup } from '../src/ui/backup';

function armazenamento(inicial: Record<string, string>) {
  const m = new Map(Object.entries(inicial));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
    mapa: m,
  };
}

describe('cópia dos dados', () => {
  it('leva só as chaves do app', () => {
    const arm = armazenamento({ 'refrigeracao.config.v1': '{"fluido":"R32"}', 'refrigeracao.tema.v1': 'clean', 'outro.app': 'x' });
    const b = montarBackup(arm, new Date('2026-12-04T20:00:00Z'));
    expect(Object.keys(b.dados).sort()).toEqual(['refrigeracao.config.v1', 'refrigeracao.tema.v1']);
    expect(b.criado).toBe('2026-12-04T20:00:00.000Z');
  });

  it('ida e volta restaura igual', () => {
    const origem = armazenamento({ 'refrigeracao.config.v1': '{"fluido":"R32"}' });
    const texto = JSON.stringify(montarBackup(origem));
    const destino = armazenamento({ 'refrigeracao.config.v1': '{"fluido":"R410A"}' });
    const b = lerBackup(texto)!;
    expect(restaurarBackup(destino, b)).toBe(1);
    expect(destino.getItem('refrigeracao.config.v1')).toBe('{"fluido":"R32"}');
  });

  it('recusa texto que não é cópia deste app e ignora chaves de fora', () => {
    expect(lerBackup('oi')).toBeNull();
    expect(lerBackup('{"tipo":"outro","dados":{}}')).toBeNull();
    expect(lerBackup('{"tipo":"refrigeracao-backup","dados":{"outro.app":"x"}}')).toBeNull();
    const b = lerBackup('{"tipo":"refrigeracao-backup","dados":{"outro.app":"x","refrigeracao.tema.v1":"claro","refrigeracao.n":3}}');
    expect(b?.dados).toEqual({ 'refrigeracao.tema.v1': 'claro' });
  });

  it('nome do arquivo com a data', () => {
    expect(nomeDoArquivo(new Date(2026, 11, 4, 20, 0))).toBe('refrigeracao-dados-2026-12-04.json');
  });
});
