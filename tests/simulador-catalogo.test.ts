import { describe, expect, it } from 'vitest';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { fluido } from '../src/core/saturacao';
import {
  BANNERS_DIAGNOSTICO, CATALOGO_COMPONENTES, CENARIOS, CONSTRUCOES_COMPRESSOR, ESTADOS_FISICOS, EQUIPMENT_PRESETS,
  IDS_COMPONENTES, INFO_COMPONENTES, LISTA_PRESETS, NOTA_SC_ANTES_DO_TANQUE, ORIFICIOS_VET, PRESET_IDS, PRINCIPIOS_COMPRESSOR,
  SUMARIO_ESTADOS_FISICOS, componentesDoCircuito, expansaoDoPerfil, infoOrificioVET, textoTecnicoCompleto,
} from '../src/core/simulador';

const preenchido = (s: unknown, rotulo: string): void => {
  expect(typeof s, rotulo).toBe('string');
  // nomes e títulos são curtos ("Visor de líquido"); os textos explicativos têm pelo menos uma frase
  const minimo = /\.(nome|titulo)$/.test(rotulo) ? 3 : 15;
  expect((s as string).trim().length, `${rotulo} vazio ou curto demais`).toBeGreaterThanOrEqual(minimo);
};

/** Siglas de campo que o texto do cliente não pode usar. */
const SIGLAS = /\b(SH|SC|SR|SA|ΔT|CTOA|DTD|VET|VEE|TR|kW)\b/;

describe('catálogo de componentes', () => {
  it('cobre 7 princípios, 3 construções, 8 orifícios e 15 componentes, com ids únicos', () => {
    expect(CATALOGO_COMPONENTES).toHaveLength(PRINCIPIOS_COMPRESSOR.length + CONSTRUCOES_COMPRESSOR.length + ORIFICIOS_VET.length + IDS_COMPONENTES.length);
    expect(CATALOGO_COMPONENTES).toHaveLength(33);
    expect(new Set(CATALOGO_COMPONENTES.map((c) => c.id)).size).toBe(33);
  });

  it('inclui todos os componentes pedidos', () => {
    const pedidos = ['condensador', 'tanque_liquido', 'filtro_secador', 'visor_liquido', 'solenoide', 'capilar',
      'orificio_fixo', 'vet_interna', 'vet_externa', 'vee', 'evaporador', 'acumulador', 'separador_oleo',
      'pressostato_alta', 'pressostato_baixa'];
    for (const id of pedidos) expect(IDS_COMPONENTES as readonly string[], id).toContain(id);
  });

  it('todos têm nome e textos técnico e cliente preenchidos (sem strings vazias)', () => {
    for (const c of CATALOGO_COMPONENTES) {
      preenchido(c.nome, `${c.id}.nome`);
      preenchido(c.tecnico.funcao, `${c.id}.funcao`);
      preenchido(c.tecnico.ondeMedir, `${c.id}.ondeMedir`);
      preenchido(c.tecnico.faixasTipicas, `${c.id}.faixasTipicas`);
      preenchido(c.tecnico.sintomasFalha, `${c.id}.sintomasFalha`);
      preenchido(c.cliente, `${c.id}.cliente`);
      expect(textoTecnicoCompleto(c), c.id).not.toMatch(/undefined/);
    }
  });

  it('o texto do cliente é diferente do técnico e não usa siglas', () => {
    for (const c of CATALOGO_COMPONENTES) {
      expect(c.cliente, c.id).not.toBe(c.tecnico.funcao);
      expect(c.cliente, c.id).not.toMatch(SIGLAS);
    }
  });

  it('avisa que o SC se mede antes do tanque de líquido (condensador e tanque)', () => {
    expect(NOTA_SC_ANTES_DO_TANQUE).toMatch(/ANTES do tanque/);
    for (const id of ['condensador', 'tanque_liquido'] as const) {
      expect(INFO_COMPONENTES[id].tecnico.notaSC, id).toBe(NOTA_SC_ANTES_DO_TANQUE);
      expect(textoTecnicoCompleto(INFO_COMPONENTES[id])).toContain('ANTES do tanque');
    }
  });

  it('cada orifício 0X–06 tem texto próprio com o seu número', () => {
    for (const o of ORIFICIOS_VET) {
      const i = infoOrificioVET(o);
      expect(i.nome).toContain(o);
      expect(i.cliente).toContain(o);
    }
    expect(new Set(ORIFICIOS_VET.map((o) => infoOrificioVET(o).tecnico.funcao)).size).toBe(8);
  });

  it('as faixas citadas batem com as do perfil (VET: 5 a 7 K no AC; filtro: 2 K)', () => {
    expect(PERFIS_PADRAO.find((p) => p.id === 'ac_vet')?.saEvap).toEqual([5, 7]);
    expect(INFO_COMPONENTES.vet_interna.tecnico.faixasTipicas).toContain('5 a 7 K');
    expect(INFO_COMPONENTES.filtro_secador.tecnico.faixasTipicas).toContain('2 K');
  });
});

