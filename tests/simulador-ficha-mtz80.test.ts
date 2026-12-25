import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { inflateSync } from 'node:zlib';
import pecas from '../modelagem/pecas.json';
import parametros from '../modelagem/parametros.json';
import { estadoInicialSimulador, circuitoDoExplorador } from '../src/ui/simulador/SimulatorViewModel';
import { cartaoDoModelo, ORIGENS } from '../src/ui/simulador/native/fichaMtz80';
import { cartaoDaPeca, criarInteracaoVulkan } from '../src/ui/simulador/native/inspecaoVulkan';

type Cartao = NonNullable<ReturnType<typeof cartaoDoModelo>>;
const cartoes = () => pecas.map((p) => cartaoDoModelo(p.chave, false)!);
const itens = (c: Cartao) => [...c.sections, ...(c.details ?? [])];
const tudo = (c: Cartao) => [c.title, c.subtitle, c.footer, ...itens(c).flatMap((s) => [s.label, s.text, s.source ?? '', s.note ?? ''])].join('\n');
const PARAMS = parametros as Record<string, { origem: string; rotulo: string; depende?: string[]; hipotese?: string }>;

describe('textos de inspeção do compressor de referência (2B.4-B)', () => {
  it('as classificações aparecem por extenso, cada uma com a sua cor', () => {
    expect(Object.values(ORIGENS).map((o) => o.label)).toEqual([
      'Publicado pelo fabricante', 'Medido no arquivo 3D', 'Calculado', 'Inferido de ilustração', 'Estimado', 'Proposto para o desenho',
    ]);
    expect(new Set(Object.values(ORIGENS).map((o) => o.color)).size).toBe(6);
  });

  it('cada afirmação sobre o modelo tem classificação e fonte; o princípio geral não é dado do modelo', () => {
    for (const c of cartoes()) {
      const [principio, ...afirmacoes] = c.sections;
      expect(principio.label, c.part).toBe('Como funciona (princípio geral)');
      expect(principio.origin).toBeUndefined();
      expect(afirmacoes.length, c.part).toBeGreaterThan(0);
      for (const s of [...afirmacoes, ...(c.details ?? [])]) {
        expect(Object.values(ORIGENS), `${c.part}: ${s.text}`).toContainEqual(s.origin);
        expect(s.source, `${c.part}: ${s.text}`).toBeTruthy();
      }
    }
  });

  it('cálculo que usa valor proposto ou estimado diz qual', () => {
    const eixo = cartaoDoModelo('virabrequim', false)!;
    const curso = eixo.details!.find((d) => d.label === 'Curso do pistão')!;
    expect(curso.origin).toEqual(ORIGENS.C);
    expect(curso.note).toContain('Depende de valor proposto: Diâmetro do cilindro');
    // o raio depende do curso, que depende do diâmetro proposto
    expect(eixo.details!.find((d) => d.label === 'Raio da manivela')!.note).toContain('Diâmetro do cilindro');
    expect(eixo.sections.find((s) => s.origin === ORIGENS.C)!.note).toContain('Diâmetro do cilindro');
    expect(cartaoDoModelo('oleo', false)!.details!.find((d) => d.origin === ORIGENS.C)!.note).toMatch(/peças submersas/);
    for (const c of cartoes()) for (const s of itens(c)) {
      if (s.origin === ORIGENS.C) expect(s.note, `${c.part}: ${s.text}`).toMatch(/Depende|Usa/);
    }
    for (const [chave, p] of Object.entries(PARAMS)) if (p.origem === 'C') expect(p.depende || p.hipotese, chave).toBeTruthy();
  });

  it('não dá margem de incerteza sem fundamento: só a publicada pelo fabricante', () => {
    for (const c of cartoes()) for (const s of itens(c)) {
      if (s.origin !== ORIGENS.F) expect(`${s.text} ${s.note ?? ''}`, c.part).not.toContain('±');
    }
  });

  it('cita o modelo como referência, sem alegar aprovação e sem links', () => {
    for (const c of cartoes()) {
      expect(c.footer).toContain('Referência técnica: Danfoss Maneurop MTZ80-9VI');
      expect(c.footer).toContain('Sem vínculo nem aprovação do fabricante');
      expect(c.footer).toMatch(/nada aqui é medição/i);
      expect(tudo(c)).not.toMatch(/https?:|www\.|oficial|homologad|certificad/i);
      expect(c.canInspect).toBe(false);
    }
  });

  it('cabe nos limites do plugin nativo, e o modo cliente mostra só o texto simples', () => {
    for (const c of cartoes()) {
      expect(itens(c).length).toBeLessThanOrEqual(24);
      for (const s of itens(c)) for (const t of [s.label, s.source ?? '', s.note ?? '']) expect(t.length).toBeLessThanOrEqual(240);
      const simples = cartaoDoModelo(c.part, true)!;
      expect(simples.sections).toHaveLength(1);
      expect(simples.details).toBeUndefined();
    }
    expect(cartaoDoModelo('nao_existe', false)).toBeNull();
    expect(Object.keys(PARAMS).length).toBeGreaterThan(0);
  });

  it('o cartão do compressor oferece a nova vista sem tirar a inspeção atual; o toque na vista usa estes textos', () => {
    const estado = circuitoDoExplorador(estadoInicialSimulador());
    const acessorios = estadoInicialSimulador().acessorios;
    const c = cartaoDaPeca('compressor', estado, acessorios, false)!;
    expect(c.canInspect).toBe(true);
    expect(c.view).toEqual({ label: 'Ver por dentro (modelo de referência)', title: 'Referência MTZ80-9VI' });
    expect(cartaoDaPeca('condensador', estado, acessorios, false)!.view).toBeUndefined();

    const enviar = { cartao: vi.fn(), inspecao: vi.fn() };
    const interacao = criarInteracaoVulkan(() => ({ estado, acessorios, tema: 'clean', cliente: false }), enviar);
    interacao.aoEvento({ type: 'selected', reason: '', part: 'biela_1', view: true });
    expect(enviar.cartao).toHaveBeenCalledWith(cartaoDoModelo('biela_1', false));
  });
});

describe('imagens da vista que vão no app', () => {
  const pasta = 'android/app/src/main/assets/vistas/mtz80';
  it.each(['geral', 'mecanismo'])('%s: atlas, mapa e peças combinam, e toda peça desenhada tem texto', (vista) => {
    const m = readFileSync(`${pasta}/${vista}.rsi`);
    expect(m.subarray(0, 4).toString()).toBe('RSI1');
    // cabeçalho: marca, versão, 7 reais, depois largura, altura, camadas, peças e movimentos (vista.hpp)
    const [largura, altura, camadas, nPecas] = [36, 40, 44, 48].map((o) => m.readUInt32LE(o));
    let o = 56 + camadas * (4 * 4 + 7 * 4 + 2 * 4);
    const nomes = Array.from({ length: nPecas }, () => {
      const n = m.readUInt32LE(o);
      const nome = m.subarray(o + 4, o + 4 + n).toString();
      o += 4 + Math.ceil(n / 4) * 4;
      return nome;
    });
    const ids = inflateSync(readFileSync(`${pasta}/${vista}.ids.z`));
    expect(ids.length).toBe(largura * altura);
    const usados = new Set(ids);
    usados.delete(0);
    expect(Math.max(...usados)).toBeLessThanOrEqual(nPecas);
    for (const i of usados) expect(cartaoDoModelo(nomes[i - 1], false), nomes[i - 1]).not.toBeNull();
    expect(readFileSync(`${pasta}/${vista}.webp`).subarray(8, 12).toString()).toBe('WEBP');
  });
});
