/**
 * Catálogo de controladores: um JSON por modelo em assets/controladores/<marca>/<modelo>.json.
 * Entra no pacote do app (funciona sem internet). Para incluir um modelo, basta criar o arquivo:
 * o schema (controlador.schema.json) e validarControlador() conferem tudo nos testes.
 */
import { PAPEIS, type Controlador, type Papel } from './tipos';

/** Checagens que o JSON Schema não faz. Devolve a lista de problemas (vazia = ficha correta). */
export function validarControlador(c: Controlador): string[] {
  const erros: string[] = [];
  const onde = (s: string) => `${c.id}: ${s}`;

  const codigos = new Set<string>();
  for (const p of c.parametros) {
    const chave = p.codigo.toUpperCase();
    if (codigos.has(chave)) erros.push(onde(`código repetido ${p.codigo}`));
    codigos.add(chave);
    if (p.min > p.max) erros.push(onde(`${p.codigo}: mínimo maior que o máximo`));
    if (p.padrao === undefined) {
      if (!p.padraoManual) erros.push(onde(`${p.codigo}: sem padrão e sem padraoManual`));
    } else if (p.padrao < p.min || p.padrao > p.max) erros.push(onde(`${p.codigo}: padrão ${p.padrao} fora da faixa ${p.min} a ${p.max}`));
    if (p.opcoes) {
      const valores = p.opcoes.map((o) => o.valor);
      if (new Set(valores).size !== valores.length) erros.push(onde(`${p.codigo}: opção repetida`));
      if (p.padrao !== undefined && !valores.includes(p.padrao)) erros.push(onde(`${p.codigo}: padrão não está entre as opções`));
      if (valores.some((v) => v < p.min || v > p.max)) erros.push(onde(`${p.codigo}: opção fora da faixa`));
      if (p.unidade !== 'código') erros.push(onde(`${p.codigo}: parâmetro com opções deve ter unidade "código"`));
    }
  }

  const papeis = new Set<Papel>();
  for (const p of c.parametros) {
    if (!p.papel) continue;
    const g = PAPEIS[p.papel];
    if (!g) { erros.push(onde(`${p.codigo}: papel desconhecido ${p.papel}`)); continue; }
    if (papeis.has(p.papel)) erros.push(onde(`papel repetido ${p.papel}`));
    papeis.add(p.papel);
    if (g.tipo === 'escolha') {
      if (!p.opcoes) erros.push(onde(`${p.codigo}: papel ${p.papel} precisa de opções`));
      for (const o of p.opcoes ?? []) {
        if (!o.significado) erros.push(onde(`${p.codigo}: opção ${o.valor} sem significado`));
        else if (!g.significados.includes(o.significado)) erros.push(onde(`${p.codigo}: significado ${o.significado} não vale para ${p.papel}`));
      }
    } else {
      if (p.opcoes) erros.push(onde(`${p.codigo}: papel ${p.papel} não leva opções`));
      const unidadeOk = g.tipo === 'temperatura' ? p.unidade === '°C' : ['min', 's', 'h', '×10 min', '×10 s'].includes(p.unidade);
      if (!unidadeOk) erros.push(onde(`${p.codigo}: unidade ${p.unidade} não combina com ${p.papel}`));
    }
  }

  const desenhos = c.ligacao.desenhos ?? [];
  const arquivos = desenhos.map((d) => d.arquivo);
  if (new Set(arquivos).size !== arquivos.length) erros.push(onde('desenho repetido'));
  for (const a of arquivos) if (!a.startsWith(`${c.id}-`)) erros.push(onde(`desenho ${a} não leva o id do modelo`));

  const numeros = c.ligacao.bornes.map((b) => b.numero);
  if (new Set(numeros).size !== numeros.length) erros.push(onde('borne repetido'));
  if (c.ligacao.semEsquema) {
    // Sem esquema no manual: nada de bornes inventados; só a capacidade dos relés.
    if (c.ligacao.bornes.length > 0) erros.push(onde('ligação sem esquema não pode trazer bornes'));
    if (c.ligacao.reles.some((r) => r.bornes.length > 0)) erros.push(onde('ligação sem esquema não pode trazer bornes nos relés'));
    return erros;
  }
  if (c.ligacao.bornes.length < 3) erros.push(onde('poucos bornes'));
  const temFuncao = (f: string) => c.ligacao.bornes.some((b) => b.funcao === f);
  if (c.ligacao.bornes.filter((b) => b.funcao === 'alimentacao').length < 2) erros.push(onde('alimentação precisa de dois bornes'));
  if (!c.ligacao.bornes.some((b) => b.funcao.startsWith('sensor_'))) erros.push(onde('falta o borne do sensor'));
  if (!c.ligacao.bornes.some((b) => b.funcao.startsWith('rele_'))) erros.push(onde('falta o borne de um relé de saída'));
  for (const r of c.ligacao.reles) {
    if (r.bornes.length < 2) erros.push(onde(`relé ${r.funcao} precisa de dois bornes`));
    for (const n of r.bornes) if (!numeros.includes(n)) erros.push(onde(`relé ${r.funcao} usa o borne ${n}, que não existe`));
    if (!r.bornes.some((n) => c.ligacao.bornes.find((b) => b.numero === n)?.funcao === r.funcao)) {
      erros.push(onde(`relé ${r.funcao} sem borne de saída com a mesma função`));
    }
  }
  for (const b of c.ligacao.bornes) {
    if (b.funcao.startsWith('rele_') && !c.ligacao.reles.some((r) => r.funcao === b.funcao)) {
      erros.push(onde(`borne ${b.numero} (${b.funcao}) sem relé descrito`));
    }
  }
  return erros;
}

