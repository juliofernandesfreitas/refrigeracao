/**
 * Contexto 2D falso para testar os renderizadores do simulador em Node (sem navegador):
 * registra cada chamada de método e cada propriedade atribuída.
 */
import type { Camada } from '../src/ui/simulador/canvas/RefrigerationCanvas';

export interface Chamada {
  readonly m: string;
  readonly a: readonly unknown[];
}

export interface CtxFalso {
  readonly ctx: CanvasRenderingContext2D;
  readonly chamadas: Chamada[];
  /** Textos escritos com fillText. */
  textos(): string[];
  /** Valores atribuídos a uma propriedade (ex.: 'strokeStyle'). */
  atribuidos(prop: string): unknown[];
  contar(metodo: string): number;
  limpar(): void;
}

export function criarCtxFalso(largura = 600): CtxFalso {
  const chamadas: Chamada[] = [];
  const estado: Record<string, unknown> = { canvas: { width: largura, height: largura } };
  const gradiente = { addColorStop: () => undefined };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(_, p) {
      const nome = String(p);
      if (nome in estado) return estado[nome];
      return (...a: unknown[]) => {
        chamadas.push({ m: nome, a });
        if (nome === 'measureText') return { width: String(a[0]).length * 7 };
        if (nome === 'createLinearGradient' || nome === 'createRadialGradient') return gradiente;
        if (nome === 'getLineDash') return [];
        return undefined;
      };
    },
    set(_, p, v) {
      estado[String(p)] = v;
      chamadas.push({ m: `=${String(p)}`, a: [v] });
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return {
    ctx,
    chamadas,
    textos: () => chamadas.filter((c) => c.m === 'fillText').map((c) => String(c.a[0])),
    atribuidos: (prop) => chamadas.filter((c) => c.m === `=${prop}`).map((c) => c.a[0]),
    contar: (m) => chamadas.filter((c) => c.m === m).length,
    limpar: () => { chamadas.length = 0; },
  };
}

/** Fábrica de camadas falsas para o motor (guarda os contextos criados). */
export function fabricaDeCamadas(): { criar: (lado: number) => Camada; criadas: CtxFalso[] } {
  const criadas: CtxFalso[] = [];
  return {
    criadas,
    criar: (lado: number) => {
      const f = criarCtxFalso(lado);
      criadas.push(f);
      return { ctx: f.ctx, imagem: { lado } as unknown as CanvasImageSource };
    },
  };
}
