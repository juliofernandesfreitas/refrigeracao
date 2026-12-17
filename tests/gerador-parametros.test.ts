import { describe, it, expect } from 'vitest';
import { CONTROLADORES, acharControlador, validarControlador } from '../src/core/controladores/catalogo';
import type { Controlador, Papel } from '../src/core/controladores/tipos';
import {
  aplicarRegras, aplicacaoPeloSetpoint, ajustarNaFaixa, combinarPedido, conferirFaixas, gerarParametros, interpretarTexto,
  mapearParaControlador, normalizar, textoValor, APLICACOES, TIPOS_DEGELO, LIMITES, type Pedido,
} from '../src/core/controladores/gerador';

const clone = (c: Controlador) => JSON.parse(JSON.stringify(c)) as Controlador;
const tc900 = () => acharControlador('fullgauge_tc900e_power')!;
const mt512 = () => acharControlador('fullgauge_mt512e_2hp')!;
const tlz11 = () => acharControlador('coel_tlz11')!;
const ped = (t: string) => interpretarTexto(t).pedido;
const linha = (g: ReturnType<typeof gerarParametros>, codigo: string) => g.linhas.find((l) => l.codigo === codigo);

describe('intérprete do texto livre', () => {
  it('entende o exemplo completo do técnico', () => {
    const i = interpretarTexto('Câmara fria de congelados a -18°C, degelo elétrico 4 vezes ao dia, 2 sensores, proteção de 3 min no compressor');
    expect(i.pedido).toEqual({ aplicacao: 'congelados', setpoint: -18, degelo: 'eletrico', degelosPorDia: 4, sensores: 2, retardoCompressorMin: 3 });
    expect(i.trechos.aplicacao).toBe('congelados');
    expect(i.trechos.retardoCompressorMin).toMatch(/protecao de 3 min/);
    expect(i.ignorados).toEqual([]);
  });

  it('normaliza acento, números por extenso, "menos" e o sinal de menos tipográfico', () => {
    expect(normalizar('Menos DEZOITO graus')).toBe('-18 graus');
    expect(normalizar('menos vinte e dois graus')).toBe('-22 graus');
    expect(normalizar('−18 ºC')).toBe('-18 °c');
    expect(ped('freezer a menos vinte graus').setpoint).toBe(-20);
    expect(ped('câmara a −18 ºC').setpoint).toBe(-18);
  });

  it('aceita vírgula decimal e várias formas de escrever a temperatura', () => {
    expect(ped('resfriados a 2,5 °C').setpoint).toBe(2.5);
    expect(ped('adega 14 graus').setpoint).toBe(14);
    expect(ped('cervejeira -4c').setpoint).toBe(-4);
    expect(ped('setpoint -22').setpoint).toBe(-22);
  });

  it('reconhece cada aplicação pelos chips e por sinônimos', () => {
    expect(ped('freezer horizontal').aplicacao).toBe('congelados');
    expect(ped('câmara de resfriados').aplicacao).toBe('resfriados');
    expect(ped('chopeira / chope').aplicacao).toBe('cervejeira');
    expect(ped('adega de vinhos').aplicacao).toBe('adega');
    expect(ped('expositor de frios').aplicacao).toBe('balcao');
    expect(ped('balcão refrigerado').aplicacao).toBe('balcao');
    expect(ped('câmara fria').aplicacao).toBeUndefined();
  });

  it('tipo de degelo', () => {
    expect(ped('degelo elétrico').degelo).toBe('eletrico');
    expect(ped('degelo por resistência').degelo).toBe('eletrico');
    expect(ped('degelo a gás quente').degelo).toBe('gas_quente');
    expect(ped('degelo natural').degelo).toBe('natural');
    expect(ped('degelo por parada do compressor').degelo).toBe('natural');
    expect(ped('câmara de congelados').degelo).toBeUndefined();
  });

  it('frequência, intervalo, duração, fim de degelo e gotejamento', () => {
    expect(ped('degelo 4 vezes ao dia').degelosPorDia).toBe(4);
    expect(ped('quatro degelos por dia').degelosPorDia).toBe(4);
    expect(ped('degelo 3x ao dia').degelosPorDia).toBe(3);
    expect(ped('degelo uma vez por dia').degelosPorDia).toBe(1);
    expect(ped('degelo a cada 6 horas').intervaloDegeloH).toBe(6);
    expect(ped('degelo de 8 em 8 horas').intervaloDegeloH).toBe(8);
    expect(ped('degelo de 25 minutos').duracaoDegeloMin).toBe(25);
    expect(ped('degelo a cada 8 h com duração de 20 min').duracaoDegeloMin).toBe(20);
    expect(ped('fim de degelo a 10°C').fimDegeloC).toBe(10);
    expect(ped('degelo termina em 12 graus').fimDegeloC).toBe(12);
    expect(ped('gotejamento de 5 min').gotejamentoMin).toBe(5);
    expect(ped('drenagem de 4 minutos depois do degelo').gotejamentoMin).toBe(4);
  });

  it('diferencial, retardo do compressor e alarmes', () => {
    expect(ped('diferencial de 3 °C').diferencial).toBe(3);
    expect(ped('histerese 1,5').diferencial).toBe(1.5);
    expect(ped('retardo de 4 minutos no compressor').retardoCompressorMin).toBe(4);
    expect(ped('compressor espera 180 segundos').retardoCompressorMin).toBe(3);
    const a = ped('alarme de alta em -12 °C e alarme de baixa em -26 °C');
    expect(a.alarmeAltaC).toBe(-12);
    expect(a.alarmeBaixaC).toBe(-26);
    expect(a.setpoint).toBeUndefined();
  });

  it('sensores e ventilador', () => {
    expect(ped('dois sensores').sensores).toBe(2);
    expect(ped('só um sensor').sensores).toBe(1);
    expect(ped('sem sensor no evaporador').sensores).toBe(1);
    expect(ped('com sensor no evaporador').sensores).toBe(2);
    expect(ped('ventilador contínuo').ventilador).toBe('continuo');
    expect(ped('ventilador junto com o compressor').ventilador).toBe('com_compressor');
    expect(ped('ventilador desligado no degelo').ventiladorNoDegelo).toBe(false);
    expect(ped('ventilador ligado durante o degelo').ventiladorNoDegelo).toBe(true);
  });

  it('não inventa: texto vazio, números soltos e códigos de função ficam de fora', () => {
    expect(interpretarTexto('').pedido).toEqual({});
    expect(interpretarTexto('   ').pedido).toEqual({});
    expect(ped('câmara 3 portas')).toEqual({});
    expect(ped('ajustar F02 e r1')).toEqual({});
    const i = interpretarTexto('congelados -18 °C, ventilador volta a -5 °C');
    expect(i.pedido.setpoint).toBe(-18);
    expect(i.ignorados).toEqual(['-5 °c']);
  });

  it('o primeiro valor dito vale; repetido igual não vira "ignorado"', () => {
    const i = interpretarTexto('balcão 4°C, só um sensor');
    expect(i.pedido.sensores).toBe(1);
    expect(i.ignorados).toEqual([]);
  });

  it('atalhos marcados valem mais que o texto', () => {
    const p = combinarPedido(ped('congelados degelo elétrico'), { aplicacao: 'cervejeira', degelo: 'gas_quente', sensores: 1 });
    expect(p).toMatchObject({ aplicacao: 'cervejeira', degelo: 'gas_quente', sensores: 1 });
    expect(combinarPedido({ setpoint: 3 }, {})).toEqual({ setpoint: 3 });
  });
});

