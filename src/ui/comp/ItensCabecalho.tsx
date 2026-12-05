import { Chave } from './Chave';
import { ITENS_CABECALHO, alternarItem, type Cabecalho } from '../cabecalho';

/** Chaves do cabeçalho: fixo ou rolável e quais indicadores aparecem. Usado na janela de ajuste e em Mais › Configurações. */
export function ItensCabecalho({ cab, setCab, comFixo = true }: { cab: Cabecalho; setCab: (m: Partial<Cabecalho>) => void; comFixo?: boolean }) {
  return (
    <div class="grupo-auto">
      {comFixo && (
        <div class="linha-auto">
          <span class="linha-auto-texto">
            <span class="linha-auto-titulo">Cabeçalho fixo</span>
            <span class="linha-auto-sub">Desligado, ele rola junto com a tela e sobra mais espaço</span>
          </span>
          <Chave ligada={cab.fixo} rotulo="Cabeçalho fixo no topo" aoMudar={(fixo) => setCab({ fixo })} />
        </div>
      )}
      {ITENS_CABECALHO.map((i) => (
        <div class="linha-auto">
          <span class="linha-auto-texto">
            <span class="linha-auto-titulo">{i.nome}</span>
            <span class="linha-auto-sub">{i.descricao}</span>
          </span>
          <Chave ligada={cab.itens.includes(i.id)} rotulo={`Mostrar ${i.nome} no cabeçalho`} aoMudar={() => setCab({ itens: alternarItem(cab.itens, i.id) })} />
        </div>
      ))}
    </div>
  );
}
