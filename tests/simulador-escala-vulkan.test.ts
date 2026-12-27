/** A tela cheia em escala no Vulkan: a cena, os controles e os cartões que o aplicativo entrega ao motor nativo. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { CENARIOS, EQUIPMENT_PRESETS, type DiagnosticScenarioId } from '../src/core/simulador';
import { estadoInicialSimulador, reduzirSimulador } from '../src/ui/simulador/SimulatorViewModel';
import { CORPO, MUNDO, TRACADO_HERMETICO, sNoTrecho, trechoEm } from '../src/ui/simulador/escala/arranjoEscala';
import { rotulosEscala } from '../src/ui/simulador/escala/conteudoEscala';
import {
  BULBO, FILTRO, LINHA_LIQUIDO, PESCADOR, TAMANHOS, type TamanhoTrocadores, arranjoVulkan, VALVULA, VISOR, alertasDe, alvosDe, alvosDosAlertas, caixaDoVaso, estadoDaValvula, noVaso, rotulosDe, sondasDe, tracadoDe, tubosFinosDe,
} from '../src/ui/simulador/native/arranjoVulkan';
import { planoLinha } from '../src/ui/simulador/canvas/LineComponentsRenderer';
import type { EscolhaCompressor } from '../src/ui/simulador/escala/telaEscala';
import { elementoDoAlvo } from '../src/ui/simulador/canvas/alvosDoModelo';
import type { IdAlvo } from '../src/ui/simulador/canvas/RefrigerationCanvas';
import ATLAS from '../src/ui/simulador/native/atlasEscala.json';
import { montarCenaEscala, tabelaDaCena } from '../src/ui/simulador/native/cenaEscala';
import { codificarCena } from '../src/ui/simulador/native/cenaVulkan';
import { aparenciaDoCaminho, PASSO_ESCOAMENTO } from '../src/ui/simulador/native/escoamentoCena';
import { PASSO } from '../src/ui/simulador/escala/conteudoEscala';
import { cartaoDaPeca } from '../src/ui/simulador/native/inspecaoVulkan';
import { OPCOES_PECAS, PECAS_PADRAO, type PecasOpcionais } from '../src/ui/simulador/native/pecasOpcionais';
import { aplicarEscolha, estadoEmEscala, pedidoEmEscala, type EscalaVulkan } from '../src/ui/simulador/native/pedidoEscala';
import { PECAS_DA_BARRA, barraDePecas, mapaDoCircuito } from '../src/ui/simulador/native/barraPecas';
import { FORMA, MARCA } from '../src/ui/simulador/native/pintorCena';
import { PECA_ACB, REGULADOR } from '../src/ui/simulador/native/pressostatos';

const COMPRESSORES = ['hermetico', 'semi_hermetico'] as const;
const { acessorios } = EQUIPMENT_PRESETS.camara_fria_resfriados;
const vm = (cenario: DiagnosticScenarioId) => reduzirSimulador(
  reduzirSimulador(estadoInicialSimulador(), { tipo: 'preset', id: 'camara_fria_resfriados' }), { tipo: 'cenario', valor: cenario });
const SEM_PECAS: PecasOpcionais = { acumuladorSuccao: false, separadorOleo: false };
const estado = (cenario: DiagnosticScenarioId, c: EscolhaCompressor) => estadoEmEscala(vm(cenario), c);
const cena = (cenario: DiagnosticScenarioId = 'NORMAL', c: EscolhaCompressor = 'hermetico', pecas?: PecasOpcionais) => montarCenaEscala(estado(cenario, c), acessorios, c, 1, pecas);

const escala = (c: EscolhaCompressor = 'hermetico', tamanho: TamanhoTrocadores = 1): EscalaVulkan => ({
  compressor: c, tamanho, cenarios: CENARIOS.map((id) => ({ id, nome: `Cenário ${id}` })), pecas: PECAS_PADRAO,
  aoEscolherPecas: vi.fn(), aoEscolherCompressor: vi.fn(), aoEscolherTamanho: vi.fn(), aoEscolherCenario: vi.fn(),
});

describe('cena em escala no Vulkan', () => {
  it('todo cenário, com cada compressor, cabe nos limites do motor e só tem números válidos', () => {
    for (const id of CENARIOS) for (const c of COMPRESSORES) {
      const x = cena(id, c);
      expect(x.aproxima).toBe(true);
      expect(x.formas.length).toBeLessThan(8000);
      expect(x.rotulos.length).toBeLessThan(200);
      expect(x.partes.length).toBeLessThan(200);
      const numeros = x.formas.flatMap((f) => [...f.g, ...f.cor, ...f.cor2, ...f.p, ...f.tau, ...f.f]);
      expect(numeros.every(Number.isFinite), `${id} ${c}`).toBe(true);
      expect(codificarCena(x).byteLength).toBeLessThan(1024 * 1024);
      expect(x.tempoVolta).toBeGreaterThan(1);
    }
  });

  it('as peças que o toque acha são as do arranjo, dentro do desenho', () => {
    for (const c of COMPRESSORES) {
      const e = estado('NORMAL', c), x = cena('NORMAL', c);
      const esperadas = alvosDe(c === 'hermetico', planoLinha(e, acessorios)).map((a) => elementoDoAlvo(a.id as IdAlvo).id);
      const achadas = new Set(x.areas.map((a) => x.partes[a.parte - 1]));
      expect([...achadas].sort()).toEqual([...new Set(esperadas)].sort());
      for (const a of x.areas) {
        expect(a.x).toBeGreaterThanOrEqual(-0.02);
        expect(a.y + a.h).toBeLessThanOrEqual(MUNDO.altura / 1000 + 0.02);
        expect(a.x + a.w).toBeLessThanOrEqual(MUNDO.largura / 1000 + 0.02);
      }
    }
  });

  it('o fluido passa de um trecho ao outro sem salto no tempo', () => {
    for (const c of COMPRESSORES) {
      const fluido = cena('NORMAL', c).formas.filter((f) => f.marcas & MARCA.FLUIDO && !(f.marcas & MARCA.REPETE));
      expect(fluido.length).toBeGreaterThan(50);
      for (let i = 1; i < fluido.length; i++) {
        const antes = Math.max(...fluido[i - 1].tau), agora = Math.min(...fluido[i].tau);
        expect(Math.abs(agora - antes)).toBeLessThan(1e-6);
      }
    }
  });

  it('os recortes ficam dentro das imagens que vão no APK', () => {
    const x = cena();
    const figuras = x.formas.filter((f) => f.tipo === FORMA.IMAGEM && !(f.marcas & (MARCA.LINHA_LIQUIDO | MARCA.VALVULA | MARCA.VASO | MARCA.TANQUE | MARCA.SOLENOIDE))).map((f) => f.cor2);
    expect(figuras.length).toBeGreaterThan(4);
    for (const r of [...figuras, ...x.compressorAnimado!.recortes]) {
      expect(Math.min(...r)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...r)).toBeLessThanOrEqual(1);
      expect(r[2]).toBeGreaterThan(r[0]);
      expect(r[3]).toBeGreaterThan(r[1]);
    }
    expect(x.atlas).toBe(ATLAS.nome);
    // 4096 é o maior lado que todo aparelho com Vulkan garante
    expect(Math.max(ATLAS.largura, ATLAS.altura)).toBeLessThanOrEqual(4096);
    for (const n of ['.webp', '-mascaras.webp', '-linha.webp', '-linha-dados.webp', '-linha-campo.bin', '-vet.webp', '-vet-campo.webp', '-vasos.webp', '-vasos-campo.webp']) {
      expect(existsSync(`android/app/src/main/assets/cenas/${ATLAS.nome}${n}`), n).toBe(true);
    }
  });

  it('só o hermético tem o mecanismo animado, atrás dos textos e à frente do circuito', () => {
    expect(cena('NORMAL', 'semi_hermetico').compressorAnimado).toBeUndefined();
    const x = cena(), m = x.compressorAnimado!;
    expect(x.partes[m.parte - 1]).toBe('compressor');
    expect(m.formasAtras).toBeGreaterThan(0);
    expect(m.formasAtras).toBeLessThan(x.formas.length);
  });

  it('a cena de referência que o motor em C++ desenha está em dia', () => {
    const caminho = 'native/tests/dados/cena_escala.bin', bytes = codificarCena(cena());
    if (process.env.ATUALIZAR_CENA) writeFileSync(caminho, bytes);
    expect(Buffer.compare(readFileSync(caminho), Buffer.from(bytes))).toBe(0);
  });
});

describe('linha de líquido deitada (só no Vulkan)', () => {
  const pecas = (cenario: DiagnosticScenarioId) => cena(cenario).formas.filter((f) => f.marcas & MARCA.LINHA_LIQUIDO);

  it('sobe do tanque, passa pelo filtro e depois pelo visor, com o estado do trecho certo em cada ponto', () => {
    for (const h of [true, false]) {
      const t = tracadoDe(h), em = (x: number, y: number) => t.pontos.find((q) => Math.hypot(q.x - x, q.y - y) < 13)!.l;
      const v = caixaDoVaso('tanque_liquido');
      expect(PESCADOR.x).toBeCloseTo(v.x + v.w / 2, 6);
      expect(PESCADOR.fundo).toBeLessThan(v.y + v.h);
      expect(em(PESCADOR.x, PESCADOR.fundo - 200)).toBeLessThan(em(FILTRO.x, FILTRO.y));
      const filtro = em(FILTRO.x, FILTRO.y), visor = em(VISOR.x, VISOR.y);
      expect(filtro).toBeLessThan(visor);
      expect(t.faixa.linha_liquido[1]).toBeCloseTo(filtro, 6);
      expect(visor).toBeLessThan(t.faixa.linha_liquido_apos_filtro[1]);
      t.pontos.forEach((q, i) => i && expect(Math.hypot(q.x - t.pontos[i - 1].x, q.y - t.pontos[i - 1].y)).toBeLessThanOrEqual(24.01));
      for (let l = 5; l < t.total; l += 37) expect(Number.isFinite(sNoTrecho(t, trechoEm(t, l), l))).toBe(true);
    }
    // O Canvas 2D continua com a linha subindo direto pela direita
    expect(TRACADO_HERMETICO.pontos.some((q) => Math.abs(q.y - LINHA_LIQUIDO.centro.y) < 1 && q.x > 2700 && q.x < 3300)).toBe(false);
  });

  it('a fase antes e depois do filtro e a obstrução são as do cenário; bolha no visor não muda a umidade', () => {
    const de = (c: DiagnosticScenarioId) => { const f = pecas(c)[0]; return { vapor: f.cor.slice(0, 2), umido: f.cor[2], saturado: f.cor2[0], obstruido: f.cor2[1], geada: f.p[2] }; };
    expect(de('NORMAL')).toEqual({ vapor: [0, 0], umido: 0, saturado: 0, obstruido: 0, geada: 0 });
    const falta = de('FALTA_DE_GAS'), entupido = de('FILTRO_SECADOR_OBSTRUIDO');
    expect(falta.vapor[0]).toBeGreaterThan(0);
    expect(falta).toMatchObject({ umido: 0, obstruido: 0, geada: 0 });
    expect(entupido.vapor[0]).toBe(0);
    expect(entupido.vapor[1]).toBeGreaterThan(0);
    expect(entupido.obstruido).toBeGreaterThan(0.5);
    expect(entupido.geada).toBe(1);
    expect(pecas('NORMAL').map((f) => f.p[1])).toEqual([0, 1]);
  });

  it('o toque enquadra a peça e o corte; o alerta contorna só a peça', () => {
    const linha = planoLinha(estado('NORMAL', 'hermetico'), acessorios), a = alvosDe(true, linha);
    for (const id of ['filtro_secador', 'visor_liquido']) {
      expect(a.filter((x) => x.id === id)).toHaveLength(2);
      expect(alvosDosAlertas(a).filter((x) => x.id === id)).toHaveLength(1);
    }
    const dt = sondasDe(true).find((s) => s.id === 'DT')!, f = a.find((x) => x.id === 'filtro_secador')!.caixa, v = a.find((x) => x.id === 'visor_liquido')!.caixa;
    expect(dt.contatos[0].x).toBeLessThan(f.x);
    expect(dt.contatos[1].x).toBeGreaterThan(f.x + f.w);
    expect(dt.contatos[1].x).toBeLessThan(v.x);
  });

  it('a ficha diz o tamanho real e que o desenho está ampliado', () => {
    for (const [parte, medida] of [['filtro_secador', /13,9 × 5,8 cm/], ['visor_liquido', /11,9 cm/]] as const) {
      const texto = cartaoDaPeca(parte, estado('NORMAL', 'hermetico'), acessorios, false, 'hermetico')!.sections.map((x) => x.text).join(' ');
      expect(texto).toMatch(medida);
      expect(texto).toMatch(/1,8 vez maior/);
    }
  });

  it('sem o acumulador e o separador, todos os rótulos do Canvas 2D continuam na tela', () => {
    const e = estado('NORMAL', 'hermetico'), linha = planoLinha(e, acessorios);
    expect(arranjoVulkan(1, SEM_PECAS).rotulosDe(e, true, linha).map((r) => r.texto))
      .toEqual(rotulosEscala(e, true, linha).map((r) => (r.texto === 'Tanque' ? 'Tanque de líquido' : r.texto)));
  });
});

describe('válvula de expansão e bulbo (só no Vulkan)', () => {
  const formas = (c: DiagnosticScenarioId) => cena(c).formas.filter((f) => f.marcas & MARCA.VALVULA);
  const perto = (h: boolean, x: number, y: number) => tracadoDe(h).pontos.find((q) => Math.hypot(q.x - x, q.y - y) < 13);

  it('o líquido entra por baixo e a mistura sai para o evaporador; o bulbo fica no trecho deitado, antes da equalização', () => {
    for (const h of [true, false]) {
      const t = tracadoDe(h), { eixo, baixo } = VALVULA, zero = BULBO.zero;
      expect(perto(h, eixo.x, (eixo.y + baixo) / 2)!.trecho).toBe('linha_liquido_apos_filtro');
      expect(t.faixa.linha_bifasica[0]).toBeCloseTo(perto(h, eixo.x, eixo.y)!.l, 6);
      const bulbo = perto(h, zero.x, zero.y)!, tomada = tubosFinosDe(planoLinha(estado('NORMAL', 'hermetico'), acessorios))[1].pontos[0];
      expect(bulbo.trecho).toBe('succao');
      expect(perto(h, tomada.x, tomada.y)!.l).toBeGreaterThan(bulbo.l);
    }
    expect(TRACADO_HERMETICO.pontos.some((q) => q.trecho === 'succao' && q.x === 140)).toBe(false);  // o Canvas 2D não muda
  });

  it('a abertura é a do cenário; o bulbo esquenta com ela; no retorno de líquido não há equilíbrio', () => {
    const de = (c: DiagnosticScenarioId) => estadoDaValvula(estado(c, 'hermetico').cenario);
    const normal = de('NORMAL'), falta = de('FALTA_DE_GAS'), retorno = de('RETORNO_DE_LIQUIDO'), oscila = de('EFEITO_HUNTING');
    expect(falta.abertura).toBeGreaterThan(normal.abertura);
    expect(falta.calor).toBeGreaterThan(normal.calor);
    expect(normal.oscila).toBe(0);
    expect(oscila.oscila).toBeGreaterThan(0.2);
    expect(retorno).toMatchObject({ regula: false });
    expect(retorno.calor).toBeLessThan(normal.calor);
    // carga = equalização + mola: 0,575 + 0,45·calor = 0,40 + 0,30 + 0,20·abertura
    for (const v of [normal, falta, oscila]) expect(0.575 + 0.45 * v.calor).toBeCloseTo(0.7 + 0.2 * v.abertura, 9);
    expect(formas('NORMAL')[0].cor[0]).toBe(0);
    expect(formas('FALTA_DE_GAS')[0].cor[0]).toBeGreaterThan(0);
    expect(formas('NORMAL').map((f) => f.cor2[3])).toEqual([0, 1]);
  });

  it('os desenhos simples só valem para o APK antigo, e o alerta da sucção segue o caminho novo', () => {
    expect(cena().formas.filter((f) => f.marcas & MARCA.SO_ANTIGO).length).toBeGreaterThan(5);
    const e = estado('RETORNO_DE_LIQUIDO', 'hermetico'), a = alertasDe(e, true, alvosDe(true, planoLinha(e, acessorios)));
    expect(a).toHaveLength(e.destaques.length);
    expect(a.some((x) => x.caixas.some((c) => c.x < 140 && c.x + c.w > 140 && c.h > 400))).toBe(true);
  });

  it('com equalização interna não há linha externa', () => {
    const linha = planoLinha(estado('NORMAL', 'hermetico'), acessorios);
    expect(tubosFinosDe(linha)).toHaveLength(2);
    expect(tubosFinosDe({ ...linha, expansao: { ...linha.expansao, equalizacao: 'INTERNAL' } })).toHaveLength(1);
  });

  it('a ficha diz o tamanho real e o que é proposto', () => {
    const texto = (parte: string) => cartaoDaPeca(parte, estado('NORMAL', 'hermetico'), acessorios, false, 'hermetico')!.sections.map((x) => x.text).join(' ');
    expect(texto('expansao')).toMatch(/068Z3445[\s\S]*1,8 vez maior[\s\S]*são propostos/);
    expect(texto('expansao.bulbo')).toMatch(/1,45 cm[\s\S]*separado do refrigerante/);
  });
});

describe('separador, acumulador e reservatório (só no Vulkan)', () => {
  const vasos = (x: ReturnType<typeof cena>) => x.formas.filter((f) => f.marcas & (MARCA.VASO | MARCA.TANQUE) && f.tipo === FORMA.IMAGEM);
  const partes = (x: ReturnType<typeof cena>) => new Set(x.areas.map((a) => x.partes[a.parte - 1]));

  it('o menu liga e desliga cada peça no desenho, no toque e no caminho; o tanque fica sempre', () => {
    for (const c of COMPRESSORES) for (const { pecas } of OPCOES_PECAS) {
      const x = cena('NORMAL', c, pecas), h = c === 'hermetico', { acumuladorSuccao: a, separadorOleo: s } = pecas;
      expect(vasos(x).map((f) => f.cor2[0])).toEqual([...(s ? [0] : []), ...(a ? [1] : []), 2, ...(s ? [3] : [])]);  // 3: o óleo chegando ao compressor
      expect(partes(x).has('acumulador_succao')).toBe(a);
      expect(partes(x).has('separador_oleo')).toBe(s);
      for (const [id, x, trecho, ligada] of [['acumulador', noVaso('acumulador', 40, 0).x, 'succao', a], ['separador_oleo', noVaso('separador_oleo', 0, 0).x, 'descarga', s]] as const) {
        const v = caixaDoVaso(id);
        // por dentro da peça, na coluna onde só ela leva o fluido
        expect(arranjoVulkan(1, pecas).tracadoDe(h).pontos.some((q) => q.trecho === trecho && Math.abs(q.x - x) < 5 && q.y > v.y + v.h * 0.7 && q.y < v.y + v.h * 0.9)).toBe(ligada);
      }
    }
  });

  it('fora de escala, o tubo tem a grossura da conexão de cada peça; em escala, não muda', () => {
    const f = arranjoVulkan('fora'), cobre = (t: Parameters<typeof f.larguraTubo>[0]) => f.larguraTubo(t) * 0.54;
    for (const [t, raio] of [
      ['succao', 11.2 * f.VASOS.acumulador.escala], ['descarga', 11.2 * f.VASOS.separador_oleo.escala], ['linha_bifasica', 6.35 * f.VALVULA.escala],
      ['linha_liquido', 5.4 * f.SOLENOIDE.escala], ['linha_liquido_apos_filtro', 5.4 * f.SOLENOIDE.escala],
    ] as const) expect(Math.abs(cobre(t) - raio)).toBeLessThan(0.3);
    expect(arranjoVulkan(1).larguraTubo('succao')).toBe(40);
    expect(arranjoVulkan(0.5).larguraTubo('linha_liquido')).toBe(30);
  });

  it('o óleo vai com o vapor seco: muito até o separador, pouco depois dele, e nunca muda o estado', () => {
    for (const { pecas } of OPCOES_PECAS) {
      const t = tabelaDaCena(estado('NORMAL', 'hermetico'), 'hermetico', 1, pecas), c = arranjoVulkan(1, pecas).caixaDoVaso('separador_oleo');
      const GOTAS = 3, sem = aparenciaDoCaminho(t), x = cena('NORMAL', 'hermetico', pecas);
      const gotas = x.movimentos.filter((m) => m.peca === 'refrigerante').flatMap((m) => m.amostras.filter((_, i) => i % 8 === GOTAS));
      expect(gotas[2]).toBeGreaterThan(0.5);
      const depois = Array.from(t.x).findIndex((v, i) => t.trecho[i] === 0 && v > c.x + c.w + 40 && t.y[i] < c.y);
      if (pecas.separadorOleo && depois > 0) expect(gotas[Math.round((depois * PASSO) / PASSO_ESCOAMENTO)]).toBeLessThan(0.1);
      expect(gotas[gotas.length - 2]).toBeLessThan(0.3);
      expect(sem.every((a) => a.length === 8)).toBe(true);
    }
  });

  it('o caminho é contínuo e chega aos mesmos lugares com qualquer combinação', () => {
    for (const h of [true, false]) for (const { pecas } of OPCOES_PECAS) {
      const t = arranjoVulkan(1, pecas).tracadoDe(h), base = arranjoVulkan(1, SEM_PECAS).tracadoDe(h), pontas = (q: typeof t) => [q.pontos[0], q.pontos[q.pontos.length - 1]].map(({ x, y }) => ({ x, y }));
      expect(pontas(t)).toEqual(pontas(base));
      t.pontos.forEach((q, i) => i && expect(Math.hypot(q.x - t.pontos[i - 1].x, q.y - t.pontos[i - 1].y)).toBeLessThanOrEqual(24.01));
    }
  });

  it('nível e vapor seguem o cenário: acumulador cheio no retorno de líquido, tanque baixo na falta de gás', () => {
    const de = (c: DiagnosticScenarioId) => { const [, acu, res] = vasos(cena(c)); return { acu: acu.cor, res: res.cor }; };
    const normal = de('NORMAL'), retorno = de('RETORNO_DE_LIQUIDO'), falta = de('FALTA_DE_GAS');
    expect(normal.acu.slice(0, 2)).toEqual([1, 1]);
    expect(normal.acu[2]).toBeLessThan(0.1);
    expect(retorno.acu[0]).toBeLessThan(1);
    expect(retorno.acu[2]).toBe(1);
    expect(normal.res[1]).toBe(0);
    expect(falta.res[1]).toBeGreaterThan(0);
    expect(falta.res[2]).toBeLessThan(normal.res[2]);
  });

  it('o APK sem as imagens recebe um desenho simples de cada peça', () => {
    const x = cena();
    for (const id of ['acumulador_succao', 'separador_oleo', 'tanque_liquido']) {
      expect(x.formas.some((f) => f.tipo !== FORMA.IMAGEM && f.marcas & (MARCA.VASO | MARCA.TANQUE) && x.partes[f.parte - 1] === id), id).toBe(true);
    }
    expect(x.formas.some((f) => f.tipo !== FORMA.IMAGEM && f.marcas & MARCA.SOLENOIDE && x.partes[f.parte - 1] === 'solenoide')).toBe(true);
    expect(x.formas.every((f) => Math.fround(f.marcas) === f.marcas)).toBe(true);  // cabe exato no número do motor
  });

  it('a ficha diz o tamanho real, a referência e o que é ilustrativo', () => {
    const texto = (parte: string) => cartaoDaPeca(parte, estado('NORMAL', 'hermetico'), acessorios, false, 'hermetico')!.sections.map((x) => x.text).join(' ');
    expect(texto('separador_oleo')).toMatch(/26,3 cm[\s\S]*OUB 4[\s\S]*ilustrativos ou propostos/);
    expect(texto('acumulador_succao')).toMatch(/32,7 cm[\s\S]*a confirmar[\s\S]*não corrige a causa/);
    expect(texto('tanque_liquido')).toMatch(/46,8 cm[\s\S]*Rotamil[\s\S]*condensador e o filtro[\s\S]*pescador[\s\S]*ilustrativo/);
    expect(texto('tanque_liquido')).not.toMatch(/54,1/);
    expect(texto('solenoide')).toMatch(/11,1 cm[\s\S]*EVR 6[\s\S]*a confirmar[\s\S]*nenhum cenário a desliga[\s\S]*ilustrativos ou propostos/);
  });

  it('a solenoide fica na subida da linha de líquido, cabe entre as curvas em qualquer tamanho e mostra o vapor do cenário', () => {
    for (const k of TAMANHOS) {
      const { SOLENOIDE: s, VALVULA, LINHA_LIQUIDO, setasDe } = arranjoVulkan(k), pontos = arranjoVulkan(k).tracadoDe(true).pontos;
      expect(pontos.some((q) => Math.abs(q.x - s.eixo.x) < 1 && Math.abs(q.y - s.eixo.y) < 25), `${k}`).toBe(true);
      expect(s.eixo.y - 72 * s.escala - 22, `${k}`).toBeGreaterThanOrEqual(VALVULA.baixo);
      expect(s.eixo.y + 67 * s.escala + 22, `${k}`).toBeLessThanOrEqual(LINHA_LIQUIDO.centro.y);
      expect(setasDe(true).some((q) => q.x === s.eixo.x && Math.abs(q.y - s.eixo.y) < 67 * s.escala), `${k}`).toBe(false);
    }
    const de = (c: DiagnosticScenarioId) => cena(c).formas.find((f) => f.marcas & MARCA.SOLENOIDE && f.tipo === FORMA.IMAGEM)!;
    expect(de('NORMAL').cor.slice(0, 2)).toEqual([0, 0]);
    expect(de('FALTA_DE_GAS').cor[1]).toBeGreaterThan(0);
    expect(de('NORMAL').cor2.slice(0, 2)).toEqual([1, 1]);
  });
});

describe('mudanças de estado do refrigerante', () => {
  const fluidoDe = (cenario: DiagnosticScenarioId, c: EscolhaCompressor) => cena(cenario, c).formas.filter((f) => f.marcas & MARCA.ESCOAMENTO && !(f.marcas & MARCA.REPETE) && f.tipo !== FORMA.CAIXA);
  const comprimento = (f: ReturnType<typeof fluidoDe>[number]) =>
    f.tipo === FORMA.ARCO ? Math.abs(f.p[1]) * f.g[2] : Math.hypot(f.g[2] - f.g[0], f.g[3] - f.g[1]);

  it('cada pedaço começa onde o anterior acaba, e a tabela cobre o caminho todo', () => {
    for (const id of CENARIOS) for (const c of COMPRESSORES) {
      const x = cena(id, c), fluido = fluidoDe(id, c), primeira = Math.round(fluido[0].hachura) - 1;
      let l = 0;
      for (const f of fluido) {
        expect(f.escalaMovimento).toBeCloseTo(l, 2);
        expect(Math.round(f.hachura) - 1).toBe(primeira);
        l += comprimento(f);
      }
      const amostras = (x.movimentos.length - primeira) * 128;
      expect((l * 1000) / PASSO_ESCOAMENTO).toBeLessThan(amostras);
    }
  });

  it('as formas novas não aparecem no motor antigo', () => {
    const novas = cena().formas.filter((f) => f.marcas & (MARCA.CALOR | MARCA.ALVO | MARCA.LINHA_LIQUIDO | MARCA.VALVULA) || (f.marcas & MARCA.ESCOAMENTO && f.tipo === FORMA.CAIXA));
    expect(novas.length).toBeGreaterThan(20);
    for (const f of novas) expect(f.cor[3]).toBe(0);
  });

  it('os estados cobrem o caminho em ordem, com a parcela de líquido da BCCT', () => {
    for (const id of CENARIOS) for (const c of COMPRESSORES) {
      const s = pedidoEmEscala(estado(id, c), acessorios, escala(c), 'Título', false).fullScreen!.states!;
      expect(s.spans[0].from).toBe(0);
      s.spans.forEach((t, i) => {
        expect(t.title && t.text).toBeTruthy();
        if (i) expect(t.from).toBeGreaterThanOrEqual(s.spans[i - 1].from);
      });
      expect(s.liquid.every((v) => Number.isInteger(v) && v >= 0 && v <= 100)).toBe(true);
      const lugares = s.stages.map((e) => e.at);
      expect(lugares).toEqual([...lugares].sort((a, b) => a - b));
      expect(s.stages.length).toBeGreaterThan(3);
    }
    const normal = pedidoEmEscala(estado('NORMAL', 'hermetico'), acessorios, escala(), 'Título', false).fullScreen!.states!;
    expect(normal.stages).toHaveLength(9);
    expect(normal.liquid[0]).toBe(0);
    expect(Math.max(...normal.liquid)).toBe(100);
    expect(normal.liquid[normal.liquid.length - 1]).toBe(0);
  });
});

describe('controles da tela em escala', () => {
  it('leva os cenários, os compressores e as velocidades do Canvas 2D', () => {
    const p = pedidoEmEscala(estado('FALTA_DE_GAS', 'semi_hermetico'), acessorios, escala('semi_hermetico'), 'Título', false);
    const t = p.fullScreen!;
    expect(t.menus.map((m) => [m.id, m.value, m.options.length])).toEqual([
      ['cenario', 'FALTA_DE_GAS', CENARIOS.length], ['compressor', 'semi_hermetico', 2], ['tamanho', '1', 5], ['pecas', 'acumulador_e_separador', 4],
    ]);
    expect(t.speeds.map((v) => v.name)).toEqual(['Didático', 'Lento', 'Natural', 'Rápido']);
    for (const v of [t.speed, ...t.speeds.map((x) => x.speed)]) {
      expect(v).toBeGreaterThanOrEqual(t.minSpeed);
      expect(v).toBeLessThanOrEqual(t.maxSpeed);
    }
    expect(t.animatedPart).toBe('');
    expect(p.sceneLandscape).toBeUndefined();
    expect(pedidoEmEscala(estado('NORMAL', 'hermetico'), acessorios, escala(), 'Título', true).fullScreen).toMatchObject({ animatedPart: 'compressor', paused: true });
  });

  it('aplica só escolhas que existem', () => {
    const e = escala();
    aplicarEscolha(e, 'compressor', 'semi_hermetico');
    aplicarEscolha(e, 'cenario', 'EFEITO_HUNTING');
    aplicarEscolha(e, 'compressor', 'aberto');
    aplicarEscolha(e, 'cenario', 'nada');
    aplicarEscolha(e, 'outro', 'hermetico');
    expect(e.aoEscolherCompressor).toHaveBeenCalledExactlyOnceWith('semi_hermetico');
    expect(e.aoEscolherCenario).toHaveBeenCalledExactlyOnceWith('EFEITO_HUNTING');
  });

  it('trocar o compressor do desenho não muda o perfil do equipamento', () => {
    const v = vm('NORMAL');
    estadoEmEscala(v, 'hermetico');
    expect(v.compressor.construcao).toBe('semi_hermetico');
  });
});

describe('cartão da peça na tela em escala', () => {
  it('toda peça tocável tem cartão, sem abrir outra vista', () => {
    for (const c of COMPRESSORES) {
      const e = estado('NORMAL', c), x = cena('NORMAL', c);
      for (const parte of new Set(x.areas.map((a) => x.partes[a.parte - 1]))) {
        const cartao = cartaoDaPeca(parte, e, acessorios, false, c);
        expect(cartao, parte).not.toBeNull();
        expect(cartao!.canInspect).toBe(false);
        expect(cartao!.view).toBeUndefined();
      }
    }
  });

  it('diz a medida do desenho e o que é real na animação', () => {
    const texto = (c: EscolhaCompressor) => cartaoDaPeca('compressor', estado('NORMAL', c), acessorios, false, c)!.sections.map((s) => `${s.label}: ${s.text}`).join('\n');
    expect(texto('hermetico')).toMatch(/28,8 × 41,3 cm\. Publicado pelo fabricante/);
    expect(texto('hermetico')).toMatch(/são ilustrativos/);
    expect(texto('semi_hermetico')).toMatch(/A confirmar/);
    expect(texto('semi_hermetico')).not.toMatch(/O que é real/);
    expect(cartaoDaPeca('compressor', estado('NORMAL', 'hermetico'), acessorios, false, 'hermetico')!.footer).toMatch(/^Desenho em escala, ilustrativo; movimento cinemático/);
  });
});

describe('evaporadora e condensador reduzidos (só no Vulkan)', () => {
  it('cabe tudo no desenho, com números válidos, em cada tamanho', () => {
    for (const k of TAMANHOS) for (const c of COMPRESSORES) for (const id of CENARIOS) {
      const x = montarCenaEscala(estado(id, c), acessorios, c, k), m = arranjoVulkan(k).MUNDO;
      expect([x.largura, x.altura]).toEqual([m.largura / 1000, m.altura / 1000]);
      expect(x.formas.flatMap((f) => [...f.g, ...f.p, ...f.tau, ...f.f]).every(Number.isFinite), `${k} ${id} ${c}`).toBe(true);
      expect(x.formas.length).toBeLessThan(8000);
      for (const a of x.areas) {
        expect(a.x, `${k} ${id}`).toBeGreaterThanOrEqual(-0.02);
        expect(a.y).toBeGreaterThanOrEqual(-0.02);
        expect(a.x + a.w).toBeLessThanOrEqual(x.largura + 0.02);
        expect(a.y + a.h).toBeLessThanOrEqual(x.altura + 0.02);
      }
    }
  });

  it('com o condensador reduzido, a descarga desce entre o separador e ele, em qualquer escolha do menu Peças', () => {
    for (const k of TAMANHOS) for (const c of COMPRESSORES) for (const { pecas } of OPCOES_PECAS) {
      const a = arranjoVulkan(k, pecas), x = montarCenaEscala(estado('NORMAL', c), acessorios, c, k, pecas), sep = a.caixaDoVaso('separador_oleo');
      expect(x.formas.flatMap((f) => [...f.g, ...f.p, ...f.tau]).every(Number.isFinite)).toBe(true);
      for (const q of x.areas) expect(q.x + q.w).toBeLessThanOrEqual(x.largura + 0.02);
      if (!pecas.separadorOleo) continue;
      // Fora da coluna do meio, o tubo não atravessa o corpo
      const corpo = a.tracadoDe(c === 'hermetico').pontos.filter((q) => q.trecho === 'descarga' && q.x > a.VASOS.separador_oleo.x + 7 && q.x < sep.x + sep.w && q.y > sep.y && q.y < sep.y + sep.h);
      expect(corpo, `${k} ${c}`).toEqual([]);
      expect(a.CORPO.condensador.x).toBeGreaterThanOrEqual(1330);
    }
  });

  it('só os trocadores encolhem; compressor, tanque, filtro e visor continuam do mesmo tamanho', () => {
    const real = arranjoVulkan(1), metade = arranjoVulkan(0.5);
    for (const p of ['evaporador', 'condensador'] as const) {
      expect(metade.CORPO[p].w).toBeCloseTo(real.CORPO[p].w * 0.5, 0);
      expect(metade.CORPO[p].h).toBeCloseTo(real.CORPO[p].h * 0.5, 0);
    }
    for (const p of ['hermetico', 'semi', 'tanque'] as const) {
      expect([metade.CORPO[p].w, metade.CORPO[p].h]).toEqual([real.CORPO[p].w, real.CORPO[p].h]);
    }
    expect(metade.VALVULA.escala).toBe(real.VALVULA.escala);
  });

  it('o desenho avisa que está reduzido, e a ficha guarda a medida real', () => {
    const textos = (k: TamanhoTrocadores) => montarCenaEscala(estado('NORMAL', 'hermetico'), acessorios, 'hermetico', k).rotulos.map((r) => r.texto);
    expect(textos(1)).toContain('1 metro');
    expect(textos(0.6)).toContain('1 metro · evaporadora e condensador reduzidos a 60%');
    const ficha = (k: TamanhoTrocadores) => cartaoDaPeca('evaporador', estado('NORMAL', 'hermetico'), acessorios, false, 'hermetico', k)!.sections.map((s) => s.text).join(' ');
    expect(ficha(0.6)).toMatch(/60% do tamanho real/);
    expect(ficha(1)).not.toMatch(/do tamanho real/);
  });

  it('"Fora de escala": tudo menor na tela que em 50%, com mais espaço entre as peças, e sem régua', () => {
    const metade = arranjoVulkan(0.5), fora = arranjoVulkan('fora');
    expect(fora.MUNDO.largura).toBeGreaterThan(metade.MUNDO.largura * 1.15);
    expect(fora.CORPO.evaporador.w).toBe(metade.CORPO.evaporador.w);
    expect(fora.CORPO.hermetico.w).toBe(metade.CORPO.hermetico.w);
    expect(fora.VASOS.separador_oleo.escala).toBeLessThan(metade.VASOS.separador_oleo.escala);
    // O tanque encolhe por inteiro: a linha de líquido sai da válvula dele, e a do condensador entra no lugar certo
    const [t, m] = [fora, metade].map((a) => a.caixaDoVaso('tanque_liquido'));
    expect([t.w / m.w, t.h / m.h].map((v) => Math.round(v * 100))).toEqual([80, 80]);
    expect(fora.LINHA_LIQUIDO.centro.y).toBeCloseTo(fora.noVaso('tanque_liquido', 0, fora.VASOS.tanque_liquido.sai).y, 6);
    expect(fora.PESCADOR.topo).toBeGreaterThan(t.y);
    expect(fora.tracadoDe(true).pontos.some((q) => Math.abs(q.x - fora.PESCADOR.x) < 1 && Math.abs(q.y - fora.noVaso('tanque_liquido', 0, 100).y) < 1)).toBe(true);
    const folga = (a: typeof fora) => { const v = a.caixaDoVaso('separador_oleo'); return a.CORPO.condensador.x - v.x - v.w; };
    expect(folga(fora)).toBeGreaterThan(folga(metade) * 2);
    const textos = montarCenaEscala(estado('NORMAL', 'hermetico'), acessorios, 'hermetico', 'fora').rotulos.map((r) => r.texto);
    expect(textos).toContain('Desenho fora de escala');
    expect(textos.some((t) => t.includes('1 metro'))).toBe(false);
    const ficha = (parte: string) => cartaoDaPeca(parte, estado('NORMAL', 'hermetico'), acessorios, false, 'hermetico', 'fora')!;
    expect(ficha('separador_oleo').sections.map((x) => x.text).join(' ')).toMatch(/1,1 vez maior/);
    expect(ficha('tanque_liquido').sections.map((x) => x.text).join(' ')).toMatch(/46,8 cm[\s\S]*80% do tamanho das outras/);
    expect(ficha('evaporador').footer).toMatch(/^Desenho fora de escala, ilustrativo/);
    const e = escala();
    aplicarEscolha(e, 'tamanho', 'fora');
    expect(e.aoEscolherTamanho).toHaveBeenCalledExactlyOnceWith('fora');
  });

  it('o estado do refrigerante em cada etapa não muda com o tamanho', () => {
    const fluxo = (k: TamanhoTrocadores) => barraDePecas(estado('FILTRO_SECADOR_OBSTRUIDO', 'hermetico'), acessorios, 'hermetico', k);
    for (const k of TAMANHOS) expect(fluxo(k).map((p) => p.alert)).toEqual(fluxo(1).map((p) => p.alert));
    const texto = (k: TamanhoTrocadores) => PECAS_DA_BARRA.map((p) => cartaoDaPeca(p.id, estado('NORMAL', 'hermetico'), acessorios, false, 'hermetico', k)!.summary!)
      .map((r) => [r.before!.text, r.after!.text]);
    for (const k of TAMANHOS) expect(texto(k)).toEqual(texto(1));
  });

  it('a escolha do menu chega à tela', () => {
    const e = escala('hermetico', 0.8);
    aplicarEscolha(e, 'tamanho', '0.5');
    aplicarEscolha(e, 'tamanho', '0.7');
    expect(e.aoEscolherTamanho).toHaveBeenCalledTimes(1);
    expect(e.aoEscolherTamanho).toHaveBeenCalledWith(0.5);
    const t = pedidoEmEscala(estado('NORMAL', 'hermetico'), acessorios, e, 'x', false).fullScreen!;
    expect(t.menus.find((m) => m.id === 'tamanho')).toMatchObject({ value: '0.8', options: [{ name: 'Real', scale: 1 }, { name: '80%' }, { name: '60%' }, { name: '50%', scale: 0.5 }, { id: 'fora', name: 'Fora de escala', scale: 0.5 }] });
  });
});

describe('barra de peças e cartão curto', () => {
  it('traz as peças na ordem do refrigerante, todas tocáveis e com miniatura no APK', () => {
    for (const c of COMPRESSORES) {
      const pecas = barraDePecas(estado('NORMAL', c), acessorios, c, 1);
      expect(pecas.map((p) => p.name)).toEqual(['Compressor', 'Separador', 'Condensador', 'Tanque', 'Filtro', 'Visor', 'Solenoide', 'Válvula', 'Evaporadora', 'Acumulador']);
      const partes = new Set(cena('NORMAL', c).partes);
      for (const p of pecas) {
        expect(partes.has(p.id), p.id).toBe(true);
        expect(existsSync(new URL(`../android/app/src/main/assets/cenas/pecas/${p.image}.webp`, import.meta.url)), p.image).toBe(true);
        expect(p.from).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(p.to).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(p.alert).toBe('');
      }
      // A cor com que o refrigerante sai de uma peça é a de entrada da seguinte.
      pecas.forEach((p, i) => { if (i) expect(p.from, p.id).toBe(pecas[i - 1].to); });
    }
  });

  it('"Seguir" começa onde o refrigerante sai da peça, na ordem do caminho', () => {
    for (const k of TAMANHOS) for (const c of COMPRESSORES) {
      const de = barraDePecas(estado('NORMAL', c), acessorios, c, k).map((p) => p.at!), total = arranjoVulkan(k).tracadoDe(c === 'hermetico').total;
      expect([...de].sort((a, b) => a - b), `${k} ${c}`).toEqual(de);
      expect(de[0]).toBeGreaterThanOrEqual(0);
      expect(de[de.length - 1]).toBeLessThan(total);
    }
  });

  it('o mapa pequeno tem o caminho inteiro dentro do desenho, com a cor de cada ponto', () => {
    for (const k of TAMANHOS) for (const c of COMPRESSORES) for (const id of CENARIOS) {
      const m = mapaDoCircuito(estado(id, c), c, k), t = arranjoVulkan(k).tracadoDe(c === 'hermetico');
      // O Android recusa mais de 1000 pontos.
      expect(m.colors.length).toBeLessThan(1000);
      expect(m.points).toHaveLength(m.colors.length * 2);
      expect(Math.abs(m.colors.length * m.step - t.total)).toBeLessThan(2 * m.step);
      expect(m.points.every((v, i) => v >= 0 && v <= (i % 2 ? m.height : m.width)), `${k} ${id} ${c}`).toBe(true);
      expect(m.colors.every((i) => m.palette[i] !== undefined)).toBe(true);
      expect(m.palette.every((cor) => /^#[0-9A-Fa-f]{6}$/.test(cor))).toBe(true);
      expect(m.boxes).toHaveLength(6);
    }
    const semPecas = mapaDoCircuito(estado('NORMAL', 'hermetico'), 'hermetico', 1, { acumuladorSuccao: false, separadorOleo: false });
    expect(semPecas.boxes).toHaveLength(4);
  });

  it('acende o alerta das peças do cenário', () => {
    const alertas = Object.fromEntries(barraDePecas(estado('FILTRO_SECADOR_OBSTRUIDO', 'hermetico'), acessorios, 'hermetico', 1).map((p) => [p.id, p.alert]));
    expect(alertas.filtro_secador).toBe('critical');
    expect(alertas.compressor).toBe('');
  });

  it('diz como o refrigerante entra e sai, conforme o cenário', () => {
    const resumo = (id: string, cenario: DiagnosticScenarioId) => {
      const r = cartaoDaPeca(id, estado(cenario, 'hermetico'), acessorios, false, 'hermetico')!.summary!;
      expect(r.text.length).toBeGreaterThan(10);
      return [r.before?.text, r.after?.text];
    };
    expect(resumo('compressor', 'NORMAL')).toEqual(['Vapor frio', 'Vapor quente']);
    expect(resumo('expansao', 'NORMAL')).toEqual(['Líquido', 'Mistura fria']);
    expect(resumo('evaporador', 'NORMAL')).toEqual(['Mistura fria', 'Vapor frio']);
    expect(resumo('evaporador', 'RETORNO_DE_LIQUIDO')).toEqual(['Mistura fria', 'Vapor com líquido']);
    expect(resumo('filtro_secador', 'FILTRO_SECADOR_OBSTRUIDO')).toEqual(['Líquido', 'Líquido com bolhas']);
    expect(resumo('pressostato_alta', 'NORMAL')).toEqual([undefined, undefined]);
  });
});

describe('pressostatos de alta KP5 e ACB (só no "Fora de escala")', () => {
  const TODAS = OPCOES_PECAS.map((o) => o.pecas);
  const fora = (c: EscolhaCompressor, pecas?: PecasOpcionais) => montarCenaEscala(estado('NORMAL', c), acessorios, c, 'fora', pecas);
  type Caixa = { x: number; y: number; w: number; h: number };
  const cruza = (a: Caixa, b: Caixa) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  it('um de cada, ligado ao tubo de descarga e sem encostar em outra peça, em toda montagem', () => {
    for (const c of COMPRESSORES) for (const pecas of TODAS) {
      const x = fora(c, pecas), a = arranjoVulkan('fora', pecas), nome = `${c} ${JSON.stringify(pecas)}`;
      const figuras = x.formas.filter((f) => f.marcas & MARCA.PRESSOSTATO && f.tipo === FORMA.IMAGEM);
      expect(figuras.map((f) => f.cor2[0]), nome).toEqual([0, 1]);
      const { kp5, acb } = a.pressostatosDe(c === 'hermetico');
      const descarga = a.tracadoDe(c === 'hermetico').pontos.filter((q) => q.trecho === 'descarga');
      for (const q of [kp5, acb]) expect(Math.min(...descarga.map((d) => Math.hypot(d.x - q.tubo.x, d.y - q.tubo.y))), `${nome} ${q.id}`).toBeLessThan(13);
      expect(cruza(kp5.caixa, acb.caixa), nome).toBe(false);
      for (const q of [kp5, acb]) for (const o of a.alvosDe(c === 'hermetico', planoLinha(estado('NORMAL', c), acessorios))) {
        const peca = elementoDoAlvo(o.id as IdAlvo).id;
        if (peca === 'pressostato_alta' || /linha|tubo/.test(o.id)) continue;
        expect(cruza(q.caixa, o.caixa), `${nome}: ${q.id} sobre ${o.id}`).toBe(false);
      }
      const partes = new Set(x.areas.map((q) => x.partes[q.parte - 1]));
      expect(partes.has('pressostato_alta') && partes.has(PECA_ACB), nome).toBe(true);
      const textos = x.rotulos.map((r) => r.texto);
      expect(textos).toContain('KP5');
      expect(textos).toContain('ACB');
    }
  });

  it('nas opções em escala nada muda: sem KP5, sem ACB e sem regulador', () => {
    for (const t of TAMANHOS.filter((v) => v !== 'fora')) {
      const x = montarCenaEscala(estado('NORMAL', 'hermetico'), acessorios, 'hermetico', t);
      expect(x.formas.some((f) => f.marcas & MARCA.PRESSOSTATO), String(t)).toBe(false);
      expect(x.partes).not.toContain(PECA_ACB);
      expect(pedidoEmEscala(estado('NORMAL', 'hermetico'), acessorios, escala('hermetico', t), 'Título', false).fullScreen!.regulator).toBeUndefined();
    }
  });

  it('o regulador vai com os limites publicados, e os pontos dele cabem na escala', () => {
    const r = pedidoEmEscala(estado('NORMAL', 'hermetico'), acessorios, escala('hermetico', 'fora'), 'Título', false).fullScreen!.regulator!;
    expect(r).toEqual(REGULADOR);
    expect([r.main.minCutOut, r.main.maxCutOut, r.main.minDifferential, r.main.maxDifferential]).toEqual([8, 32, 1.8, 6]);
    expect([r.compact.cutOut, r.compact.cutIn]).toEqual([26.5, 18]);
    expect(r.start).toBeLessThan(Math.min(r.main.cutOut - r.main.differential, r.compact.cutIn));
    expect(r.max).toBeGreaterThan(Math.max(r.main.maxCutOut, r.compact.cutOut));
    expect(r.main.minCutOut - r.main.maxDifferential).toBeGreaterThanOrEqual(r.min);
  });

  it('o toque abre a ficha de cada um; em escala, a caixa "A" fica com a ficha de sempre', () => {
    const ficha = (parte: string, t: TamanhoTrocadores, cliente = false) => cartaoDaPeca(parte, estado('NORMAL', 'hermetico'), acessorios, cliente, 'hermetico', t);
    expect(ficha('pressostato_alta', 'fora')!.title).toContain('KP5');
    expect(ficha(PECA_ACB, 'fora')!.title).toContain('ACB');
    expect(ficha(PECA_ACB, 'fora')!.footer).toContain('ilustrativo');
    expect(ficha('pressostato_alta', 1)!.title).not.toContain('KP5');
    expect(JSON.stringify(ficha('pressostato_alta', 'fora', true)!.sections)).not.toContain('060-');
  });
});