describe('regras de engenharia', () => {
  it('sem nada informado, tudo sai como padrão seguro marcado "assumido"', () => {
    const r = aplicarRegras({});
    expect(r.aplicacaoOrigem).toBe('assumido');
    for (const [papel, v] of Object.entries(r.receita)) {
      if (papel === 'modo_operacao') continue;
      expect(v.origem, papel).toBe('assumido');
    }
  });

  it('o que foi informado fica "informado"; o que deriva dele, "calculado"', () => {
    const r = aplicarRegras({ aplicacao: 'congelados', setpoint: -20, degelosPorDia: 4, retardoCompressorMin: 3 });
    expect(r.receita.setpoint).toMatchObject({ valor: -20, origem: 'informado' });
    expect(r.receita.degelo_intervalo).toMatchObject({ valor: 360, origem: 'calculado' });
    expect(r.receita.setpoint_min?.origem).toBe('calculado');
    expect(r.receita.compressor_desligado_min).toMatchObject({ valor: 3, origem: 'informado' });
    expect(r.receita.degelo_duracao?.origem).toBe('assumido');
  });

  it('deduz a aplicação pelo setpoint', () => {
    expect(aplicacaoPeloSetpoint(-18)).toBe('congelados');
    expect(aplicacaoPeloSetpoint(-4)).toBe('cervejeira');
    expect(aplicacaoPeloSetpoint(3)).toBe('resfriados');
    expect(aplicacaoPeloSetpoint(14)).toBe('adega');
    const r = aplicarRegras({ setpoint: -22 });
    expect(r.aplicacao).toBe('congelados');
    expect(r.aplicacaoOrigem).toBe('calculado');
  });

  it('proteção do compressor nunca abaixo de 3 min', () => {
    const r = aplicarRegras({ retardoCompressorMin: 1 });
    expect(r.receita.compressor_desligado_min?.valor).toBe(3);
    expect(r.receita.compressor_desligado_min?.ajuste).toMatch(/mínimo seguro é 3 min/);
    expect(aplicarRegras({ retardoCompressorMin: 30 }).receita.compressor_desligado_min?.valor).toBe(LIMITES.compressorDesligadoMin[1]);
  });

  it('diferencial preso entre 1 e 6 °C, com o motivo', () => {
    expect(aplicarRegras({ diferencial: 0.3 }).receita.diferencial).toMatchObject({ valor: 1, ajuste: expect.stringMatching(/liga e desliga demais/) });
    expect(aplicarRegras({ diferencial: 10 }).receita.diferencial).toMatchObject({ valor: 6, ajuste: expect.stringMatching(/oscila/) });
    expect(aplicarRegras({ diferencial: 2.5 }).receita.diferencial?.ajuste).toBeUndefined();
  });

  it('degelo: frequência entre 1 e 8 por dia e duração na faixa do tipo', () => {
    expect(aplicarRegras({ degelosPorDia: 12 }).receita.degelo_intervalo?.valor).toBe(180);
    expect(aplicarRegras({ intervaloDegeloH: 48 }).receita.degelo_intervalo?.valor).toBe(1440);
    expect(aplicarRegras({ degelo: 'gas_quente', duracaoDegeloMin: 40 }).receita.degelo_duracao?.valor).toBe(20);
    expect(aplicarRegras({ degelo: 'eletrico', duracaoDegeloMin: 90 }).receita.degelo_duracao?.valor).toBe(45);
    expect(aplicarRegras({ aplicacao: 'congelados' }).receita.degelo_duracao?.valor).toBe(30);
  });

  it('drenagem pós-degelo de pelo menos 2 min', () => {
    const r = aplicarRegras({ gotejamentoMin: 0 });
    expect(r.receita.degelo_gotejamento?.valor).toBe(2);
    expect(r.receita.degelo_gotejamento?.ajuste).toBeDefined();
  });

  it('degelo natural abaixo de 0 °C gera aviso crítico', () => {
    const r = aplicarRegras({ setpoint: -18, degelo: 'natural' });
    expect(r.avisos.some((a) => a.nivel === 'critico' && /natural/.test(a.texto))).toBe(true);
  });

  it('ventilador nunca fica ligado no degelo forçado', () => {
    const r = aplicarRegras({ degelo: 'eletrico', ventiladorNoDegelo: true });
    expect(r.receita.ventilador_no_degelo).toMatchObject({ valor: 'nao', ajuste: expect.any(String) });
    expect(aplicarRegras({ aplicacao: 'resfriados' }).receita.ventilador_no_degelo?.valor).toBe('sim');
  });

  it('travas, alarmes e retorno do ventilador ficam coerentes com o setpoint', () => {
    for (const a of APLICACOES) {
      for (const sp of [-35, -18, -4, 0, 3, 14, 22]) {
        const r = aplicarRegras({ aplicacao: a.id, setpoint: sp }).receita;
        const n = (p: Papel) => r[p]!.valor as number;
        expect(n('setpoint_min')).toBeLessThanOrEqual(n('setpoint'));
        expect(n('setpoint_max')).toBeGreaterThanOrEqual(n('setpoint'));
        expect(n('alarme_alta')).toBeGreaterThan(n('setpoint') + n('diferencial'));
        expect(n('alarme_baixa')).toBeLessThan(n('setpoint'));
        expect(n('ventilador_retorno_temp')).toBeLessThan(n('degelo_fim_temp'));
      }
    }
  });

  it('setpoint fora da faixa da aplicação avisa e alarga a trava', () => {
    const r = aplicarRegras({ aplicacao: 'resfriados', setpoint: -18 });
    expect(r.avisos.some((a) => /fora da faixa usual/.test(a.texto))).toBe(true);
    expect(r.receita.setpoint_min?.valor).toBe(-18);
  });
});

