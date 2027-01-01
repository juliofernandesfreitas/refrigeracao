/**
 * Simulador da câmara fria em 3D. É uma página própria (camara-fria.html) dentro da tela: só carrega quando aberta,
 * e o desenho, o tema e a memória de vídeo dela não mexem no resto do app. Funciona sem internet.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { useCamada } from './comp/camadas';

export function CamaraFria() {
  const [cheia, setCheia] = useState(false);
  const pagina = useRef<HTMLIFrameElement>(null);
  // O botão de tela cheia fica na página do 3D; aqui a moldura só estica.
  useEffect(() => {
    const ouvir = (e: MessageEvent) => {
      if (e.source === pagina.current?.contentWindow && e.origin === location.origin && typeof e.data?.camaraFriaCheia === 'boolean') setCheia(e.data.camaraFriaCheia);
    };
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, []);
  // O Voltar do Android sai da tela cheia, sem sair da tela.
  useCamada(cheia, () => { setCheia(false); pagina.current?.contentWindow?.postMessage({ camaraFriaCheia: false }, location.origin); });
  return (
    <section class={`camara-fria${cheia ? ' camara-fria-cheia' : ''}`}>
      <iframe ref={pagina} src="./camara-fria.html" title="Câmara fria em 3D" />
    </section>
  );
}
