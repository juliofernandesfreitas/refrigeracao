import { describe, expect, it } from 'vitest';
import { diaDoLink, horaDoLink, lerLinkVisita, limparTexto } from '../src/ui/linkProfundo';

const COMPLETO =
  'https://visita.app.local/nova?cliente=Padaria+Central&endereco=Rua+das+Flores+120&servico=Preventiva+split+12+mil&dia=08%2F12%2F2026&hora=14%3A00&obs=Falar+com+Joao%2C+levar+capacitor';

describe('link direto "Nova visita"', () => {
  it('lê o link completo', () => {
    expect(lerLinkVisita(COMPLETO)).toEqual({
      cliente: 'Padaria Central', endereco: 'Rua das Flores 120', servico: 'Preventiva split 12 mil',
      dia: '2026-12-08', hora: '14:00', obs: 'Falar com Joao, levar capacitor',
    });
  });

  it('campos ausentes ficam vazios e o link sem parâmetros ainda é válido', () => {
    expect(lerLinkVisita('https://visita.app.local/nova?cliente=Ana')).toEqual({
      cliente: 'Ana', endereco: '', servico: '', dia: '', hora: '', obs: '',
    });
    expect(lerLinkVisita('https://visita.app.local/nova')).toEqual({ cliente: '', endereco: '', servico: '', dia: '', hora: '', obs: '' });
    expect(lerLinkVisita('https://visita.app.local/nova/?cliente=')?.cliente).toBe('');
  });

  it('decodifica acentos, espaços e símbolos codificados', () => {
    const d = lerLinkVisita('https://visita.app.local/nova?cliente=Jos%C3%A9%20Concei%C3%A7%C3%A3o&endereco=Av.%20S%C3%A3o+Jo%C3%A3o%2C%20n%C2%BA%205&obs=%20%20caf%C3%A9%20%26%20p%C3%A3o%20%20');
    expect(d?.cliente).toBe('José Conceição');
    expect(d?.endereco).toBe('Av. São João, nº 5');
    expect(d?.obs).toBe('café & pão');
  });

  it('acentos decompostos viram forma composta e controles somem', () => {
    expect(limparTexto('José')).toBe('José');
    expect(limparTexto('a\r\nb\u0000c​  d')).toBe('a bc d');
  });

  it('corta o espaço das pontas e limita o tamanho', () => {
    expect(limparTexto('   oi   ')).toBe('oi');
    expect(limparTexto('x'.repeat(900))).toHaveLength(500);
  });

  it('data inválida ou vazia fica vazia (a tela mantém o dia atual)', () => {
    for (const dia of ['', '31/02/2026', '2026-12-08', '8-12-2026', '32/12/2026', '00/01/2026', 'abc', '08/13/2026', '08/12/26']) {
      expect(diaDoLink(dia)).toBe('');
    }
    expect(lerLinkVisita('https://visita.app.local/nova?dia=31%2F02%2F2026')?.dia).toBe('');
    expect(diaDoLink('8/1/2026')).toBe('2026-01-08');
    expect(diaDoLink('29/02/2028')).toBe('2028-02-29');
    expect(diaDoLink('29/02/2027')).toBe('');
  });

  it('hora inválida ou vazia fica vazia', () => {
    for (const h of ['', '25:00', '14:60', '1400', '14h', 'abc', '14:0', '-1:00']) expect(horaDoLink(h)).toBe('');
    expect(horaDoLink('14:00')).toBe('14:00');
    expect(horaDoLink('9:05')).toBe('09:05');
    expect(lerLinkVisita('https://visita.app.local/nova?hora=99%3A99')?.hora).toBe('');
  });

  it('nunca lança erro com entradas nulas ou estranhas', () => {
    expect(lerLinkVisita(null)).toBeNull();
    expect(lerLinkVisita(undefined)).toBeNull();
    expect(lerLinkVisita('')).toBeNull();
    expect(lerLinkVisita('não é url')).toBeNull();
    expect(lerLinkVisita('https://visita.app.local/nova?cliente=%E0%A4%A')?.cliente).toBeTypeOf('string');
    expect(limparTexto(null)).toBe('');
    expect(limparTexto(undefined)).toBe('');
  });

  it('aceita também o esquema próprio refrigeracao://nova', () => {
    expect(lerLinkVisita('refrigeracao://nova?cliente=Padaria+Central&hora=14%3A00')).toEqual({
      cliente: 'Padaria Central', endereco: '', servico: '', dia: '', hora: '14:00', obs: '',
    });
    expect(lerLinkVisita('refrigeracao://nova')?.cliente).toBe('');
    expect(lerLinkVisita('refrigeracao://outra?cliente=A')).toBeNull();
  });

  it('só aceita https, o host e o caminho combinados', () => {
    expect(lerLinkVisita('http://visita.app.local/nova')).toBeNull();
    expect(lerLinkVisita('https://outro.com/nova')).toBeNull();
    expect(lerLinkVisita('https://visita.app.local/outra')).toBeNull();
    expect(lerLinkVisita('https://visita.app.local/novaxyz')).toBeNull();
    expect(lerLinkVisita('HTTPS://VISITA.APP.LOCAL/nova?cliente=A')?.cliente).toBe('A');
  });
});
