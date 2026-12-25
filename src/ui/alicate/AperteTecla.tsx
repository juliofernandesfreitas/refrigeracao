/** Aviso para o técnico apertar uma tecla F no alicate: o desenho do aparelho com a leitura de agora e a tecla acesa. */
import { useEffect, useRef } from 'preact/hooks';
import { NOME_POSICAO, pedePontasFora, teclaFDe, type PosicaoFuncao } from '../../bluetooth/funcoesAlicate';
import { Folha } from '../comp/Folha';
import { Icone } from '../comp/Icone';
import { lugarDaTeclaF, pintarFrente, type VisorDesenhado } from './pecas';

export function AperteTecla({ alvo, visor, aoFechar }: { alvo: PosicaoFuncao; visor: VisorDesenhado; aoFechar: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const tecla = teclaFDe(alvo), onde = lugarDaTeclaF(Number(tecla[1]) - 1);
  useEffect(() => { if (tela.current) pintarFrente(tela.current, visor); }, [JSON.stringify(visor)]);
  return (
    <Folha aberta titulo={`Aperte ${tecla} no alicate`} rotuloFechar="Cancelar" aoFechar={aoFechar}>
      <div class="ali-aperte">
        <div class="ali-aperte-corpo" role="img" aria-label={`Desenho do alicate com a tecla ${tecla} acesa`}>
          <div><canvas ref={tela} /><i style={{ left: `${onde.x}%`, top: `${onde.y}%`, width: `${onde.l}%`, height: `${onde.h}%` }} /></div>
        </div>
        <p>Uma vez só. Depois o app vai sozinho até <b>{NOME_POSICAO[alvo]}</b>.</p>
        {pedePontasFora(alvo) && <p class="foto-aviso"><Icone nome="alerta" />Tire as pontas do circuito antes de apertar.</p>}
      </div>
    </Folha>
  );
}
