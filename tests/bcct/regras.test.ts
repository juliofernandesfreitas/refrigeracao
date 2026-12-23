/**
 * BCCT · etapa J · o que os esquemas e o validador aceitam e recusam, entrada por entrada.
 * Cada teste cita a regra do documento que ele protege. Amostras sintéticas (IDs da faixa 9000): não são conhecimento.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { criarValidador, type ErroBCCT } from '../../tools/bcct/validador';
import { PASTA_ESQUEMAS, amostras, copia, historico, type Objeto } from './amostras';

const v = criarValidador(PASTA_ESQUEMAS);
const A = amostras();
const fmt = (e: ErroBCCT) => `${e.caminho} ${e.palavra} ${e.campo ?? ''} ${e.mensagem}`;

function com(tipo: string, mudar: (o: Objeto & Record<string, any>) => void): Objeto {
  const o = copia(A[tipo]) as Objeto & Record<string, any>;
  mudar(o);
  return o;
}
function aceita(tipo: string, o: Objeto) {
  const e = v.validarEntrada(o, tipo);
  expect(e.map(fmt), JSON.stringify(o)).toEqual([]);
}
function recusa(tipo: string, o: Objeto, trecho: RegExp) {
  const e = v.validarEntrada(o, tipo);
  expect(e.length, `devia recusar: ${JSON.stringify(o)}`).toBeGreaterThan(0);
  expect(e.map(fmt).join('\n')).toMatch(trecho);
}
/** Estado A1 completo para a classe pedida (os mínimos do BCCT-12 §4.6). */
const a1 = (classe: 'S' | 'C' | 'I', extra: Objeto = {}) => ({
  conteudo: 'E3',
  validacao: 'VC1',
  autorizacao: 'A1',
  classe,
  decisao: { data: '2026-12-09', por: 'Júlio', ficha: 'F-999', ...extra },
});

/** Completam amostras para E3, para que o teste falhe só pela regra que ele protege. */
const eqFormal = (o: Record<string, any>) => {
  o.formas = [{ nome: 'sintetica', expressao: 'y = a * x' }];
  o.variaveis = { y: { grandeza: 'GRZ-9001', unidade: 'Pa' }, x: { grandeza: 'GRZ-9002', unidade: 'K' } };
  o.validade = 'domínio sintético';
};
const rinFormal = (o: Record<string, any>) => {
  o.hipotese = 'falha-sintetica-a';
  o.evidencias = [{ sobre: 'GRZ-9001', condicao: 'acima' }];
  o.forca = 'moderada';
  o.relacoes = [{ tipo: 'deriva_de', alvo: 'CAU-9001' }];
};
const cstDoc = (o: Record<string, any>) => {
  o.simbolo = 'k';
  o.valor = 1;
  o.unidade = '1';
  o.incerteza_padrao = 'exata';
};

describe('IDs (BCCT-12 §4.2)', () => {
  it('aceita a largura mínima e números maiores sem zeros à esquerda', () => {
    aceita('eq', com('eq', (o) => (o.id = 'EQ-10000')));
    aceita('eq', com('eq', (o) => (o.no_principal = 'TX-100.12.3')));
    aceita('eq', com('eq', (o) => (o.nos_secundarios = ['TX-07.5.12', 'TX-58.1'])));
  });
  it('recusa grafias fora do registro: largura menor, zero à esquerda além da largura, subnível com zero', () => {
    for (const id of ['EQ-001', 'EQ-00001', 'EQ-1', 'eq-0001']) recusa('eq', com('eq', (o) => (o.id = id)), /\/id/);
    for (const tx of ['TX-7', 'TX-07.05', 'TX-07.0', 'TX-007']) recusa('eq', com('eq', (o) => (o.no_principal = tx)), /no_principal/);
  });
  it('a chave de fonte é mnemônica e não pode ter forma de ID', () => {
    aceita('fonte', com('fonte', (o) => (o.id = 'GOSNEY-OLAMA-1975-B')));
    recusa('fonte', com('fonte', (o) => (o.id = 'ACH-2019')), /\/id/);
    recusa('fonte', com('fonte', (o) => (o.id = 'Callen-1985')), /\/id/);
  });
  it('um campo faltante do cabeçalho dá só o erro de campo faltante, sem eco em outros campos', () => {
    const fun = com('fun', (o) => {
      delete o.titulo;
      o.notas = 'nota sintética';
    });
    expect(v.validarEntrada(fun, 'fun').map(fmt)).toEqual([' required titulo must have required property \'titulo\'']);
    const eq = com('eq', (o) => (o.natureza = 'talvez'));
    const erros = v.validarEntrada(eq, 'eq');
    expect(erros.filter((e) => e.palavra === 'unevaluatedProperties').map(fmt)).toEqual([]);
  });
});

