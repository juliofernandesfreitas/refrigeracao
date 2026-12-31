/** Leituras que não são do manifold (ar, corrente, descarga…): as que mais ajudam neste sistema primeiro, o resto recolhido. */
import type { Perfil } from '../core/perfis';
import { camposDoSintoma, type sintoma } from '../core/sintomas';
import { definirCorrenteNoDiagnostico } from './AlicateBluetooth';
import type { ArExterno } from './automatico';
import { CampoNumero } from './campos';
import { COMO_MEDIR } from './comoMedir';
import { Expansivel } from './comp/Expansivel';
import { EXTRAS, type Campos } from './leituras';

/** Leituras extras que mais ajudam em cada tipo de sistema (o resto fica em "Outras leituras"). */
export function recomendadas(perfil: Perfil): string[] {
  if (perfil.expansao === 'capilar') return ['tbuRetorno', 'tArCondensador', 'tArRetorno', 'tArInsuflamento', 'corrente', 'correnteNominal'];
  if (perfil.dtAr !== null) return ['tSaidaEvap', 'tArCondensador', 'tArRetorno', 'tArInsuflamento', 'corrente', 'correnteNominal'];
  return ['tSaidaEvap', 'tArRetorno', 'tArCondensador', 'tDescarga', 'corrente', 'correnteNominal'];
}

interface Props {
  perfil: Perfil;
  leituras: Campos;
  setLeituras: (f: (x: Campos) => Campos) => void;
  /** Valores automáticos, usados só quando o campo está vazio. */
  auto: Campos;
  arExterno: ArExterno | null;
  /** Corrente que o alicate está mandando agora. */
  amperes: number | null;
  relato: ReturnType<typeof sintoma>;
  aoExplicar: (k: string) => void;
}

export function LeiturasExtras({ perfil, leituras: c, setLeituras, auto, arExterno, amperes, relato, aoExplicar }: Props) {
  const mudar = (k: string) => (v: string) => {
    // Digitou a corrente à mão com o alicate ligado: vale o que o técnico digitou.
    if (k === 'corrente' && amperes !== null) definirCorrenteNoDiagnostico(false);
    setLeituras((x) => ({ ...x, [k]: v }));
  };
  // Com relato do cliente, as leituras que ajudam a confirmar as causas dele sobem para o topo.
  const doRelato = relato ? camposDoSintoma(relato, perfil).filter((k) => EXTRAS.some((e) => e.k === k)) : [];
  const idsRec = [...new Set([...doRelato, ...recomendadas(perfil)])].slice(0, Math.max(6, Math.min(8, doRelato.length)));
  const rec = idsRec.map((k) => EXTRAS.find((e) => e.k === k)!);
  const outras = EXTRAS.filter((e) => !idsRec.includes(e.k));
  const preenchidas = outras.filter((e) => (c[e.k] ?? '') !== '').length;
  const campo = (e: (typeof EXTRAS)[number]) => (
    <CampoNumero formato="linha" rotulo={e.rotulo} unidade={e.unidade} valor={c[e.k] ?? ''} onValor={mudar(e.k)}
      ajuda={e.k === 'corrente' && amperes !== null ? 'Ao vivo do alicate. Digite para usar outro valor.' : e.ajuda} negativo={e.unidade !== 'A'} aoExplicar={COMO_MEDIR[e.k] ? () => aoExplicar(e.k) : undefined}
      sugestao={auto[e.k] ? { valor: auto[e.k], origem: `Previsão do tempo às ${arExterno!.hora} (estimado)` } : undefined} />
  );
  return (
    <section class="cartao cartao-lista">
      <h2 class="cartao-titulo">{relato ? 'Leituras que ajudam neste relato' : 'Leituras que ajudam neste sistema'}</h2>
      {rec.map(campo)}
      <Expansivel titulo="Outras leituras" resumo={`${preenchidas} de ${outras.length}`}>
        {outras.map(campo)}
      </Expansivel>
    </section>
  );
}
