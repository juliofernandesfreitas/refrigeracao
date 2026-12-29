/** Últimos 15 minutos de pressão, em cartão; tocar abre o gráfico inteiro. */
import type { Config } from '../config';
import { lerNumero } from '../campos';
import { UNIDADES } from '../../core/unidades';
import { useGravacaoAtual } from '../gravacoes';
import { COR, Grafico, PontasMini, useCongelado, useSegundo, type SerieGrafico } from '../new/base';
import { PASSO_ESCALA } from '../new/AoVivo';
import { topoEscala } from '../new/geometria';
import { seriesManifold } from '../new/series';
import { Titulo } from './pecas';

export function Tendencia({ cfg, pausado, aoAbrir }: { cfg: Config; pausado: boolean; aoAbrir: () => void }) {
  const g = useCongelado(useGravacaoAtual(), pausado);
  const agora = useCongelado(useSegundo(!!g && !pausado), pausado);
  const tem = !!g && g.manifold.length > 0;
  const s = seriesManifold(g, agora, 15, 61, cfg, cfg.unidade, lerNumero(cfg.altitude) ?? 0);
  const hi = topoEscala(Math.max(0, ...s.alta.filter((v): v is number => v !== null)), PASSO_ESCALA[cfg.unidade], PASSO_ESCALA[cfg.unidade]);
  const series: SerieGrafico[] = [{ valores: s.baixa, cor: COR.baixa }, { valores: s.alta, cor: COR.alta }];
  return (
    <button type="button" class="hud-cartao hud-tendencia" style="--canto:var(--hud-azul)" onClick={aoAbrir} aria-label="Pressões dos últimos 15 minutos. Abrir o gráfico">
      <Titulo cor="var(--hud-azul)" extra={UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo}>Últimos 15 minutos</Titulo>
      {tem
        ? <span class="nw-mini-caixa"><Grafico largura={360} altura={84} series={series} lo={0} hi={hi} minutos={15} escala={false} classe="nw-mini" /><PontasMini series={series} lo={0} hi={hi} largura={360} altura={84} /></span>
        : <span class="hud-vazio">A curva aparece quando o manifold começar a mandar leituras.</span>}
    </button>
  );
}
