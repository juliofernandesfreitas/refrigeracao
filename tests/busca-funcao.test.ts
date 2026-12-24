import { describe, expect, it } from 'vitest';
import { FAIXAS_DA_BUSCA, buscarFuncao, resumoDaLeitura } from '../src/bluetooth/buscaFuncao';
import { TECLAS, lerQuadros, montarQuadro } from '../src/bluetooth/cms061';

const leitura = (funcao: number, contagem = 0) => lerQuadros(montarQuadro({ funcao, contagem, casas: 2 }))[0];

/** Alicate que troca para tensão no código dado e cai em outro. */
function cenario(op: { troca?: number; cai?: number } = {}) {
  let funcao = 3, ligado = true, n = 0;
  const enviados: number[] = [];
  return {
    enviados,
    enviar: async (c: number) => { enviados.push(c); if (c === op.troca) funcao = 1; if (c === op.cai) ligado = false; return true; },
    ler: () => (ligado ? leitura(funcao, n++) : null),
    esperar: async () => {},
  };
}

describe('busca do comando que troca a função', () => {
  it('as partes vão do 15 ao FF sem buraco e não repetem as teclas conhecidas', () => {
    const todos = FAIXAS_DA_BUSCA.flatMap(([de, ate]) => Array.from({ length: ate - de + 1 }, (_, i) => de + i));
    expect(todos).toEqual(Array.from({ length: 0x100 - 0x15 }, (_, i) => 0x15 + i));
    expect(TECLAS.some((t) => todos.includes(t.codigo))).toBe(false);
  });
  it('para no código que mudou a função, sem mandar o seguinte', async () => {
    const c = cenario({ troca: 0x18 });
    expect(await buscarFuncao({ de: 0x15, ate: 0x3f, ...c })).toEqual({ fim: 'mudou', codigo: 0x18, antes: 'Corrente AC AUTO', depois: 'Tensão AC AUTO' });
    expect(c.enviados).toEqual([0x15, 0x16, 0x17, 0x18]);
  });
  it('número variando não conta como mudança', async () => {
    expect(await buscarFuncao({ de: 0x15, ate: 0x20, ...cenario() })).toEqual({ fim: 'nada' });
  });
  it('para quando a conexão cai ou o técnico manda parar', async () => {
    expect(await buscarFuncao({ de: 0x15, ate: 0x20, ...cenario({ cai: 0x16 }) })).toEqual({ fim: 'caiu', codigo: 0x16 });
    const c = cenario();
    expect(await buscarFuncao({ de: 0x15, ate: 0x20, ...c, parar: () => c.enviados.length === 2 })).toEqual({ fim: 'parou', codigo: 0x17 });
  });
  it('resumo sem leitura', () => { expect(resumoDaLeitura(null)).toBe('sem leitura'); });
});
