/** O desenho do simulador escolhido em Ajustes: vale para a página do Simulador e para a tela cheia. */
import { useEffect, useState } from 'preact/hooks';

export type MotorTela = 'canvas' | 'vulkan';
export const NOME_MOTOR: Readonly<Record<MotorTela, string>> = Object.freeze({ canvas: 'Canvas 2D', vulkan: 'Vulkan' });

/** A mesma chave da escolha que ficava na tela do Simulador: quem já tinha escolhido Vulkan continua com ele. */
export const CHAVE_MOTOR = 'simulador.motorTelaCheia';

export function lerMotor(): MotorTela {
  try { return localStorage.getItem(CHAVE_MOTOR) === 'vulkan' ? 'vulkan' : 'canvas'; } catch { return 'canvas'; }
}

const ouvintes = new Set<(m: MotorTela) => void>();

export function gravarMotor(m: MotorTela): void {
  try { localStorage.setItem(CHAVE_MOTOR, m); } catch { /* sem armazenamento: vale só até fechar */ }
  ouvintes.forEach((o) => o(m));
}

export function useDesenhoEscolhido(): [MotorTela, (m: MotorTela) => void] {
  const [motor, definir] = useState<MotorTela>(lerMotor);
  useEffect(() => { ouvintes.add(definir); return () => { ouvintes.delete(definir); }; }, []);
  // O estado local muda mesmo sem armazenamento (o ouvinte é o próprio `definir`).
  return [motor, gravarMotor];
}
