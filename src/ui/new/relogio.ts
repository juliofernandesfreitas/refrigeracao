/** Situação do Galaxy Watch para a lista de dispositivos do tema New (a ponte só existe no APK). */
import { useEffect, useState } from 'preact/hooks';
import { ouvirEnvioRelogio, ponteRelogio } from '../../relogio/ponte';

export interface SituacaoRelogio { disponivel: boolean; conectado: boolean; nome: string | null }

export function useRelogio(): SituacaoRelogio {
  const [s, setS] = useState<SituacaoRelogio>({ disponivel: false, conectado: false, nome: null });
  useEffect(() => {
    let vivo = true;
    void ponteRelogio().then(async (p) => {
      if (!p || !vivo) return;
      let nome: string | null = null;
      try { const e = await p.estado(); nome = e.relogios[0]?.nome ?? e.ligados?.[0]?.nome ?? null; } catch { /* sem estado */ }
      if (vivo) setS((x) => ({ ...x, disponivel: true, nome }));
    });
    // Recebeu a última leva de leituras = o app do relógio está ligado e perto (ou pela internet).
    const parar = ouvirEnvioRelogio((n) => { if (vivo) setS((x) => ({ ...x, conectado: n > 0 })); });
    return () => { vivo = false; parar(); };
  }, []);
  return s;
}
