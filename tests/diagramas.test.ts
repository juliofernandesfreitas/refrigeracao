import { describe, it, expect } from 'vitest';
import { CONTROLADORES, acharControlador } from '../src/core/controladores/catalogo';
import { CIRCUITOS, COMPONENTES, acharCircuito } from '../src/core/diagramas/catalogo';
import { validarCircuito } from '../src/core/diagramas/validar';
import { mapaDeBornes, montarEsquema, normalizarOpcoes, opcoesPadrao } from '../src/core/diagramas/montagem';
import { desenhar, quebrar } from '../src/core/diagramas/desenho';
import { montarPdfComJpeg, nomeDoArquivoDiagrama } from '../src/core/diagramas/exportar';
import { MONTAGENS, type CircuitoControlador, type Potencia } from '../src/core/diagramas/tipos';
import type { Controlador } from '../src/core/controladores/tipos';

const IDS = ['fullgauge_tc900e_power', 'fullgauge_mt512e_2hp', 'coel_e34b_wifi'];
/** Full Gauge que ganharam o diagrama gráfico depois, cada um lido no desenho do próprio manual. */
const NOVOS = ['fullgauge_tc900e_2hp', 'fullgauge_tc900e_log', 'fullgauge_mt512e_faston', 'fullgauge_mt512e_log', 'fullgauge_mt516e'];
/** Segundo lote: saídas genéricas, sensor de 4 fios, alimentação separada das cargas. */
const NOVOS_B = ['fullgauge_mt530e_super', 'fullgauge_mt543e_plus', 'fullgauge_rt607e_plus', 'fullgauge_mt512g', 'fullgauge_tic17rgti', 'fullgauge_tc900el_power', 'fullgauge_microsol2e_plus'];
const TODOS = [...IDS, ...NOVOS, ...NOVOS_B];
const clone = <T,>(x: T) => JSON.parse(JSON.stringify(x)) as T;
const circ = (id: string) => clone(acharCircuito(id)!);
const ficha = (id: string) => clone(acharControlador(id)!);

describe('fichas atualizadas pelos manuais', () => {
  it('TC-900E Power: degelo é relé reversível (12 comum, 13 NF, 14 NA), compressor 16-15, ventilador 16-17', () => {
    const f = ficha('fullgauge_tc900e_power');
    const porNumero = (n: number) => f.ligacao.bornes.find((b) => b.numero === n)!;
    expect(porNumero(12).funcao).toBe('comum');
    expect(porNumero(13).funcao).toBe('rele_degelo');
    expect(porNumero(14).funcao).toBe('rele_degelo');
    expect(porNumero(15).funcao).toBe('rele_compressor');
    expect(porNumero(16).funcao).toBe('comum');
    expect(porNumero(17).funcao).toBe('rele_ventilador');
    const deg = f.ligacao.reles.find((r) => r.funcao === 'rele_degelo')!;
    expect(deg.contato).toBe('reversível');
    expect(deg.bornes).toEqual(expect.arrayContaining([12, 13, 14]));
    expect(f.parametros).toHaveLength(58);
    expect(f.conferencia.status).toBe('conferido');
  });

  it('COEL E34B: 1 é o comum das quatro saídas, 2 a 5 são as saídas e 6 e 7 a alimentação (não L1/N em 1 e 2)', () => {
    const f = ficha('coel_e34b_wifi');
    const fun = (n: number) => f.ligacao.bornes.find((b) => b.numero === n)!.funcao;
    expect(fun(1)).toBe('comum');
    expect([2, 3, 4, 5].map(fun)).toEqual(['rele_compressor', 'rele_degelo', 'rele_ventilador', 'rele_luz']);
    expect([6, 7].map(fun)).toEqual(['alimentacao', 'alimentacao']);
    expect(fun(9)).toBe('comum');
    expect(f.parametros).toHaveLength(85);
    expect(f.marca).toBe('Coel');
  });

  it('MT-512E 2HP: alimentação 9, 10 e 11; saída 15 com comum 16; sensor 1-2', () => {
    const f = ficha('fullgauge_mt512e_2hp');
    const fun = (n: number) => f.ligacao.bornes.find((b) => b.numero === n)!.funcao;
    expect([9, 10, 11].map(fun)).toEqual(['alimentacao', 'alimentacao', 'alimentacao']);
    expect(fun(15)).toBe('rele_compressor');
    expect(fun(16)).toBe('comum');
    expect(f.parametros).toHaveLength(21);
  });

  it('as três trazem especificações, alarmes e procedimentos do manual, e tempos codificados guardam o texto do manual', () => {
    for (const id of IDS) {
      const f = ficha(id);
      expect(f.especificacoes!.length, id).toBeGreaterThan(5);
      expect(f.sinalizacoes!.length, id).toBeGreaterThan(5);
      expect(f.procedimentos!.length, id).toBeGreaterThan(3);
    }
    const e = ficha('coel_e34b_wifi');
    expect(e.parametros.some((p) => p.faixaManual && p.padraoManual)).toBe(true);
  });

  it('não há duplicata: um registro por modelo nas três marcas/modelos pedidos', () => {
    for (const id of IDS) expect(CONTROLADORES.filter((c) => c.id === id)).toHaveLength(1);
    expect(CONTROLADORES.filter((c) => c.marca === 'Coel' && /E34B/.test(c.modelo))).toHaveLength(1);
  });
});

