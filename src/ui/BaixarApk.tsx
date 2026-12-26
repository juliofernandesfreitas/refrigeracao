import { useEffect, useState } from 'preact/hooks';
import { apkMaisNovo, ENDERECO_RELEASES, linkDoApk, nomeApk } from '../atualizacao/regras';

/** APK a oferecer: o mais novo publicado; sem resposta do GitHub, o mínimo que resolve. */
export function useApkParaBaixar(preciso: number): number {
  const [publicado, setPublicado] = useState(0);
  useEffect(() => {
    if (preciso <= 0) return;
    let vivo = true;
    fetch(ENDERECO_RELEASES)
      .then((r) => r.json())
      .then((lista: unknown) => { if (vivo) setPublicado(apkMaisNovo(lista)); })
      .catch(() => { /* sem internet ou limite do GitHub: fica o mínimo */ });
    return () => { vivo = false; };
  }, [preciso > 0]);
  return Math.max(preciso, publicado);
}

/**
 * APK antigo: diz o que falta e baixa o certo. O link abre no navegador do celular,
 * que funciona também nos APKs antigos (a parte nativa não precisa mudar para isso).
 * Diz também que o "Atualizar" do app não troca o APK: com os dois números parecidos, parecia já instalado.
 */
export function BaixarApk({ instalado, preciso }: { instalado: number; preciso: number }) {
  const n = useApkParaBaixar(preciso);
  return (
    <div class="baixar-apk">
      {instalado > 0 && <p><strong>APK instalado neste celular: {nomeApk(instalado)}.</strong> É preciso o {nomeApk(preciso)} ou mais novo.</p>}
      <p class="nota">O botão "Atualizar" do app troca só as telas. O APK {nomeApk(n)} se instala à parte, uma vez:</p>
      <ol class="nota baixar-apk-passos">
        <li>Toque em "Baixar o APK". O navegador abre e baixa o arquivo.</li>
        <li>Abra o arquivo baixado, pela notificação ou em Arquivos › Downloads.</li>
        <li>Toque em "Atualizar" na janela do Android. Seus dados continuam.</li>
      </ol>
      <a class="botao botao-principal" href={linkDoApk(n)} target="_blank" rel="noopener">
        Baixar o APK {nomeApk(n)}
      </a>
      <p class="nota">Já instalou? Feche o app por completo e abra de novo. Se este aviso continuar, confira o número em Ajustes › Sobre o app.</p>
    </div>
  );
}
