/** Ao vivo (manifold) no Vulkan: para que máquinas há desenho e quando o cenário da leitura passa para o desenho. */
import { describe, expect, it } from 'vitest';
import type { Leituras } from '../src/core/diagnostico';
import { PERFIS_PADRAO } from '../src/core/perfis';
import type { TipoCompressor } from '../src/core/perfis';
import { circuitoDoDiagnostico } from '../src/ui/simulador/SimulatorViewModel';
import { FIRMAR_CENARIO_MS, firmarCenario, motivoSemDesenho, type CenarioFirme } from '../src/ui/simulador/native/aoVivoVulkan';
import { montarCenaEscala } from '../src/ui/simulador/native/cenaEscala';
import { codificarCena } from '../src/ui/simulador/native/cenaVulkan';
import { PECAS_PADRAO } from '../src/ui/simulador/native/pecasOpcionais';

const circuito = (perfil: string, l: Partial<Leituras> = {}, tipo: TipoCompressor = 'hermetico_refrig') => circuitoDoDiagnostico(
  PERFIS_PADRAO.find((p) => p.id === perfil)!,
  { fluido: 'R404A', unidade: 'bar', altitude: 0, compressor: tipo, pBaixa: 4, pAlta: 17, tSuccao: 5, tLiquido: 30, tArCondensador: 32, ...l }, tipo);
const camara = (l: Partial<Leituras> = {}) => circuito('camara_resfriados', l);

describe('máquinas com desenho', () => {
  it('câmaras e refrigeração com VET e tanque têm', () => {
    for (const id of ['camara_resfriados', 'camara_congelados', 'ref_media', 'ref_baixa']) {
      const c = circuito(id);
      expect(motivoSemDesenho(c.estado, c.acessorios), id).toBe('');
    }
  });

  it('as outras dizem o motivo certo', () => {
    const motivo = (c: ReturnType<typeof circuito>) => motivoSemDesenho(c.estado, c.acessorios);
    for (const id of ['ac_capilar', 'ac_vet', 'ac_inverter', 'adega']) expect(motivo(circuito(id)), id).toContain('tanque de líquido');
    expect(motivo(circuito('camara_resfriados', {}, 'scroll_copeland'))).toContain('compressor alternativo');
    expect(motivo(camara({ fluido: 'R22' }))).toContain('R-22');
  });
});

describe('troca de cenário no desenho', () => {
  // O cenário sai da BCCT; aqui só se escolhe uma leitura de cada lado do limite de retorno de líquido.
  const a = camara({ tSuccao: 5 }), b = camara({ tSuccao: -6 }), c = camara({ tSuccao: 5, pAlta: 30 });
  const juntar = (antes: CenarioFirme | null, x: typeof a, t: number) => firmarCenario(antes, x.estado, x.acessorios, t);

  it('as leituras do teste dão três cenários diferentes', () => {
    expect(b.estado.cenario.id).toBe('RETORNO_DE_LIQUIDO');
    expect(c.estado.cenario.id).toBe('CONDENSADOR_SUJO');
    expect(a.estado.cenario.id).not.toBe(b.estado.cenario.id);
    expect(a.estado.cenario.id).not.toBe(c.estado.cenario.id);
  });

  it('a primeira leitura entra na hora', () => {
    expect(juntar(null, b, 0).desenho).toBe(b.estado);
  });

  it('segura o desenho até completar o tempo, com os números sempre atuais', () => {
    let f = juntar(null, a, 0);
    for (let t = 1000; t < 1000 + FIRMAR_CENARIO_MS; t += 1000) {
      f = juntar(f, b, t);
      expect(f.desenho).toBe(a.estado);
      expect(f.estado.cenario.id).toBe(a.estado.cenario.id);
      expect(f.estado.regra).toBe(a.estado.regra);
      expect(f.estado.leituras).toBe(b.estado.leituras);
    }
    f = juntar(f, b, 1000 + FIRMAR_CENARIO_MS);
    expect(f.desenho).toBe(b.estado);
    expect(f.estado).toBe(b.estado);
  });

  it('oscilar no limite ou perder o sinal recomeça a contagem', () => {
    let f = juntar(null, a, 0);
    for (let t = 1000; t <= 20000; t += 1000) f = juntar(f, t % 4000 ? b : a, t);
    expect(f.desenho).toBe(a.estado);
    f = juntar(juntar(null, a, 0), b, 1000);
    expect(juntar(f, b, 60000).desenho).toBe(a.estado);
  });

  it('alternar entre duas condições novas não prende o desenho na antiga', () => {
    let f = juntar(null, a, 0);
    for (let t = 1000; t <= 6000; t += 1000) f = juntar(f, t % 2000 ? b : c, t);
    expect(f.desenho).toBe(c.estado);
  });

  it('redesenhar a página com a mesma leitura não adianta a troca', () => {
    let f = juntar(juntar(null, a, 0), b, 1000);
    for (let i = 0; i < 20; i++) f = juntar(f, b, 1000);
    expect(f.desenho).toBe(a.estado);
  });

  it('trocar o equipamento ou o fluido entra na hora', () => {
    const f = juntar(null, a, 0), outro = camara({ tSuccao: -6, fluido: 'R134a' });
    expect(juntar(f, outro, 1000).desenho).toBe(outro.estado);
  });

  it('com o mesmo cenário o desenho é o mesmo objeto, e a cena seria idêntica', () => {
    const perto = camara({ tSuccao: 5.2 });
    expect(perto.estado.cenario.id).toBe(a.estado.cenario.id);
    const f = juntar(juntar(null, a, 0), perto, 1000);
    expect(f.desenho).toBe(a.estado);
    expect(f.acessorios).toBe(a.acessorios);
    expect(f.estado).toBe(perto.estado);
    const cena = (x: typeof a) => codificarCena(montarCenaEscala(x.estado, x.acessorios, 'hermetico', 'fora_em_pe', PECAS_PADRAO));
    expect(cena(perto)).toEqual(cena(a));
  });
});
