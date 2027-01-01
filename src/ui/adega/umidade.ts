/** Frase do balanço de umidade: compara a água que a carga traz com a que cada equipamento tira, sem prever a umidade final. */
import type { ResultadoAdega } from '../../core/adega/cargaAdega';
import { SHR_CLIMATIZADOR_ADEGA, SHR_SPLIT_CONFORTO } from '../../core/adega/microclima';
import { fmt } from '../campos';

export function balancoUmidade(u: NonNullable<ResultadoAdega['umidade']>): string {
  // Compara os gramas como aparecem na tela: diferença que não se vê não vira tendência.
  const g = (kg_h: number) => Math.round(kg_h * 1000);
  const entra = g(u.cargaKg_h), climatizador = g(u.climatizadorKg_h), split = g(u.splitKg_h);
  const frente = (nome: string, tira: number) => (tira > entra ? `O ${nome} tira mais do que entra: a umidade tende a cair.`
    : tira < entra ? `O ${nome} tira menos do que entra: a umidade pode subir.` : `O ${nome} tira o mesmo tanto que entra.`);
  return [
    `A carga traz ${fmt(entra, 0)} g de água por hora. Para tirar o calor sensível, um climatizador de adega (SHR ${fmt(SHR_CLIMATIZADOR_ADEGA, 2)}) tira ${fmt(climatizador, 0)} g/h; um split comum (SHR ${fmt(SHR_SPLIT_CONFORTO, 2)}) tira ${fmt(split, 0)} g/h, cerca de ${fmt(u.splitKg_h / u.climatizadorKg_h, 1)} vezes mais.`,
    frente('climatizador', climatizador),
    frente('split', split),
    'É um balanço com o SHR típico de cada equipamento: o app não calcula a umidade final.',
  ].join(' ');
}