describe('Estados e autorização (BCCT-12 §4.6; BCCT-06 §3.8)', () => {
  it('execução e uso são gerados pelo compilador: escritos à mão, são recusados', () => {
    recusa('eq', com('eq', (o) => (o.estado.execucao = 'X1')), /execucao/);
    recusa('eq', com('eq', (o) => (o.estado.uso = 'U1')), /uso/);
  });
  it('A1 exige classe e decisão; classe e decisão sem A1 são recusadas', () => {
    recusa('eq', com('eq', (o) => (o.estado = { conteudo: 'E3', validacao: 'VC1', autorizacao: 'A1' })), /classe|decisao/);
    recusa('eq', com('eq', (o) => (o.estado = { ...o.estado, classe: 'C' })), /classe/);
  });
  it('só o Júlio autoriza (regra de ouro)', () => {
    recusa('cpt', com('cpt', (o) => {
      o.revisao = 'R2';
      o.estado = { ...a1('I'), conteudo: 'E1', validacao: 'VC0', decisao: { data: '2026-12-09', por: 'Claude Code' } };
    }), /decisao\/por/);
  });
  it('classe C: exige E3, R2 e ficha; com VC1 é aceita', () => {
    const base = (o: Record<string, any>) => {
      eqFormal(o);
      o.revisao = 'R2';
      o.natureza = 'modelo-aproximado';
      o.estado = a1('C');
    };
    aceita('eq', com('eq', base));
    recusa('eq', com('eq', (o) => { base(o); o.revisao = 'R1'; }), /revisao/);
    recusa('eq', com('eq', (o) => { base(o); o.estado.conteudo = 'E2'; }), /conteudo/);
    recusa('eq', com('eq', (o) => { base(o); delete o.estado.decisao.ficha; }), /ficha/);
  });
  it('P-07: heurística com VC0 só com autorização específica, natureza explícita e limites de aplicação', () => {
    const heur = (o: Record<string, any>) => {
      rinFormal(o);
      o.revisao = 'R2';
      o.natureza = 'heuristica-de-campo';
      o.estado = { ...a1('C', { limites_de_aplicacao: 'só para sistema sintético de teste' }), validacao: 'VC0' };
    };
    aceita('rin', com('rin', heur));
    recusa('rin', com('rin', (o) => { heur(o); delete o.estado.decisao.limites_de_aplicacao; }), /limites_de_aplicacao/);
    recusa('rin', com('rin', (o) => { heur(o); o.natureza = 'correlacao-empirica'; }), /natureza/);
  });
  it('classe S: VC0 só com conhecimento consolidado', () => {
    const seg = (o: Record<string, any>) => {
      cstDoc(o);
      o.revisao = 'R2';
      o.natureza = 'modelo-aproximado';
      o.estado = { ...a1('S'), validacao: 'VC0' };
    };
    recusa('cst', com('cst', seg), /natureza|validacao/);
    aceita('cst', com('cst', (o) => { seg(o); o.natureza = 'consolidado'; }));
  });
  it('classe I (informativo): basta R2', () => {
    aceita('cpt', com('cpt', (o) => {
      o.revisao = 'R2';
      o.estado = { conteudo: 'E1', validacao: 'VC0', autorizacao: 'A1', classe: 'I', decisao: { data: '2026-12-09', por: 'Júlio' } };
    }));
    recusa('cpt', com('cpt', (o) => {
      o.revisao = 'R1';
      o.estado = { conteudo: 'E1', validacao: 'VC0', autorizacao: 'A1', classe: 'I', decisao: { data: '2026-12-09', por: 'Júlio' } };
    }), /revisao/);
  });
  it('legado com inconsistência conhecida não é confiável: com pendência, fica em VC0', () => {
    aceita('eq', com('eq', (o) => (o.estado = { conteudo: 'E2', validacao: 'VC0', autorizacao: 'AL', pendencias: ['LAC-01', 'ACH-100'] })));
    recusa('eq', com('eq', (o) => {
      o.natureza = 'modelo-aproximado';
      o.estado = { conteudo: 'E2', validacao: 'VC1', autorizacao: 'AL', pendencias: ['LAC-01'] };
    }), /validacao/);
    recusa('eq', com('eq', (o) => (o.estado = { ...o.estado, pendencias: ['LAC-01'] })), /pendencias/);
    recusa('eq', com('eq', (o) => (o.estado = { conteudo: 'E2', validacao: 'VC0', autorizacao: 'AL', pendencias: ['TER-001'] })), /pendencias/);
  });
  it('o acúmulo documental não depende de autorização: E3, R3 e VC3 com A0 são aceitos', () => {
    aceita('mod', com('mod', (o) => {
      o.natureza = 'modelo-aproximado';
      o.revisao = 'R3';
      o.estado = { conteudo: 'E3', validacao: 'VC3', autorizacao: 'A0' };
      o.equacoes = ['EQ-9001'];
      o.hipoteses = ['hipótese sintética'];
      o.validade = 'domínio sintético';
    }));
  });
  it('natureza: só as oito categorias do BCCT-06 §3.6, escritas sem acento', () => {
    for (const n of ['consolidada', 'heurística-de-campo', 'empirico']) recusa('eq', com('eq', (o) => (o.natureza = n)), /natureza/);
  });
  it('“não validado” e “hipótese” não combinam com validação científica', () => {
    recusa('eq', com('eq', (o) => (o.estado.validacao = 'VC1')), /validacao|natureza/);
    recusa('eq', com('eq', (o) => { o.natureza = 'hipotese'; o.estado.validacao = 'VC2'; }), /validacao|natureza/);
  });
  it('situação coerente com os eixos: Aprovada exige A1; Validada exige VC1 ou mais', () => {
    recusa('eq', com('eq', (o) => (o.situacao = 'Aprovada')), /autorizacao/);
    recusa('eq', com('eq', (o) => { o.natureza = 'modelo-aproximado'; o.situacao = 'Validada'; }), /validacao/);
  });
  it('histórico: a última versão é a versão da entrada; datas no formato AAAA-MM-DD', () => {
    recusa('eq', com('eq', (o) => (o.versao = 2)), /historico-versao/);
    recusa('eq', com('eq', (o) => (o.historico = [{ versao: 1, data: '09/12/2026', por: 'X', nota: 'y' }])), /data/);
    aceita('eq', com('eq', (o) => {
      o.versao = 2;
      o.historico = [...historico(), { versao: 2, data: '2026-12-10', por: 'Júlio', decisao: 'revisão sintética' }];
    }));
  });
});

