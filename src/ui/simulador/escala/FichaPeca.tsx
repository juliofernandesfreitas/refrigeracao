/** Ficha da peça tocada, ao lado do desenho, com a origem de cada informação. */
import { useEffect, useRef } from 'preact/hooks';
import type { AcessoriosComerciais, CircuitDiagramState } from '../../../core/simulador';
import { infoDoAlvo } from '../components/ComponentInspectionSheet';
import { MEDIDAS, type ClasseMedida, type Medida } from './medidas';
import { RPM_REAL, leitura } from './mtz80/cinematica';
import type { EscolhaCompressor, TelaEscala } from './telaEscala';

const CLASSE: Readonly<Record<ClasseMedida, string>> = { publicado: 'Publicado pelo fabricante', estimado: 'Estimado', a_confirmar: 'A confirmar' };

function medidaDe(alvo: string, compressor: EscolhaCompressor): Medida | null {
  switch (alvo) {
    case 'compressor': return compressor === 'hermetico' ? MEDIDAS.compressorHermetico : MEDIDAS.compressorSemiHermetico;
    case 'condensador': return MEDIDAS.condensador;
    case 'evaporador': return MEDIDAS.evaporador;
    case 'tanque_liquido': return MEDIDAS.tanque;
    default: return null;
  }
}

const cm = (mm: number) => (mm / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** Fase de cada cilindro, lida do mesmo ângulo que move o desenho. */
function Cilindro({ i, tela }: { i: number; tela: TelaEscala }) {
  const fase = useRef<HTMLElement>(null), barra = useRef<HTMLElement>(null);
  useEffect(() => {
    const t = setInterval(() => {
      const l = leitura(i, tela.relogio.angulo);
      if (fase.current) fase.current.textContent = l.nome;
      if (barra.current) barra.current.style.transform = `scaleX(${(1 - l.descido).toFixed(3)})`;
    }, 80);
    return () => clearInterval(t);
  }, [i, tela]);
  return <div class="tc-cilindro"><b>Cilindro {i + 1}</b><span ref={fase} /><span class="tc-curso" aria-hidden="true"><i ref={barra} /></span></div>;
}

interface Props {
  alvo: string;
  estado: CircuitDiagramState;
  acessorios: AcessoriosComerciais;
  compressor: EscolhaCompressor;
  cliente: boolean;
  tela: TelaEscala | null;
  aoFechar: () => void;
}

export function FichaPeca({ alvo, estado, acessorios, compressor, cliente, tela, aoFechar }: Props) {
  const info = infoDoAlvo(alvo, estado, acessorios);
  if (!info) return null;
  const medida = medidaDe(alvo, compressor), animado = alvo === 'compressor' && compressor === 'hermetico';
  return (
    <aside class="tc-ficha" role="region" aria-label={`Peça: ${info.titulo}`}>
      <div class="tc-ficha-topo">
        <strong>{info.titulo}</strong>
        <button type="button" class="tc-x" aria-label="Fechar a ficha" onClick={aoFechar}>×</button>
      </div>
      <div class="tc-ficha-corpo">
        {info.status && <p class={`tc-status ${info.status.nivel}`} role="status">{info.status.texto}</p>}
        {animado && tela && <><Cilindro i={0} tela={tela} /><Cilindro i={1} tela={tela} /></>}
        {cliente ? <p>{info.cliente}</p> : info.secoes.map((s) => <p key={s.rotulo}><b>{s.rotulo}</b>{s.texto}</p>)}
        {medida && !cliente && (
          <p>
            <b>Tamanho no desenho</b>{cm(medida.largura)} × {cm(medida.altura)} cm. {CLASSE[medida.classe]}. {medida.fonte}.
          </p>
        )}
        {animado && !cliente && (
          <p>
            <b>O que é real nesta animação</b>O movimento de virabrequim, bielas e pistões segue a geometria do mecanismo (medidas propostas).
            Gás, óleo, cores e abertura das válvulas são ilustrativos. A máquina real gira a {RPM_REAL.toLocaleString('pt-BR')} rpm em 60 Hz,
            cerca de {Math.round(RPM_REAL / 60)} voltas por segundo.
          </p>
        )}
        {animado && !cliente && compressor === 'hermetico' && (
          <p><b>Por que hermético aqui</b>O perfil da câmara fria usa semi-hermético e continua assim. A troca vale só para este desenho.</p>
        )}
      </div>
    </aside>
  );
}
