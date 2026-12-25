/** Confere a coerência do modelo (o que o esquema JSON não alcança). Devolve a lista de problemas. */
import type { Ligacao, ModeloTecnico, Peca } from './contrato';

export function validarModelo(m: ModeloTecnico): string[] {
  const erros: string[] = [];
  const pecas = new Map<string, Peca>(m.pecas.map((p) => [p.id, p]));
  const ligacoes = new Map<string, Ligacao>(m.ligacoes.map((l) => [l.id, l]));

  for (const lista of [m.pecas, m.ligacoes, m.percursos, m.medicoes]) {
    const vistos = new Set<string>();
    for (const { id } of lista) {
      if (vistos.has(id)) erros.push(`identificador repetido: ${id}`);
      vistos.add(id);
    }
  }

  for (const p of m.pecas) {
    if (p.pai !== null && !pecas.has(p.pai)) erros.push(`${p.id}: sem a peça mãe ${p.pai}`);
    if (p.pai !== null && !p.id.startsWith(`${p.pai}.`)) erros.push(`${p.id}: não começa com o da peça mãe`);
    if (p.apoiadaEm !== null && !ligacoes.has(p.apoiadaEm)) erros.push(`${p.id}: apoiada em ligação inexistente`);
    for (const q of p.passagens) {
      for (const porta of [q.de, q.para]) {
        if (!p.portas.some((x) => x.id === porta)) erros.push(`${p.id}: passagem por porta inexistente ${porta}`);
      }
    }
  }

  for (const l of m.ligacoes) {
    if (l.id !== `${l.de.peca}:${l.de.porta}>${l.para.peca}:${l.para.porta}`) erros.push(`${l.id}: identificador não bate com as pontas`);
    for (const ponta of [l.de, l.para]) {
      const porta = pecas.get(ponta.peca)?.portas.find((x) => x.id === ponta.porta);
      if (!porta) erros.push(`${l.id}: porta inexistente ${ponta.peca}:${ponta.porta}`);
      else if (porta.meio !== l.meio) erros.push(`${l.id}: meio diferente em ${ponta.peca}:${ponta.porta}`);
    }
  }

  // Todo tubo de refrigerante tem de sair da descarga do compressor e voltar à sucção dele.
  const tubos = m.ligacoes.filter((l) => l.tipo === 'tubo' && l.meio === 'refrigerante');
  const frente = new Map<string, string[]>(), tras = new Map<string, string[]>();
  const aresta = (de: string, para: string) => {
    (frente.get(de) ?? frente.set(de, []).get(de)!).push(para);
    (tras.get(para) ?? tras.set(para, []).get(para)!).push(de);
  };
  for (const l of tubos) aresta(`${l.de.peca}:${l.de.porta}`, `${l.para.peca}:${l.para.porta}`);
  for (const p of m.pecas) {
    if (p.id === 'compressor') continue; // a compressão fecha o ciclo; aqui ele é aberto
    for (const q of p.passagens) aresta(`${p.id}:${q.de}`, `${p.id}:${q.para}`);
  }
  const alcanca = (inicio: string, grafo: Map<string, string[]>) => {
    const vistos = new Set([inicio]);
    for (const no of vistos) for (const prox of grafo.get(no) ?? []) vistos.add(prox);
    return vistos;
  };
  const daDescarga = alcanca('compressor:descarga', frente);
  const ateSuccao = alcanca('compressor:succao', tras);
  for (const l of tubos) {
    if (!daDescarga.has(`${l.de.peca}:${l.de.porta}`)) erros.push(`${l.id}: não recebe o que sai do compressor`);
    if (!ateSuccao.has(`${l.para.peca}:${l.para.porta}`)) erros.push(`${l.id}: não volta ao compressor`);
  }
  if (!daDescarga.has('compressor:succao')) erros.push('o ciclo do refrigerante não volta ao compressor');

  for (const p of m.percursos) {
    for (const id of p.ligacoes) {
      const l = ligacoes.get(id);
      const serve = l && (p.meio === 'refrigerante' ? l.meio === 'refrigerante' : l.meio === 'refrigerante' || l.meio === 'oleo');
      if (!serve) erros.push(`percurso ${p.id}: ligação inexistente ou de outro meio: ${id}`);
    }
  }

  for (const x of m.medicoes) {
    if (x.ligacao === null && x.peca === null) erros.push(`${x.id}: sem lugar`);
    if (x.ligacao !== null && !ligacoes.has(x.ligacao)) erros.push(`${x.id}: ligação inexistente`);
    if (x.peca !== null && !pecas.has(x.peca)) erros.push(`${x.id}: peça inexistente`);
  }

  return erros;
}
