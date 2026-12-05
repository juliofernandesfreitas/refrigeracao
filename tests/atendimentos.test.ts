import { describe, expect, it } from 'vitest';
import {
  ANDAMENTO_VAZIO, CHAVE_ANDAMENTO, CHAVE_LISTA, apagar, andamentoVazio, contarLeituras, guardar, lerAndamento, lerLista,
  mesclar, textoDoAtendimento, type Atendimento,
} from '../src/ui/atendimentos';
import { lerBackup, montarBackup, restaurarBackup } from '../src/ui/backup';
import { calcularResultado, resumoDoResultado } from '../src/ui/leituras';
import { PERFIS_PADRAO } from '../src/core/perfis';

const ctx = { fluido: 'R410A', perfil: 'ac_capilar', compressor: 'alternativo_scroll' as const, unidade: 'psig' as const, altitude: '0' };

function at(id: string, atualizado: string, extra: Partial<Atendimento> = {}): Atendimento {
  return {
    id, criado: atualizado, atualizado, local: '', obs: '', contexto: ctx,
    leituras: { pBaixa: '118', tSuccao: '12', pAlta: '330', tLiquido: '38' },
    estatica: { pressao: '', temperatura: '' }, resumo: null, resumoEstatica: null, ...extra,
  };
}

function armazenamento(inicial: Record<string, string>) {
  const m = new Map(Object.entries(inicial));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
  };
}

describe('atendimentos salvos', () => {
  it('lista vazia ou estragada vira lista vazia', () => {
    expect(lerLista(null)).toEqual([]);
    expect(lerLista('{')).toEqual([]);
    expect(lerLista('[{"x":1}, 3]')).toEqual([]);
  });

  it('guarda, troca pelo id e ordena do mais novo para o mais antigo', () => {
    let l = guardar([], at('a', '2026-12-05T10:00:00Z'));
    l = guardar(l, at('b', '2026-12-05T11:00:00Z'));
    expect(l.map((x) => x.id)).toEqual(['b', 'a']);
    l = guardar(l, at('a', '2026-12-05T12:00:00Z', { local: 'Padaria' }));
    expect(l.map((x) => x.id)).toEqual(['a', 'b']);
    expect(l[0].local).toBe('Padaria');
    expect(apagar(l, 'a').map((x) => x.id)).toEqual(['b']);
  });

  it('ida e volta pelo texto guardado não perde nada', () => {
    const a = at('a', '2026-12-05T10:00:00Z', { local: 'Mercado', obs: 'Trocar filtro', estatica: { pressao: '200', temperatura: '25' },
      resumo: { sa: 6.2, rotuloSA: 'Superaquecimento', sr: 5, falha: null, normal: true } });
    expect(lerLista(JSON.stringify([a]))).toEqual([a]);
  });

  it('juntar listas de dois celulares fica com a versão mais nova de cada atendimento', () => {
    const meu = [at('a', '2026-12-05T10:00:00Z', { local: 'velho' }), at('b', '2026-12-05T09:00:00Z')];
    const dele = [at('a', '2026-12-05T12:00:00Z', { local: 'novo' }), at('c', '2026-12-05T08:00:00Z')];
    const r = mesclar(meu, dele);
    expect(r.map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(r[0].local).toBe('novo');
    expect(mesclar(dele, meu)[0].local).toBe('novo');
  });

  it('andamento: lê o guardado e sabe quando está vazio', () => {
    expect(lerAndamento(null)).toEqual(ANDAMENTO_VAZIO);
    const a = lerAndamento(JSON.stringify({ leituras: { pBaixa: '118', x: 3 }, estatica: { pressao: '1' }, atendimentoId: 'a' }));
    expect(a).toEqual({ leituras: { pBaixa: '118' }, estatica: { pressao: '1', temperatura: '' }, atendimentoId: 'a' });
    expect(andamentoVazio(a)).toBe(false);
    expect(andamentoVazio({ leituras: { pBaixa: '' }, estatica: { pressao: '', temperatura: '' }, atendimentoId: 'a' })).toBe(true);
    expect(contarLeituras(a)).toBe(2);
  });

  it('texto para enviar traz local, resultado, leituras com unidade, estática e observação', () => {
    const t = textoDoAtendimento(at('a', '2026-12-05T10:00:00Z', {
      local: 'Padaria Central', obs: 'Serpentina suja',
      leituras: { pBaixa: '118', tSuccao: '12', pAlta: '330', tLiquido: '38', corrente: '9,5', tDescarga: '' },
      estatica: { pressao: '200', temperatura: '25' },
      resumo: { sa: 6.24, rotuloSA: 'Superaquecimento', sr: 5, falha: 'Falta de fluido (vazamento)', normal: false },
      resumoEstatica: { tSat: 21.3, diferenca: -3.7, suspeita: false },
    }), 'AC com capilar');
    expect(t).toContain('*Atendimento: Padaria Central*');
    expect(t).toContain('R-410A · AC com capilar');
    expect(t).toContain('Superaquecimento: 6,2 K');
    expect(t).toContain('Falha provável: Falta de fluido (vazamento)');
    expect(t).toContain('Pressão de baixa (sucção): 118 psig');
    expect(t).toContain('Corrente do compressor: 9,5 A');
    expect(t).not.toContain('Temperatura de descarga');
    expect(t).toContain('Pressão parada: 200 psig');
    expect(t).toContain('Serpentina suja');
  });

  it('resumo usa a mesma conta da tela do Diagnóstico', () => {
    const perfil = PERFIS_PADRAO.find((p) => p.id === 'ac_capilar')!;
    expect(calcularResultado(ctx, perfil, { pBaixa: '118' })).toBeNull();
    const r = calcularResultado(ctx, perfil, { pBaixa: '118', tSuccao: '12', pAlta: '330', tLiquido: '38' })!;
    const s = resumoDoResultado(perfil, r);
    expect(s.sr).toBe(r.d.calculos.sr);
    expect(typeof s.sa).toBe('number');
  });
});

describe('cópia de dados com atendimentos', () => {
  it('restaurar junta os atendimentos e não troca o que está em andamento', () => {
    const origem = armazenamento({
      [CHAVE_LISTA]: JSON.stringify([at('a', '2026-12-05T12:00:00Z')]),
      [CHAVE_ANDAMENTO]: JSON.stringify({ leituras: { pBaixa: '1' }, estatica: {}, atendimentoId: null }),
    });
    const b = lerBackup(JSON.stringify(montarBackup(origem)))!;
    const andamento = JSON.stringify({ leituras: { pBaixa: '99' }, estatica: {}, atendimentoId: null });
    const destino = armazenamento({ [CHAVE_LISTA]: JSON.stringify([at('b', '2026-12-05T10:00:00Z')]), [CHAVE_ANDAMENTO]: andamento });
    expect(restaurarBackup(destino, b)).toBe(1);
    expect(lerLista(destino.getItem(CHAVE_LISTA)).map((x) => x.id)).toEqual(['a', 'b']);
    expect(destino.getItem(CHAVE_ANDAMENTO)).toBe(andamento);
  });
});
