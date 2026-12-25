import { useEffect, useState } from 'preact/hooks';
import { apkMaisNovo, ENDERECO_RELEASES, linkDoApk } from '../atualizacao/regras';

/**
 * APK antigo: diz o que falta e baixa o certo. O link abre no navegador do celular,
 * que funciona também nos APKs antigos (a parte nativa não precisa mudar para isso).
 * Oferece o APK mais novo publicado; sem resposta do GitHub, fica no mínimo que resolve.
 */
export function BaixarApk({ instalado, preciso }: { instalado: number; preciso: number }) {
  const [publicado, setPublicado] = useState(0);
  useEffect(() => {
    let vivo = true;
    fetch(ENDERECO_RELEASES)
      .then((r) => r.json())
      .then((lista: unknown) => { if (vivo) setPublicado(apkMaisNovo(lista)); })
      .catch(() => { /* sem internet ou limite do GitHub: fica o mínimo */ });
    return () => { vivo = false; };
  }, []);
  const n = Math.max(preciso, publicado);
  return (
    <div class="baixar-apk">
      <p class="nota">
        {instalado > 0 ? <>O APK instalado é o 0.1.{instalado}. </> : null}
        Falta instalar o APK 0.1.{n}: baixe, abra o arquivo e toque em "Atualizar". Seus dados continuam.
      </p>
      <a class="botao botao-principal" href={linkDoApk(n)} target="_blank" rel="noopener">
        Baixar o APK 0.1.{n}
      </a>
    </div>
  );
}
