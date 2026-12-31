/**
 * Pressostatos de alta do desenho "Fora de escala": Danfoss KP5 e ACB (docs/simulador-vulkan/34). A pressão vem do
 * regulador da tela, e não do cenário: a BCCT não tem pressão em bar para isto. Nada daqui entra em cálculo.
 */

/** O que o regulador da tela nativa precisa saber. Pressões em bar. */
export interface ReguladorVulkan {
  readonly min: number;
  readonly max: number;
  readonly start: number;
  /** KP5: faixas de regulagem publicadas; `cutOut` e `differential` são um exemplo de ajuste, escolhido por nós. */
  readonly main: {
    readonly part: string; readonly name: string;
    readonly cutOut: number; readonly minCutOut: number; readonly maxCutOut: number;
    readonly differential: number; readonly minDifferential: number; readonly maxDifferential: number;
  };
  /** ACB: pontos fixos de fábrica. */
  readonly compact: { readonly part: string; readonly name: string; readonly cutOut: number; readonly cutIn: number };
}

export const PECA_ACB = 'pressostato_acb';

export const REGULADOR: ReguladorVulkan = Object.freeze({
  min: 0, max: 35, start: 14,
  main: Object.freeze({
    part: 'pressostato_alta', name: 'KP5',
    cutOut: 24, minCutOut: 8, maxCutOut: 32, differential: 4, minDifferential: 1.8, maxDifferential: 6,
  }),
  compact: Object.freeze({ part: PECA_ACB, name: 'ACB', cutOut: 26.5, cutIn: 18 }),
});

interface FichaPressostato {
  readonly titulo: string;
  readonly resumo: string;
  readonly cliente: string;
  readonly secoes: readonly { readonly rotulo: string; readonly texto: string }[];
}

const DO_DESENHO = { rotulo: 'O que é ilustrativo', texto: 'Curso das peças, faísca, pontos da corrente e cor do gás. As medidas de dentro são estimadas: o fabricante não as publica.' };

/** Fontes de cada número em docs/simulador-vulkan/34-PRESSOSTATOS.md. */
export const FICHA_PRESSOSTATO: Readonly<Record<string, FichaPressostato>> = Object.freeze({
  pressostato_alta: {
    titulo: 'Pressostato de alta KP5',
    resumo: 'Desliga o compressor quando a pressão de alta chega ao desarme e religa quando ela cai até o rearme. Aqui dá para regular os dois.',
    cliente: 'Chave de segurança que desliga o aparelho se a pressão ficar alta demais, evitando quebra e vazamento.',
    secoes: [
      { rotulo: 'Modelo de referência', texto: 'Danfoss KP5, código 060-117191. Faixa de 8 a 32 bar, diferencial de 1,8 a 6 bar, rearme automático.' },
      { rotulo: 'Como funciona', texto: 'A pressão estica o fole, que empurra o braço contra a mola principal. O contato vira de uma vez.' },
      { rotulo: 'Contatos', texto: 'O terminal 1 é o comum. Normal: 1-2 fechado, compressor ligado. Desarmado: 1-2 abre e 1-4 fecha, para o alarme.' },
      { rotulo: 'Regulagem', texto: 'Uma volta do eixo muda cerca de 2,3 bar no desarme e 0,3 bar no diferencial. Rearme é o desarme menos o diferencial.' },
      DO_DESENHO,
    ],
  },
  [PECA_ACB]: {
    titulo: 'Pressostato compacto ACB',
    resumo: 'Pressostato de alta sem regulagem, tipo cebolinha: abre em 26,5 bar e fecha de novo em 18 bar.',
    cliente: 'Uma segunda chave de segurança, pequena e lacrada, que também desliga o aparelho se a pressão subir demais.',
    secoes: [
      { rotulo: 'Modelo de referência', texto: 'Danfoss ACB, código 061F6050. Contato normalmente fechado, rearme automático, 6 A em 250 V, corpo vedado (IP65).' },
      { rotulo: 'Como funciona', texto: 'O diafragma curvo vira de uma vez com a pressão e levanta o eixo, que abre o contato.' },
      { rotulo: 'Onde fica', texto: 'Rosqueado na descarga, perto do compressor. O pino do meio abre a válvula de serviço da tomada.' },
      { rotulo: 'A confirmar', texto: 'A tolerância dos pontos. Que 26,5 bar é o desarme e 18 bar o rearme decorre do contato normalmente fechado.' },
      DO_DESENHO,
    ],
  },
});
