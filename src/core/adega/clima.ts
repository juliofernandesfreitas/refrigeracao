/** Cidades com clima de verão 0,4% (ASHRAE 2009, Bloco 4) e a escolha da mais próxima pelo GPS. */
export interface Cidade { nome: string; tbs: number; tbu: number; alt: number; lat: number; lon: number }

/** TBS, TBU coincidente e altitude da estação. Latitude e longitude do centro da cidade, só para achar a mais próxima. */
export const CIDADES: Cidade[] = [
  { nome: 'Belo Horizonte', tbs: 33.0, tbu: 20.7, alt: 785, lat: -19.92, lon: -43.94 },
  { nome: 'São Paulo', tbs: 32.1, tbu: 20.4, alt: 803, lat: -23.55, lon: -46.63 },
  { nome: 'Rio de Janeiro', tbs: 34.1, tbu: 25.1, alt: 3, lat: -22.91, lon: -43.17 },
  { nome: 'Brasília', tbs: 32.1, tbu: 17.9, alt: 1061, lat: -15.79, lon: -47.88 },
  { nome: 'Curitiba', tbs: 30.9, tbu: 20.3, alt: 908, lat: -25.43, lon: -49.27 },
  { nome: 'Recife', tbs: 34.0, tbu: 27.1, alt: 19, lat: -8.05, lon: -34.88 },
  { nome: 'Cuiabá', tbs: 38.0, tbu: 22.9, alt: 187, lat: -15.6, lon: -56.1 },
  { nome: 'Manaus', tbs: 34.7, tbu: 25.9, alt: 84, lat: -3.12, lon: -60.02 },
];

/** Acima disto o clima da cidade da lista pode ser outro: o app pede para conferir. */
export const DISTANCIA_CONFERIR_KM = 100;

export function distanciaKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = Math.PI / 180;
  const x = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLon - aLon) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(x)));
}

export function cidadeMaisProxima(lat: number, lon: number): { cidade: Cidade; km: number } {
  return CIDADES.map((cidade) => ({ cidade, km: distanciaKm(lat, lon, cidade.lat, cidade.lon) })).sort((a, b) => a.km - b.km)[0];
}