describe('circuitos e validação contra a ficha', () => {
  it('todos os circuitos estão no catálogo e batem com a ficha conferida', () => {
    for (const id of TODOS) {
      const c = acharCircuito(id)!;
      expect(c, id).toBeDefined();
      expect(validarCircuito(c, acharControlador(id)), id).toEqual({ validado: true, erros: [] });
    }
    expect(CIRCUITOS).toHaveLength(TODOS.length);
  });

  it('todo componente usado nos esquemas existe no catálogo de componentes', () => {
    for (const id of TODOS) {
      const c = acharCircuito(id)!; const f = acharControlador(id)!;
      for (const m of MONTAGENS) for (const p of ['mono', 'tri'] as Potencia[]) {
        const e = montarEsquema(c, f, { tensao: c.tensoes[0].id, potencia: p, montagem: m.id });
        const tipos = [...e.ramos.flatMap((r) => [r.carga, ...r.serie]), ...e.forca.flatMap((x) => [x.disjuntor, x.contatos, x.carga, ...(x.termico ? [x.termico] : [])])].map((i) => i.tipo);
        for (const t of tipos) expect(COMPONENTES[t], `${id} ${t}`).toBeDefined();
      }
    }
  });

  it('recusa a ligação errada do HTML de referência: degelo do TC-900E com 12 como NF e 13 como comum', () => {
    const c = circ('fullgauge_tc900e_power');
    const deg = c.saidas.find((s) => s.id === 'degelo')!;
    deg.comum = 13; deg.nf = 12;
    const v = validarCircuito(c, acharControlador(c.controlador));
    expect(v.validado).toBe(false);
    expect(v.erros.join('\n')).toMatch(/borne 13 não é comum/);
  });

  it('recusa a ligação errada do HTML de referência: E34B com alimentação em 1 e 2 e comum em 3', () => {
    const c = circ('coel_e34b_wifi');
    c.tensoes = c.tensoes.map((t) => ({ ...t, linha: 1, retorno: 2 }));
    c.comuns = [{ borne: 3, para: 'tudo' }];
    const v = validarCircuito(c, acharControlador(c.controlador));
    expect(v.validado).toBe(false);
    expect(v.erros.join('\n')).toMatch(/não é de alimentação/);
    expect(v.erros.join('\n')).toMatch(/não o marca como comum|não é comum/);
  });

  it('recusa saída num borne de outra função, borne inexistente e ficha ainda a conferir', () => {
    const a = circ('fullgauge_mt512e_2hp'); a.saidas[0].borne = 1;
    expect(validarCircuito(a, acharControlador(a.controlador)).validado).toBe(false);
    const b = circ('fullgauge_mt512e_2hp'); b.sensores[0].bornes = [1, 99];
    expect(validarCircuito(b, acharControlador(b.controlador)).erros.join()).toMatch(/borne 99 não existe/);
    const f = ficha('fullgauge_mt512e_2hp'); f.conferencia = { status: 'a_conferir', fonte: 'rascunho de teste sem manual' };
    expect(validarCircuito(acharCircuito(f.id)!, f).erros.join()).toMatch(/a conferir/);
    expect(validarCircuito(acharCircuito(f.id)!, undefined).validado).toBe(false);
  });

  it('borne que a ficha tem e o desenho esqueceu (ou o contrário) reprova', () => {
    const c = circ('fullgauge_tc900e_power');
    c.caixa.linhas[0].bornes = c.caixa.linhas[0].bornes.filter((b) => b.n !== 17);
    expect(validarCircuito(c, acharControlador(c.controlador)).erros.join()).toMatch(/borne 17 da ficha não está no desenho/);
    const d = circ('fullgauge_tc900e_power') as CircuitoControlador;
    d.caixa.linhas[0].bornes.push({ n: 40, rotulo: '40' });
    expect(validarCircuito(d, acharControlador(d.controlador)).erros.join()).toMatch(/borne 40 desenhado, mas ausente da ficha/);
  });
});

