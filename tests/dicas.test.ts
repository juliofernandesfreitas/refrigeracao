import { describe, expect, it } from 'vitest';
import { DICAS, dicasDaTela, dispensar, lerEstadoDicas, pendentesDaTela, reexibirTodas, telaDaDica } from '../src/ui/dicas';
import { FICHAS_APARELHOS, FICHAS_CONSULTA, FICHAS_DIAG, FICHAS_SERVICO } from '../src/ui/fichas';

describe('repositório de dicas', () => {
  it('ids únicos e textos preenchidos, curtos e sem marcas', () => {
    expect(new Set(DICAS.map((d) => d.id)).size).toBe(DICAS.length);
    for (const d of DICAS) {
      expect(d.titulo.trim()).not.toBe('');
      expect(d.texto.length).toBeGreaterThan(20);
      expect(d.texto.length).toBeLessThanOrEqual(190);
      expect(`${d.titulo} ${d.texto}`).not.toMatch(/elitech|testo|danfoss|copeland|google|whatsapp/i);
    }
  });

  it('toda ficha de todas as abas tem ao menos uma dica', () => {
    const casos: [string, readonly { id: string }[]][] = [
      ['diag', FICHAS_DIAG], ['consulta', FICHAS_CONSULTA], ['aparelhos', FICHAS_APARELHOS], ['servico', FICHAS_SERVICO],
    ];
    for (const [aba, fichas] of casos) {
      for (const f of fichas) {
        const t = telaDaDica({ aba, ficha: f.id, resultado: false, equipamento: false });
        expect(t, `${aba}.${f.id}`).not.toBeNull();
        expect(dicasDaTela(t!).length).toBeGreaterThan(0);
      }
    }
  });

  it('resultado, ficha do equipamento e Ajustes', () => {
    expect(telaDaDica({ aba: 'diag', ficha: 'leituras', resultado: true, equipamento: false })).toBe('diag.resultado');
    expect(telaDaDica({ aba: 'servico', ficha: 'equipamentos', resultado: false, equipamento: true })).toBe('servico.ficha');
    expect(telaDaDica({ aba: 'ajustes', ficha: '', resultado: false, equipamento: false })).toBeNull();
  });
});

describe('estado das dicas', () => {
  it('padrão: ativas e nenhuma dispensada; texto inválido volta ao padrão', () => {
    for (const x of [null, '', '{', '[]', '"a"']) expect(lerEstadoDicas(x)).toEqual({ dicasAtivas: true, dispensadas: [] });
  });

  it('lê o que foi guardado e ignora ids que não são texto', () => {
    expect(lerEstadoDicas('{"dicasAtivas":false,"dispensadas":["a",1,"a","b"]}')).toEqual({ dicasAtivas: false, dispensadas: ['a', 'b'] });
  });

  it('dispensar vale só para aquela dica e reexibir limpa tudo', () => {
    const [a, b] = dicasDaTela('diag.leituras');
    const e = dispensar({ dicasAtivas: true, dispensadas: [] }, [a.id]);
    expect(pendentesDaTela('diag.leituras', e.dispensadas).map((d) => d.id)).toEqual(b ? [b.id] : []);
    expect(pendentesDaTela('diag.estatica', e.dispensadas).length).toBe(dicasDaTela('diag.estatica').length);
    expect(reexibirTodas({ ...e, dicasAtivas: false })).toEqual({ dicasAtivas: false, dispensadas: [] });
  });
});

describe('central de ajuda', () => {
  it('lista todas as dicas do repositório, sem repetir', async () => {
    const { ABAS_DICAS } = await import('../src/ui/dicas');
    const ids = ABAS_DICAS.flatMap((a) => a.telas.flatMap((t) => dicasDaTela(t.tela).map((d) => d.id)));
    expect(ids.sort()).toEqual(DICAS.map((d) => d.id).sort());
  });
});

describe('dúvidas frequentes', () => {
  it('ids únicos e perguntas com resposta', async () => {
    const { DUVIDAS } = await import('../src/ui/faq');
    expect(new Set(DUVIDAS.map((d) => d.id)).size).toBe(DUVIDAS.length);
    for (const d of DUVIDAS) { expect(d.pergunta.endsWith('?') || d.pergunta.endsWith('.')).toBe(true); expect(d.resposta.length).toBeGreaterThan(30); }
  });

  it('busca sem acento e sem maiúsculas; vazia devolve tudo', async () => {
    const { DUVIDAS, buscarDuvidas, buscarDicas } = await import('../src/ui/faq');
    expect(buscarDuvidas('')).toHaveLength(DUVIDAS.length);
    expect(buscarDuvidas('ALTITUDE').map((d) => d.id)).toContain('altitude');
    expect(buscarDuvidas('orvalho bolha').map((d) => d.id)).toContain('misturas');
    expect(buscarDuvidas('xyzxyz')).toEqual([]);
    expect(buscarDicas('vacuo').length).toBeGreaterThan(0);
  });
});

describe('guia do app', () => {
  it('passos preenchidos e achados pela busca', async () => {
    const { PASSOS_GUIA, ABAS_GUIA, buscarGuia } = await import('../src/ui/faq');
    for (const p of PASSOS_GUIA) { expect(p.titulo).not.toBe(''); expect(p.texto.length).toBeGreaterThan(20); expect(p.onde).not.toBe(''); }
    expect(ABAS_GUIA).toHaveLength(5);
    expect(buscarGuia('SALVE').length).toBeGreaterThan(0);
    expect(buscarGuia('')).toHaveLength(PASSOS_GUIA.length);
  });
});
