/**
 * Simulador da câmara fria em 3D. É uma página própria (camara-fria.html) dentro da tela: só carrega quando aberta,
 * e o desenho, o tema e a memória de vídeo dela não mexem no resto do app. Funciona sem internet.
 */
import { useState } from 'preact/hooks';
import { useCamada } from './comp/camadas';

export function CamaraFria() {
  const [cheia, setCheia] = useState(false);
  useCamada(cheia, () => setCheia(false)); // o Voltar do Android sai da tela cheia
  return (
    <section class={`camara-fria${cheia ? ' camara-fria-cheia' : ''}`}>
      <iframe src="./camara-fria.html" title="Câmara fria em 3D" />
      <button type="button" class="botao" onClick={() => setCheia(!cheia)}>{cheia ? 'Sair da tela cheia' : 'Tela cheia'}</button>
    </section>
  );
}