describe('Relações (BCCT-12 §4.3: lista fechada)', () => {
  const rel = (tipo: string, alvo: string, de = 'eq') => com(de, (o) => (o.relacoes = [{ tipo, alvo }]));
  it('recusa relação fora da lista, inversa escrita à mão e relação gerada', () => {
    recusa('eq', rel('similar_a', 'EQ-9002'), /relacao-fora-do-vocabulario/);
    recusa('eq', rel('generaliza', 'EQ-9002'), /relacao-inversa/);
    recusa('eq', rel('implementado_em', 'EQ-9002'), /relacao-gerada/);
  });
  it('confere origem e alvo onde o documento os define', () => {
    aceita('eq', rel('usa_grandeza', 'GRZ-9001'));
    recusa('eq', rel('usa_grandeza', 'CST-9001'), /relacao-alvo/);
    recusa('cpt', rel('usa_grandeza', 'GRZ-9001', 'cpt'), /relacao-origem/);
    recusa('eq', rel('valida', 'EQ-9002'), /relacao-origem/);
    aceita('eq', rel('cita', 'CALLEN-1985'));
    recusa('eq', rel('cita', 'EQ-9002'), /relacao-alvo/);
    aceita('eq', rel('usado_por', 'TER-002'));
    aceita('eq', rel('usado_por', 'FUN-9001'));
    recusa('eq', rel('usado_por', 'EQ-9002'), /relacao-alvo/);
  });
  it('recusa relação de uma entrada com ela mesma', () => {
    recusa('eq', rel('depende_de', 'EQ-9001'), /relacao-consigo/);
  });
});

