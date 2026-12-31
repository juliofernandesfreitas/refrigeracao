/**
 * Projeto Firebase da transmissão. Estes dados identificam o projeto e não são senha: quem protege o banco são as regras
 * (servidor/regras.json). São os mesmos do PR #163; se a chave tiver restrição por aplicativo no console, a web precisa da dela.
 */
export const FIREBASE = {
  projectId: 'refrigeracao-relogio',
  apiKey: 'AIzaSyAfhTkT0G4kHzl8LfbR10-3M2bIuZa3ewI',
  databaseURL: 'https://refrigeracao-relogio-default-rtdb.firebaseio.com',
} as const;

/** Só no desenvolvimento (VITE_EMULADOR=1 npm run dev): usa os emuladores locais e nunca o banco de verdade. */
export const EMULADOR = import.meta.env.DEV && !!import.meta.env.VITE_EMULADOR;
export const PORTA_BANCO = 9000;
export const PORTA_CONTAS = 9099;
