import { describe, it, expect } from 'vitest';
import { acharControlador } from '../src/core/controladores/catalogo';
import { gerarParametros } from '../src/core/controladores/gerador';
import { CHAVE_PRESETS, alternarMarcado, lerPresets, mesclarPresets, montarPreset, presetsDoEquipamento } from '../src/ui/presets';
import { montarBackup, restaurarBackup } from '../src/ui/backup';

const c = acharControlador('fullgauge_tc900e_power')!;
const texto = 'congelados -18 °C, degelo elétrico 4 vezes ao dia';
const g = gerarParametros(texto, { sensores: 2 }, c);
const novo = (id: string, equipamentoId: string | null, agora: string, marcados: string[] = []) =>
  montarPreset(g, c, { id, equipamentoId, texto, atalhos: { sensores: 2 }, marcados, agora });

class Mem {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

describe('presets de parâmetros', () => {
  it('guarda códigos, valores já formatados, origem e o pedido para gerar de novo', () => {
    const p = novo('a', 'eq1', '2026-12-08T10:00:00Z', ['F26', 'XYZ']);
    expect(p.controlador).toBe('Full Gauge TC-900E Power');
    expect(p.aplicacao).toBe('Congelados');
    expect(p.linhas.find((l) => l.codigo === 'F26')).toMatchObject({ valor: -18, texto: '−18 °C', origem: 'informado' });
    expect(p.marcados).toEqual(['F26']);
    expect(p.atalhos).toEqual({ sensores: 2 });
  });

  it('lê de volta o que gravou e descarta lixo', () => {
    const p = novo('a', null, '2026-12-08T10:00:00Z');
    expect(lerPresets(JSON.stringify([p]))).toEqual([p]);
    expect(lerPresets('{quebrado')).toEqual([]);
    expect(lerPresets(JSON.stringify({ a: 1 }))).toEqual([]);
    const sujo = [{ id: '' }, { id: 'x' }, { ...p, linhas: [{ codigo: 'F26', valor: 'abc' }, ...p.linhas], origem: 1 }];
    const lido = lerPresets(JSON.stringify(sujo));
    expect(lido).toHaveLength(1);
    expect(lido[0].linhas).toHaveLength(p.linhas.length);
  });

  it('filtra por equipamento e marca/desmarca o checklist', () => {
    const l = [novo('a', 'eq1', '2026-12-08T10:00:00Z'), novo('b', 'eq2', '2026-12-08T11:00:00Z'), novo('c', 'eq1', '2026-12-08T12:00:00Z')];
    expect(presetsDoEquipamento(l, 'eq1').map((p) => p.id)).toEqual(['c', 'a']);
    const m = alternarMarcado(l[0], 'F02', '2026-12-08T13:00:00Z');
    expect(m.marcados).toEqual(['F02']);
    expect(m.atualizado).toBe('2026-12-08T13:00:00Z');
    expect(alternarMarcado(m, 'F02', 'z').marcados).toEqual([]);
  });

  it('a cópia de dados junta os presets dos dois celulares (fica o mais novo)', () => {
    const a = novo('a', 'eq1', '2026-12-08T10:00:00Z');
    const aNovo = alternarMarcado(a, 'F26', '2026-12-09T10:00:00Z');
    const b = novo('b', null, '2026-12-08T11:00:00Z');
    expect(mesclarPresets([a], [aNovo, b]).map((p) => [p.id, p.marcados.length])).toEqual([['b', 0], ['a', 1]]);

    const origem = new Mem(); origem.setItem(CHAVE_PRESETS, JSON.stringify([aNovo, b]));
    const destino = new Mem(); destino.setItem(CHAVE_PRESETS, JSON.stringify([a, novo('c', 'eq9', '2026-12-01T00:00:00Z')]));
    restaurarBackup(destino, montarBackup(origem));
    const final = lerPresets(destino.getItem(CHAVE_PRESETS));
    expect(final.map((p) => p.id).sort()).toEqual(['a', 'b', 'c']);
    expect(final.find((p) => p.id === 'a')!.marcados).toEqual(['F26']);
  });
});
