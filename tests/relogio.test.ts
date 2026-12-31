import { describe, expect, it } from 'vitest';
import { pacoteRelogio, temInstrumento } from '../src/relogio/pacote';
import { escolherVersao } from '../src/relogio/versoes';
import type { SituacaoAoVivo } from '../src/bluetooth/manifoldAoVivo';
import type { SituacaoVacuometro } from '../src/bluetooth/vacuometroAoVivo';

const base = { quando: 1, erro: null, reconectando: false } as const;

describe('pacote de leituras para o relógio', () => {
  it('manda pressões em psi, pinças, saturação, SA e SR com uma casa', () => {
    const m: SituacaoAoVivo = { ...base, estado: 'lendo', aparelho: 'LMG-10W',
      leitura: { pBaixa: 118.64, pAlta: 336.2, tBaixa: 9.55, tAlta: 38.04, fluido: 'R410A' } };
    const p = pacoteRelogio(m, null, { fluido: 'R22', altitude: 0 }, 1000);
    expect(p.v).toBe(1);
    expect(p.t).toBe(1000);
    expect(p.manifold?.conectado).toBe(true);
    expect(p.manifold?.nome).toBe('LMG-10W');
    expect(p.manifold?.fluido).toMatch(/410A/);
    expect(p.manifold?.pBaixa).toBe(118.6);
    expect(p.manifold?.pAlta).toBe(336.2);
    expect(p.manifold?.tBaixa).toBe(9.6);
    // SA = pinça da baixa − saturação (orvalho), com uma casa.
    expect(p.manifold?.sa).toBeCloseTo(9.55 - p.manifold!.satBaixa!, 0);
    expect(p.manifold?.sr).toBeCloseTo(p.manifold!.satAlta! - 38.04, 0);
    expect(p.vacuometro).toBeUndefined();
    // Cabe folgado numa mensagem da Data Layer.
    expect(JSON.stringify(p).length).toBeLessThan(400);
  });

  it('sem sensor vira null (o relógio mostra --)', () => {
    const m: SituacaoAoVivo = { ...base, estado: 'lendo', aparelho: null,
      leitura: { pBaixa: 50, pAlta: null, tBaixa: null, tAlta: null, fluido: null } };
    const p = pacoteRelogio(m, null, { fluido: 'R404A', altitude: 0 }, 0);
    expect(p.manifold?.pAlta).toBeNull();
    expect(p.manifold?.sa).toBeNull();
    expect(p.manifold?.satAlta).toBeNull();
  });

  it('reconectando conta como ligado, mas sem números; parado não vai', () => {
    const m: SituacaoAoVivo = { ...base, estado: 'erro', reconectando: true, aparelho: 'LMG-10W', leitura: null };
    const v: SituacaoVacuometro = { ...base, quandoVacuo: 0, estado: 'parado', aparelho: null, leitura: null };
    const p = pacoteRelogio(m, v, { fluido: 'R410A', altitude: 0 }, 0);
    expect(p.manifold).toEqual({ conectado: true, nome: 'LMG-10W' });
    expect(p.vacuometro).toBeUndefined();
    expect(temInstrumento(m, v)).toBe(true);
    expect(temInstrumento(null, v)).toBe(false);
  });

  it('leitura velha (conexão muda) não vai ao relógio como se fosse ao vivo', () => {
    const m: SituacaoAoVivo = { ...base, quando: 1000, estado: 'lendo', aparelho: 'LMG-10W',
      leitura: { pBaixa: 118, pAlta: 336, tBaixa: 9, tAlta: 38, fluido: 'R410A' } };
    const v: SituacaoVacuometro = { ...base, quando: 1000, quandoVacuo: 1000, estado: 'lendo', aparelho: 'T552',
      leitura: { microns: 900, tAr: 30, tAgua: -16, deltaT: -46, bateria: 60 } };
    const fresco = pacoteRelogio(m, v, { fluido: 'R410A', altitude: 0 }, 5000);
    expect(fresco.manifold?.pBaixa).toBe(118);
    expect(fresco.vacuometro?.micron).toBe(900);
    const velho = pacoteRelogio(m, v, { fluido: 'R410A', altitude: 0 }, 6001);
    expect(velho.manifold).toEqual({ conectado: true, nome: 'LMG-10W' });
    expect(velho.vacuometro).toEqual({ conectado: true });
    // Só a temperatura do vacuômetro continua chegando: a pressão velha não vai.
    expect(pacoteRelogio(m, { ...v, quando: 6000 }, { fluido: 'R410A', altitude: 0 }, 6001).vacuometro).toEqual({ conectado: true });
  });

  it('vácuo em mícron inteiro', () => {
    const v: SituacaoVacuometro = { ...base, quandoVacuo: 0, estado: 'lendo', aparelho: 'T552',
      leitura: { microns: 1249.6, tAr: 30, tAgua: -16, deltaT: -46, bateria: 63.7 } };
    const p = pacoteRelogio(null, v, { fluido: 'R410A', altitude: 0 }, 0);
    expect(p.vacuometro).toEqual({ conectado: true, micron: 1250, bateria: 64 });
  });
});