describe('Conceito: perfil de 28 aspectos em 10 facetas (BCCT-06 §11)', () => {
  it('o esquema tem 10 facetas e 27 aspectos; o 27º (referências científicas) é o campo comum fontes', () => {
    const cpt = JSON.parse(readFileSync(`${PASTA_ESQUEMAS}/cpt.schema.json`, 'utf8'));
    const facetas = cpt.$defs.perfil.properties;
    expect(Object.keys(facetas).length).toBe(10);
    const aspectos = Object.values(facetas).flatMap((f: any) => Object.keys(f.properties));
    expect(aspectos.length).toBe(27);
    // A faceta “Fontes e fronteira” guarda só o 28º aspecto; as referências ficam no campo comum `fontes`.
    expect(Object.keys(facetas.fontes_e_fronteira.properties)).toEqual(['pesquisas_emergentes']);
    expect(aspectos.some((a) => a.startsWith('referencias'))).toBe(false);
  });
  it('faceta ou aspecto inventado é recusado; aspecto “não se aplica” exige motivo', () => {
    recusa('cpt', com('cpt', (o) => (o.perfil = { curiosidades: {} })), /curiosidades/);
    recusa('cpt', com('cpt', (o) => (o.perfil = { historia: { anedotas: 'x' } })), /anedotas/);
    recusa('cpt', com('cpt', (o) => (o.perfil = { historia: { desenvolvimento_historico: { nao_se_aplica: '' } } })), /nao_se_aplica/);
    aceita('cpt', com('cpt', (o) => (o.perfil = { historia: { desenvolvimento_historico: { nao_se_aplica: 'conceito sintético sem história' } } })));
    aceita('cpt', com('cpt', (o) => (o.perfil = { historia: { desenvolvimento_historico: 'a pesquisar' } })));
  });
  const e2 = (o: Record<string, any>) => {
    o.estado.conteudo = 'E2';
    o.perfil = { definicao_e_fundamentos: { definicao: 'Definição sintética.' } };
    o.fontes = [{ ref: 'TESTE-SINTETICO-2026', local: 'p. 1' }];
  };
  it('E2 exige definição e ao menos uma fonte com local conferido', () => {
    aceita('cpt', com('cpt', e2));
    recusa('cpt', com('cpt', (o) => { e2(o); o.fontes[0].local = 'a confirmar'; }), /fontes/);
    recusa('cpt', com('cpt', (o) => { e2(o); o.perfil.definicao_e_fundamentos.definicao = 'a pesquisar'; }), /definicao/);
    recusa('cpt', com('cpt', (o) => { e2(o); delete o.perfil; }), /perfil/);
  });
  it('E3 exige equações ou regras, condições de validade, limitações e caso de validação', () => {
    const e3 = (o: Record<string, any>) => {
      e2(o);
      o.estado.conteudo = 'E3';
      o.perfil.formalizacao = { equacoes_fundamentais: ['EQ-9001'] };
      o.perfil.validade = { condicoes_de_validade: 'domínio sintético', limitacoes: 'limitação sintética' };
      o.perfil.evidencia = { casos_de_validacao: ['CV-9001'] };
    };
    aceita('cpt', com('cpt', e3));
    aceita('cpt', com('cpt', (o) => { e3(o); delete o.perfil.formalizacao; o.perfil.aplicacao = { implicacoes_diagnosticas: ['RIN-9001'] }; }));
    recusa('cpt', com('cpt', (o) => { e3(o); delete o.perfil.formalizacao; }), /formalizacao|equacoes_fundamentais|implicacoes_diagnosticas/);
    recusa('cpt', com('cpt', (o) => { e3(o); delete o.perfil.validade.limitacoes; }), /limitacoes/);
    recusa('cpt', com('cpt', (o) => { e3(o); o.perfil.evidencia.casos_de_validacao = 'a pesquisar'; }), /casos_de_validacao/);
  });
});

describe('Equação e modelo', () => {
  it('E3 exige as formas, as variáveis e a validade da equação; e as equações, hipóteses e validade do modelo', () => {
    recusa('eq', com('eq', (o) => (o.estado.conteudo = 'E3')), /formas/);
    recusa('mod', com('mod', (o) => (o.estado.conteudo = 'E3')), /equacoes/);
  });
  it('variável de equação aponta para uma grandeza GRZ', () => {
    const eq = (g: string) => com('eq', (o) => (o.variaveis = { P: { grandeza: g, unidade: 'Pa' } }));
    aceita('eq', eq('GRZ-9001'));
    recusa('eq', eq('CST-9001'), /grandeza/);
  });
});

