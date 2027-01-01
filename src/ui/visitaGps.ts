/** Acha o cliente pela posição do celular e liga a gravação a uma visita dele. */
import type { Atendimento } from './atendimentos';
import { acharCliente, acharEquipamento, clientePeloNome, etiquetaEquipamento, type Cadastro, type Cliente } from './cadastro';
import { lerCoordenadas } from './enderecoGps';

export const RAIO_M = 150;
/** Até quanto tempo depois a leitura ainda é da mesma visita. */
const MESMA_VISITA_MS = 12 * 60 * 60 * 1000;

interface Posicao { lat: number; lon: number }

export function distanciaM(a: Posicao, b: Posicao): number {
  const r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

/** Os clientes a até 150 m, do mais perto ao mais longe. Vale a posição guardada ou coordenadas no endereço. */
export function clientesPerto(c: Cadastro, p: Posicao): Cliente[] {
  return c.clientes
    .map((x) => ({ x, q: x.posicao ?? lerCoordenadas(x.endereco) }))
    .map(({ x, q }) => ({ x, d: q ? distanciaM(p, q) : Infinity }))
    .filter((i) => i.d <= RAIO_M).sort((a, b) => a.d - b.d).map((i) => i.x);
}

export interface Alvo { clienteId: string | null; equipamentoId: string | null; nome: string }

export const equipamentosDe = (c: Cadastro, clienteId: string) => c.equipamentos.filter((e) => e.clienteId === clienteId);

/** Só liga sozinho sem dúvida: um cliente, no máximo um aparelho e GPS preciso. */
export function alvoCerto(c: Cadastro, perto: Cliente[], precisaoM: number): Alvo | null {
  if (perto.length !== 1 || precisaoM > RAIO_M) return null;
  const eqs = equipamentosDe(c, perto[0].id);
  return eqs.length > 1 ? null : { clienteId: perto[0].id, equipamentoId: eqs[0]?.id ?? null, nome: perto[0].nome };
}

export interface Ligacao { atendimentos: Atendimento[]; cadastro: Cadastro; visita: Atendimento }

/** Liga a gravação ao alvo: cria o cliente novo, guarda a posição que falta e cria ou completa a visita. */
export function ligarGravacao(
  atendimentos: readonly Atendimento[], cadastro: Cadastro, alvo: Alvo, gravacaoId: string,
  contexto: Atendimento['contexto'], ponto: Posicao & { precisaoM: number }, agora: number, novoId: () => string,
): Ligacao {
  const iso = new Date(agora).toISOString();
  const eq = acharEquipamento(cadastro, alvo.equipamentoId);
  let cli = acharCliente(cadastro, eq?.clienteId ?? alvo.clienteId) ?? clientePeloNome(cadastro, alvo.nome);
  let clientes = cadastro.clientes;
  if (!cli && !eq) {
    cli = { id: novoId(), nome: alvo.nome.trim(), telefone: '', endereco: '', criado: iso, atualizado: iso };
    clientes = [...clientes, cli];
  }
  // Posição imprecisa não é guardada: ligaria o cliente ao lugar errado.
  if (cli && !cli.posicao && ponto.precisaoM <= RAIO_M) {
    const com = { ...cli, posicao: { lat: ponto.lat, lon: ponto.lon }, atualizado: iso };
    clientes = clientes.map((x) => (x.id === com.id ? com : x));
    cli = com;
  }
  const antes = atendimentos.find((a) => agora - Date.parse(a.criado) <= MESMA_VISITA_MS
    && (eq ? a.equipamentoId === eq.id : !!cli && a.clienteId === cli.id));
  const visita: Atendimento = antes
    ? { ...antes, atualizado: iso, gravacoes: [...new Set([...(antes.gravacoes ?? []), gravacaoId])] }
    : {
      id: novoId(), criado: iso, atualizado: iso, local: eq ? etiquetaEquipamento(cadastro, eq) : cli?.nome ?? alvo.nome, obs: '',
      contexto, leituras: {}, estatica: { pressao: '', temperatura: '' }, resumo: null, resumoEstatica: null, gravacoes: [gravacaoId],
      ...(cli ? { clienteId: cli.id } : {}), ...(eq ? { equipamentoId: eq.id } : {}),
    };
  return { atendimentos: [visita, ...atendimentos.filter((a) => a.id !== visita.id)], cadastro: { ...cadastro, clientes }, visita };
}

/** Tira a gravação da visita (ao trocar de cliente); visita criada só para ela some. */
export function desligarGravacao(atendimentos: readonly Atendimento[], gravacaoId: string): Atendimento[] {
  return atendimentos.flatMap((a) => {
    if (!a.gravacoes?.includes(gravacaoId)) return [a];
    const resto = a.gravacoes.filter((i) => i !== gravacaoId);
    const vazia = resto.length === 0 && !a.resumo && Object.keys(a.leituras).length === 0 && !a.obs && !a.servicos && !a.pecas && !a.recomendacoes && !a.temperaturas;
    return vazia ? [] : [{ ...a, gravacoes: resto }];
  });
}