/** Monta o catálogo a partir dos arquivos: ordena por marca e modelo e confere ids únicos. */
export function montarCatalogo(arquivos: Record<string, unknown>): Controlador[] {
  const lista = Object.values(arquivos).map((m) => ((m as { default?: unknown }).default ?? m) as Controlador);
  const ids = new Set<string>();
  for (const c of lista) {
    if (ids.has(c.id)) throw new Error(`Controlador repetido: ${c.id}`);
    ids.add(c.id);
  }
  return lista.sort((a, b) => a.marca.localeCompare(b.marca, 'pt-BR') || a.modelo.localeCompare(b.modelo, 'pt-BR'));
}

export const CONTROLADORES: readonly Controlador[] = montarCatalogo(
  import.meta.glob('../../../assets/controladores/*/*.json', { eager: true, import: 'default' }),
);

/** Marcas do catálogo, em ordem alfabética. */
export function marcas(lista: readonly Controlador[] = CONTROLADORES): string[] {
  return [...new Set(lista.map((c) => c.marca))];
}

export function modelosDaMarca(marca: string, lista: readonly Controlador[] = CONTROLADORES): Controlador[] {
  return lista.filter((c) => c.marca === marca);
}

export function acharControlador(id: string | null | undefined, lista: readonly Controlador[] = CONTROLADORES): Controlador | undefined {
  return id ? lista.find((c) => c.id === id) : undefined;
}

/**
 * O que a aba Diagrama elétrico mostra: o diagrama gráfico interativo quando o modelo tem circuito cadastrado
 * (a figura do manual, se houver, fica logo abaixo para conferir), senão o desenho fixo recortado do manual,
 * ou a régua simples.
 */
export function vistaDaLigacao(c: Controlador, temCircuito: boolean): 'sem_esquema' | 'desenho_fixo' | 'interativo' | 'regua' {
  if (c.ligacao.semEsquema) return 'sem_esquema';
  if (temCircuito) return 'interativo';
  return (c.ligacao.desenhos?.length ?? 0) > 0 ? 'desenho_fixo' : 'regua';
}