describe('mapeamento para os códigos do controlador', () => {
  const exemplo = 'Câmara fria de congelados a -18°C, degelo elétrico 4 vezes ao dia, 2 sensores, proteção de 3 min no compressor';

  it('TC-900E Power: códigos F e tempos em minutos', () => {
    const g = gerarParametros(exemplo, {}, tc900());
    expect(linha(g, 'F26')).toMatchObject({ valor: -18, origem: 'informado' });
    expect(linha(g, 'F08')).toMatchObject({ valor: 360, origem: 'calculado' });
    expect(linha(g, 'F16')?.opcao?.rotulo).toBe('Elétrico (resistências)');
    expect(linha(g, 'F10')).toMatchObject({ valor: 180, unidade: 's', origem: 'informado' }); // 3 min = 180 s (o manual conta em segundos)
    expect(linha(g, 'F15')?.valor).toBe(0);
    expect(linha(g, 'F01')).toBeUndefined();
    expect(textoValor(linha(g, 'F26')!)).toBe('−18 °C');
    expect(textoValor(linha(g, 'F08')!)).toBe('360 min');
    expect(textoValor(linha(g, 'F10')!)).toBe('180 s');
    expect(textoValor(linha(g, 'F16')!)).toBe('0 · Elétrico (resistências)');
    expect(g.manterPadrao.map((p) => p.codigo)).toEqual(expect.arrayContaining(['F01', 'F03', 'F21']));
    expect(g.foraDaFaixa).toEqual([]);
  });

  it('TLZ11: o mesmo pedido vira r.d, P.P2 e intervalo em horas', () => {
    const g = gerarParametros(exemplo, {}, tlz11());
    expect(linha(g, 'r.d')?.valor).toBe(2);
    expect(linha(g, 'P.P2')?.valor).toBe(3);
    expect(linha(g, 'd.di')).toMatchObject({ valor: 6, unidade: 'h' });
    expect(linha(g, 'd.dt')?.opcao?.significado).toBe('eletrico');
    expect(linha(g, 'd.dL')?.opcao?.significado).toBe('travado');
    expect(linha(g, 'r.HC')?.opcao?.significado).toBe('refrigeracao');
    expect(g.foraDaFaixa).toEqual([]);
  });

  it('intervalo que não fecha em horas inteiras é arredondado e avisado', () => {
    const g = gerarParametros('congelados, 5 degelos por dia', {}, tlz11());
    expect(linha(g, 'd.di')?.valor).toBe(5);
    expect(linha(g, 'd.di')?.ajuste).toMatch(/Arredondado/);
  });

  it('MT-512E: sem relé de degelo, avisa que só faz degelo natural', () => {
    const g = gerarParametros(exemplo, {}, mt512());
    expect(g.avisos.some((a) => a.nivel === 'critico' && /não tem saída de degelo/.test(a.texto))).toBe(true);
    expect(g.avisos.some((a) => /sensor do evaporador/.test(a.texto))).toBe(true);
    expect(linha(g, 'F10')?.valor).toBe(360);
    expect(linha(g, 'F09')).toMatchObject({ valor: 180, unidade: 's' });
    expect(g.foraDaFaixa).toEqual([]);
  });

  it('degelo natural num modelo sem essa opção usa resistência sem carga e explica', () => {
    const g = gerarParametros('resfriados 2 °C degelo natural', {}, tc900());
    expect(linha(g, 'F16')?.opcao?.significado).toBe('eletrico');
    expect(linha(g, 'F16')?.ajuste).toMatch(/sem carga/);
  });

  it('valor fora da faixa do controlador fica no limite da ficha, com aviso', () => {
    const c = clone(tc900());
    c.parametros.find((p) => p.codigo === 'F10')!.max = 2; // controlador fictício que só aceita até 2 s
    c.parametros.find((p) => p.codigo === 'F26')!.min = -10;
    const g = gerarParametros(exemplo, {}, c);
    expect(linha(g, 'F10')?.valor).toBe(2);
    expect(linha(g, 'F10')?.ajuste).toMatch(/limite do controlador/);
    expect(linha(g, 'F26')?.valor).toBe(-10);
    expect(linha(g, 'F04')!.valor).toBeLessThanOrEqual(linha(g, 'F26')!.valor);
    expect(g.foraDaFaixa).toEqual([]);
  });

  it('pedido que o modelo não faz vira aviso, sem linha inventada', () => {
    const g = gerarParametros('resfriados, ventilador contínuo, gotejamento de 4 min', {}, mt512());
    expect(g.linhas.some((l) => l.papel === 'ventilador_modo')).toBe(false);
    expect(g.avisos.some((a) => /não tem função de modo do ventilador/.test(a.texto))).toBe(true);
    expect(g.avisos.some((a) => /gotejamento/.test(a.texto))).toBe(true);
  });

  it('só gera códigos que existem no modelo, na ordem da ficha', () => {
    for (const c of CONTROLADORES) {
      const g = gerarParametros(exemplo, {}, c);
      const ordem = c.parametros.map((p) => p.codigo);
      const idx = g.linhas.map((l) => ordem.indexOf(l.codigo));
      expect(idx.every((i) => i >= 0), c.id).toBe(true);
      expect([...idx].sort((a, b) => a - b)).toEqual(idx);
      expect(g.linhas.length + g.manterPadrao.length).toBe(c.parametros.length);
    }
  });

  it('é determinístico: o mesmo pedido dá sempre a mesma tabela', () => {
    const a = gerarParametros(exemplo, { sensores: 2 }, tlz11());
    const b = gerarParametros(exemplo, { sensores: 2 }, tlz11());
    expect(a).toEqual(b);
  });
});

