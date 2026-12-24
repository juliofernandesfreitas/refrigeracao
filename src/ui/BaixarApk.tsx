import { linkDoApk } from '../atualizacao/regras';

/**
 * APK antigo: diz o que falta e baixa o certo. O link abre no navegador do celular,
 * que funciona também nos APKs antigos (a parte nativa não precisa mudar para isso).
 */
export function BaixarApk({ instalado, preciso }: { instalado: number; preciso: number }) {
  return (
    <div class="baixar-apk">
      <p class="nota">
        {instalado > 0 ? <>O APK instalado é o 0.1.{instalado}. </> : null}
        Falta instalar o APK 0.1.{preciso}: baixe, abra o arquivo e toque em "Atualizar". Seus dados continuam.
      </p>
      <a class="botao botao-principal" href={linkDoApk(preciso)} target="_blank" rel="noopener">
        Baixar o APK 0.1.{preciso}
      </a>
    </div>
  );
}
