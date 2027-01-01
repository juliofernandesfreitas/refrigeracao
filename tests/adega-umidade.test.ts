/**
 * Balanço de umidade na tela (achado A5 da PET-AD-E00 e PET-AD-004): déficit ou excesso de remoção por dia, com o
 * equipamento informado ou a estimativa típica, sem prever a umidade final.
 */
import { describe, expect, it } from 'vitest';
import { textoMemoria } from '../src/ui/CargaTermica';
import { balancoUmidade, lerEquipamento } from '../src/ui/adega/umidade';
import { calcularFormulario, FORM_PADRAO, type FormAdega } from '../src/ui/cargaAdega';

const base: FormAdega = { ...FORM_PADRAO, c: '3', l: '2', a: '2,4', ti: '13', ur: '65' };
const nada = lerEquipamento({ shr: '', qS: '', qL: '' });
/** Sensível de 28.175 kJ/dia: com SHR 0,92 tira 1 kg por dia; com 0,75, 3,83 kg. */
const agua = (ar: number, pessoas = 0) => ({ ar_kg_dia: ar, pessoas_kg_dia: pessoas, sensivel_kJ_dia: 28175 });
const texto = (...a: Parameters<typeof balancoUmidade>) => balancoUmidade(...a).join(' | ');

describe('balanço de umidade da adega', () => {
  it('diz a água que entra por dia e de onde vem', () => {
    expect(texto(agua(2, 0.25), nada)).toContain('Entram 2,25 kg de água por dia (ar de fora 2,00; pessoas 0,25).');
  });

  it('o ar seco leva água embora', () => {
    expect(texto(agua(-0.5, 0.2), nada)).toContain('O ar que entra é mais seco que o da adega e leva 0,50 kg de água por dia; as pessoas soltam 0,20 kg.');
  });

  it('com os valores típicos, mostra déficit ou excesso de cada um, como estimativa', () => {
    const t = texto(agua(2), nada);
    expect(t).toContain('Climatizador de adega (SHR 0,92, estimativa típica): tira 1,00 kg por dia. Déficit de remoção de 1,00 kg por dia: a umidade pode subir.');
    expect(t).toContain('Split comum (SHR 0,75, estimativa típica): tira 3,83 kg por dia. Excesso de remoção de 1,83 kg por dia: a umidade tende a cair.');
  });

  it('o equipamento informado vem primeiro, com a origem', () => {
    const l = balancoUmidade(agua(1), lerEquipamento({ shr: '0,92', qS: '', qL: '' }));
    expect(l[1]).toBe('Seu equipamento (SHR 0,92, informado): tira 1,00 kg por dia, o mesmo tanto que entra.');
    expect(l[2]).toContain('Climatizador de adega');
  });

  it('pelas capacidades, diz também quanto tempo ele fica ligado', () => {
    const t = texto(agua(1), lerEquipamento({ shr: '', qS: '920', qL: '80' }));
    expect(t).toContain('Seu equipamento (SHR 0,92, pelas capacidades informadas)');
    expect(t).toContain('Fica ligado cerca de 8,5 h por dia.');
  });

  it('se a capacidade sensível não dá conta do dia, não calcula o saldo dele', () => {
    const t = texto(agua(1), lerEquipamento({ shr: '', qS: '200', qL: '50' }));
    expect(t).toContain('precisaria de 39,1 h por dia');
    expect(t).not.toMatch(/Seu equipamento[^|]*(Excesso|Déficit)/);
  });

  it('não prevê a umidade final e diz o que fica fora', () => {
    const t = texto(agua(2), nada);
    expect(t).toContain('o app não calcula a umidade final');
    expect(t).toContain('barricas');
    expect(t).not.toMatch(/abaixo de 50%|UR (de|vai|fica)/);
  });

  it('segue o formulário: sala úmida e porta aberta dão déficit; sala seca, excesso', () => {
    const umida = calcularFormulario({ ...base, salaT: '28', salaUr: '80', metodo: 'portas', portas: { ...base.portas, passagens: '200' } }, 0).umidade!;
    const seca = calcularFormulario({ ...base, salaT: '20', salaUr: '30' }, 0).umidade!;
    expect(texto(umida, nada)).toMatch(/Split comum[^|]*Déficit/);
    expect(texto(seca, nada)).toMatch(/Climatizador de adega[^|]*Excesso/);
  });

  it('a conta copiada leva o balanço do equipamento informado', () => {
    const f = { ...base, climShr: '0,85' };
    expect(textoMemoria(calcularFormulario(f, 0), f)).toContain('Balanço de umidade por dia:\nEntram');
    expect(textoMemoria(calcularFormulario(f, 0), f)).toContain('Seu equipamento (SHR 0,85, informado)');
  });

  it('o formulário salvo antes deste pacote abre com o equipamento vazio', () => {
    expect([FORM_PADRAO.climShr, FORM_PADRAO.climQs, FORM_PADRAO.climQl]).toEqual(['', '', '']);
  });
});
