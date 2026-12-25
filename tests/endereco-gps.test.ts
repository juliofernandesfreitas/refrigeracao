import { afterEach, describe, expect, it, vi } from 'vitest';
import { linkWaze } from '../src/ui/agenda';
import { CADASTRO_VAZIO, gravarEquipamento, type NovoEquipamento } from '../src/ui/cadastro';
import { buscarEndereco, lerCoordenadas, montarEndereco, textoCoordenadas } from '../src/ui/enderecoGps';

const completo = {
  road: 'Rua da Bahia', house_number: '1148', suburb: 'Centro', city: 'Belo Horizonte', state: 'Minas Gerais',
  'ISO3166-2-lvl4': 'BR-MG', postcode: '30160-011', country: 'Brasil',
};

afterEach(() => vi.unstubAllGlobals());

describe('endereço pela localização', () => {
  it('monta uma linha no formato brasileiro', () => {
    expect(montarEndereco(completo)).toEqual({
      texto: 'Rua da Bahia, 1148 - Centro, Belo Horizonte - MG, 30160-011', temRua: true, temNumero: true,
    });
  });

  it('cidade pequena, sem número nem bairro', () => {
    expect(montarEndereco({ road: 'Rua Principal', town: 'Moeda', 'ISO3166-2-lvl4': 'BR-MG' }))
      .toEqual({ texto: 'Rua Principal, Moeda - MG', temRua: true, temNumero: false });
  });

  it('CEP sem traço ganha o traço; CEP mal cadastrado fica de fora (resposta real de Moeda)', () => {
    expect(montarEndereco({ road: 'Avenida do Comércio', house_number: '81', village: 'Moeda', 'ISO3166-2-lvl4': 'BR-MG', postcode: '354700000' })?.texto)
      .toBe('Avenida do Comércio, 81, Moeda - MG');
    expect(montarEndereco({ road: 'Rua A', postcode: '35470000' })?.texto).toBe('Rua A, 35470-000');
  });

  it('número sem rua não entra; nada útil vira null', () => {
    expect(montarEndereco({ house_number: '10', village: 'Vila' })).toEqual({ texto: 'Vila', temRua: false, temNumero: false });
    expect(montarEndereco({ state: 'Minas Gerais', country: 'Brasil' })).toBeNull();
    expect(montarEndereco(undefined)).toBeNull();
  });

  it('coordenadas guardadas vão e voltam; endereço comum não é coordenada', () => {
    const t = textoCoordenadas({ lat: -19.9166813, lon: -43.9344931 });
    expect(t).toBe('-19.91668, -43.93449');
    expect(lerCoordenadas(t)).toEqual({ lat: -19.91668, lon: -43.93449 });
    expect(lerCoordenadas('Rua A, 10')).toBeNull();
    expect(lerCoordenadas('12, 34')).toBeNull();
    expect(linkWaze(t)).toBe('https://waze.com/ul?ll=-19.91668,-43.93449&navigate=yes');
  });

  it('pede o ponto ao Nominatim e não quebra sem internet ou em erro', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ address: completo }) });
    vi.stubGlobal('fetch', f);
    expect((await buscarEndereco(-19.9166813, -43.9344931))?.temNumero).toBe(true);
    const u = new URL(f.mock.calls[0][0]);
    expect(u.host).toBe('nominatim.openstreetmap.org');
    expect([u.searchParams.get('lat'), u.searchParams.get('lon')]).toEqual(['-19.91668', '-43.93449']);
    f.mockRejectedValueOnce(new Error('sem rede'));
    expect(await buscarEndereco(0, 0)).toBeNull();
    f.mockResolvedValueOnce({ ok: false });
    expect(await buscarEndereco(0, 0)).toBeNull();
  });

  it('aparelho novo com campos em branco não apaga o endereço do cliente; na edição dá para apagar', () => {
    const base: NovoEquipamento = { cliente: 'Ana', local: 'Sala', marca: '', modelo: '', serie: '', perfil: 'p', fluido: 'R32' };
    const a = gravarEquipamento(CADASTRO_VAZIO, { ...base, endereco: 'Rua A, 10', telefone: '999' }, null, 'e1', '2026-12-24', 'c1');
    const b = gravarEquipamento(a.cadastro, { ...base, local: 'Copa', endereco: '', telefone: '' }, null, 'e2', '2026-12-25', 'c2');
    expect(b.cadastro.clientes).toMatchObject([{ endereco: 'Rua A, 10', telefone: '999' }]);
    const c = gravarEquipamento(b.cadastro, { ...base, endereco: '', telefone: '999' }, 'e1', 'x', '2026-12-26', 'c3');
    expect(c.cadastro.clientes[0].endereco).toBe('');
  });
});
