import { useEffect, useState } from 'preact/hooks';
import { useAtualizacao } from '../atualizacao/atualizador';
import { APK_COM_VISUALIZADOR } from '../atualizacao/regras';
import { BaixarApk } from './BaixarApk';
import { Cartao } from './campos';
import { AVISO_SITUACAO, ponteVisualizador, situacaoVisualizador, type SituacaoVisualizador } from './visualizador';

/**
 * Consulta › Projetos: abre o visualizador de plantas (PDF, imagens) e modelos 3D (GLB, glTF) da obra.
 * O visualizador é nativo e abre fora desta tela; também aparece no "Abrir com" das conversas, do e-mail e de Arquivos.
 */
export function Projetos() {
  const [situacao, setSituacao] = useState<SituacaoVisualizador | null>(null);
  const [erro, setErro] = useState('');
  const [abrir, setAbrir] = useState<(() => Promise<void>) | null>(null);

  useEffect(() => {
    let vivo = true;
    ponteVisualizador()
      .then(async ({ nativo, ponte }) => {
        const info = ponte ? await ponte.info().catch(() => null) : null;
        if (!vivo) return;
        setSituacao(situacaoVisualizador(nativo, ponte !== null, info));
        if (ponte) setAbrir(() => ponte.abrir);
      })
      .catch(() => { if (vivo) setSituacao('web'); });
    return () => { vivo = false; };
  }, []);

  const { apk } = useAtualizacao();
  const pronto = situacao === 'pronto' && abrir !== null;

  return (
    <>
      <Cartao titulo="Visualizador de projetos">
        <p>Plantas e pranchas em PDF ou imagem e modelos 3D em GLB ou glTF, com medição, marcações com a S Pen e uso offline na obra.</p>
        {situacao && situacao !== 'pronto' && situacao !== 'apk-antigo' && <p class="nota">{AVISO_SITUACAO[situacao]}</p>}
        {situacao === 'apk-antigo'
          ? <BaixarApk instalado={apk} preciso={APK_COM_VISUALIZADOR} />
          : <button
              type="button"
              class="botao botao-principal"
              disabled={!pronto}
              onClick={() => { setErro(''); abrir?.().catch((e: unknown) => setErro(e instanceof Error ? e.message : String(e))); }}
            >
              Abrir projetos
            </button>}
        {erro && <p class="nota">{erro}</p>}
      </Cartao>
      <Cartao titulo="Como receber um projeto">
        <ul class="novidade-itens">
          <li>Na conversa, no e-mail ou em Arquivos, toque no arquivo e escolha <strong>Abrir com › Visualizador de Projeto</strong>.</li>
          <li>Para modelos com texturas ou arquivos separados, abra a pasta ou o ZIP inteiro da obra.</li>
          <li>Use <strong>Disponibilizar para a obra</strong> para consultar depois sem internet.</li>
        </ul>
      </Cartao>
      <p class="nota">Abrem hoje: PDF, JPG, PNG, WebP, GLB, glTF e ZIP com esses arquivos. DWG, IFC, Revit e os demais formatos ainda dependem de leitor ou conversão.</p>
    </>
  );
}
