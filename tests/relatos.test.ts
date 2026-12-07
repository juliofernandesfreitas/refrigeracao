import { describe, expect, it } from 'vitest';
import {
  CHAVE_RELATOS, apagarRelato, descreverTela, dispositivoDe, enderecoDoChamado, filaEmJson, guardarRelato, lerRelatos, marcarEnviado, mesclarRelatos,
  montarContexto, pendentes, resumoDoRelato, textoDoRelato, tituloDoRelato, type Relato,
} from '../src/ui/relatos';
import { VERSAO_ATUAL } from '../src/ui/novidades';
import { lerBackup, montarBackup, restaurarBackup } from '../src/ui/backup';

const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UP1A.231005.007) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';

function rel(id: string, criado: string, extra: Partial<Relato> = {}): Relato {
  return {
    id, criado, atualizado: criado, tipo: 'erro', texto: 'O botão Salvar não responde\nDepois de rodar a leitura.',
    contexto: montarContexto({ tela: 'Diagnóstico › Resultado', userAgent: UA, idioma: 'pt-BR', janela: '390×844', online: false, nativo: true, apk: { versao: '0.1.70', build: '71' } }),
    captura: null, situacao: 'pendente', enviadoEm: null, ...extra,
  };
}

describe('contexto técnico do relato', () => {
  it('lê Android e modelo do texto do WebView', () => {
    expect(dispositivoDe(UA)).toBe('Android 14 · Pixel 7');
    expect(dispositivoDe('Mozilla/5.0 (Windows NT 10.0)')).toContain('Windows');
    expect(dispositivoDe('')).toBe('desconhecido');
  });

  it('usa versão e build do APK quando o app nativo informa; senão a versão do histórico', () => {
    const c = rel('a', 'x').contexto;
    expect(c).toMatchObject({ versao: '0.1.70', build: '71', plataforma: 'App Android', dispositivo: 'Android 14 · Pixel 7', tela: 'Diagnóstico › Resultado', online: false });
    const web = montarContexto({ tela: 't', userAgent: UA, idioma: 'pt-BR', janela: '1×1', online: true, nativo: false });
    expect(web).toMatchObject({ versao: VERSAO_ATUAL, build: 'web', plataforma: 'Navegador' });
  });

  it('descreve a tela pulando as partes vazias', () => {
    expect(descreverTela('Diagnóstico', 'Leituras', false, undefined)).toBe('Diagnóstico › Leituras');
    expect(descreverTela('Serviço', 'Equipamentos', 'Ficha do equipamento')).toBe('Serviço › Equipamentos › Ficha do equipamento');
  });
});

