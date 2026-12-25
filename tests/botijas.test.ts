import { describe, expect, it } from 'vitest';
import { COR_UNICA, IDS_COM_COR, contraste, corDaBotija, inflamavel, tintaSobre } from '../src/core/botijas';
import { FLUIDOS, fluido } from '../src/core/saturacao';
import { letraDaBotija, partesDoRotulo, textoDaBotija } from '../src/ui/comp/Botija';

describe('botijas', () => {
  it('toda cor da norma pertence a um fluido do app', () => {
    const ids = new Set(FLUIDOS.map((f) => f.id));
    expect(IDS_COM_COR.filter((id) => !ids.has(id))).toEqual([]);
  });

  it('usa as cores que o técnico conhece', () => {
    expect(corDaBotija('R22')?.nome).toBe('Verde-claro');
    expect(corDaBotija('R134a')?.nome).toBe('Azul-claro');
    expect(corDaBotija('R404A')?.nome).toBe('Laranja');
    expect(corDaBotija('R410A')?.nome).toBe('Rosa');
  });

  it('não inventa cor para quem a norma não lista', () => {
    for (const id of ['R290', 'R600a', 'R717', 'R744', 'R1234yf', 'R454B', 'R454C']) expect(corDaBotija(id)).toBeNull();
  });

  it('marca os inflamáveis, e só eles', () => {
    for (const id of ['R32', 'R290', 'R454B', 'R717', 'R152a', 'R141b', 'R1234yf']) expect(inflamavel(fluido(id)), id).toBe(true);
    for (const id of ['R22', 'R410A', 'R744', 'R123', 'R764', 'R12B1']) expect(inflamavel(fluido(id)), id).toBe(false);
  });

  it('o nome se lê em cima de qualquer cor e cabe na botija', () => {
    for (const f of FLUIDOS) {
      const cor = (corDaBotija(f.id) ?? COR_UNICA).hex;
      expect(contraste(cor, tintaSobre(cor)), f.id).toBeGreaterThanOrEqual(4.5);
      expect(letraDaBotija(textoDaBotija(f).base), f.id).toBeGreaterThanOrEqual(15);
    }
  });

  it('escreve o isômero e a composição, para não confundir fluidos parecidos', () => {
    expect(textoDaBotija(fluido('R1234ze'))).toEqual({ base: 'R-1234ze', linha2: '(E) A2L' });
    expect(textoDaBotija(fluido('R1234zeZ'))).toEqual({ base: 'R-1234ze', linha2: '(Z)' });
    expect(textoDaBotija(fluido('R400 50/50'))).toEqual({ base: 'R-400', linha2: '50/50 A1' });
    expect(textoDaBotija(fluido('R290'))).toEqual({ base: 'R-290', linha2: 'A3' });
  });

  it('separa o número do nome por extenso', () => {
    expect(partesDoRotulo('R-290 (propano)')).toEqual({ numero: 'R-290', nome: 'propano' });
    expect(partesDoRotulo('R-1234ze(E)')).toEqual({ numero: 'R-1234ze(E)', nome: null });
  });
});
