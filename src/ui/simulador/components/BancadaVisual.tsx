import { useState } from 'preact/hooks';
import { Folha } from '../../comp/Folha';
import type { CircuitDiagramState, PresetId } from '../../../core/simulador';
import compressor from './equipamentos/compressor.webp';
import condensador from './equipamentos/condensador.webp';
import evaporador from './equipamentos/evaporador.webp';
import expansao from './equipamentos/expansao.webp';

const PECAS = [
  { id: 'compressor', nome: 'Compressor', modelo: 'Alternativo semi-hermético', foto: compressor },
  { id: 'condensador', nome: 'Condensador', modelo: 'Serpentina aletada com ventilador axial', foto: condensador },
  { id: 'expansao', nome: 'Válvula de expansão', modelo: 'Termostática com bulbo remoto', foto: expansao },
  { id: 'evaporador', nome: 'Evaporador', modelo: 'Unidade de ar forçado para câmara fria', foto: evaporador },
] as const;

type Detalhe = readonly [nome: string, x: number, y: number];
const DETALHES: Record<typeof PECAS[number]['id'], readonly Detalhe[]> = {
  compressor: [['Caixa elétrica', 69, 16], ['Cabeçote parafusado', 45, 34], ['Pés de fixação', 62, 83]],
  condensador: [['Curvas de cobre', 14, 49], ['Grade do ventilador', 68, 41], ['Aletas', 34, 28]],
  expansao: [['Cabeça termostática', 35, 33], ['Tubo capilar', 75, 22], ['Bulbo sensor', 74, 76]],
  evaporador: [['Ventiladores axiais', 51, 47], ['Bandeja de condensado', 54, 78], ['Saída do dreno', 51, 86]],
};

export function BancadaVisual({ estado, preset, aoLocalizar }: {
  estado: CircuitDiagramState;
  preset: PresetId | null;
  aoLocalizar: (id: string) => void;
}) {
  const [escolha, escolher] = useState<string>('compressor');
  const [aberta, abrir] = useState(false);
  const [indice, selecionar] = useState(0);
  const camara = preset === 'camara_fria_resfriados' || preset === 'tunel_congelamento';
  const pecas = PECAS.filter(p => {
    if (p.id === 'compressor') return estado.compressor.principio === 'alternativo' && estado.compressor.construcao === 'semi_hermetico';
    if (p.id === 'expansao') return estado.expansao.tipo === 'vet';
    return camara;
  });
  const atual = pecas.find(p => p.id === escolha) ?? pecas[0];
  if (!atual) return null;
  const detalhes = DETALHES[atual.id];
  const [nome, x, y] = detalhes[indice];
  return <section class="bancada-visual" aria-label="Referências visuais dos equipamentos">
    <div class="bv-cabecalho"><span class="bv-sinal" aria-hidden="true" />Referência de campo</div>
    <button class="bv-ampliar" type="button" aria-label={'Examinar detalhes de ' + atual.nome} onClick={() => { selecionar(0); abrir(true); }}>
      <img class="bv-foto" src={atual.foto} alt={atual.modelo} width="768" height="512" />
      <span>Ampliar ⤢</span>
    </button>
    <Folha aberta={aberta} titulo={atual.nome} aoFechar={() => abrir(false)}>
      <div class="bv-lupa"><img src={atual.foto} alt={nome} style={{transformOrigin: x + '% ' + y + '%'}} /></div>
      <div class="bv-detalhes" role="group" aria-label="Detalhe ampliado">
        {detalhes.map(([rotulo], i) => <button type="button" key={rotulo} aria-pressed={indice === i} onClick={() => selecionar(i)}>{rotulo}</button>)}
      </div>
    </Folha>
    <div class="bv-legenda">
      <div><h3>{atual.nome}</h3><p>{atual.modelo}</p></div>
      <button class="bv-localizar" type="button" onClick={() => aoLocalizar(atual.id)}>Ver no circuito <span aria-hidden="true">↗</span></button>
    </div>
    {pecas.length > 1 && <div class="bv-miniaturas" role="group" aria-label="Escolher equipamento">
      {pecas.map(p => <button key={p.id} type="button" aria-pressed={p.id === atual.id} aria-label={p.nome} title={p.nome} onClick={() => escolher(p.id)}>
        <img src={p.foto} alt="" width="96" height="64" />
      </button>)}
    </div>}
  </section>;
}