describe('fila de relatos', () => {
  it('fila vazia ou estragada vira lista vazia; relato sem tipo válido é ignorado', () => {
    expect(lerRelatos(null)).toEqual([]);
    expect(lerRelatos('{')).toEqual([]);
    expect(lerRelatos('[{"id":"a","tipo":"outro"},3]')).toEqual([]);
  });

  it('guarda, ordena do mais novo para o mais antigo, marca enviado e apaga', () => {
    let l = guardarRelato([], rel('a', '2026-12-07T10:00:00Z'));
    l = guardarRelato(l, rel('b', '2026-12-07T11:00:00Z', { tipo: 'ideia' }));
    expect(l.map((r) => r.id)).toEqual(['b', 'a']);
    expect(pendentes(l)).toHaveLength(2);
    l = marcarEnviado(l, 'a', '2026-12-07T12:00:00Z');
    expect(pendentes(l).map((r) => r.id)).toEqual(['b']);
    expect(l.find((r) => r.id === 'a')).toMatchObject({ situacao: 'enviado', enviadoEm: '2026-12-07T12:00:00Z' });
    expect(apagarRelato(l, 'b').map((r) => r.id)).toEqual(['a']);
  });

  it('ida e volta pelo texto guardado não perde nada, captura inclusa', () => {
    const r = rel('a', '2026-12-07T10:00:00Z', { captura: 'data:image/jpeg;base64,AAAA' });
    expect(lerRelatos(JSON.stringify([r]))).toEqual([r]);
    expect(lerRelatos(JSON.stringify([{ ...r, captura: 'javascript:alert(1)' }]))[0].captura).toBeNull();
  });

  it('juntar filas de dois celulares fica com a versão mais nova', () => {
    const meu = [rel('a', '2026-12-07T10:00:00Z'), rel('b', '2026-12-07T09:00:00Z')];
    const dele = [marcarEnviado([rel('a', '2026-12-07T10:00:00Z')], 'a', '2026-12-07T13:00:00Z')[0], rel('c', '2026-12-07T08:00:00Z')];
    const m = mesclarRelatos(meu, dele);
    expect(m.map((r) => r.id)).toEqual(['a', 'b', 'c']);
    expect(m[0].situacao).toBe('enviado');
  });

  it('a cópia de dados junta a fila do outro celular à deste', () => {
    const outro = JSON.stringify([rel('z', '2026-12-07T08:00:00Z')]);
    const m = new Map([[CHAVE_RELATOS, JSON.stringify([rel('a', '2026-12-07T10:00:00Z')])]]);
    const arm = { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
    const b = lerBackup(JSON.stringify(montarBackup({ ...arm, length: 1, key: () => CHAVE_RELATOS, getItem: () => outro, setItem: () => undefined })))!;
    restaurarBackup(arm, b);
    expect(lerRelatos(m.get(CHAVE_RELATOS) ?? null).map((r) => r.id).sort()).toEqual(['a', 'z']);
  });
});

describe('texto pronto para o desenvolvimento', () => {
  it('título é [Tipo] + primeira linha, cortado se for longo', () => {
    expect(tituloDoRelato(rel('a', 'x'))).toBe('[Erro] O botão Salvar não responde');
    expect(tituloDoRelato(rel('a', 'x', { tipo: 'ideia' }))).toMatch(/^\[Ideia\]/);
    expect(resumoDoRelato({ texto: 'a'.repeat(200) }).length).toBeLessThanOrEqual(70);
    expect(resumoDoRelato({ texto: '  ' })).toBe('Sem descrição');
  });

  it('texto estruturado traz versão, build, dispositivo, tela anterior e se há captura', () => {
    const t = textoDoRelato(rel('a', '2026-12-07T10:00:00Z', { captura: 'data:image/jpeg;base64,AA' }));
    expect(t).toContain('## Erro');
    expect(t).toContain('Depois de rodar a leitura.');
    expect(t).toContain('Versão do app: 0.1.70 (build 71)');
    expect(t).toContain('Dispositivo: Android 14 · Pixel 7');
    expect(t).toContain('Tela anterior: Diagnóstico › Resultado');
    expect(t).toContain('sem internet');
    expect(t).toContain('Captura de tela: anexada');
  });

  it('endereço do chamado vai para o repositório, com título, etiqueta e texto codificados', () => {
    const u = new URL(enderecoDoChamado(rel('a', '2026-12-07T10:00:00Z')));
    expect(u.origin + u.pathname).toBe('https://github.com/juliofernandesfreitas/refrigeracao/issues/new');
    expect(u.searchParams.get('title')).toBe('[Erro] O botão Salvar não responde');
    expect(u.searchParams.get('labels')).toBe('bug');
    expect(u.searchParams.get('body')).toContain('Versão do app');
    expect(new URL(enderecoDoChamado(rel('a', 'x', { tipo: 'ideia' }))).searchParams.get('labels')).toBe('enhancement');
  });

  it('relato enorme é cortado para o endereço não estourar', () => {
    const u = new URL(enderecoDoChamado(rel('a', 'x', { texto: 'x'.repeat(20000) })));
    expect(u.searchParams.get('body')!.length).toBeLessThan(7000);
  });

  it('fila em JSON não leva a imagem, só se havia captura', () => {
    const j = JSON.parse(filaEmJson([rel('a', 'x', { captura: 'data:image/jpeg;base64,AA' })]));
    expect(j[0].comCaptura).toBe(true);
    expect(j[0].captura).toBeUndefined();
  });
});
