/// <reference lib="webworker" />
/**
 * Roda o leitor fora da tela principal, para o app não travar enquanto lê a foto.
 * Guarda a última imagem convertida para reler quando o técnico ajusta os cantos.
 */
import type { Ponto } from './imagem';
import { lerComCantos, lerImagem, prepararImagem, type ResultadoLocal } from './leitorLocal';

export type PedidoLeitor =
  | { tipo: 'ler'; largura: number; altura: number; rgba: Uint8ClampedArray; fluido: string }
  | { tipo: 'cantos'; cantos: [Ponto, Ponto, Ponto, Ponto]; fluido: string };

export type RespostaLeitor = { ok: true; resultado: ResultadoLocal | null } | { ok: false; erro: string };

let imagem: ReturnType<typeof prepararImagem> | null = null;

self.onmessage = (e: MessageEvent<PedidoLeitor>) => {
  const p = e.data;
  let resposta: RespostaLeitor;
  try {
    if (p.tipo === 'ler') {
      imagem = prepararImagem(p.largura, p.altura, p.rgba);
      resposta = { ok: true, resultado: lerImagem(imagem, p.fluido) };
    } else {
      resposta = imagem ? { ok: true, resultado: lerComCantos(imagem.cinza, p.cantos, p.fluido) } : { ok: false, erro: 'Sem foto' };
    }
  } catch (err) {
    resposta = { ok: false, erro: String(err) };
  }
  (self as unknown as Worker).postMessage(resposta);
};