describe('banners de diagnóstico', () => {
  it('há um banner para cada um dos 7 cenários, com título, técnico e cliente preenchidos', () => {
    expect(CENARIOS).toHaveLength(7);
    expect(Object.keys(BANNERS_DIAGNOSTICO).sort()).toEqual([...CENARIOS].sort());
    for (const id of CENARIOS) {
      const bn = BANNERS_DIAGNOSTICO[id];
      preenchido(bn.titulo, `${id}.titulo`);
      preenchido(bn.tecnico, `${id}.tecnico`);
      preenchido(bn.cliente, `${id}.cliente`);
      expect(bn.cliente, id).not.toBe(bn.tecnico);
      expect(bn.cliente, id).not.toMatch(SIGLAS);
    }
  });

  it('os limites do texto técnico seguem as regras do mapeador', () => {
    expect(BANNERS_DIAGNOSTICO.RETORNO_DE_LIQUIDO.tecnico).toContain('3 K');
    expect(BANNERS_DIAGNOSTICO.FILTRO_SECADOR_OBSTRUIDO.tecnico).toContain('2 K');
    expect(BANNERS_DIAGNOSTICO.EFEITO_HUNTING.tecnico).toContain('70%');
  });
});

describe('sumário visual de estados físicos', () => {
  it('todos os itens têm nome, onde, técnico e cliente preenchidos', () => {
    expect(ESTADOS_FISICOS.length).toBeGreaterThanOrEqual(7);
    for (const id of ESTADOS_FISICOS) {
      const s = SUMARIO_ESTADOS_FISICOS[id];
      expect(s.id).toBe(id);
      preenchido(s.nome, `${id}.nome`);
      preenchido(s.onde, `${id}.onde`);
      preenchido(s.tecnico, `${id}.tecnico`);
      preenchido(s.cliente, `${id}.cliente`);
      expect(s.cliente, id).not.toMatch(SIGLAS);
    }
  });
});

describe('presets de equipamento', () => {
  it('são 6, na ordem pedida', () => {
    expect(PRESET_IDS).toHaveLength(6);
    expect(LISTA_PRESETS.map((p) => p.nome)).toEqual([
      'Split Inverter', 'Câmara Fria de Resfriados', 'Túnel de Congelamento',
      'Chiller de Grande Porte', 'Transporte / Industrial', 'Geladeira Doméstica',
    ]);
  });

  it('todos têm nome e textos técnico e cliente preenchidos', () => {
    for (const p of LISTA_PRESETS) {
      preenchido(p.nome, `${p.id}.nome`);
      preenchido(p.tecnico, `${p.id}.tecnico`);
      preenchido(p.cliente, `${p.id}.cliente`);
      expect(p.cliente, p.id).not.toMatch(SIGLAS);
      expect(EQUIPMENT_PRESETS[p.id]).toBe(p);
    }
  });

  it('usam fluido existente nas tabelas e perfil coerente com a expansão', () => {
    for (const p of LISTA_PRESETS) {
      expect(() => fluido(p.fluidoId), p.id).not.toThrow();
      if (p.perfilId === null) continue;
      const perfil = PERFIS_PADRAO.find((x) => x.id === p.perfilId);
      expect(perfil, `${p.id}: perfil ${p.perfilId}`).toBeDefined();
      expect(expansaoDoPerfil(p.expansao), p.id).toBe(perfil!.expansao);
    }
  });

  it('capilar e orifício fixo (circuito enxuto) não levam tanque nem solenoide', () => {
    for (const p of LISTA_PRESETS) {
      if (componentesDoCircuito(p.expansao).includes('tanque_liquido')) continue;
      expect(p.acessorios.tanqueLiquido, p.id).toBe(false);
      expect(p.acessorios.solenoide, p.id).toBe(false);
    }
    expect(EQUIPMENT_PRESETS.geladeira_domestica.acessorios.tanqueLiquido).toBe(false);
  });

  it('VET dos presets tem equalização externa e orifício padrão válido; o rotativo e o linear são herméticos', () => {
    for (const p of LISTA_PRESETS) {
      if (p.expansao.tipo === 'vet') expect(ORIFICIOS_VET).toContain(p.expansao.orificio);
      if (p.compressor.principio === 'rotativo' || p.compressor.principio === 'linear') expect(p.compressor.construcao).toBe('hermetico');
    }
    expect(EQUIPMENT_PRESETS.camara_fria_resfriados.expansao).toMatchObject({ tipo: 'vet', equalizacao: 'EXTERNAL' });
    expect(EQUIPMENT_PRESETS.split_inverter.expansao.tipo).toBe('vee');
    expect(EQUIPMENT_PRESETS.geladeira_domestica.expansao.tipo).toBe('capilar');
  });

  it('o separador de óleo e o acumulador existem nos presets de baixa temperatura e transporte', () => {
    for (const id of ['tunel_congelamento', 'transporte_industrial'] as const) {
      expect(EQUIPMENT_PRESETS[id].acessorios.separadorOleo, id).toBe(true);
      expect(EQUIPMENT_PRESETS[id].acessorios.acumuladorSuccao, id).toBe(true);
    }
  });

  it('são imutáveis', () => {
    expect(Object.isFrozen(EQUIPMENT_PRESETS)).toBe(true);
    expect(Object.isFrozen(EQUIPMENT_PRESETS.split_inverter)).toBe(true);
    expect(Object.isFrozen(EQUIPMENT_PRESETS.split_inverter.acessorios)).toBe(true);
  });
});
