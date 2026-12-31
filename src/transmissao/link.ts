/** Código e endereço da transmissão. O código vai depois do "#": o navegador não o manda ao servidor da página. */
/** O mesmo site do app (ENDERECO_ATUALIZACAO), escrito aqui para a página do visitante não carregar o atualizador. */
export const SITE = 'https://refrigeracao-y7jo.netlify.app';
export const PAGINA = 'acompanhar.html';

const CODIGO = /^[A-Za-z0-9_-]{22}$/;
export const codigoValido = (c: string) => CODIGO.test(c);

/** 128 bits sorteados, em 22 letras. Não termina em "-" nem "_": os aplicativos de mensagem deixam esse fim fora do link. */
export function novoCodigo(sortear: (b: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b as Uint8Array<ArrayBuffer>)): string {
  for (;;) {
    const c = btoa(String.fromCharCode(...sortear(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    if (/[A-Za-z0-9]$/.test(c)) return c;
  }
}

export const linkDe = (codigo: string, site: string = import.meta.env.DEV ? location.origin : SITE) => `${site}/${PAGINA}#${codigo}`;

export function codigoDoEndereco(hash: string): string | null {
  const c = hash.replace(/^#/, '');
  return codigoValido(c) ? c : null;
}
