/**
 * Onde as gravações ficam guardadas. Com o datalog completo (uma leitura por segundo) uma gravação de 2 horas passa de
 * 400 KB, mais do que cabe no localStorage junto com o resto do app: usa o IndexedDB do celular (sem o limite de 5 MB).
 * Se o IndexedDB não existir ou não abrir, guarda no localStorage como antes.
 */
import { lerGravacao, lerListaGravacoes, type Gravacao } from '../core/gravacao';

export interface Banco {
  listar(): Promise<Gravacao[]>;
  gravar(g: Gravacao): Promise<void>;
  apagar(id: string): Promise<void>;
  lerAtual(): Promise<Gravacao | null>;
  /** null apaga a gravação em andamento guardada. */
  gravarAtual(g: Gravacao | null): Promise<void>;
}

const NOME_BANCO = 'refrigeracao-gravacoes';
const LISTA = 'gravacoes';
const ATUAL = 'atual';
const CHAVE_ATUAL = 'atual';

/** Chaves antigas (versão 0.1.98 a 0.1.104), de quando tudo ficava no localStorage. */
export const CHAVE_LISTA_ANTIGA = 'refrigeracao.gravacoes.v1';
export const CHAVE_ATUAL_ANTIGA = 'refrigeracao.gravacao.atual.v1';

const porInicio = (a: Gravacao, b: Gravacao) => b.inicio - a.inicio;

function pedido<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((ok, erro) => { r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
}
function transacao(t: IDBTransaction): Promise<void> {
  return new Promise((ok, erro) => { t.oncomplete = () => ok(); t.onerror = () => erro(t.error); t.onabort = () => erro(t.error); });
}

/** Banco no IndexedDB. Recebe a fábrica para poder ser testado. */
export function bancoIndexedDB(fabrica: IDBFactory): Promise<Banco> {
  return new Promise((ok, erro) => {
    const abrir = fabrica.open(NOME_BANCO, 1);
    abrir.onupgradeneeded = () => {
      const db = abrir.result;
      if (!db.objectStoreNames.contains(LISTA)) db.createObjectStore(LISTA, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(ATUAL)) db.createObjectStore(ATUAL);
    };
    abrir.onerror = () => erro(abrir.error);
    abrir.onblocked = () => erro(new Error('banco bloqueado'));
    abrir.onsuccess = () => {
      const db = abrir.result;
      ok({
        async listar() {
          const todas = await pedido(db.transaction(LISTA).objectStore(LISTA).getAll());
          return todas.map(lerGravacao).filter((g): g is Gravacao => g !== null).sort(porInicio);
        },
        async gravar(g) {
          const t = db.transaction(LISTA, 'readwrite');
          t.objectStore(LISTA).put(g);
          await transacao(t);
        },
        async apagar(id) {
          const t = db.transaction(LISTA, 'readwrite');
          t.objectStore(LISTA).delete(id);
          await transacao(t);
        },
        async lerAtual() {
          return lerGravacao(await pedido(db.transaction(ATUAL).objectStore(ATUAL).get(CHAVE_ATUAL)));
        },
        async gravarAtual(g) {
          const t = db.transaction(ATUAL, 'readwrite');
          if (g) t.objectStore(ATUAL).put(g, CHAVE_ATUAL); else t.objectStore(ATUAL).delete(CHAVE_ATUAL);
          await transacao(t);
        },
      });
    };
  });
}

/** Banco no localStorage (o de antes): só para quando o IndexedDB não está disponível. */
export function bancoLocalStorage(arm: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): Banco {
  const lerLista = () => lerListaGravacoes(arm.getItem(CHAVE_LISTA_ANTIGA));
  const gravarLista = (l: Gravacao[]) => {
    // Se encher, as mais antigas saem até caber.
    let x = l;
    for (;;) {
      try { arm.setItem(CHAVE_LISTA_ANTIGA, JSON.stringify(x)); return; } catch { if (x.length <= 1) return; x = x.slice(0, -1); }
    }
  };
  return {
    async listar() { return lerLista(); },
    async gravar(g) { gravarLista([g, ...lerLista().filter((x) => x.id !== g.id)].sort(porInicio)); },
    async apagar(id) { gravarLista(lerLista().filter((x) => x.id !== id)); },
    async lerAtual() { try { return lerGravacao(JSON.parse(arm.getItem(CHAVE_ATUAL_ANTIGA) ?? 'null')); } catch { return null; } },
    async gravarAtual(g) {
      try { if (g) arm.setItem(CHAVE_ATUAL_ANTIGA, JSON.stringify(g)); else arm.removeItem(CHAVE_ATUAL_ANTIGA); } catch { /* sem espaço */ }
    },
  };
}

/**
 * Abre o melhor banco disponível e passa para ele o que a versão antiga deixou no localStorage
 * (a lista e a gravação em andamento), apagando lá depois de copiar.
 */
export async function abrirBanco(
  /** Omitido = o do aparelho; null = sem IndexedDB. */
  fabricaOuNada?: IDBFactory | null,
  /** Omitido = o localStorage do aparelho; null = sem localStorage. */
  armOuNada?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null,
): Promise<Banco> {
  const fabrica = fabricaOuNada !== undefined ? fabricaOuNada : typeof indexedDB === 'undefined' ? null : indexedDB;
  const arm = armOuNada !== undefined ? armOuNada : (() => { try { return localStorage; } catch { return null; } })();
  let banco: Banco | null = null;
  if (fabrica) { try { banco = await bancoIndexedDB(fabrica); } catch { banco = null; } }
  if (!banco) return arm ? bancoLocalStorage(arm) : memoria();
  if (arm) {
    try {
      const antigas = lerListaGravacoes(arm.getItem(CHAVE_LISTA_ANTIGA));
      for (const g of antigas) await banco.gravar(g);
      const atual = lerGravacao(JSON.parse(arm.getItem(CHAVE_ATUAL_ANTIGA) ?? 'null'));
      if (atual && !(await banco.lerAtual())) await banco.gravarAtual(atual);
      arm.removeItem(CHAVE_LISTA_ANTIGA);
      arm.removeItem(CHAVE_ATUAL_ANTIGA);
    } catch { /* fica onde está; tenta de novo na próxima abertura */ }
  }
  return banco;
}

/** Banco só na memória (nem IndexedDB nem localStorage): vale até fechar o app. Também serve nos testes. */
export function memoria(): Banco {
  const lista = new Map<string, Gravacao>();
  let atual: Gravacao | null = null;
  const copia = (g: Gravacao) => structuredClone(g);
  return {
    async listar() { return [...lista.values()].map(copia).sort(porInicio); },
    async gravar(g) { lista.set(g.id, copia(g)); },
    async apagar(id) { lista.delete(id); },
    async lerAtual() { return atual ? copia(atual) : null; },
    async gravarAtual(g) { atual = g ? copia(g) : null; },
  };
}
