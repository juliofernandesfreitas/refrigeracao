/**
 * Chave do aplicativo. O site só responde a quem a traz (netlify/edge-functions/porteiro.ts):
 * quem abre o endereço no navegador recebe "não encontrado".
 * O repositório é privado, então a chave não vaza daqui; o APK a carrega dentro de si.
 * Para trocar: mude este valor, publique e reinstale o APK uma vez.
 */
export const CHAVE_DO_APP = '23953abab5b76e10556f36b25e0ed4ae6d7f4705';
