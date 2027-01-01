/** Contas do teste longo de bateria. Cada leitura vem do Android; o que faltar fica sem conta, nunca zero. */
export interface LeituraBat { /** ms desde que o celular ligou */ t: number; cargaUAh: number | null; corrente: number | null; tensaoMv: number | null; tempC: number | null; nivel: number | null; ligado: boolean; estado: number | null }
export interface TesteBat { quando: string; minutos: number; tela: 'app' | 'parada'; brilho: number; leituras: LeituraBat[]; avisos: string[]; completo: boolean; fim: boolean }
export interface ResumoBat { minutos: number; mAh: number | null; mWh: number | null; watts: number | null; origem: 'carga' | 'corrente' | null; autonomiaH: number | null; tempIni: number | null; tempMax: number | null; nivelIni: number | null; nivelFim: number | null; estadoMax: number | null; parcial: string[] }

const com = (l: LeituraBat[], k: 'tensaoMv' | 'tempC' | 'nivel' | 'estado' | 'cargaUAh') => l.map((x) => x[k]).filter((x): x is number => x != null);
/** Gasto pela carga da bateria; sem ela, pela corrente somada no tempo. Corrente abaixo de 20 mil tem unidade duvidosa: sem conta. */
export function resumir(x: TesteBat): ResumoBat {
  const l = x.leituras, a = l[0], b = l.at(-1), h = a && b ? (b.t - a.t) / 3.6e6 : 0, parcial = [...x.avisos];
  if (l.some((y) => y.ligado)) parcial.push('O carregador foi ligado'); if (!x.completo) parcial.push(`Parou antes dos ${x.minutos} min`);
  let furo = 0; for (let i = 1; i < l.length; i++) furo = Math.max(furo, l[i].t - l[i - 1].t); if (furo > 90_000) parcial.push(`O Android pausou o Lab por ${Math.round(furo / 60000)} min`);
  const q = com(l, 'cargaUAh'), v = com(l, 'tensaoMv'), mv = v.length ? v.reduce((s, y) => s + y, 0) / v.length : null, tt = com(l, 'tempC'), nv = com(l, 'nivel'), es = com(l, 'estado');
  let mAh: number | null = null, origem: ResumoBat['origem'] = null; const caiu = q.length > 1 ? q[0] - q.at(-1)! : 0;
  if (caiu > 0) { mAh = caiu / 1000; origem = 'carga'; }
  else if (l.length > 1 && l.every((y) => y.corrente != null) && Math.max(...l.map((y) => Math.abs(y.corrente!))) >= 20_000) { let s = 0; for (let i = 1; i < l.length; i++) s += ((Math.abs(l[i].corrente!) + Math.abs(l[i - 1].corrente!)) / 2) * (l[i].t - l[i - 1].t); mAh = s / 3.6e6 / 1000; origem = 'corrente'; }
  const mWh = mAh != null && mv != null ? (mAh * mv) / 1000 : null, limpo = !l.some((y) => y.ligado);
  return { minutos: h * 60, mAh, mWh, origem, watts: mWh != null && h > 0 ? mWh / 1000 / h : null, autonomiaH: limpo && mAh != null && mAh > 0 && h > 0 && q.length ? q.at(-1)! / 1000 / (mAh / h) : null, tempIni: tt[0] ?? null, tempMax: tt.length ? Math.max(...tt) : null, nivelIni: nv[0] ?? null, nivelFim: nv.at(-1) ?? null, estadoMax: es.length ? Math.max(...es) : null, parcial };
}
