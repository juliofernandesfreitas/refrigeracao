import { describe, expect, it } from 'vitest';
import {
  CHAVE_CADASTRO, adicionarEquipamento, clientePeloNome, correspondeBusca, etiquetaEquipamento, lerCadastro, mesclarCadastro, nomeEquipamento,
  ordenarEquipamentos, type Cadastro,
} from '../src/ui/cadastro';
import { atendimentosDoEquipamento, lerLista, retratoDoAtendimento, type Atendimento } from '../src/ui/atendimentos';
import { lerBackup, montarBackup, restaurarBackup } from '../src/ui/backup';

const ctx = { fluido: 'R410A', perfil: 'ac_capilar', compressor: 'alternativo_scroll' as const, unidade: 'psig' as const, altitude: '0' };
const novo = { cliente: 'Padaria Central', local: 'Câmara 2', marca: 'Samsung', modelo: 'AR12', serie: 'SN123', perfil: 'ac_capilar', fluido: 'R410A' };
const VAZIO: Cadastro = { clientes: [], equipamentos: [] };

function at(id: string, criado: string, extra: Partial<Atendimento> = {}): Atendimento {
  return {
    id, criado, atualizado: criado, local: '', obs: '', contexto: ctx,
    leituras: { pBaixa: '118', tSuccao: '12', pAlta: '330', tLiquido: '38', corrente: '8,5' },
    estatica: { pressao: '', temperatura: '' }, resumo: { sa: 6, rotuloSA: 'Superaquecimento', sr: 7, falha: null, normal: true }, resumoEstatica: null, ...extra,
  };
}

describe('cadastro de clientes e equipamentos', () => {
  it('cadastro vazio ou estragado vira vazio', () => {
    expect(lerCadastro(null)).toEqual(VAZIO);
    expect(lerCadastro('{')).toEqual(VAZIO);
    expect(lerCadastro('{"clientes":[1],"equipamentos":[{"x":1}]}')).toEqual(VAZIO);
  });

  it('cadastra o aparelho e o cliente na hora, e reaproveita o cliente de mesmo nome', () => {
    const a = adicionarEquipamento(VAZIO, novo, 'e1', '2026-12-07T10:00:00Z', 'c1');
    expect(a.cadastro.clientes).toHaveLength(1);
    expect(a.equipamento.clienteId).toBe('c1');
    const b = adicionarEquipamento(a.cadastro, { ...novo, local: 'Salão', serie: 'SN999' }, 'e2', '2026-12-07T11:00:00Z', 'c2');
    expect(b.cadastro.clientes).toHaveLength(1);
    expect(b.equipamento.clienteId).toBe('c1');
    expect(b.cadastro.equipamentos).toHaveLength(2);
    expect(clientePeloNome(b.cadastro, '  padaria central ')?.id).toBe('c1');
  });

  it('aparelho sem cliente fica sem vínculo; nome e etiqueta têm alternativas', () => {
    const { cadastro, equipamento } = adicionarEquipamento(VAZIO, { ...novo, cliente: '', marca: '', modelo: '', local: '' }, 'e1', 'x', 'c1');
    expect(equipamento.clienteId).toBeNull();
    expect(cadastro.clientes).toEqual([]);
    expect(nomeEquipamento(equipamento)).toBe('SN123');
    expect(etiquetaEquipamento(cadastro, equipamento)).toBe('SN123');
    expect(nomeEquipamento({ marca: '', modelo: '', serie: '' })).toBe('Equipamento sem identificação');
  });

  it('ida e volta pelo texto guardado não perde nada, e a busca acha por cliente, modelo ou série', () => {
    const { cadastro, equipamento } = adicionarEquipamento(VAZIO, novo, 'e1', '2026-12-07T10:00:00Z', 'c1');
    expect(lerCadastro(JSON.stringify(cadastro))).toEqual(cadastro);
    expect(correspondeBusca(cadastro, equipamento, 'padaria ar12')).toBe(true);
    expect(correspondeBusca(cadastro, equipamento, 'sn123')).toBe(true);
    expect(correspondeBusca(cadastro, equipamento, 'lg')).toBe(false);
    expect(ordenarEquipamentos(cadastro)).toHaveLength(1);
  });

  it('juntar dois cadastros fica com a versão mais nova de cada registro', () => {
    const a = adicionarEquipamento(VAZIO, novo, 'e1', '2026-12-07T10:00:00Z', 'c1').cadastro;
    const editado: Cadastro = { ...a, equipamentos: [{ ...a.equipamentos[0], modelo: 'NOVO', atualizado: '2026-12-08T10:00:00Z' }] };
    const outro = adicionarEquipamento(VAZIO, { ...novo, cliente: 'Mercado' }, 'e9', '2026-12-07T09:00:00Z', 'c9').cadastro;
    const m = mesclarCadastro(a, mesclarCadastro(editado, outro));
    expect(m.equipamentos.map((e) => e.id).sort()).toEqual(['e1', 'e9']);
    expect(m.equipamentos.find((e) => e.id === 'e1')!.modelo).toBe('NOVO');
    expect(m.clientes).toHaveLength(2);
  });
});

