import { describe, expect, it } from 'vitest';
import { lerCadastro, type Cadastro } from '../src/ui/cadastro';
import { lerLista } from '../src/ui/atendimentos';
import { alvoCerto, clientesPerto, desligarGravacao, ligarGravacao } from '../src/ui/visitaGps';

const cli = (id: string, posicao?: { lat: number; lon: number }) => ({ id, nome: id, telefone: '', endereco: '', criado: 'x', atualizado: 'x', ...(posicao && { posicao }) });
const aqui = { lat: -10, lon: -40, precisaoM: 20 };
const ctx = { fluido: 'R404A', perfil: 'ac_capilar', compressor: 'alternativo_scroll' as const, unidade: 'psig' as const, altitude: '0' };
let n = 0;
const id = () => `n${n++}`;

describe('cliente pelo GPS', () => {
  const cad: Cadastro = { clientes: [cli('perto', { lat: -10.0005, lon: -40 }), cli('longe', { lat: -10.01, lon: -40 }), cli('sem')], equipamentos: [] };

  it('liga sozinho só com um cliente perto e GPS preciso', () => {
    const perto = clientesPerto(cad, aqui);
    expect(perto.map((c) => c.id)).toEqual(['perto']);
    expect(alvoCerto(cad, perto, 20)?.clienteId).toBe('perto');
    expect(alvoCerto(cad, perto, 400)).toBeNull();
    expect(alvoCerto(cad, [cad.clientes[0], cad.clientes[1]], 20)).toBeNull();
  });

  it('cliente novo guarda a posição; a leitura seguinte entra na mesma visita', () => {
    const um = ligarGravacao([], cad, { clienteId: null, equipamentoId: null, nome: 'Novo' }, 'g1', ctx, aqui, 1000, id);
    expect(um.cadastro.clientes.at(-1)!.posicao).toEqual({ lat: -10, lon: -40 });
    const dois = ligarGravacao(um.atendimentos, um.cadastro, { clienteId: um.visita.clienteId!, equipamentoId: null, nome: 'Novo' }, 'g2', ctx, aqui, 2000, id);
    expect(dois.atendimentos).toHaveLength(1);
    expect(dois.visita.gravacoes).toEqual(['g1', 'g2']);
    expect(lerCadastro(JSON.stringify(dois.cadastro))).toEqual(dois.cadastro);
    expect(lerLista(JSON.stringify(dois.atendimentos))).toEqual(dois.atendimentos);
    expect(desligarGravacao(desligarGravacao(dois.atendimentos, 'g1'), 'g2')).toEqual([]);
  });

  it('não guarda posição imprecisa', () => {
    const r = ligarGravacao([], cad, { clienteId: 'sem', equipamentoId: null, nome: 'sem' }, 'g', ctx, { ...aqui, precisaoM: 500 }, 1000, id);
    expect(r.cadastro.clientes.find((c) => c.id === 'sem')!.posicao).toBeUndefined();
  });
});
