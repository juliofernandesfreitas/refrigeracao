import { describe, expect, it } from 'vitest';
import { SINTOMAS, camposDoSintoma, causasDoSintoma, falhasDoSintoma, familia, medirPrimeiro, sintoma } from '../src/core/sintomas';
import { FALHAS } from '../src/core/diagnostico';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { EXTRAS, OBRIGATORIOS } from '../src/ui/leituras';
import { lerAndamento, lerLista, andamentoVazio, textoDoAtendimento, type Atendimento } from '../src/ui/atendimentos';

const perfil = (id: string) => PERFIS_PADRAO.find((p) => p.id === id)!;
const CAMPOS = new Set([...OBRIGATORIOS.map((o) => o.k), ...EXTRAS.map((e) => e.k)]);
const IDS_FALHA = new Set(FALHAS.map((f) => f.id));

describe('diagnóstico por sintoma', () => {
  it('tem os cinco relatos pedidos', () => {
    expect(SINTOMAS.map((s) => s.id)).toEqual(['nao_gela', 'congela', 'pinga', 'disjuntor', 'barulho']);
  });

  it('separa ar-condicionado de refrigeração', () => {
    expect(familia(perfil('ac_capilar'))).toBe('ac');
    expect(familia(perfil('ac_inverter'))).toBe('ac');
    for (const id of ['ref_media', 'ref_baixa', 'camara_resfriados', 'camara_congelados', 'adega']) expect(familia(perfil(id))).toBe('frio');
  });

  it('toda causa aponta só falhas e leituras que existem', () => {
    for (const s of SINTOMAS) for (const c of s.causas) {
      if (c.falha) expect(IDS_FALHA.has(c.falha), `${s.id}/${c.id}`).toBe(true);
      for (const k of c.campos ?? []) expect(CAMPOS.has(k), `${s.id}/${c.id}/${k}`).toBe(true);
    }
  });

  it('cada relato tem pelo menos 4 causas e 3 medições iniciais em todo tipo de sistema', () => {
    for (const p of PERFIS_PADRAO) for (const s of SINTOMAS) {
      expect(causasDoSintoma(s, p).length, `${p.id}/${s.id}`).toBeGreaterThanOrEqual(4);
      expect(medirPrimeiro(s, p).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('ids de causa não se repetem dentro do relato', () => {
    for (const s of SINTOMAS) expect(new Set(s.causas.map((c) => c.id)).size).toBe(s.causas.length);
  });

  it('em capilar não aparece válvula de expansão', () => {
    const naoGela = sintoma('nao_gela')!;
    expect(causasDoSintoma(naoGela, perfil('ac_capilar')).some((c) => c.valvula)).toBe(false);
    expect(causasDoSintoma(naoGela, perfil('ac_vet')).some((c) => c.id === 'valvula')).toBe(true);
  });

  it('não gela: no ar-condicionado começa pelo filtro, na câmara pelo gelo no evaporador', () => {
    const s = sintoma('nao_gela')!;
    expect(causasDoSintoma(s, perfil('ac_capilar'))[0].id).toBe('filtro_ar');
    expect(causasDoSintoma(s, perfil('camara_congelados'))[0].id).toBe('gelo_evap');
    expect(falhasDoSintoma(s, perfil('ac_capilar')).has('falta')).toBe(true);
  });

  it('leituras do relato não repetem e respeitam a ordem das causas', () => {
    const k = camposDoSintoma(sintoma('nao_gela')!, perfil('ac_capilar'));
    expect(new Set(k).size).toBe(k.length);
    expect(k.slice(0, 2)).toEqual(['tArRetorno', 'tArInsuflamento']);
  });

  it('relato desconhecido não existe', () => {
    expect(sintoma('xyz')).toBeUndefined();
    expect(sintoma(undefined)).toBeUndefined();
  });
});

describe('relato guardado no celular', () => {
  it('o andamento guarda o relato e ignora relato inválido', () => {
    expect(lerAndamento(JSON.stringify({ leituras: {}, estatica: {}, atendimentoId: null, sintoma: 'pinga' })).sintoma).toBe('pinga');
    expect('sintoma' in lerAndamento(JSON.stringify({ leituras: {}, sintoma: 'qualquer' }))).toBe(false);
  });

  it('só o relato já deixa a tela ocupada', () => {
    expect(andamentoVazio({ leituras: {}, estatica: { pressao: '', temperatura: '' }, atendimentoId: null, sintoma: 'barulho' })).toBe(false);
  });

  it('o atendimento salvo leva o relato e o texto do WhatsApp mostra', () => {
    const a: Atendimento = {
      id: 'a', criado: '2026-12-05T10:00:00Z', atualizado: '2026-12-05T10:00:00Z', local: 'Padaria', obs: '',
      contexto: { fluido: 'R404A', perfil: 'camara_congelados', compressor: 'hermetico_refrig', unidade: 'psig', altitude: '850' },
      leituras: {}, estatica: { pressao: '', temperatura: '' }, resumo: null, resumoEstatica: null, sintoma: 'congela',
    };
    const [lido] = lerLista(JSON.stringify([a]));
    expect(lido.sintoma).toBe('congela');
    expect(textoDoAtendimento(lido, 'Câmara fria de congelados')).toContain('Relato do cliente: congela o evaporador');
  });
});
