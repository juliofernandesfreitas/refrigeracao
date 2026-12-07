import { describe, expect, it } from 'vitest';
import { entendeuAlgo, interpretarDitado } from '../src/ui/ditado';

// Terça-feira, 8/12/2026.
const HOJE = new Date(2026, 11, 8, 10, 0);
const vazio = { cliente: '', endereco: '', servico: '', dia: '', hora: '', obs: '' };

describe('visita por voz', () => {
  it('frase completa com rótulos, dia e hora', () => {
    expect(interpretarDitado('cliente Padaria Central endereço Rua das Flores 120 serviço preventiva split 12 mil amanhã às 14 horas observação falar com João', HOJE)).toEqual({
      cliente: 'Padaria Central', endereco: 'Rua das Flores 120', servico: 'preventiva split 12 mil',
      dia: '2026-12-09', hora: '14:00', obs: 'falar com João',
    });
  });

  it('sem rótulo, o começo da frase é o cliente', () => {
    const d = interpretarDitado('Agendar nova visita para Padaria Central hoje às 9 e meia', HOJE);
    expect(d.cliente).toBe('Padaria Central');
    expect(d.dia).toBe('2026-12-08');
    expect(d.hora).toBe('09:30');
  });

  it('entende horas faladas de vários jeitos', () => {
    expect(interpretarDitado('cliente A às 14:30', HOJE).hora).toBe('14:30');
    expect(interpretarDitado('cliente A 14h30', HOJE).hora).toBe('14:30');
    expect(interpretarDitado('cliente A às 2 da tarde', HOJE).hora).toBe('14:00');
    expect(interpretarDitado('cliente A às 8 da manhã', HOJE).hora).toBe('08:00');
    expect(interpretarDitado('cliente A ao meio-dia', HOJE).hora).toBe('12:00');
    expect(interpretarDitado('cliente A às 25 horas', HOJE).hora).toBe('');
  });

  it('entende dias falados', () => {
    expect(interpretarDitado('cliente A depois de amanhã', HOJE).dia).toBe('2026-12-10');
    expect(interpretarDitado('cliente A dia 20', HOJE).dia).toBe('2026-12-20');
    expect(interpretarDitado('cliente A dia 3', HOJE).dia).toBe('2027-01-03');
    expect(interpretarDitado('cliente A dia 15 de março', HOJE).dia).toBe('2027-03-15');
    expect(interpretarDitado('cliente A 10/12', HOJE).dia).toBe('2026-12-10');
    expect(interpretarDitado('cliente A na sexta-feira', HOJE).dia).toBe('2026-12-11');
    expect(interpretarDitado('cliente A na terça', HOJE).dia).toBe('2026-12-15');
    expect(interpretarDitado('cliente A dia 31 de fevereiro', HOJE).dia).toBe('');
  });

  it('"12 mil" do serviço não vira hora', () => {
    const d = interpretarDitado('serviço split 12 mil btus', HOJE);
    expect(d.servico).toBe('split 12 mil btus');
    expect(d.hora).toBe('');
  });

  it('vazio, nulo ou ininteligível não dá erro', () => {
    expect(interpretarDitado('', HOJE)).toEqual(vazio);
    expect(interpretarDitado(null, HOJE)).toEqual(vazio);
    expect(interpretarDitado(undefined, HOJE)).toEqual(vazio);
    expect(entendeuAlgo(vazio)).toBe(false);
    expect(entendeuAlgo(interpretarDitado('cliente Ana', HOJE))).toBe(true);
  });
});
