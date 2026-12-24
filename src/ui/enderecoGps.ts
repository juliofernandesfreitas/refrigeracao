/**
 * Endereço pela posição do celular (Nova visita e Novo equipamento).
 * O GPS dá as coordenadas e o Nominatim (OpenStreetMap, sem chave) devolve o endereço: é o único serviço
 * que recebe a posição, e só quando o técnico toca no botão. Regras do serviço: uma busca por toque,
 * nunca automática, e o crédito "© OpenStreetMap" na tela.
 */
export interface Ponto {
  lat: number;
  lon: number;
  /** Margem de erro informada pelo celular, em metros. */
  precisaoM: number;
}

/** Acima disto a rua pode estar errada: o endereço só entra no campo se o técnico confirmar. */
export const PRECISAO_RUIM_M = 100;

export type ErroPosicao = 'sem-gps' | 'negada' | 'indisponivel';

export const AVISO_POSICAO: Record<ErroPosicao, string> = {
  'sem-gps': 'Este aparelho não dá a localização ao app. Digite o endereço.',
  negada: 'A localização está bloqueada. Libere nas configurações do celular, em Apps › Refrigeração › Permissões › Localização, ou digite o endereço.',
  indisponivel: 'Não achei a posição. Ligue a Localização do celular, chegue perto de uma janela ou da rua e toque de novo, ou digite o endereço.',
};

export function posicaoAtual(): Promise<Ponto | { erro: ErroPosicao }> {
  if (!('geolocation' in navigator)) return Promise.resolve({ erro: 'sem-gps' });
  return new Promise((ok) => navigator.geolocation.getCurrentPosition(
    (p) => ok({ lat: p.coords.latitude, lon: p.coords.longitude, precisaoM: p.coords.accuracy }),
    (e) => ok({ erro: e.code === e.PERMISSION_DENIED ? 'negada' : 'indisponivel' }),
    // Posição de agora: uma de minutos atrás pode ser a do cliente anterior.
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 15000 },
  ));
}

export function textoCoordenadas(p: { lat: number; lon: number }): string {
  return `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`;
}

/** O ponto, quando o campo tem só coordenadas ("-19.91670, -43.93450"); senão null. */
export function lerCoordenadas(s: string): { lat: number; lon: number } | null {
  const m = /^\s*(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\s*$/.exec(s);
  if (!m) return null;
  const lat = Number(m[1]), lon = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

export interface Endereco {
  /** Uma linha só, como o campo do app: "Rua X, 120 - Bairro, Cidade - MG, 30140-000". */
  texto: string;
  temRua: boolean;
  temNumero: boolean;
}

/** Monta o endereço brasileiro a partir do bloco `address` do Nominatim; null se não veio nada útil. */
export function montarEndereco(a: unknown): Endereco | null {
  if (typeof a !== 'object' || a === null) return null;
  const o = a as Record<string, unknown>;
  const um = (...chaves: string[]) => {
    for (const k of chaves) if (typeof o[k] === 'string' && o[k]) return o[k] as string;
    return '';
  };
  const rua = um('road', 'pedestrian', 'residential', 'footway', 'path', 'square');
  const numero = rua ? um('house_number') : '';
  const bairro = um('suburb', 'neighbourhood', 'quarter', 'city_district', 'hamlet');
  const cidade = um('city', 'town', 'village', 'municipality');
  const uf = um('ISO3166-2-lvl4').replace(/^BR-/, '') || um('state');
  // O mapa às vezes traz CEP mal cadastrado (ex.: 9 dígitos): melhor sem CEP do que errado.
  const cep = /^(\d{5})-?(\d{3})$/.exec(um('postcode'))?.slice(1).join('-') ?? '';
  const inicio = [[rua, numero].filter(Boolean).join(', '), bairro].filter(Boolean).join(' - ');
  const texto = [inicio, [cidade, uf].filter(Boolean).join(' - '), cep].filter(Boolean).join(', ');
  return rua || bairro || cidade ? { texto, temRua: !!rua, temNumero: !!numero } : null;
}

/** Endereço do ponto; null sem internet, em erro ou quando o mapa não tem nada ali. */
export async function buscarEndereco(lat: number, lon: number, esperaMs = 12000): Promise<Endereco | null> {
  const corte = new AbortController();
  const t = setTimeout(() => corte.abort(), esperaMs);
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=pt-BR&lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}`,
      { signal: corte.signal },
    );
    if (!r.ok) return null;
    return montarEndereco((await r.json())?.address);
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}