describe('versão nova do relógio no GitHub', () => {
  const rel = (n: number, prerelease: boolean, apk = true) => ({
    tag_name: `relogio-${n}`, prerelease, draft: false,
    assets: apk ? [{ name: `Refrigeracao-Relogio-0.1.${n}.apk`, browser_download_url: `https://github.com/x/releases/download/relogio-${n}/a.apk` },
      { name: 'captura-sistema.png', browser_download_url: 'https://github.com/x/c.png' }] : [],
  });

  it('pega a mais nova da main e ignora as de teste e as do celular', () => {
    const lista = [{ tag_name: 'apk-80', assets: [{ name: 'Refrigeracao-0.1.80.apk', browser_download_url: 'https://x/a.apk' }] },
      rel(6, true), rel(5, false), rel(3, false)];
    expect(escolherVersao(lista, false)).toEqual({ codigo: 5, nome: '0.1.5', url: 'https://github.com/x/releases/download/relogio-5/a.apk', teste: false });
    expect(escolherVersao(lista, true)?.codigo).toBe(6);
    expect(escolherVersao(lista, true)?.teste).toBe(true);
  });

  it('sem APK ou resposta estranha: nada', () => {
    expect(escolherVersao([rel(9, false, false)], true)).toBeNull();
    expect(escolherVersao({ message: 'rate limit' }, true)).toBeNull();
  });
});

import { codigoValido, lerEndereco } from '../src/relogio/ponte';

describe('depuração sem fio: endereço e código do relógio', () => {
  it('lê IP:porta como o relógio mostra', () => {
    expect(lerEndereco('192.168.0.15:37123')).toEqual({ host: '192.168.0.15', porta: 37123 });
    expect(lerEndereco(' 10.0.0.2 : 5555 ')).toEqual({ host: '10.0.0.2', porta: 5555 });
    expect(lerEndereco('192.168.0.300:5555')).toBeNull();
    expect(lerEndereco('192,168,0,15:37123')).toEqual({ host: '192.168.0.15', porta: 37123 });
    expect(lerEndereco('192.168.0.15 37123')).toEqual({ host: '192.168.0.15', porta: 37123 });
    expect(lerEndereco('192.168.0.15')).toBeNull();
    expect(lerEndereco('relogio:5555')).toBeNull();
  });

  it('código de 6 números', () => {
    expect(codigoValido('482913')).toBe(true);
    expect(codigoValido(' 482913 ')).toBe(true);
    expect(codigoValido('48291')).toBe(false);
    expect(codigoValido('48a913')).toBe(false);
  });
});

import { intervaloEnvio, pelaInternet } from '../src/relogio/ponte';
import { pacoteRelogio as pacote2 } from '../src/relogio/pacote';

describe('relógio pela internet (4G ou Wi-Fi do relógio)', () => {
  it('só é internet quando entregou e nenhum estava perto', () => {
    expect(pelaInternet(1, 0)).toBe(true);
    expect(pelaInternet(1, 1)).toBe(false);
    expect(pelaInternet(0, 0)).toBe(false);
    expect(pelaInternet(1, undefined)).toBe(false); // APK antigo
  });

  it('manda mais devagar pela internet', () => {
    expect(intervaloEnvio(true, false, 0)).toBe(1000);
    expect(intervaloEnvio(true, true, 0)).toBe(2000);
    expect(intervaloEnvio(false, false, 0)).toBe(3000);
    expect(intervaloEnvio(false, true, 0)).toBe(6000);
    expect(intervaloEnvio(false, false, 5)).toBe(15000);
  });

  it('o pacote marca internet só quando é', () => {
    expect(pacote2(null, null, { fluido: 'R410A', altitude: 0 }, 1).internet).toBeUndefined();
    expect(pacote2(null, null, { fluido: 'R410A', altitude: 0 }, 1, true).internet).toBe(true);
  });
});
