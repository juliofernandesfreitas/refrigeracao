/** O servidor da transmissão no Firebase. Carregado só quando o técnico transmite (não pesa na abertura do app). */
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import { connectDatabaseEmulator, forceWebSockets, getDatabase, goOffline, goOnline, onValue, ref, remove, set } from 'firebase/database';
import { EMULADOR, FIREBASE, PORTA_BANCO, PORTA_CONTAS } from './config';
import type { Leitor } from './acompanhar';
import { Recusado, type Servidor } from './sessao';

// Depois de uma queda, o Firebase passa a usar consultas repetidas no lugar da conexão contínua, e as leituras atrasam.
forceWebSockets();

const traduzir = (e: unknown): never => {
  if (/permission.denied/i.test(`${(e as { code?: string }).code ?? ''} ${String(e)}`)) throw new Recusado('Recusado pelas regras do banco.');
  throw e;
};

/** Sem internet é outra coisa; o resto é login anônimo desligado ou chave restrita no console. */
const contaRecusada = (e: unknown): never => {
  const codigo = (e as { code?: string }).code ?? '';
  if (codigo.startsWith('auth/') && codigo !== 'auth/network-request-failed') throw new Recusado(`O servidor não aceitou a conta deste celular (${codigo}).`);
  throw e;
};

export function abrirServidor(): Servidor {
  const app = initializeApp(FIREBASE, 'transmissao');
  // initializeAuth, e não getAuth: este carrega a janela de login do Google, que trava dentro do APK.
  const contas = initializeAuth(app, { persistence: indexedDBLocalPersistence });
  const banco = getDatabase(app);
  if (EMULADOR) {
    connectAuthEmulator(contas, `http://127.0.0.1:${PORTA_CONTAS}`, { disableWarnings: true });
    connectDatabaseEmulator(banco, '127.0.0.1', PORTA_BANCO);
  }
  let diferenca = 0;
  onValue(ref(banco, '.info/serverTimeOffset'), (x) => { diferenca = Number(x.val()) || 0; });
  const sessao = (codigo: string, filho = '') => ref(banco, `assistir/${codigo}${filho}`);
  return {
    async entrar(nova) {
      await contas.authStateReady();
      const conta = contas.currentUser ?? (nova ? (await signInAnonymously(contas).catch(contaRecusada)).user : null);
      if (!conta) throw new Recusado('Este celular não tem mais a conta que abriu a transmissão.');
      goOnline(banco);
      return conta.uid;
    },
    ouvirConexao: (f) => onValue(ref(banco, '.info/connected'), (x) => f(x.val() === true)),
    agora: () => Date.now() + diferenca,
    criar: (codigo, s) => set(sessao(codigo), s).catch(traduzir),
    mandar: (codigo, l) => set(sessao(codigo, '/leitura'), l).catch(traduzir),
    apagar: (codigo) => remove(sessao(codigo)).catch(traduzir),
    reconectar: () => { goOffline(banco); goOnline(banco); },
    desligar: () => goOffline(banco),
  };
}

/** Só leitura, sem conta: é o que a página do navegador faz, dentro do app. */
export function abrirLeitor(): Leitor {
  const banco = getDatabase(initializeApp(FIREBASE, 'acompanhar'));
  if (EMULADOR) connectDatabaseEmulator(banco, '127.0.0.1', PORTA_BANCO);
  let diferenca = 0;
  onValue(ref(banco, '.info/serverTimeOffset'), (x) => { diferenca = Number(x.val()) || 0; });
  return {
    agora: () => Date.now() + diferenca,
    reconectar: () => { goOffline(banco); goOnline(banco); },
    ouvir(codigo, f) {
      goOnline(banco);
      const paradas = [
        onValue(ref(banco, '.info/connected'), (x) => f.conexao(x.val() === true)),
        onValue(ref(banco, `assistir/${codigo}`), (x) => {
          const s = x.val() as { expira?: unknown; leitura?: unknown } | null;
          if (!s || typeof s.expira !== 'number') f.fim(); else f.dados({ expira: s.expira, leitura: s.leitura });
        }, f.fim),
      ];
      return () => { paradas.forEach((p) => p()); goOffline(banco); };
    },
  };
}
