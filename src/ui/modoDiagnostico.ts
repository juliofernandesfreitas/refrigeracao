/**
 * Modo do diagnóstico (Instrumentação, manual ou automático), guardado no celular.
 * É um armazenamento simples fora da tela: o código que roda em segundo plano (verificação de 5 minutos da gravação)
 * lê o valor de agora com modoDiagnostico(), sem depender de nenhuma tela estar aberta.
 * Trocar o modo só muda esse valor: Bluetooth, gravação e medições não são tocados.
 */
import { useEffect, useState } from 'preact/hooks';
import { lerModoDiagnostico, MODO_PADRAO, type ModoDiagnostico } from '../core/modoDiagnostico';

export const CHAVE_MODO_DIAGNOSTICO = 'refrigeracao.modoDiagnostico.v1';

function carregar(): ModoDiagnostico {
  try { return lerModoDiagnostico(localStorage.getItem(CHAVE_MODO_DIAGNOSTICO)); } catch { return MODO_PADRAO; }
}

let atual: ModoDiagnostico = carregar();
const ouvintes = new Set<(m: ModoDiagnostico) => void>();

/** O modo de agora. */
export function modoDiagnostico(): ModoDiagnostico { return atual; }

export function definirModoDiagnostico(m: ModoDiagnostico): void {
  const novo = lerModoDiagnostico(m);
  if (novo === atual) return;
  atual = novo;
  try { localStorage.setItem(CHAVE_MODO_DIAGNOSTICO, novo); } catch { /* sem armazenamento: vale até fechar o app */ }
  ouvintes.forEach((f) => f(novo));
}

/** Para testes: volta a ler o que está guardado. */
export function recarregarModoDiagnostico(): ModoDiagnostico {
  atual = carregar();
  ouvintes.forEach((f) => f(atual));
  return atual;
}

export function useModoDiagnostico(): [ModoDiagnostico, (m: ModoDiagnostico) => void] {
  const [m, setM] = useState<ModoDiagnostico>(atual);
  useEffect(() => {
    ouvintes.add(setM);
    setM(atual);
    return () => { ouvintes.delete(setM); };
  }, []);
  return [m, definirModoDiagnostico];
}
