import { describe, expect, it } from 'vitest';
import { FERRAMENTAS, FICHAS_MEDIR, FICHAS_SERVICOS, tituloDaTela, type Tela } from '../src/ui/manifold/telas';
import { FUNCOES, limpo, lugarDa, noLugar, type AcoesModos, type Letra } from '../src/ui/modos/funcoes';

/** Aciona todas as funções e guarda aonde cada uma leva. */
function destinos() {
  const d = new Set<string>(), nada = (n: string) => () => { d.add(n); };
  const a: AcoesModos = {
    abrir: (t) => { d.add(t); }, lugar: (l) => { d.add(`${l.aba}:${l.medir ?? l.servicos ?? ''}`); },
    resultado: nada('resultado'), equipamento: nada('equipamento'), fluido: nada('fluido'), salvar: nada('salvar'), relatar: nada('relatar'), ficha: nada('ficha'), pausar: nada('pausar'),
  };
  for (const f of FUNCOES) f.ir(a);
  return d;
}

describe('funções no tema Modos', () => {
  it('toda ferramenta do app tem caminho', () => {
    const d = destinos();
    expect(FERRAMENTAS.map((f) => f.id).filter((id) => !d.has(id) && !d.has(`medir:${id}`))).toEqual([]);
  });
  it('toda ficha de Medir e de Serviços tem caminho', () => {
    const d = destinos();
    expect(FICHAS_MEDIR.map((f) => `medir:${f.id}`).filter((x) => !d.has(x))).toEqual([]);
    expect(FICHAS_SERVICOS.map((f) => `servicos:${f.id}`).filter((x) => !d.has(x))).toEqual([]);
  });
  it('as telas pedidas existem e têm título', () => {
    for (const x of destinos()) if (!x.includes(':') && !['resultado', 'equipamento', 'salvar', 'relatar'].includes(x)) expect(tituloDaTela(x as Tela), x).toBeTruthy();
  });
  it('os nomes não se repetem e cada função tem um lugar em cada modo', () => {
    expect(new Set(FUNCOES.map((f) => f.nome)).size).toBe(FUNCOES.length);
    for (const l of ['a', 'c', 'd', 'e', 'h', 'i'] as Letra[]) { const lugares = new Set(FUNCOES.map((f) => lugarDa(f, l))); expect([...lugares].every(Boolean)).toBe(true); expect([...lugares].flatMap((x) => noLugar(l, x))).toHaveLength(FUNCOES.length); }
  });
  it('a busca ignora acento e maiúscula', () => expect(limpo('Válvula de Expansão')).toBe('valvula de expansao'));
});