describe('montagem do circuito', () => {
  const tc = () => acharCircuito('fullgauge_tc900e_power')!;
  const mt = () => acharCircuito('fullgauge_mt512e_2hp')!;

  it('padrão é pump down (solenoide) com a primeira tensão', () => {
    expect(opcoesPadrao(tc())).toMatchObject({ montagem: 'pump_down', tensao: '115' });
  });

  it('pump down: a saída do controlador comanda só a solenoide e a contatora vem da linha pelos pressostatos', () => {
    const e = montarEsquema(tc(), acharControlador('fullgauge_tc900e_power')!, { tensao: '115', potencia: 'tri', montagem: 'pump_down' });
    const y1 = e.ramos.find((r) => r.id === 'y1')!, k1 = e.ramos.find((r) => r.id === 'k1')!;
    expect(y1.origem).toEqual({ tipo: 'borne', borne: 15 });
    expect(k1.origem).toEqual({ tipo: 'linha' });
    expect(k1.serie.map((s) => s.rotulo)).toEqual(['PA', 'PB', 'F1']);
    expect(e.forca[0].polos).toBe(3);
  });

  it('solenoide sem pump down: contatora no borne e solenoide em paralelo', () => {
    const e = montarEsquema(tc(), acharControlador('fullgauge_tc900e_power')!, { tensao: '230', potencia: 'mono', montagem: 'solenoide' });
    expect(e.ramos.find((r) => r.id === 'k1')!.origem).toEqual({ tipo: 'borne', borne: 15 });
    expect(e.ramos.find((r) => r.id === 'y1')!.origem).toEqual({ tipo: 'derivado', de: 'k1' });
    expect(e.forca[0].polos).toBe(2);
    expect(e.linha).toBe(11);
    expect(e.retorno).toBe(9);
  });

  it('ligação direta: sem solenoide; direta simples também sem pressostatos', () => {
    const f = acharControlador('fullgauge_tc900e_power')!;
    const a = montarEsquema(tc(), f, { tensao: '115', potencia: 'tri', montagem: 'direto_pressostatos' });
    expect(a.ramos.some((r) => r.id === 'y1')).toBe(false);
    expect(a.ramos.find((r) => r.id === 'k1')!.serie.map((s) => s.rotulo)).toEqual(['PA', 'PB', 'F1']);
    const b = montarEsquema(tc(), f, { tensao: '115', potencia: 'tri', montagem: 'direto' });
    expect(b.ramos.find((r) => r.id === 'k1')!.serie.map((s) => s.rotulo)).toEqual(['F1']);
    expect(b.avisos.join()).toMatch(/sem proteção de pressão/);
  });

  it('carga direta no relé (como no manual da MT-512E): só o motor entre a saída e o neutro, monofásico, sem contatora de compressor', () => {
    const f = acharControlador('fullgauge_mt512e_2hp')!;
    const e = montarEsquema(mt(), f, { tensao: '230', potencia: 'tri', montagem: 'carga_direta' });
    expect(e.opcoes.potencia).toBe('mono');
    expect(e.ramos.map((r) => r.id)).toEqual(['m1']);
    expect(e.ramos[0].origem).toEqual({ tipo: 'borne', borne: 15 });
    expect(e.ramos[0].serie).toEqual([]);
    expect(e.forca).toEqual([]);
    expect(e.linha).toBe(9);
    expect(e.retorno).toBe(11);
    expect(e.avisos.join()).toMatch(/caber no relé/);
    const c = mt();
    const d = desenhar(c, e, validarCircuito(c, f));
    expect(d.svg).toContain('Compressor ligado direto no relé');
    expect(d.svg).toContain('data-g="m1');
    expect(mapaDeBornes(c, e, f).find((x) => x.n === 15)!.destino).toMatch(/M1/);
  });

  it('MT-512E 2HP: 115 Vac usa 9 e 10; 230 Vac usa 9 e 11', () => {
    const f = acharControlador('fullgauge_mt512e_2hp')!;
    const a = montarEsquema(mt(), f, { tensao: '115', potencia: 'mono', montagem: 'carga_direta' });
    const b = montarEsquema(mt(), f, { tensao: '230', potencia: 'mono', montagem: 'carga_direta' });
    expect([a.linha, a.retorno]).toEqual([9, 10]);
    expect([b.linha, b.retorno]).toEqual([9, 11]);
  });

  it('modelo sem degelo (MT-512E) não tem contatora nem resistência de degelo', () => {
    const e = montarEsquema(mt(), acharControlador('fullgauge_mt512e_2hp')!, opcoesPadrao(mt()));
    expect(e.semDegelo).toBe(true);
    expect(e.ramos.some((r) => r.id === 'k2')).toBe(false);
    expect(e.forca.map((x) => x.id)).toEqual(['compressor']);
  });

  it('opções inválidas voltam para valores que o circuito aceita', () => {
    const o = normalizarOpcoes(tc(), { tensao: '999', potencia: 'x' as Potencia, montagem: 'nenhuma' as never });
    expect(o).toEqual({ tensao: '115', potencia: 'tri', montagem: 'pump_down' });
  });

  it('o mapa de bornes diz para onde cada borne da ficha vai', () => {
    const f = acharControlador('fullgauge_tc900e_power')!;
    const e = montarEsquema(tc(), f, { tensao: '115', potencia: 'tri', montagem: 'pump_down' });
    const m = mapaDeBornes(tc(), e, f);
    expect(m.map((x) => x.n)).toEqual(f.ligacao.bornes.map((b) => b.numero).sort((a, b) => a - b));
    expect(m.find((x) => x.n === 15)!.destino).toMatch(/Y1/);
    expect(m.find((x) => x.n === 14)!.destino).toMatch(/K2/);
    expect(m.find((x) => x.n === 11)!.destino).toMatch(/outra tensão/);
    expect(m.find((x) => x.n === 13)!.destino).toMatch(/NF/);
  });
});

