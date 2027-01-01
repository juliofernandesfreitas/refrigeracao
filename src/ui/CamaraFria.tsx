/**
 * Simuladores 3D da câmara fria e da adega. Cada um é uma página própria (camara-fria.html, adega-3d.html) dentro da tela:
 * só carrega quando aberta, e o desenho, o tema e a memória de vídeo dela não mexem no resto do app. Funciona sem internet.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { useCamada } from './comp/camadas';

function Simulador3D({ src, nome }: { src: string; nome: string }) {
  const [cheia, setCheia] = useState(false);
  const [altura, setAltura] = useState(0); // a página mede o próprio conteúdo no celular; 0 = altura da folha de estilo
  const pagina = useRef<HTMLIFrameElement>(null);
  // O botão de tela cheia fica na página do 3D; aqui a moldura só estica.
  useEffect(() => {
    const ouvir = (e: MessageEvent) => {
      if (e.source !== pagina.current?.contentWindow || e.origin !== location.origin) return;
      if (typeof e.data?.camaraFriaCheia === 'boolean') setCheia(e.data.camaraFriaCheia);
      if (Number.isFinite(e.data?.camaraFriaAltura)) setAltura(e.data.camaraFriaAltura);
    };
    window.addEventListener('message', ouvir);
    return () => window.removeEventListener('message', ouvir);
  }, []);
  // O Voltar do Android sai da tela cheia, sem sair da tela.
  useCamada(cheia, () => { setCheia(false); pagina.current?.contentWindow?.postMessage({ camaraFriaCheia: false }, location.origin); });
  return (
    <section class={`camara-fria${cheia ? ' camara-fria-cheia' : ''}`}>
      <iframe ref={pagina} src={src} title={nome} style={altura && !cheia ? { height: `${altura}px` } : undefined} />
    </section>
  );
}

export const CamaraFria = () => <Simulador3D src="./camara-fria.html" nome="Câmara fria em 3D" />;
export const Adega3D = () => <Simulador3D src="./adega-3d.html" nome="Adega em 3D" />;