describe('validação de faixas (nenhum valor fora do limite do controlador)', () => {
  it('ajustarNaFaixa arredonda no passo e prende na faixa', () => {
    const p = { codigo: 'X', nome: 'x', descricao: 'xxxxxxxxxx', categoria: 'temperatura' as const, unidade: '°C' as const, min: 0.1, max: 20, padrao: 2, passo: 0.1 };
    expect(ajustarNaFaixa(p, 2.04)).toBe(2);
    expect(ajustarNaFaixa(p, 0)).toBe(0.1);
    expect(ajustarNaFaixa(p, 99)).toBe(20);
    expect(ajustarNaFaixa({ ...p, passo: undefined, unidade: 'min', min: 1, max: 999 }, 359.6)).toBe(360);
  });

  it('conferirFaixas aponta valor fora da faixa, fora das opções, fora do passo e código inexistente', () => {
    const c = tc900();
    expect(conferirFaixas([{ codigo: 'F02', valor: 25 }], c).join()).toMatch(/fora da faixa/);
    expect(conferirFaixas([{ codigo: 'F16', valor: 1 }, { codigo: 'F16', valor: 0.5 }], c).join()).toMatch(/não é uma das opções/);
    expect(conferirFaixas([{ codigo: 'F08', valor: 12.5 }], c).join()).toMatch(/fora do passo/);
    expect(conferirFaixas([{ codigo: 'Z99', valor: 1 }], c).join()).toMatch(/não existe/);
    expect(conferirFaixas([{ codigo: 'F26', valor: Number.NaN }], c).join()).toMatch(/inválido/);
    expect(conferirFaixas([{ codigo: 'F26', valor: -18 }, { codigo: 'F02', valor: 2.5 }], c)).toEqual([]);
  });

  it('pedidos extremos em todos os modelos: tudo sai dentro da faixa e entre as opções', () => {
    const pedidos: Pedido[] = [];
    for (const sp of [-90, -40, -18, -4, 0, 3, 14, 40, 200]) {
      for (const dif of [undefined, 0, 0.05, 3, 50]) {
        for (const d of [...TIPOS_DEGELO.map((t) => t.id), undefined]) {
          pedidos.push({ setpoint: sp, diferencial: dif, degelo: d, degelosPorDia: sp > 0 ? 24 : 0.2, duracaoDegeloMin: sp * 3, fimDegeloC: sp, retardoCompressorMin: dif ?? 0, gotejamentoMin: -5, alarmeAltaC: sp + 500, alarmeBaixaC: sp - 500 });
        }
      }
    }
    for (const a of APLICACOES) pedidos.push({ aplicacao: a.id }, { aplicacao: a.id, sensores: 1 }, { aplicacao: a.id, ventilador: 'continuo', ventiladorNoDegelo: true });
    for (const c of CONTROLADORES) {
      for (const p of pedidos) {
        const r = aplicarRegras(p);
        const m = mapearParaControlador(r.receita, c, { degelo: r.degelo, sensores: r.sensores });
        expect(conferirFaixas(m.linhas, c), `${c.id} ${JSON.stringify(p)}`).toEqual([]);
        for (const l of m.linhas) {
          const par = c.parametros.find((x) => x.codigo === l.codigo)!;
          expect(l.valor).toBeGreaterThanOrEqual(par.min);
          expect(l.valor).toBeLessThanOrEqual(par.max);
          if (par.opcoes) expect(par.opcoes.map((o) => o.valor)).toContain(l.valor);
        }
      }
    }
  });
});

