/**
 * Saída segura: na tela principal, o 1º Voltar só avisa; o 2º, dentro de 2 s, pede confirmação.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { fecharCamadaDoTopo } from './comp/camadas';

export const JANELA_SAIDA_MS = 2000;

/** Decide o que o botão Voltar faz na tela principal. */
export function passoDoVoltar(ultimoAviso: number | null, agora: number, janela = JANELA_SAIDA_MS): 'avisar' | 'confirmar' {
  return ultimoAviso !== null && agora - ultimoAviso <= janela ? 'confirmar' : 'avisar';
}

interface Opcoes {
  /** Há resultado ou subtela aberta? Aí o Voltar só volta um passo, como sempre. */
  podeVoltarNoApp: () => boolean;
  /** Volta um passo dentro do app (resultado ou subtela). */
  voltarNoApp: () => void;
}

/** Liga o botão Voltar do Android. Devolve o estado do aviso e do modal de saída. */
export function useSaidaSegura({ podeVoltarNoApp, voltarNoApp }: Opcoes) {
  const [aviso, setAviso] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const ultimo = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const ref = useRef({ podeVoltarNoApp, voltarNoApp });
  ref.current = { podeVoltarNoApp, voltarNoApp };

  const zerar = () => {
    clearTimeout(timer.current);
    ultimo.current = null;
    setAviso(false);
  };

  useEffect(() => {
    let remover: (() => void) | undefined;
    let cancelado = false;
    (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (!Capacitor.isNativePlatform()) return;
        const { App } = await import('@capacitor/app');
        const ouvinte = await App.addListener('backButton', () => {
          // 1º: janelas abertas (folhas, modal de saída). 2º: resultado e subtelas. 3º: só então a regra de sair.
          if (fecharCamadaDoTopo()) return;
          if (ref.current.podeVoltarNoApp()) { ref.current.voltarNoApp(); return; }
          if (passoDoVoltar(ultimo.current, Date.now()) === 'confirmar') {
            zerar();
            setConfirmando(true);
          } else {
            ultimo.current = Date.now();
            setAviso(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(zerar, JANELA_SAIDA_MS);
          }
        });
        if (cancelado) void ouvinte.remove(); else remover = () => void ouvinte.remove();
      } catch (erro) {
        // APK sem o plugin (anterior ao 0.1.25): o Voltar fica como o Android faz por padrão.
        console.warn('Botão Voltar: plugin indisponível, instale o APK mais novo.', erro);
      }
    })();
    return () => { cancelado = true; remover?.(); clearTimeout(timer.current); };
  }, []);

  const sair = async () => {
    const { App } = await import('@capacitor/app');
    await App.exitApp();
  };

  return { aviso, confirmando, cancelar: () => setConfirmando(false), sair };
}