describe('Relação causal CAU (BCCT-12 §4.5; BCCT-06 §12)', () => {
  it('evidências contrárias são obrigatórias, mesmo vazias', () => {
    recusa('cau', com('cau', (o) => delete o.evidencias_contra), /evidencias_contra/);
  });
  it('cada evidência a favor declara o grau de independência (BCCT-12 §7.9)', () => {
    recusa('cau', com('cau', (o) => (o.evidencias_a_favor = [{ ref: 'TESTE-SINTETICO-2026', local: 'p. 1' }])), /independencia/);
    aceita('cau', com('cau', (o) => (o.evidencias_a_favor = [{ ref: 'CV-9001', independencia: 'experimento' }])));
  });
  it('sem mecanismo, a relação é empírica: não pode ser “consolidado” nem “modelo aproximado”', () => {
    recusa('cau', com('cau', (o) => (o.natureza = 'modelo-aproximado')), /natureza|mecanismo/);
    aceita('cau', com('cau', (o) => (o.natureza = 'correlacao-empirica')));
    aceita('cau', com('cau', (o) => { o.natureza = 'modelo-aproximado'; o.mecanismo = 'MOD-9001'; }));
  });
  it('força da evidência é ordinal, nunca probabilidade', () => {
    for (const f of [0.8, 'provavel', '80%']) recusa('cau', com('cau', (o) => (o.forca_da_evidencia = f)), /forca_da_evidencia/);
  });
  it('interação só soma, mascara, inverte ou cancela (ou fica “a confirmar”)', () => {
    aceita('cau', com('cau', (o) => (o.interacoes = [{ com: 'falha-sintetica-c', efeito: 'mascara' }])));
    recusa('cau', com('cau', (o) => (o.interacoes = [{ com: 'falha-sintetica-c', efeito: 'atrapalha' }])), /efeito/);
  });
});

describe('Regra de inferência RIN', () => {
  it('formalizada (E3), declara de que CAU deriva (BCCT-12 §4.5, regra 1)', () => {
    const e3 = (o: Record<string, any>) => {
      rinFormal(o);
      o.estado.conteudo = 'E3';
    };
    aceita('rin', com('rin', e3));
    recusa('rin', com('rin', (o) => { e3(o); delete o.relacoes; }), /deriva_de/);
    recusa('rin', com('rin', (o) => { e3(o); o.relacoes = [{ tipo: 'deriva_de', alvo: 'MOD-9001' }]; }), /deriva_de/);
  });
});

describe('Caso de validação CV: verificação não é validação (BCCT-12 §4.6, §7.9)', () => {
  it('validação exige independência de experimento ou de campo', () => {
    recusa('cv', com('cv', (o) => { o.proposito = 'validacao'; o.relacoes = [{ tipo: 'valida', alvo: 'EQ-9001' }]; }), /independencia/);
    aceita('cv', com('cv', (o) => {
      o.proposito = 'validacao';
      o.independencia = 'campo';
      o.relacoes = [{ tipo: 'valida', alvo: 'EQ-9001' }];
    }));
  });
  it('o propósito e a relação concordam: verificação usa `verifica`; validação usa `valida`', () => {
    recusa('cv', com('cv', (o) => (o.relacoes = [{ tipo: 'valida', alvo: 'EQ-9001' }])), /verifica/);
  });
});

describe('Propriedade PRP: licença do REFPROP (P-04)', () => {
  const arquivo = { caminho: 'pacotes/teste.json', sha256: 'a'.repeat(64), formato: 'json' };
  it('dado derivado do REFPROP sem licença conferida não pode ter arquivo de dados', () => {
    recusa('prp', com('prp', (o) => {
      o.origem_dos_dados = ['refprop'];
      o.licenca_dos_dados = { situacao: 'a-conferir' };
      o.arquivo = arquivo;
    }), /arquivo/);
    aceita('prp', com('prp', (o) => {
      o.origem_dos_dados = ['refprop'];
      o.licenca_dos_dados = { situacao: 'a-conferir' };
    }));
    aceita('prp', com('prp', (o) => {
      o.origem_dos_dados = ['refprop'];
      o.licenca_dos_dados = { situacao: 'conferida', data: '2026-12-09', nota: 'conferência sintética de teste' };
      o.arquivo = arquivo;
    }));
  });
});

describe('Experiência de campo EXP: privacidade (BCCT-12 §7.6)', () => {
  it('recusa dado pessoal e exige consentimento; local no máximo por cidade', () => {
    for (const campo of ['cliente', 'telefone', 'endereco', 'placa']) {
      recusa('exp', com('exp', (o) => (o[campo] = 'x')), new RegExp(campo));
    }
    recusa('exp', com('exp', (o) => (o.consentimento = false)), /consentimento/);
    aceita('exp', com('exp', (o) => (o.local = { cidade: 'Cidade Sintética', uf: 'MG' })));
    recusa('exp', com('exp', (o) => (o.local = { cidade: 'Cidade Sintética', rua: 'Rua X' })), /rua/);
  });
});