describe('papéis no catálogo', () => {
  it('todo modelo com gerador diz qual parâmetro é o setpoint, o diferencial e a proteção do compressor', () => {
    // Modelos sem nenhum papel (pressão, rack, umidade…) ficam sem a aba Gerar.
    for (const c of CONTROLADORES.filter((x) => x.parametros.some((p) => p.papel))) {
      const papeis = c.parametros.map((p) => p.papel);
      for (const p of ['setpoint', 'diferencial', 'compressor_desligado_min', 'degelo_intervalo', 'degelo_duracao'] as Papel[]) expect(papeis, `${c.id} ${p}`).toContain(p);
    }
  });

  it('validarControlador recusa papel repetido, escolha sem significado e unidade errada', () => {
    const a = clone(tc900()); a.parametros.find((p) => p.codigo === 'F03')!.papel = 'setpoint';
    expect(validarControlador(a).join()).toMatch(/papel repetido setpoint/);
    const b = clone(tc900()); delete b.parametros.find((p) => p.codigo === 'F16')!.opcoes![0].significado;
    expect(validarControlador(b).join()).toMatch(/sem significado/);
    const c = clone(tc900()); c.parametros.find((p) => p.codigo === 'F16')!.opcoes![1].significado = 'vapor';
    expect(validarControlador(c).join()).toMatch(/não vale para degelo_tipo/);
    const d = clone(tc900()); d.parametros.find((p) => p.codigo === 'F08')!.papel = 'degelo_fim_temp'; d.parametros.find((p) => p.codigo === 'F13')!.papel = undefined;
    expect(validarControlador(d).join()).toMatch(/unidade min não combina/);
  });
});