describe('Full Gauge com diagrama gráfico, lidos no desenho de cada manual', () => {
  const tens = (id: string, t: string) => acharCircuito(id)!.tensoes.find((x) => x.id === t)!;

  it('MT-512E Faston: alimentação em 7 (retorno) e 8 (115 V) ou 9 (230 V); o comum 14 fica na linha do 8/9 e a carga vai no 13', () => {
    const c = acharCircuito('fullgauge_mt512e_faston')!;
    expect(tens(c.controlador, '115')).toMatchObject({ linha: 8, retorno: 7 });
    expect(tens(c.controlador, '230')).toMatchObject({ linha: 9, retorno: 7 });
    expect(c.saidas).toHaveLength(1);
    expect(c.saidas[0]).toMatchObject({ id: 'compressor', borne: 13, comum: 14 });
    expect(c.semDegelo).toBe(true);
  });

  it('MT-512E Log: igual ao 2HP (9 fase, 10/11 neutro), carga no NA 15 com o comum 16; o NF 14, a rede RS-485 e a D1 não viram carga', () => {
    const c = acharCircuito('fullgauge_mt512e_log')!;
    expect(tens(c.controlador, '115')).toMatchObject({ linha: 9, retorno: 10 });
    expect(tens(c.controlador, '230')).toMatchObject({ linha: 9, retorno: 11 });
    expect(c.saidas[0]).toMatchObject({ borne: 15, comum: 16, nf: 14 });
    const e = montarEsquema(c, acharControlador(c.controlador)!, opcoesPadrao(c));
    expect(e.ramos.every((r) => r.origem.tipo !== 'borne' || r.origem.borne !== 14)).toBe(true);
    const m = mapaDeBornes(c, e, acharControlador(c.controlador)!);
    expect(m.find((x) => x.n === 14)!.destino).toMatch(/NF/);
    expect(m.find((x) => x.n === 5)!.destino).toBe('Livre neste desenho.');
  });

  it('MT-516E: duas saídas, compressor em 15 (comum 16) e saída 2 em 14 (comum 12, NF 13), com os comuns na linha do 9', () => {
    const c = acharCircuito('fullgauge_mt516e')!;
    expect(c.comuns.map((x) => x.borne).sort()).toEqual([12, 16]);
    expect(c.saidas.find((s) => s.id === 'compressor')).toMatchObject({ borne: 15, comum: 16 });
    expect(c.saidas.find((s) => s.id === 'auxiliar')).toMatchObject({ borne: 14, comum: 12, nf: 13 });
    const e = montarEsquema(c, acharControlador(c.controlador)!, opcoesPadrao(c));
    const aux = e.ramos.find((r) => r.id === 'auxiliar')!;
    // O manual não diz que carga a saída 2 comanda: carga genérica, nunca lâmpada nem alarme inventados.
    expect(aux.carga.tipo).toBe('carga_generica');
    expect(c.pendencias.join(' ')).toMatch(/F08/);
  });

  it('TC-900E 2HP e Log: mesma lógica do Power (comuns 12 e 16 na linha do 10/11, 9 é o retorno); o Log tem o borne 1 comum aos sensores', () => {
    for (const id of ['fullgauge_tc900e_2hp', 'fullgauge_tc900e_log']) {
      const c = acharCircuito(id)!;
      expect(tens(id, '115')).toMatchObject({ linha: 10, retorno: 9 });
      expect(tens(id, '230')).toMatchObject({ linha: 11, retorno: 9 });
      expect(c.saidas.map((s) => [s.id, s.borne, s.comum])).toEqual([['compressor', 15, 16], ['degelo', 14, 12], ['ventilador', 17, 16]]);
    }
    const log = acharCircuito('fullgauge_tc900e_log')!;
    expect(log.sensores.find((s) => s.id === 's1')!.bornes).toEqual([1, 2]);
    expect(log.sensores.find((s) => s.id === 's2')!.bornes).toEqual([1, 3]);
    expect(log.sensores.find((s) => s.id === 's3')!.bornes).toEqual([1, 4]);
  });

  it('recusa o TC-900E Log desenhado com o sensor S2 nos bornes 3 e 4 (régua do Power)', () => {
    const c = circ('fullgauge_tc900e_log');
    c.sensores.find((s) => s.id === 's2')!.bornes = [3, 4];
    const v = validarCircuito(c, acharControlador(c.controlador));
    expect(v.validado).toBe(false);
  });

  it('recusa a saída 2 do MT-516E ligada no comum 16 (o comum dela é o 12)', () => {
    const c = circ('fullgauge_mt516e');
    c.saidas.find((s) => s.id === 'auxiliar')!.comum = 16;
    expect(validarCircuito(c, acharControlador(c.controlador)).validado).toBe(false);
  });

  it('MT-530E Super: sonda de 4 fios (bornes 1 a 4), comuns 13 e 16 na linha do 10/11, três saídas genéricas e nenhuma montagem de compressor', () => {
    const c = acharCircuito('fullgauge_mt530e_super')!;
    expect(c.semCompressor).toBe(true);
    expect(c.sensores).toHaveLength(1);
    expect(c.sensores[0].bornes).toEqual([1, 2, 3, 4]);
    expect(tens(c.controlador, '115')).toMatchObject({ linha: 10, retorno: 9 });
    expect(c.saidas.map((x) => [x.borne, x.comum, x.nf])).toEqual([[12, 13, undefined], [15, 16, 14], [17, 16, undefined]]);
    const f = acharControlador(c.controlador)!;
    const e = montarEsquema(c, f, opcoesPadrao(c));
    expect(e.forca).toHaveLength(0);
    expect(e.ramos.every((r) => r.carga.tipo === 'carga_generica')).toBe(true);
    const d = desenhar(c, e, validarCircuito(c, f), f.conferencia.versaoManual);
    for (const n of [1, 2, 3, 4]) expect(d.svg).toContain(`data-borne="${n}"`);
    expect(d.svg).toContain('Cargas ligadas direto nas saídas');
  });

  it('MT-543E Plus: quatro saídas, comum 15 para as saídas 1 a 3 e comum 16 para a 4; o manual não desenha os comuns e isso fica como pendência', () => {
    const c = acharCircuito('fullgauge_mt543e_plus')!;
    expect(c.saidas.map((x) => [x.borne, x.comum])).toEqual([[12, 15], [13, 15], [14, 15], [17, 16]]);
    expect(tens(c.controlador, '115')).toMatchObject({ linha: 10, retorno: 9 });
    expect(c.pendencias.join(' ')).toMatch(/não desenha a ligação dos comuns/);
  });

  it('RT-607E Plus: THERM é o compressor (15, comum 16) e EVENT é genérica (14, comum 12, NF 13); a D1 é opcional', () => {
    const c = acharCircuito('fullgauge_rt607e_plus')!;
    expect(c.saidas.find((x) => x.id === 'compressor')).toMatchObject({ borne: 15, comum: 16 });
    expect(c.saidas.find((x) => x.id === 'evento')).toMatchObject({ borne: 14, comum: 12, nf: 13 });
    expect(c.sensores.find((x) => x.id === 'd1')).toMatchObject({ bornes: [7, 8], opcional: true });
  });

  it('MT-512G e TIC-17RGTi: neutro no 7, fase no 8 (115 V) ou 9 (230 V), comum 10 na mesma linha, carga no 11', () => {
    for (const id of ['fullgauge_mt512g', 'fullgauge_tic17rgti']) {
      const c = acharCircuito(id)!;
      expect(tens(id, '115')).toMatchObject({ linha: 8, retorno: 7 });
      expect(tens(id, '230')).toMatchObject({ linha: 9, retorno: 7 });
      expect(c.saidas[0]).toMatchObject({ borne: 11, comum: 10 });
    }
    expect(tens('fullgauge_tic17rgti', '115').nota).toMatch(/bloqueio/);
  });

  it('TC-900EL Power: alimentação do controlador (12/24 Vac/dc) separada das cargas, que entram nos comuns 12 e 16', () => {
    const c = acharCircuito('fullgauge_tc900el_power')!;
    expect(c.alimentacaoCargas).toBeDefined();
    expect(tens(c.controlador, '12')).toMatchObject({ linha: 10, retorno: 9 });
    expect(tens(c.controlador, '24')).toMatchObject({ linha: 11, retorno: 9 });
    const f = acharControlador(c.controlador)!;
    const e = montarEsquema(c, f, opcoesPadrao(c));
    expect(e.subtitulo).toMatch(/controlador 12 Vac\/dc/);
    const d = desenhar(c, e, validarCircuito(c, f));
    // a fonte do controlador não toca nas barras L e N das cargas
    expect(d.svg).toContain('fonte do controlador');
    expect(d.svg).not.toContain('data-g="b9 N"');
    const m = mapaDeBornes(c, e, f);
    expect(m.find((x) => x.n === 9)!.destino).toMatch(/fonte própria de baixa tensão/);
    expect(m.find((x) => x.n === 12)!.destino).toMatch(/alimentação das cargas/);
  });

  it('Microsol II E Plus: bomba no 15 e apoios 1 e 2 nos bornes 14 e 17; S2, S3 e D1 dividem o borne 1', () => {
    const c = acharCircuito('fullgauge_microsol2e_plus')!;
    expect(c.saidas.map((x) => [x.id, x.borne, x.comum])).toEqual([['apoio1', 14, 12], ['bomba', 15, 16], ['apoio2', 17, 16]]);
    expect(c.sensores.filter((x) => x.bornes.includes(1)).map((x) => x.id).sort()).toEqual(['d1', 's2', 's3']);
    expect(acharControlador(c.controlador)!.ligacao.bornes.find((b) => b.numero === 1)!.funcao).toBe('comum');
  });

  it('circuito sem compressor com a saída de compressor, ou saída genérica sem carga, é recusado', () => {
    const a = circ('fullgauge_mt530e_super'); a.saidas[0].id = 'compressor';
    expect(validarCircuito(a, acharControlador(a.controlador)).validado).toBe(false);
    const b = circ('fullgauge_mt543e_plus'); delete b.saidas[0].carga;
    expect(validarCircuito(b, acharControlador(b.controlador)).erros.join(' ')).toMatch(/falta a carga genérica/);
  });

  it('o validador reprova um sensor com bornes de funções diferentes e um circuito que usa o comum errado do MT-543E', () => {
    const a = circ('fullgauge_microsol2e_plus'); a.sensores.find((x) => x.id === 's3')!.bornes = [2, 3];
    expect(validarCircuito(a, acharControlador(a.controlador)).validado).toBe(false);
    const b = circ('fullgauge_mt543e_plus'); b.saidas[3].comum = 15;
    expect(validarCircuito(b, acharControlador(b.controlador)).validado).toBe(false);
  });

  it('os modelos sem circuito continuam sem diagrama gráfico (D-Core não traz esquema no manual)', () => {
    expect(acharCircuito('fullgauge_dcore_eco')).toBeUndefined();
    expect(acharControlador('fullgauge_dcore_eco')!.ligacao.semEsquema).toBe(true);
  });
});

