/**
 * O compressor animado existe em dois motores (WebGL do Canvas 2D e Vulkan) com uma fonte só para os números:
 * os percursos e uma amostra da cinemática saem daqui para o C++. Atualizar: ATUALIZAR_CENA=1 npx vitest run <este>.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { VOLTA, leitura, pino } from '../src/ui/simulador/escala/mtz80/cinematica';
import {
  DESCARGA_1, DESCARGA_2, SUCCAO_DIRETA, SUCCAO_MOTOR, TUBO, type Percurso,
} from '../src/ui/simulador/escala/mtz80/percursos';

const n = (x: number) => { const t = String(Number(x.toFixed(3))); return `${t.includes('.') ? t : `${t}.0`}F`; };

function lista(nome: string, c: Percurso): string {
  const linhas: string[] = [];
  let atual = '   ';
  for (const [x, y] of c.pontos) {
    const p = ` {${n(x)}, ${n(y)}},`;
    if (atual.length + p.length > 118) { linhas.push(atual); atual = '   '; }
    atual += p;
  }
  linhas.push(atual);
  return `inline constexpr Point ${nome}[] = {\n${linhas.join('\n')}\n};\n`;
}

const percursos = () => `#pragma once

// Gerado por tests/simulador-mecanismo-vulkan.test.ts a partir de src/ui/simulador/escala/mtz80. Nao editar.
// Caminhos do gas dentro do compressor hermetico, em mm [x, altura]: os tubos vem da geometria propria; os da
// carcaca sao ilustrativos.
namespace refsim::render2d::mechanism {

struct Point {
    float x, y;
};
${[['kSuccaoDireta', SUCCAO_DIRETA], ['kSuccaoMotor', SUCCAO_MOTOR], ['kDescarga1', DESCARGA_1], ['kDescarga2', DESCARGA_2],
    ['kCilindro1', TUBO.cilindro1], ['kCilindro2', TUBO.cilindro2], ['kDesce', TUBO.desce], ['kSai', TUBO.sai],
  ].map(([nome, c]) => lista(nome as string, c as Percurso)).join('')}
}  // namespace refsim::render2d::mechanism
`;

const amostras = () => {
  const linhas = Array.from({ length: 48 }, (_, k) => {
    const i = k % 2, a = ((k + 0.37) / 48) * VOLTA, l = leitura(i, a);
    return `    {${i}, ${a.toFixed(6)}F, ${pino(i, a).toFixed(5)}F, ${l.fase.toFixed(6)}F, ${l.succao.toFixed(6)}F, ${l.descarga.toFixed(6)}F},`;
  });
  return `#pragma once

// Gerado por tests/simulador-mecanismo-vulkan.test.ts: o que o Canvas 2D calcula, para o C++ conferir. Nao editar.
struct KinematicSample {
    int cylinder;
    float angle, pin, phase, suction, discharge;
};
inline constexpr KinematicSample kKinematicSamples[] = {
${linhas.join('\n')}
};
`;
};

describe('compressor animado: os mesmos números no Canvas 2D e no Vulkan', () => {
  for (const [arquivo, gerar] of [
    ['native/vk_engine/render2d/mecanismo_percursos.hpp', percursos], ['native/tests/dados/cinematica_mtz80.hpp', amostras],
  ] as const) {
    it(`${arquivo} está em dia`, () => {
      const caminho = resolve(__dirname, '..', arquivo), texto = gerar();
      if (process.env.ATUALIZAR_CENA) writeFileSync(caminho, texto);
      expect(readFileSync(caminho, 'utf8')).toBe(texto);
    });
  }
});