describe('histórico do aparelho nos atendimentos', () => {
  it('o vínculo com o aparelho sobrevive ao guardar e ler; atendimentos antigos seguem valendo sem vínculo', () => {
    const l = lerLista(JSON.stringify([at('a', '2026-12-01T10:00:00Z', { equipamentoId: 'e1' }), at('b', '2026-12-02T10:00:00Z')]));
    expect(l.find((x) => x.id === 'a')!.equipamentoId).toBe('e1');
    expect(l.find((x) => x.id === 'b')!.equipamentoId).toBeUndefined();
  });

  it('lista do aparelho: só as dele, da mais antiga para a mais nova', () => {
    const l = [at('c', '2026-12-03T10:00:00Z', { equipamentoId: 'e1' }), at('x', '2026-12-02T10:00:00Z', { equipamentoId: 'e2' }), at('a', '2026-12-01T10:00:00Z', { equipamentoId: 'e1' })];
    expect(atendimentosDoEquipamento(l, 'e1').map((x) => x.id)).toEqual(['a', 'c']);
  });

  it('retrato da visita traz pressões, temperaturas, corrente, SA, SR e o diagnóstico', () => {
    const r = retratoDoAtendimento(at('a', '2026-12-01T10:00:00Z'));
    expect(r).toMatchObject({ pBaixa: 118, pAlta: 330, tSuccao: 12, tLiquido: 38, corrente: 8.5, sa: 6, sr: 7, normal: true, unidade: 'psig' });
    expect(retratoDoAtendimento(at('b', 'x', { resumo: null })).normal).toBeNull();
  });

  it('a cópia de dados junta o cadastro do outro celular ao deste', () => {
    const meu = adicionarEquipamento(VAZIO, novo, 'e1', '2026-12-07T10:00:00Z', 'c1').cadastro;
    const dele = adicionarEquipamento(VAZIO, { ...novo, cliente: 'Mercado' }, 'e2', '2026-12-07T10:00:00Z', 'c2').cadastro;
    const m = new Map([[CHAVE_CADASTRO, JSON.stringify(meu)]]);
    const arm = { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
    const b = lerBackup(JSON.stringify(montarBackup({ ...arm, length: 1, key: () => CHAVE_CADASTRO, getItem: () => JSON.stringify(dele), setItem: () => undefined })))!;
    restaurarBackup(arm, b);
    expect(lerCadastro(m.get(CHAVE_CADASTRO) ?? null).equipamentos.map((e) => e.id).sort()).toEqual(['e1', 'e2']);
  });
});

import { BTU_POR_KCAL, cargaEmGramas, gravarEquipamento, removerEquipamento, textoCapacidade, textoCarga } from '../src/ui/cadastro';

describe('ficha cadastral: dados de placa', () => {
  const completo = {
    ...novo, telefone: '(31) 99999-0000', endereco: 'Rua A, 10', cargaG: 1250, tensao: '220 V mono', capacidade: 12000,
    capacidadeUnidade: 'btuh' as const, obs: 'Trocar capacitor em junho',
  };

  it('grava os dados de placa e do cliente e lê de volta igual', () => {
    const { cadastro, equipamento } = gravarEquipamento(VAZIO, completo, null, 'e1', '2026-12-07T10:00:00Z', 'c1');
    expect(equipamento).toMatchObject({ cargaG: 1250, tensao: '220 V mono', capacidade: 12000, capacidadeUnidade: 'btuh', obs: 'Trocar capacitor em junho' });
    expect(cadastro.clientes[0]).toMatchObject({ telefone: '(31) 99999-0000', endereco: 'Rua A, 10' });
    expect(lerCadastro(JSON.stringify(cadastro))).toEqual(cadastro);
  });

  it('editar troca os dados do mesmo aparelho (mesmo id, mesma data de criação) sem duplicar', () => {
    const a = gravarEquipamento(VAZIO, completo, null, 'e1', '2026-12-07T10:00:00Z', 'c1').cadastro;
    const b = gravarEquipamento(a, { ...completo, cargaG: 900, modelo: 'AR18', telefone: '(31) 1' }, 'e1', 'outro', '2026-12-08T10:00:00Z', 'c2');
    expect(b.cadastro.equipamentos).toHaveLength(1);
    expect(b.equipamento).toMatchObject({ id: 'e1', cargaG: 900, modelo: 'AR18', criado: '2026-12-07T10:00:00Z', atualizado: '2026-12-08T10:00:00Z' });
    expect(b.cadastro.clientes).toHaveLength(1);
    expect(b.cadastro.clientes[0].telefone).toBe('(31) 1');
  });

  it('cadastro rápido (sem placa) não apaga a placa de um aparelho já preenchido', () => {
    const a = gravarEquipamento(VAZIO, completo, null, 'e1', 'x', 'c1').cadastro;
    const b = gravarEquipamento(a, novo, 'e1', 'z', 'y', 'c2').equipamento;
    expect(b.cargaG).toBe(1250);
    expect(b.tensao).toBe('220 V mono');
  });

  it('apagar o aparelho mantém o cliente', () => {
    const a = gravarEquipamento(VAZIO, completo, null, 'e1', 'x', 'c1').cadastro;
    const r = removerEquipamento(a, 'e1');
    expect(r.equipamentos).toEqual([]);
    expect(r.clientes).toHaveLength(1);
  });

  it('carga em g ou kg, capacidade com a conversão kcal/h ↔ BTU/h', () => {
    expect(cargaEmGramas('1,25', 'kg')).toBe(1250);
    expect(cargaEmGramas('850', 'g')).toBe(850);
    expect(cargaEmGramas('', 'g')).toBeNull();
    expect(cargaEmGramas('abc', 'kg')).toBeNull();
    expect(cargaEmGramas('-3', 'g')).toBeNull();
    expect(textoCarga(850)).toBe('850 g');
    expect(textoCarga(1250)).toBe('1,25 kg');
    expect(textoCarga(null)).toBe('');
    expect(textoCapacidade(12000, 'btuh')).toBe(`12.000 BTU/h (${Math.round(12000 / BTU_POR_KCAL).toLocaleString('pt-BR')} kcal/h)`);
    expect(textoCapacidade(3000, 'kcalh')).toContain('kcal/h');
    expect(textoCapacidade(3000, 'kcalh')).toContain('BTU/h');
  });

  it('cadastro gravado antes (sem campos de placa) continua lendo, com valores vazios', () => {
    const antigo = JSON.stringify({ clientes: [], equipamentos: [{ id: 'e1', clienteId: null, local: 'X', marca: '', modelo: '', serie: '', perfil: 'ac_capilar', fluido: 'R410A', criado: 'a', atualizado: 'a' }] });
    expect(lerCadastro(antigo).equipamentos[0]).toMatchObject({ cargaG: null, tensao: '', capacidade: null, capacidadeUnidade: 'btuh', obs: '' });
  });
});
