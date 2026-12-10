/**
 * BCCT · etapa J · critério de aceitação do BCCT-13 §6.3: “os esquemas validam os exemplos do BCCT-12 (§4.5, §5.3)”.
 * Os exemplos são lidos do próprio documento, para que documento e esquema não se separem.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { criarValidador, lerYaml } from '../../tools/bcct/validador';
import { PASTA_ESQUEMAS, BCCT_12, historico, type Objeto } from './amostras';

const doc = readFileSync(BCCT_12, 'utf8');

/** Bloco ```yaml do documento cuja primeira linha começa com `id: <id>`. */
function exemplo(id: string): Objeto {
  const blocos = [...doc.matchAll(/```yaml\n([\s\S]*?)```/g)].map((m) => m[1]);
  const achados = blocos.filter((b) => b.startsWith(`id: ${id}`));
  expect(achados.length, `exemplo ${id} no BCCT-12`).toBe(1);
  return lerYaml(achados[0]) as Objeto;
}

const v = criarValidador(PASTA_ESQUEMAS);

describe('BCCT · exemplos do BCCT-12', () => {
  it('§5.3: o exemplo ilustrativo de equação (Clausius-Clapeyron) é aceito como está no documento', () => {
    const eq = exemplo('EQ-0001');
    expect(v.validarEntrada(eq)).toEqual([]);
  });

  it('§4.5: o exemplo ilustrativo de relação causal é um trecho; sem o cabeçalho comum, faltam só os campos comuns', () => {
    const cau = exemplo('CAU-0001');
    const faltando = v
      .validarEntrada(cau)
      .filter((e) => e.palavra === 'required')
      .map((e) => e.campo)
      .sort();
    expect(faltando).toEqual(['estado', 'historico', 'no_principal', 'revisao', 'situacao', 'titulo', 'versao']);
    expect(v.validarEntrada(cau).every((e) => e.palavra === 'required')).toBe(true);
  });

  it('§4.5: o exemplo ilustrativo de relação causal, com o cabeçalho comum da §5.2, é aceito', () => {
    const cau = {
      ...exemplo('CAU-0001'),
      titulo: 'Falta de fluido aumenta o superaquecimento (exemplo do BCCT-12)',
      versao: 1,
      situacao: 'Proposta',
      no_principal: 'TX-46.2',
      revisao: 'R0',
      estado: { conteudo: 'E1', validacao: 'VC0', autorizacao: 'A0' },
      historico: historico(),
    };
    expect(v.validarEntrada(cau)).toEqual([]);
  });

  it('§5.5: o exemplo de fonte ASHRAE-R-2022, com os campos do BCCT-05 §4.2, é aceito', () => {
    const fonte = {
      ...exemplo('ASHRAE-R-2022'),
      titulo: 'ASHRAE Handbook — Refrigeration',
      edicao: '2022 (SI)',
      autor_ou_editor: 'ASHRAE',
      ano: 2022,
      acesso: 'transcricao',
      acesso_nota: 'transcrição do Júlio (Bloco 5)',
      nivel_F: 'F4',
    };
    expect(v.validarEntrada(fonte, 'fonte')).toEqual([]);
  });
});
