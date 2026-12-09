/** Partes comuns às três IAs que leem o visor: o formato da resposta, as instruções e o tipo do resultado. */

export const IAS = ['claude', 'chatgpt', 'gemini'] as const;
export type Ia = (typeof IAS)[number];

/** Variável da Netlify com a chave de cada IA (o app nunca vê as chaves). */
export const VARIAVEL: Record<Ia, string> = {
  claude: 'ANTHROPIC_API_KEY',
  chatgpt: 'OPENAI_API_KEY',
  gemini: 'GEMINI_API_KEY',
};

export const NOME: Record<Ia, string> = { claude: 'Claude', chatgpt: 'ChatGPT', gemini: 'Gemini' };

/** IAs com chave colocada no site, na ordem fixa Claude, ChatGPT, Gemini. */
export function iasLigadas(env: Record<string, string | undefined> = process.env): Ia[] {
  return IAS.filter((ia) => !!env[VARIAVEL[ia]]?.trim());
}

export const ESQUEMA = {
  type: 'object',
  properties: {
    fluido: { type: ['string', 'null'], description: 'Fluido escrito no visor, ex. "R134a", ou null' },
    unidade: { type: ['string', 'null'], enum: ['psig', 'bar', 'kPa', 'kgfcm2', null], description: 'Unidade das pressões no visor' },
    pBaixa: { type: ['number', 'null'], description: 'Pressão do lado de baixa (azul / LOW)' },
    pAlta: { type: ['number', 'null'], description: 'Pressão do lado de alta (vermelho / HIGH)' },
    tl: { type: ['number', 'null'], description: 'Temperatura da pinça do lado de baixa (TL / T1), °C' },
    th: { type: ['number', 'null'], description: 'Temperatura da pinça do lado de alta (TH / T2), °C' },
    meio: {
      type: 'object',
      properties: {
        tipo: { type: 'string', enum: ['ev_co', 'sh_sc', 'outro'] },
        esquerda: { type: ['number', 'null'] },
        direita: { type: ['number', 'null'] },
      },
      required: ['tipo', 'esquerda', 'direita'],
      additionalProperties: false,
    },
    legivel: { type: 'boolean', description: 'false se a foto não mostra um visor de manifold legível' },
  },
  required: ['fluido', 'unidade', 'pBaixa', 'pAlta', 'tl', 'th', 'meio', 'legivel'],
  additionalProperties: false,
} as const;

export const INSTRUCOES = `Você lê fotos do visor (LCD) de manifolds digitais de refrigeração e devolve os números exatamente como aparecem.
Regras:
- Copie os números do visor; não calcule nem corrija nada. Use ponto decimal. Inclua o sinal de menos quando houver.
- Campo que não aparece, está apagado ou mostra traços ("----", "- - -") vale null.
- No HULTER digital: linha de cima = TL (pinça da baixa) | fluido | TH (pinça da alta); linha do meio = "Ev" e "Co" (temperaturas de saturação) ou "SH" e "SC"; linha de baixo = pressão de baixa (esquerda) | pressão de alta (direita), em psi.
- Em outros modelos, o lado de baixa costuma ser azul/LOW/esquerda e o de alta vermelho/HIGH/direita.
- meio.tipo: "ev_co" se mostra saturação de evaporação/condensação, "sh_sc" se mostra superaquecimento/sub-resfriamento, senão "outro".
- unidade: psig para psi, bar, kPa ou kgfcm2 (kgf/cm²). Se não houver indicação, null.
- Se a foto não tiver um visor legível, legivel = false e os números null.`;

/** Pedido do técnico para a foto. */
export function pedidoDoTecnico(fluido: string): string {
  return `Leia o visor deste manifold.${fluido ? ` O técnico escolheu ${fluido} no app (só como referência; copie o que o visor mostra).` : ''}`;
}

export interface Pedido {
  /** JPEG em base64, sem o prefixo data:. */
  imagem: string;
  fluido: string;
  chave: string;
}

/** Leitura pronta (objeto do esquema) ou erro já em português, com o código HTTP para o app. */
export type Resultado = { dados: Record<string, unknown> } | { erro: string; status: number };

/** Interpreta o texto JSON devolvido pela IA. */
export function dadosDoTexto(texto: string | undefined): Resultado {
  if (!texto) return { erro: 'A IA não devolveu a leitura.', status: 502 };
  let dados: unknown;
  try { dados = JSON.parse(texto); } catch { return { erro: 'A IA respondeu num formato inesperado. Tente de novo.', status: 502 }; }
  if (typeof dados !== 'object' || dados === null) return { erro: 'A IA respondeu num formato inesperado. Tente de novo.', status: 502 };
  if ((dados as { legivel?: unknown }).legivel === false) {
    return { erro: 'A IA não achou um visor legível na foto. Tire outra mais de perto, sem reflexo.', status: 422 };
  }
  return { dados: dados as Record<string, unknown> };
}

/** Erros comuns às APIs HTTP (ChatGPT e Gemini), pelo código de resposta. */
export function erroHttp(ia: Ia, status: number, corpo: string): { erro: string; status: number } {
  const nome = NOME[ia];
  if (status === 401 || status === 403) return { erro: `A chave do ${nome} no site não funciona. Confira ${VARIAVEL[ia]}.`, status: 502 };
  if (status === 429) {
    if (/quota|billing|credit|exhausted/i.test(corpo)) return { erro: `Acabou o crédito ou a cota grátis da conta do ${nome}.`, status: 402 };
    return { erro: 'A IA está ocupada agora. Tente de novo em alguns segundos.', status: 503 };
  }
  if (status === 404) return { erro: `O modelo do ${nome} configurado no site não existe mais. Avise para trocar.`, status: 502 };
  if (status >= 500) return { erro: 'A IA está ocupada agora. Tente de novo em alguns segundos.', status: 503 };
  return { erro: 'A IA não conseguiu ler agora. Tente de novo.', status: 502 };
}
