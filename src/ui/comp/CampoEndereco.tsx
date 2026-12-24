import { useEffect, useRef, useState } from 'preact/hooks';
import {
  AVISO_POSICAO, PRECISAO_RUIM_M, buscarEndereco, lerCoordenadas, posicaoAtual, textoCoordenadas,
} from '../enderecoGps';
import { Icone } from './Icone';

interface Props {
  valor: string;
  onValor: (v: string) => void;
  placeholder?: string;
}

interface Achado {
  texto: string;
  nota: string;
  doMapa: boolean;
}

/** Campo de endereço com o botão que preenche pela localização. Nunca troca o que está escrito sem perguntar. */
export function CampoEndereco({ valor, onValor, placeholder }: Props) {
  const [ocupado, setOcupado] = useState('');
  const [aviso, setAviso] = useState('');
  /** Achado que espera o "Usar este": já havia algo escrito, ou o GPS está impreciso. */
  const [proposta, setProposta] = useState<Achado | null>(null);
  const [credito, setCredito] = useState(false);
  // O que está no campo agora: o técnico pode digitar enquanto o GPS procura.
  const atual = useRef(valor);
  atual.current = valor;
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);

  const entregar = (a: Achado, confirmar: boolean) => {
    if (a.doMapa) setCredito(true);
    const escrito = atual.current.trim();
    if (escrito === a.texto) { setAviso(a.nota); return; }
    // Coordenadas guardadas sem internet não são texto do técnico: o endereço delas pode entrar direto.
    if (confirmar || (escrito !== '' && !lerCoordenadas(escrito))) { setProposta(a); setAviso(a.nota); return; }
    onValor(a.texto);
    setAviso(a.nota);
  };

  const procurar = async (ponto: { lat: number; lon: number; precisaoM?: number }) => {
    const metros = ponto.precisaoM === undefined ? null : Math.round(ponto.precisaoM);
    const ruim = metros !== null && metros > PRECISAO_RUIM_M;
    const margem = metros === null ? '' : ` (GPS ±${metros >= 1000 ? `${Math.round(metros / 1000)} km` : `${metros} m`})`;
    setOcupado('Buscando o endereço…');
    const e = navigator.onLine === false ? null : await buscarEndereco(ponto.lat, ponto.lon);
    if (!vivo.current) return;
    setOcupado('');
    if (!e) {
      const escrito = atual.current.trim();
      if (lerCoordenadas(escrito) && ponto.precisaoM === undefined) {
        setAviso('Ainda não consegui o endereço. Confira a internet e toque de novo, ou digite.');
        return;
      }
      entregar({
        texto: textoCoordenadas(ponto), doMapa: false,
        nota: `Sem o endereço agora, por falta de internet ou serviço fora${margem}. As coordenadas abrem no Maps e no Waze. Com sinal, toque em "Buscar o endereço deste ponto", ou digite.`,
      }, ruim);
      return;
    }
    const conferir = ruim ? `GPS impreciso${margem}: confira a rua antes de usar.`
      : !e.temRua ? `O mapa não tem a rua deste ponto${margem}: complete.`
        : e.temNumero ? `Confira o número: o GPS costuma errar por uma ou duas casas${margem}.`
          : `O mapa não tem o número: complete${margem}.`;
    entregar({ texto: e.texto, nota: conferir, doMapa: true }, ruim);
  };

  const usarLocalizacao = async () => {
    setProposta(null); setAviso(''); setOcupado('Achando a posição…');
    const p = await posicaoAtual();
    if (!vivo.current) return;
    if ('erro' in p) { setOcupado(''); setAviso(AVISO_POSICAO[p.erro]); return; }
    await procurar(p);
  };

  const guardado = lerCoordenadas(valor);

  return (
    <div class="campo-endereco">
      <label class="campo-livre">
        <span class="campo-rotulo">Endereço</span>
        <input type="text" value={valor} autocomplete="off" enterKeyHint="next" placeholder={placeholder}
          onInput={(e) => { setProposta(null); setAviso(''); onValor(e.currentTarget.value); }} />
      </label>
      <button type="button" class="botao botao-secundario largura-toda" disabled={!!ocupado} onClick={usarLocalizacao}>
        <Icone nome="local" tamanho={18} />{ocupado || 'Usar minha localização'}
      </button>
      {guardado && !ocupado && (
        <button type="button" class="botao botao-texto largura-toda" onClick={() => { setProposta(null); setAviso(''); void procurar(guardado); }}>
          Buscar o endereço deste ponto
        </button>
      )}
      {aviso && <p class="nota" role="status">{aviso}</p>}
      {proposta && (
        <div class="endereco-proposta">
          <p><strong>{proposta.texto}</strong></p>
          <div class="dados-acoes">
            <button type="button" class="botao botao-principal" onClick={() => { onValor(proposta.texto); setProposta(null); }}>Usar este</button>
            <button type="button" class="botao botao-secundario" onClick={() => { setProposta(null); setAviso(''); }}>
              {valor.trim() ? 'Manter o meu' : 'Não usar'}
            </button>
          </div>
        </div>
      )}
      {credito && <p class="nota endereco-credito">Endereço: © OpenStreetMap</p>}
    </div>
  );
}