describe('desenho SVG', () => {
  const todas = () => TODOS.flatMap((id) => {
    const c = acharCircuito(id)!; const f = acharControlador(id)!;
    return c.tensoes.flatMap((t) => MONTAGENS.flatMap((m) => (['mono', 'tri'] as Potencia[]).map((p) => ({ c, f, o: { tensao: t.id, potencia: p, montagem: m.id } }))));
  });

  it('gera SVG bem formado (sem atributo repetido) para todas as combinações', () => {
    for (const { c, f, o } of todas()) {
      const d = desenhar(c, montarEsquema(c, f, o), validarCircuito(c, f), f.conferencia.versaoManual);
      expect(d.svg.startsWith('<svg')).toBe(true);
      expect(d.svg.endsWith('</svg>')).toBe(true);
      for (const tag of d.svg.match(/<[a-zA-Z][^>]*>/g) ?? []) {
        const nomes = [...tag.matchAll(/\s([a-zA-Z:-]+)=/g)].map((x) => x[1]);
        expect(new Set(nomes).size, tag).toBe(nomes.length);
      }
      expect(d.altura).toBeGreaterThan(900);
      expect(d.regioes.potencia.w).toBeGreaterThan(0);
    }
  });

  it('cada borne da ficha é um alvo tocável com data-borne', () => {
    for (const id of TODOS) {
      const c = acharCircuito(id)!; const f = acharControlador(id)!;
      const d = desenhar(c, montarEsquema(c, f, opcoesPadrao(c)), validarCircuito(c, f));
      for (const b of f.ligacao.bornes) expect(d.svg, `${id} ${b.numero}`).toContain(`data-borne="${b.numero}"`);
    }
  });

  it('selo: conferido quando a ficha bate; NÃO VALIDADO com os erros quando não', () => {
    const c = acharCircuito('fullgauge_tc900e_power')!; const f = acharControlador('fullgauge_tc900e_power')!;
    const ok = desenhar(c, montarEsquema(c, f, opcoesPadrao(c)), validarCircuito(c, f), f.conferencia.versaoManual);
    expect(ok.svg).toContain('BORNES CONFERIDOS NO MANUAL');
    expect(ok.svg).not.toContain('NÃO VALIDADO');
    const ruim = circ('fullgauge_tc900e_power'); ruim.saidas[1].comum = 13;
    const v = validarCircuito(ruim, f);
    const nok = desenhar(ruim, montarEsquema(ruim, f, opcoesPadrao(ruim)), v);
    expect(nok.svg).toContain('NÃO VALIDADO');
    expect(nok.svg).not.toContain('BORNES CONFERIDOS');
  });

  it('as pendências da ficha aparecem no desenho exportado', () => {
    const c = acharCircuito('coel_e34b_wifi')!; const f = acharControlador('coel_e34b_wifi')!;
    const d = desenhar(c, montarEsquema(c, f, opcoesPadrao(c)), validarCircuito(c, f));
    expect(d.svg).toContain('A confirmar');
    expect(d.svg).toContain('montagem típica sugerida');
  });

  it('o texto escapa caracteres especiais e quebra linhas', () => {
    expect(quebrar('um dois três quatro cinco', 10)).toEqual(['um dois', 'três', 'quatro', 'cinco']);
    const c = circ('fullgauge_mt512e_2hp'); c.pendencias = ['a < b & "c"'];
    const f = acharControlador(c.controlador) as Controlador;
    const d = desenhar(c, montarEsquema(c, f, opcoesPadrao(c)), validarCircuito(c, f));
    expect(d.svg).toContain('a &lt; b &amp; &quot;c&quot;');
  });
});

