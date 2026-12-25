/** Pressões do manifold guardadas para o gráfico "3 canais", com ou sem o gráfico aberto. */
import { HistoricoPressoes } from '../../core/historicoAlicate';
import { ouvirManifold } from '../ManifoldBluetooth';

export const pressoes = new HistoricoPressoes();
let ultima: number | null = null;
ouvirManifold((s) => {
  if (s.estado !== 'lendo' || !s.leitura || s.quando === ultima) return;
  ultima = s.quando;
  pressoes.anotar(s.leitura.pBaixa, s.leitura.pAlta, Date.now());
});
