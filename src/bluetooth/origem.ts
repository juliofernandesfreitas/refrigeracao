/**
 * De onde vêm as leituras: dos instrumentos deste celular (Bluetooth) ou de outro celular, pela internet (src/transmissao).
 * Nunca dos dois ao mesmo tempo: pedir os próprios instrumentos enquanto acompanha outro celular pergunta antes.
 */
let deFora = false;
let perguntar: (() => Promise<boolean>) | null = null;
let parar: () => void = () => { /* ninguém acompanhando */ };

export const leiturasDeFora = () => deFora;
export function definirLeiturasDeFora(sim: boolean): void { deFora = sim; }

/** Quem mostra a pergunta (true = pode parar de acompanhar) e quem para de acompanhar. */
export function cuidarDaOrigem(op: { perguntar: () => Promise<boolean>; parar: () => void }): void { ({ perguntar, parar } = op); }

/** Antes de ligar um instrumento deste celular. */
export async function podeUsarOsProprios(): Promise<boolean> {
  if (!deFora) return true;
  return (await perguntar?.()) ?? false;
}

export function pararLeiturasDeFora(): void { if (deFora) parar(); }