describe('exportação', () => {
  it('nome do arquivo sem acento nem espaço', () => {
    expect(nomeDoArquivoDiagrama(['Full Gauge', 'TC-900E Power', 'Pump down ', '115 Vac', 'trifásico'], 'pdf')).toBe('diagrama-full-gauge-tc-900e-power-pump-down-115-vac-trifasico.pdf');
  });

  it('PDF de uma página com a imagem JPEG e tabela de referências coerente', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
    const pdf = montarPdfComJpeg(jpeg, 3200, 3368, 'Diagrama elétrico — teste');
    const txt = new TextDecoder('latin1').decode(pdf);
    expect(txt.startsWith('%PDF-1.4')).toBe(true);
    expect(txt.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(txt).toContain('/Filter /DCTDecode');
    expect(txt).toContain('/Width 3200 /Height 3368');
    expect(txt).toContain('/MediaBox [0 0 595 842]');
    const inicio = Number(/startxref\n(\d+)/.exec(txt)![1]);
    expect(txt.slice(inicio, inicio + 4)).toBe('xref');
    // cada entrada da tabela aponta para "N 0 obj"
    const entradas = [...txt.slice(inicio).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
    expect(entradas).toHaveLength(6);
    entradas.forEach((off, i) => expect(txt.slice(off, off + 7)).toBe(`${i + 1} 0 obj`));
    // o JPEG entra inteiro
    const alvo = Array.from(jpeg).join(',');
    expect(Array.from(pdf).join(',')).toContain(alvo);
    const paisagem = new TextDecoder('latin1').decode(montarPdfComJpeg(jpeg, 2000, 900));
    expect(paisagem).toContain('/MediaBox [0 0 842 595]');
  });
});
