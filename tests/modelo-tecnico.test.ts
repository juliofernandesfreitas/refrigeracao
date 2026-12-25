import { readdirSync, readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020';
import { describe, expect, it } from 'vitest';
import {
  CENARIOS, EqualizationType, LISTA_PRESETS, ORIFICIOS_VET, PRINCIPIOS_COMPRESSOR, capilar, estadoDoCenario,
  mapearDiagnosticoParaCircuito, orificioFixo, todasCombinacoesCompressor, vee, vet,
  type AcessoriosComerciais, type DiagnosticScenarioId, type ExpansionConfig, type PresetId,
} from '../src/core/simulador';
import {
  VERSAO_MODELO, montarEstadoTecnico, montarModeloTecnico, validarModelo, type ModeloTecnico,
} from '../src/modelo-tecnico';
import schema from '../src/modelo-tecnico/modelo-tecnico.schema.json';
import { PERFIS_PADRAO } from '../src/core/perfis';
import { planoCompressor } from '../src/ui/simulador/canvas/CompressorRenderer';
import { planoLinha } from '../src/ui/simulador/canvas/LineComponentsRenderer';
import { montarAlvos, type IdAlvo } from '../src/ui/simulador/canvas/RefrigerationCanvas';
import { elementoDoAlvo } from '../src/ui/simulador/canvas/alvosDoModelo';

const ajv = new Ajv2020({ allErrors: true, strict: false });
ajv.addSchema(schema, 'modelo');
const validaModelo = ajv.compile({ $ref: 'modelo#/$defs/modelo' });
const validaEstado = ajv.compile({ $ref: 'modelo#/$defs/estado' });

const EXPANSOES: readonly ExpansionConfig[] = [
  capilar(), orificioFixo(), vet('02', EqualizationType.EXTERNAL), vet('02', EqualizationType.INTERNAL), vee(),
];
const TODOS: AcessoriosComerciais = {
  tanqueLiquido: true, filtroSecador: true, visorLiquido: true, solenoide: true,
  acumuladorSuccao: true, separadorOleo: true, pressostatos: true,
};
const NENHUM: AcessoriosComerciais = {
  tanqueLiquido: false, filtroSecador: false, visorLiquido: false, solenoide: false,
  acumuladorSuccao: false, separadorOleo: false, pressostatos: false,
};

function doPreset(id: PresetId, cenario: DiagnosticScenarioId = 'NORMAL') {
  const p = LISTA_PRESETS.find((x) => x.id === id)!;
  const estado = estadoDoCenario(cenario, { fluido: p.fluidoId, expansao: p.expansao, compressor: p.compressor });
  return { estado, acessorios: p.acessorios, modelo: montarModeloTecnico(estado, p.acessorios) };
}

/** Todos os presets × expansões × acessórios (os do preset, todos, nenhum e sem informação). */
function* montagens() {
  for (const p of LISTA_PRESETS) {
    for (const expansao of [p.expansao, ...EXPANSOES]) {
      for (const acessorios of [p.acessorios, TODOS, NENHUM, null]) {
        const estado = estadoDoCenario('NORMAL', { fluido: p.fluidoId, expansao, compressor: p.compressor });
        yield { nome: `${p.id}/${expansao.tipo}`, estado, acessorios, modelo: montarModeloTecnico(estado, acessorios) };
      }
    }
  }
}

const ids = (m: ModeloTecnico) => ({
  pecas: m.pecas.map((p) => p.id),
  ligacoes: m.ligacoes.map((l) => l.id),
  medicoes: m.medicoes.map((x) => x.id),
});

describe('modelo técnico: contrato independente de linguagem', () => {
  it('é JSON puro (nada se perde na ida e volta) e obedece ao esquema em todas as montagens', () => {
    for (const { nome, modelo } of montagens()) {
      expect(JSON.parse(JSON.stringify(modelo)), nome).toStrictEqual(modelo);
      expect(validaModelo(modelo), `${nome} ${ajv.errorsText(validaModelo.errors)}`).toBe(true);
      expect(modelo.versao).toBe(VERSAO_MODELO);
    }
  });

  it('a topologia é válida em todas as montagens', () => {
    for (const { nome, modelo } of montagens()) expect(validarModelo(modelo), nome).toEqual([]);
  });

  it('cobre as 21 combinações de compressor com as 5 expansões', () => {
    for (const comp of todasCombinacoesCompressor()) {
      for (const expansao of EXPANSOES) {
        const m = montarModeloTecnico(estadoDoCenario('NORMAL', { fluido: 'R404A', expansao, compressor: comp }), TODOS);
        expect(validarModelo(m), `${comp.principio}/${comp.construcao}/${expansao.tipo}`).toEqual([]);
        expect(validaModelo(m), ajv.errorsText(validaModelo.errors)).toBe(true);
      }
    }
  });

  it('a estrutura não muda com o cenário', () => {
    for (const p of LISTA_PRESETS) {
      const base = doPreset(p.id).modelo;
      for (const c of CENARIOS) expect(doPreset(p.id, c).modelo, `${p.id} ${c}`).toStrictEqual(base);
    }
  });
});

describe('modelo técnico: identificadores estáveis', () => {
  it('congela os identificadores da câmara de resfriados (renomear quebra o 2D, o 3D e o nativo)', () => {
    // A ordem das listas não faz parte do contrato (só a dos percursos).
    const { modelo } = doPreset('camara_fria_resfriados');
    expect([...ids(modelo).pecas].sort()).toEqual([
      'compressor', 'compressor.carcaca', 'compressor.carter',
      'compressor.motor', 'compressor.motor.estator', 'compressor.motor.rotor',
      'compressor.cilindro', 'compressor.pistao', 'compressor.biela', 'compressor.virabrequim',
      'compressor.placa_valvulas', 'compressor.valvula_succao', 'compressor.valvula_descarga',
      'juncao_tomada_alta', 'pressostato_alta',
      'condensador', 'condensador.circuito_1',
      'tanque_liquido', 'filtro_secador', 'visor_liquido', 'solenoide',
      'expansao', 'expansao.diafragma', 'expansao.mola', 'expansao.agulha', 'expansao.sede', 'expansao.orificio',
      'expansao.bulbo',
      'evaporador', 'evaporador.circuito_1',
      'juncao_equalizador', 'juncao_tomada_baixa', 'pressostato_baixa',
    ].sort());
    expect([...ids(modelo).ligacoes].sort()).toEqual([
      'compressor:descarga>juncao_tomada_alta:entrada',
      'juncao_tomada_alta:saida>condensador:entrada',
      'juncao_tomada_alta:tomada>pressostato_alta:tomada',
      'condensador:entrada>condensador.circuito_1:entrada',
      'condensador.circuito_1:saida>condensador:saida',
      'condensador:saida>tanque_liquido:entrada',
      'tanque_liquido:saida>filtro_secador:entrada',
      'filtro_secador:saida>visor_liquido:entrada',
      'visor_liquido:saida>solenoide:entrada',
      'solenoide:saida>expansao:entrada',
      'expansao:saida>evaporador:entrada',
      'evaporador:entrada>evaporador.circuito_1:entrada',
      'evaporador.circuito_1:saida>evaporador:saida',
      'evaporador:saida>juncao_equalizador:entrada',
      'juncao_equalizador:saida>juncao_tomada_baixa:entrada',
      'juncao_equalizador:tomada>expansao:equalizacao',
      'juncao_tomada_baixa:saida>compressor:succao',
      'juncao_tomada_baixa:tomada>pressostato_baixa:tomada',
      'expansao.bulbo:capilar>expansao:bulbo',
    ].sort());
    expect(ids(modelo).medicoes).toEqual([
      'medicao.pressao_alta', 'medicao.sc', 'medicao.dt_filtro', 'medicao.sh', 'medicao.pressao_baixa',
    ]);
  });

  it('a mesma peça tem o mesmo identificador em montagens diferentes', () => {
    const a = ids(doPreset('camara_fria_resfriados').modelo).pecas;
    const b = ids(doPreset('tunel_congelamento').modelo).pecas;
    for (const id of a) expect(b, id).toContain(id);
    expect(b).toEqual(expect.arrayContaining(['acumulador_succao', 'separador_oleo']));
  });

  it('cada princípio de compressão tem as peças do seu mecanismo', () => {
    const esperado: Record<(typeof PRINCIPIOS_COMPRESSOR)[number], string[]> = {
      alternativo: ['cilindro', 'pistao', 'biela', 'virabrequim', 'placa_valvulas', 'valvula_succao', 'valvula_descarga'],
      scroll: ['espiral_fixa', 'espiral_orbital', 'eixo'],
      parafuso: ['carcaca_rotores', 'rotor_macho', 'rotor_femea', 'eixo'],
      centrifugo: ['impelidor', 'difusor', 'voluta', 'eixo'],
      rotativo: ['cilindro', 'rolete', 'palheta', 'eixo'],
      linear: ['cilindro', 'pistao', 'mola', 'bobina', 'ima', 'placa_valvulas', 'valvula_succao', 'valvula_descarga'],
      palhetas: ['estator_camara', 'rotor', 'palhetas', 'eixo'],
    };
    for (const principio of PRINCIPIOS_COMPRESSOR) {
      const m = montarModeloTecnico(estadoDoCenario('NORMAL',
        { fluido: 'R404A', expansao: capilar(), compressor: { principio, construcao: 'hermetico' } }), null);
      const pecas = ids(m).pecas;
      for (const nome of esperado[principio]) expect(pecas, principio).toContain(`compressor.${nome}`);
      expect(pecas.includes('compressor.motor'), principio).toBe(principio !== 'linear');
    }
  });

  it('o compressor aberto tem selo, polias, correia e motor externo', () => {
    const m = doPreset('transporte_industrial').modelo;
    expect(ids(m).pecas).toEqual(expect.arrayContaining([
      'compressor.selo_eixo', 'compressor.polia_compressor', 'compressor.polia_motor', 'compressor.correia', 'compressor.motor',
    ]));
  });

  it('o orifício escolhido não cria identificador novo', () => {
    const base = ids(montarModeloTecnico(estadoDoCenario('NORMAL', { fluido: 'R404A', expansao: vet('0X', EqualizationType.INTERNAL) }), null));
    for (const o of ORIFICIOS_VET) {
      expect(ids(montarModeloTecnico(estadoDoCenario('NORMAL', { fluido: 'R404A', expansao: vet(o, EqualizationType.INTERNAL) }), null))).toEqual(base);
    }
  });
});

describe('modelo técnico: equalização, ramificações e óleo', () => {
  const comExpansao = (e: ExpansionConfig) =>
    montarModeloTecnico(estadoDoCenario('NORMAL', { fluido: 'R404A', expansao: e }), null);

  it('equalização externa: tubo da sucção até a válvula; interna: passagem no corpo', () => {
    const externa = comExpansao(vet('02', EqualizationType.EXTERNAL));
    expect(externa.ligacoes.find((l) => l.id === 'juncao_equalizador:tomada>expansao:equalizacao')?.tipo).toBe('tomada_pressao');
    expect(externa.pecas.find((p) => p.id === 'expansao')!.passagens).not.toContainEqual({ de: 'saida', para: 'equalizacao' });
    const interna = comExpansao(vet('02', EqualizationType.INTERNAL));
    expect(ids(interna).pecas).not.toContain('juncao_equalizador');
    expect(interna.pecas.find((p) => p.id === 'expansao')!.passagens).toContainEqual({ de: 'saida', para: 'equalizacao' });
  });

  it('VEE: o sensor S2 liga por sinal elétrico e não por fluido', () => {
    const m = comExpansao(vee());
    expect(m.ligacoes.find((l) => l.id === 'expansao.sensor_s2:sinal>expansao:sinal')?.meio).toBe('sinal_eletrico');
    expect(m.pecas.find((p) => p.id === 'expansao.sensor_s2')!.apoiadaEm).toBe('evaporador:saida>compressor:succao');
  });

  it('com vários circuitos cria distribuidor e coletor sem mudar as ligações externas', () => {
    const { estado, acessorios, modelo } = doPreset('camara_fria_resfriados');
    const tres = montarModeloTecnico(estado, acessorios, { circuitos: { evaporador: 3, condensador: 2 } });
    expect(validarModelo(tres)).toEqual([]);
    expect(validaModelo(tres), ajv.errorsText(validaModelo.errors)).toBe(true);
    expect(ids(tres).pecas).toEqual(expect.arrayContaining([
      'evaporador.distribuidor', 'evaporador.coletor', 'evaporador.circuito_1', 'evaporador.circuito_3',
      'condensador.distribuidor', 'condensador.coletor', 'condensador.circuito_2',
    ]));
    expect(ids(tres).ligacoes).toContain('evaporador.distribuidor:saida_3>evaporador.circuito_3:entrada');
    const externas = (m: ModeloTecnico) => ids(m).ligacoes.filter((x) => !x.includes('circuito_') && !x.includes('distribuidor') && !x.includes('coletor'));
    expect(externas(tres)).toEqual(externas(modelo));
  });

  it('um ramal sem saída é recusado', () => {
    const { estado, acessorios } = doPreset('camara_fria_resfriados');
    const m = structuredClone(montarModeloTecnico(estado, acessorios, { circuitos: { evaporador: 3 } })) as any;
    m.ligacoes = m.ligacoes.filter((l: any) => l.id !== 'evaporador.circuito_2:saida>evaporador.coletor:entrada_2');
    expect(validarModelo(m).join('\n')).toContain('evaporador.distribuidor:saida_2>evaporador.circuito_2:entrada: não volta ao compressor');
  });

  it('recusa número de circuitos inválido', () => {
    const { estado } = doPreset('camara_fria_resfriados');
    for (const n of [0, -1, 1.5, Number.NaN]) {
      expect(() => montarModeloTecnico(estado, null, { circuitos: { evaporador: n } }), String(n)).toThrow(RangeError);
    }
  });

  it('o percurso do refrigerante fecha o ciclo; o do óleo ganha retorno só com separador', () => {
    const com = doPreset('tunel_congelamento').modelo;
    const percurso = (m: ModeloTecnico, id: string) => m.percursos.find((p) => p.id === id)?.ligacoes;
    const refrigerante = percurso(com, 'refrigerante.principal')!;
    expect(refrigerante[0]).toBe('compressor:descarga>juncao_tomada_alta:entrada');
    expect(refrigerante[refrigerante.length - 1]).toBe('juncao_tomada_baixa:saida>compressor:succao');
    expect(refrigerante).not.toContain('separador_oleo:saida_oleo>compressor:retorno_oleo');
    expect(percurso(com, 'oleo.arraste')).toEqual(refrigerante);
    expect(percurso(com, 'oleo.retorno')).toEqual(['separador_oleo:saida_oleo>compressor:retorno_oleo']);
    expect(percurso(doPreset('camara_fria_resfriados').modelo, 'oleo.retorno')).toBeUndefined();
  });
});

describe('modelo técnico: validação recusa o que está errado', () => {
  const estragar = (mudar: (m: any) => void) => {
    const m = structuredClone(doPreset('camara_fria_resfriados').modelo);
    mudar(m);
    return validarModelo(m as ModeloTecnico).join('\n');
  };

  it('identificador repetido', () => {
    expect(estragar((m) => m.pecas.push(m.pecas[0]))).toContain('identificador repetido: compressor');
  });
  it('ligação para porta que não existe', () => {
    expect(estragar((m) => { m.ligacoes[0].para.porta = 'nada'; })).toContain('porta inexistente');
  });
  it('meio diferente nas duas pontas', () => {
    expect(estragar((m) => { m.ligacoes[0].meio = 'oleo'; })).toContain('meio diferente');
  });
  it('ciclo aberto do refrigerante', () => {
    expect(estragar((m) => { m.ligacoes = m.ligacoes.filter((l: any) => l.id !== 'condensador:saida>tanque_liquido:entrada'); }))
      .toContain('não volta ao compressor');
  });
  it('subpeça sem a peça mãe', () => {
    expect(estragar((m) => { m.pecas = m.pecas.filter((p: any) => p.id !== 'compressor.motor'); })).toContain('sem a peça mãe');
  });
  it('percurso e ponto de medição apontando para o nada', () => {
    expect(estragar((m) => { m.percursos[0].ligacoes.push('x'); })).toContain('percurso refrigerante.principal');
    expect(estragar((m) => { m.medicoes[0].ligacao = 'x'; })).toContain('medicao.pressao_alta');
  });
});

describe('modelo técnico: fidelidade e origem dos dados', () => {
  const rotulada = (nivel: string, fonte: string | null, hipoteses: string[], validacao: unknown) => {
    const m = structuredClone(doPreset('camara_fria_resfriados').modelo) as any;
    m.pecas[0].fidelidade = { nivel, fonte, hipoteses, validacao };
    return validaModelo(m);
  };

  it('nada na 2B.1 se declara mais que ilustrativo', () => {
    for (const { modelo } of montagens()) for (const p of modelo.pecas) expect(p.fidelidade.nivel).toBe('ilustrativo');
  });

  it('o esquema só aceita "quantitativo_validado" com fonte e validação, e "físico" com fonte e hipóteses', () => {
    expect(rotulada('quantitativo_validado', null, [], null)).toBe(false);
    expect(rotulada('quantitativo_validado', 'ficha', [], null)).toBe(false);
    expect(rotulada('quantitativo_validado', 'ficha', [], { referencia: 'r', erro: '±1 K' })).toBe(true);
    expect(rotulada('fisico_simplificado', null, ['h'], null)).toBe(false);
    expect(rotulada('fisico_simplificado', 'ficha', [], null)).toBe(false);
    expect(rotulada('fisico_simplificado', 'ficha', ['h'], null)).toBe(true);
    expect(rotulada('realista', null, [], null)).toBe(false);
  });
});

describe('estado técnico', () => {
  const estadoDe = (id: PresetId, cenario: DiagnosticScenarioId) => {
    const x = doPreset(id, cenario);
    const e = montarEstadoTecnico(x.modelo, x.estado);
    expect(validaEstado(e), ajv.errorsText(validaEstado.errors)).toBe(true);
    const peca = (i: string) => e.pecas.find((p) => p.id === i)!;
    const ligacao = (i: string) => e.ligacoes.find((l) => l.id === i)!;
    return { e, modelo: x.modelo, estado: x.estado, peca, ligacao };
  };

  it('traz um estado para cada peça e ligação do modelo, na mesma ordem', () => {
    for (const p of LISTA_PRESETS) {
      for (const c of CENARIOS) {
        const { e, modelo } = estadoDe(p.id, c);
        expect(e.pecas.map((x) => x.id)).toEqual(modelo.pecas.map((x) => x.id));
        expect(e.ligacoes.map((x) => x.id)).toEqual(modelo.ligacoes.map((x) => x.id));
      }
    }
  });

  it('repete os alertas que a BCCT/cenário já decidiram, sem criar outros', () => {
    for (const p of LISTA_PRESETS) {
      for (const c of CENARIOS) {
        const { modelo, estado, peca, ligacao } = estadoDe(p.id, c);
        const nivel = { NORMAL: 'normal', WARNING: 'atencao', CRITICAL: 'critico' } as const;
        for (const [componente, alerta] of Object.entries(estado.componentAlerts)) {
          if (componente.startsWith('linha_')) {
            for (const l of modelo.ligacoes.filter((x) => x.linha === componente)) expect(ligacao(l.id).alerta, `${p.id} ${c} ${l.id}`).toBe(nivel[alerta!]);
          } else if (modelo.pecas.some((x) => x.id === componente)) {
            expect(peca(componente).alerta, `${p.id} ${c} ${componente}`).toBe(nivel[alerta!]);
          }
        }
      }
    }
  });

  it('geada e padrão de fluxo por cenário', () => {
    const falta = estadoDe('camara_fria_resfriados', 'FALTA_DE_GAS');
    expect(falta.peca('evaporador').geada).toBe('entrada');
    expect(falta.peca('evaporador').padrao).toBe('STARVED');
    expect(falta.ligacao('condensador:saida>tanque_liquido:entrada').padrao).toBe('FLASH_GAS');

    const filtro = estadoDe('camara_fria_resfriados', 'FILTRO_SECADOR_OBSTRUIDO');
    expect(filtro.peca('filtro_secador').geada).toBe('total');
    expect(filtro.ligacao('tanque_liquido:saida>filtro_secador:entrada').padrao).toBe('NORMAL');
    expect(filtro.ligacao('filtro_secador:saida>visor_liquido:entrada').padrao).toBe('FLASH_GAS');
    expect(filtro.ligacao('solenoide:saida>expansao:entrada').padrao).toBe('FLASH_GAS');

    const retorno = estadoDe('camara_fria_resfriados', 'RETORNO_DE_LIQUIDO');
    expect(retorno.peca('evaporador').geada).toBe('total');
    expect(retorno.peca('compressor').padrao).toBe('FLOODED');
    expect(retorno.ligacao('juncao_tomada_baixa:saida>compressor:succao').padrao).toBe('FLOODED');
    expect(retorno.ligacao('juncao_tomada_baixa:saida>compressor:succao').geada).toBe('total');
  });

  it('sem leituras não há grandezas; o estado de cenário é ilustrativo', () => {
    const { e } = estadoDe('camara_fria_resfriados', 'NORMAL');
    expect(e.grandezas).toEqual([]);
    expect(e.fidelidade.nivel).toBe('ilustrativo');
  });

  it('com leituras, cada número diz de onde veio e não é recalculado', () => {
    const perfil = PERFIS_PADRAO.find((p) => p.id === 'camara_resfriados')!;
    const estado = mapearDiagnosticoParaCircuito({
      perfil,
      leituras: {
        fluido: 'R404A', unidade: 'psig', altitude: 0, pBaixa: 58, pAlta: 260, tSuccao: 2, tLiquido: 36,
        compressor: 'alternativo_scroll',
      },
    });
    const modelo = montarModeloTecnico(estado, TODOS);
    const e = montarEstadoTecnico(modelo, estado);
    expect(validaEstado(e), ajv.errorsText(validaEstado.errors)).toBe(true);
    const g = (id: string) => e.grandezas.find((x) => x.id === id);
    expect(g('pressao_baixa')).toStrictEqual({ id: 'pressao_baixa', valor: 58, unidade: 'psig', origem: 'medido', medicao: 'medicao.pressao_baixa' });
    expect(g('temperatura_evaporacao')).toStrictEqual({
      id: 'temperatura_evaporacao', valor: estado.leituras!.tEvaporacao, unidade: '°C', origem: 'tabela_bcct', medicao: null,
    });
    expect(g('sh')).toStrictEqual({ id: 'sh', valor: estado.leituras!.sh, unidade: 'K', origem: 'calculado_bcct', medicao: 'medicao.sh' });
    expect(g('dt_filtro')).toBeUndefined(); // não medido: não aparece
  });
});

describe('o Canvas continua sendo coberto pelo modelo', () => {
  it('as peças da linha são exatamente as que o Canvas desenha', () => {
    for (const { nome, estado, acessorios, modelo } of montagens()) {
      const doCanvas = planoLinha(estado, acessorios).pecas.map((p) => elementoDoAlvo(p.id).id).sort();
      const linha = ['tanque_liquido', 'filtro_secador', 'visor_liquido', 'solenoide', 'expansao',
        'acumulador_succao', 'separador_oleo', 'pressostato_alta', 'pressostato_baixa'];
      expect(modelo.pecas.map((p) => p.id).filter((i) => linha.includes(i)).sort(), nome).toEqual(doCanvas);
    }
  });

  it('tudo o que se toca no Canvas tem identificador no modelo, nos cenários e montagens', () => {
    for (const { nome, estado, acessorios, modelo } of montagens()) {
      const alvos = montarAlvos(planoLinha(estado, acessorios), planoCompressor(estado.compressor, estado.efeitos));
      for (const alvo of alvos) {
        const el = elementoDoAlvo(alvo.id as IdAlvo);
        const existe = el.tipo === 'peca' ? modelo.pecas.some((p) => p.id === el.id)
          : el.tipo === 'linha' ? modelo.ligacoes.some((l) => l.linha === el.id)
          : modelo.medicoes.some((x) => x.id === el.id);
        expect(existe, `${nome}: ${alvo.id} → ${el.tipo} ${el.id}`).toBe(true);
      }
    }
  });
});

describe('separação de responsabilidades', () => {
  it('o modelo não importa a tela, a renderização nem as contas científicas', () => {
    const pasta = new URL('../src/modelo-tecnico/', import.meta.url);
    const fontes = readdirSync(pasta).filter((f) => f.endsWith('.ts'));
    expect(fontes.length).toBeGreaterThan(0);
    for (const arquivo of fontes) {
      const texto = readFileSync(new URL(arquivo, pasta), 'utf8');
      for (const [linha, origem] of texto.matchAll(/^(?:import|export)[^;]*?from '([^']+)';/gms)) {
        if (origem.startsWith('./')) continue;
        // De fora só entram tipos, e só do domínio do simulador.
        expect(origem, arquivo).toBe('../core/simulador');
        expect(linha, arquivo).toMatch(/^(import|export) type /);
      }
    }
  });
});
