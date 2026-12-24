/**
 * Registro do Bluetooth do CMS061: guarda o que o alicate manda quando o técnico aperta uma tecla nele, e o que o app manda.
 * Só escuta: nenhum comando novo é enviado ao alicate.
 */
import type { BleService } from '@capacitor-community/bluetooth-le';
import { lerQuadros, type LeituraAlicate } from './cms061';

/** canal: os quatro algarismos do endereço da característica (fff4 são as leituras). */
export interface DadoBruto { de: 'alicate' | 'app'; canal: string; bytes: Uint8Array }
export interface LinhaRegistro { hora: number; de: 'alicate' | 'app'; canal: string; texto: string; hex: string }

const QUADRO = 15;
export const MAXIMO_DE_LINHAS = 200;

const hexa = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');
export const hexDe = (b: Uint8Array) => [...b].map(hexa).join(' ');
export const canalCurto = (uuid: string) => (/^0000[0-9a-f]{4}-0000-1000-8000-00805f9b34fb$/i.test(uuid) ? uuid.slice(4, 8) : uuid).toLowerCase();

/** Função e marcas do visor; o número fica fora, porque muda o tempo todo. */
export function resumoDaLeitura(l: LeituraAlicate): string {
  const marcas = [l.auto && 'AUTO', l.hold && 'HOLD', l.rel && 'REL', l.min && 'MIN', l.max && 'MAX', l.inrush && 'INRUSH', l.osciloscopio && 'OSC'].filter(Boolean);
  // As funções de mV têm o mesmo nome das de V: a unidade separa.
  return [l.nome, /^mV/.test(l.unidade) && (l.funcao === 'vdc' || l.funcao === 'vac') && 'mV', ...marcas].filter(Boolean).join(' ');
}

export class RegistroAlicate {
  private lista: LinhaRegistro[] = [];
  /** Função e marcas da última leitura: leitura igual, só com outro número, não vira linha. */
  private ultima = '';
  constructor(private agora: () => number = Date.now) {}

  linhas(): readonly LinhaRegistro[] { return this.lista; }

  /** Devolve true se virou linha nova. */
  anotar(d: DadoBruto): boolean {
    if (d.de === 'app') return this.por(d, 'O app mandou');
    const leitura = d.canal === 'fff4' && d.bytes.length > 0 && d.bytes.length % QUADRO === 0 ? lerQuadros(d.bytes).at(-1) : undefined;
    // Fora do formato das leituras: é o que mais interessa, porque não se sabe o que é.
    if (!leitura) return this.por(d, 'Sinal diferente');
    const b = d.bytes.subarray(d.bytes.length - QUADRO);
    const marca = `${resumoDaLeitura(leitura)} ${b[12]} ${b[13]} ${b[14]}`;
    if (marca === this.ultima) return false;
    this.ultima = marca;
    return this.por({ ...d, bytes: b }, resumoDaLeitura(leitura));
  }

  private por(d: DadoBruto, texto: string): true {
    this.lista = [...this.lista, { hora: this.agora(), de: d.de, canal: d.canal, texto, hex: hexDe(d.bytes) }].slice(-MAXIMO_DE_LINHAS);
    return true;
  }
}

/** Canais que o alicate oferece e o que cada um aceita, uma linha por serviço. */
export function textoDosCanais(servicos: readonly BleService[]): string[] {
  return servicos.map((s) => `${canalCurto(s.uuid)}: ${s.characteristics.map((c) => {
    const p = c.properties;
    const usos = [p.read && 'lê', (p.write || p.writeWithoutResponse) && 'escreve', (p.notify || p.indicate) && 'avisa'].filter(Boolean);
    return `${canalCurto(c.uuid)} (${usos.join(', ')})`;
  }).join('; ')}`);
}

export const horaDaLinha = (ms: number) => {
  const d = new Date(ms);
  return `${d.toLocaleTimeString('pt-BR')},${String(Math.floor(d.getMilliseconds() / 100))}`;
};

export function textoDoRegistro(linhas: readonly LinhaRegistro[], canais: readonly string[]): string {
  return ['Registro do Bluetooth, CMS061', ...canais.map((c) => `Canais ${c}`),
    ...linhas.map((l) => `${horaDaLinha(l.hora)} | ${l.de === 'app' ? 'app' : 'alicate'} ${l.canal} | ${l.texto} | ${l.hex}`)].join('\n');
}
