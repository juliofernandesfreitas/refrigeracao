import { comCaminho } from '../caminhos';
import { useEffect, useState } from 'preact/hooks';
import { useAtualizacao } from '../../atualizacao/atualizador';
import { consultarMotorSimulador } from '../simulador/native/ponteVulkan';
import { resolucaoFisica, useTaxaTela } from '../taxaTela';

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div class="sobre-dado">
      <dt>{rotulo}</dt>
      <dd>{valor}</dd>
    </div>
  );
}

/** Versão do APK instalado (a nativa), se o plugin de voz veio nele e o estado da ponte Vulkan. */
function useDiagnosticoNativo(): { apk: string; voz: string; vulkan: string } | null {
  const [d, setD] = useState<{ apk: string; voz: string; vulkan: string } | null>(null);
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (!Capacitor.isNativePlatform()) return;
        const voz = Capacitor.isPluginAvailable('Ditado') ? 'presente' : 'AUSENTE (APK antigo)';
        let apk = 'desconhecida';
        try { const { App } = await import('@capacitor/app'); const i = await App.getInfo(); apk = `${i.version} (build ${i.build})`; } catch { /* sem plugin */ }
        const vk = await consultarMotorSimulador();
        if (vivo) setD({ apk, voz, vulkan: vk.resumo });
      } catch { /* app web */ }
    })();
    return () => { vivo = false; };
  }, []);
  return d;
}

/** Informações do app: onde roda e de onde vêm os números (a versão fica em Atualizações e versões). */
export function SobreApp() {
  const a = useAtualizacao();
  const taxa = useTaxaTela();
  const nat = useDiagnosticoNativo();
  const resolucao = resolucaoFisica(screen.width, screen.height, window.devicePixelRatio || 1);
  return (
    <>
      <section class="cartao sobre">
        <h2 class="sobre-nome">Refrigeração</h2>
        <p class="nota">Diagnóstico de refrigeração e ar-condicionado para uso em campo.</p>
        <dl class="sobre-dados">
          <Dado rotulo="Rodando como" valor={a.nativo ? 'App Android (APK)' : 'App web'} />
          {nat && <Dado rotulo="APK instalado" valor={nat.apk} />}
          {nat && <Dado rotulo="Voz no APK" valor={nat.voz} />}
          {nat && <Dado rotulo="Vulkan no APK" valor={nat.vulkan} />}
          <Dado rotulo="Sem internet" valor="Funciona" />
          {resolucao && <Dado rotulo="Tela" valor={resolucao} />}
          <Dado rotulo="Fluidez medida" valor={taxa === null ? 'medindo…' : `${taxa} quadros/s`} />
        </dl>
      </section>
      <section class="cartao">
        <h2 class="cartao-titulo">De onde vêm os números</h2>
        <ul class="novidade-itens">
          <li>Tabelas pressão × temperatura calculadas com o CoolProp, com ponto de orvalho e de bolha para gases com glide.</li>
          <li>Pressão corrigida pela altitude do local, também para manifold digital.</li>
          <li>Faixas de SA, SR e demais valores editáveis em {comCaminho('Consulta › Faixas')}.</li>
        </ul>
        <p class="nota sobre-aviso">O resultado é apoio ao diagnóstico. Confira sempre com o manual do fabricante do equipamento.</p>
      </section>
    </>
  );
}