describe('Grandeza e constante', () => {
  it('GRZ documentada tem dimensão nas sete grandezas de base do SI', () => {
    recusa('grz', com('grz', (o) => (o.estado.conteudo = 'E2')), /dimensao/);
    aceita('grz', com('grz', (o) => {
      o.estado.conteudo = 'E2';
      o.simbolo = 'G';
      o.especie = 'pressao';
      o.unidade_si = 'kg/(m*s2)';
      o.dimensao = { massa: 1, comprimento: -1, tempo: -2 };
    }));
    recusa('grz', com('grz', (o) => (o.dimensao = { energia: 1 })), /energia/);
  });
  it('GRZ documentada declara a espécie: identidade semântica além da dimensão (complementação da K+, KP-02)', () => {
    const documentada = (especie?: string) =>
      com('grz', (o) => {
        o.estado.conteudo = 'E2';
        o.simbolo = 'G';
        if (especie !== undefined) o.especie = especie;
        o.unidade_si = 'kg/(m*s2)';
        o.dimensao = { massa: 1, comprimento: -1, tempo: -2 };
      });
    recusa('grz', documentada(), /especie/);
    recusa('grz', documentada('Pressão'), /especie/);
    aceita('grz', documentada('classe-dimensional'));
  });
  it('CST: incerteza padrão é número não negativo ou “exata”', () => {
    const cst = (u: unknown) => com('cst', (o) => { o.valor = 1; o.unidade = '1'; o.simbolo = 'k'; o.incerteza_padrao = u; });
    aceita('cst', cst('exata'));
    aceita('cst', cst(0.002));
    recusa('cst', cst(-1), /incerteza_padrao/);
  });
});

describe('Oportunidade OPO (BCCT-11 §15)', () => {
  const onze = {
    origem: ['EQ-9001'],
    fenomenos: 'fenômeno sintético',
    equacoes_e_modelos: ['EQ-9001'],
    dados_de_entrada: 'dado sintético',
    resultados_esperados: 'resultado sintético',
    funcionalidades_possiveis: 'tela sintética',
    dependencias: 'nenhuma (sintético)',
    limitacoes: 'limitação sintética',
    viabilidade: { nivel: 'media', justificativa: 'justificativa sintética' },
    requisitos_de_validacao: { casos: 'casos sintéticos', classe: 'C' },
    beneficios: 'benefício sintético',
  };
  it('analisada exige os 11 campos', () => {
    recusa('opo', com('opo', (o) => (o.situacao = 'analisada')), /fenomenos/);
    aceita('opo', com('opo', (o) => Object.assign(o, onze, { situacao: 'analisada' })));
  });
  it('viabilidade é qualitativa, nunca percentual', () => {
    recusa('opo', com('opo', (o) => (o.viabilidade = { nivel: 70, justificativa: 'x' })), /nivel/);
  });
  it('priorizada ou descartada só com decisão do Júlio; descartada com o motivo', () => {
    recusa('opo', com('opo', (o) => Object.assign(o, onze, { situacao: 'priorizada' })), /decisao/);
    aceita('opo', com('opo', (o) => Object.assign(o, onze, { situacao: 'priorizada', decisao: { data: '2026-12-09', por: 'Júlio' } })));
    recusa('opo', com('opo', (o) => Object.assign(o, { situacao: 'descartada', decisao: { data: '2026-12-09', por: 'Júlio' } })), /motivo/);
  });
});

describe('Taxonomia TX (BCCT-09 §1)', () => {
  it('o grau D é aberto (sem máximo); o código do filho estende o do pai', () => {
    aceita('tx', com('tx', (o) => (o.grau = 'D7')));
    recusa('tx', com('tx', (o) => (o.grau = 'D')), /grau/);
    recusa('tx', com('tx', (o) => (o.nos[0].nos[0].id = 'TX-98.1.1')), /tx-filho/);
  });
});

describe('Fonte (BCCT-05 §4.2; BCCT-12 §5.5)', () => {
  it('substituída aponta a substituta; acesso tem valores fechados; tese é tipo válido', () => {
    recusa('fonte', com('fonte', (o) => (o.situacao = 'substituida')), /substituida_por/);
    recusa('fonte', com('fonte', (o) => (o.acesso = 'transcrição do Júlio')), /acesso/);
    aceita('fonte', com('fonte', (o) => (o.tipo = 'tese')));
  });
});
