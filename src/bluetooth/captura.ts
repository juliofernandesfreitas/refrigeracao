/**
 * Captura Bluetooth do manifold: procura o aparelho, conecta, lista os serviços e grava tudo o que ele manda
 * (anúncios, leituras e notificações) com a hora, para descobrir o "idioma" do manifold.
 * O técnico marca no meio da gravação o que o visor mostra ("LP 36.5 HP 198.5"), para ligar bytes a números.
 *
 * A lógica não depende do plugin: recebe um objeto com as funções do BLE, o que deixa testar sem celular.
 */
import type { BleService, ScanResult } from '@capacitor-community/bluetooth-le';

/** Manifold do Júlio: Elitech LMG-10W. */
export const MAC_PADRAO = 'C7:EA:11:28:8D:29';

/** Parte do BleClient usada aqui. */
export interface Ble {
  initialize(): Promise<void>;
  isEnabled(): Promise<boolean>;
  /** Localização (GPS) do celular ligada: sem ela o Android não entrega nenhum aparelho na procura, e não avisa. */
  localizacaoLigada?(): Promise<boolean>;
  requestEnable(): Promise<void>;
  requestLEScan(op: { allowDuplicates?: boolean; scanMode?: number }, cb: (r: ScanResult) => void): Promise<void>;
  stopLEScan(): Promise<void>;
  connect(id: string, aoDesconectar?: (id: string) => void, op?: { timeout?: number }): Promise<void>;
  disconnect(id: string): Promise<void>;
  getServices(id: string): Promise<BleService[]>;
  read(id: string, servico: string, carac: string): Promise<DataView>;
  write(id: string, servico: string, carac: string, valor: DataView): Promise<void>;
  writeWithoutResponse(id: string, servico: string, carac: string, valor: DataView): Promise<void>;
  startNotifications(id: string, servico: string, carac: string, cb: (v: DataView) => void): Promise<void>;
}

export type TipoRegistro = 'info' | 'anuncio' | 'servico' | 'leitura' | 'notificacao' | 'envio' | 'marca' | 'erro';

export interface Registro {
  /** Milissegundos desde o começo da captura. */
  t: number;
  tipo: TipoRegistro;
  /** Característica (UUID curto), quando houver. */
  carac?: string;
  /** Bytes em hexadecimal, separados por espaço. */
  hex?: string;
  texto: string;
  /** Quantas vezes o mesmo pacote chegou seguido (notificações repetidas viram uma linha só). */
  repeticoes?: number;
}

export interface Aparelho {
  id: string;
  nome: string;
  rssi: number | null;
  /** É o manifold procurado (MAC igual ou nome de manifold Elitech). */
  alvo: boolean;
}

export interface Caracteristica {
  servico: string;
  uuid: string;
  props: string[];
}

export type Estado = 'parado' | 'procurando' | 'conectando' | 'conectado';

export interface Snapshot {
  estado: Estado;
  aparelhos: Aparelho[];
  conectado: Aparelho | null;
  caracteristicas: Caracteristica[];
  registros: Registro[];
  /** Último pacote de cada característica que notifica. */
  ultimos: Record<string, string>;
}

// ---------- Formatação ----------

/** Bytes → "0A 1B FF". */
export function hexDe(v: DataView): string {
  const p: string[] = [];
  for (let i = 0; i < v.byteLength; i++) p.push(v.getUint8(i).toString(16).toUpperCase().padStart(2, '0'));
  return p.join(' ');
}

/** "0a1bff", "0A 1B FF" ou "0A-1B-FF" → bytes; null se não for hexadecimal válido. */
export function bytesDoHex(texto: string): DataView | null {
  const limpo = texto.replace(/[\s:,-]/g, '').replace(/^0x/i, '');
  if (!limpo || limpo.length % 2 || /[^0-9a-f]/i.test(limpo)) return null;
  const b = new Uint8Array(limpo.length / 2);
  for (let i = 0; i < b.length; i++) b[i] = parseInt(limpo.slice(i * 2, i * 2 + 2), 16);
  return new DataView(b.buffer);
}

/** Texto legível dos bytes (caracteres comuns; o resto vira ponto). */
export function asciiDe(v: DataView): string {
  let s = '';
  for (let i = 0; i < v.byteLength; i++) {
    const c = v.getUint8(i);
    s += c >= 32 && c < 127 ? String.fromCharCode(c) : '.';
  }
  return s;
}

/** UUID curto quando é do padrão Bluetooth (0000xxxx-0000-1000-8000-00805f9b34fb → xxxx). */
export function uuidCurto(uuid: string): string {
  const m = /^0000([0-9a-f]{4})-0000-1000-8000-00805f9b34fb$/i.exec(uuid);
  return (m ? m[1] : uuid).toLowerCase();
}

const mesmoMac = (a: string, b: string) => a.replace(/[^0-9a-f]/gi, '').toUpperCase() === b.replace(/[^0-9a-f]/gi, '').toUpperCase();

/** Nome que parece de manifold Elitech (LMG-10W e parecidos). */
export const nomeDeManifold = (nome: string) => /lmg|elitech|manifold/i.test(nome);

const segundos = (ms: number) => `+${(ms / 1000).toFixed(3)}s`;

/** Linha de texto de um registro, para copiar e mandar. */
export function linhaDoRegistro(r: Registro): string {
  const partes = [segundos(r.t), r.tipo.toUpperCase()];
  if (r.carac) partes.push(r.carac);
  if (r.hex !== undefined) partes.push(`| ${r.hex} |`);
  if (r.texto) partes.push(r.texto);
  if (r.repeticoes && r.repeticoes > 1) partes.push(`(×${r.repeticoes})`);
  return partes.join(' ');
}

/** Texto completo da captura, com cabeçalho. */
export function textoDaCaptura(s: Snapshot, inicio: Date, versaoApp: string): string {
  const cab = [
    `Captura Bluetooth · app ${versaoApp} · início ${inicio.toISOString()}`,
    s.conectado ? `Aparelho: ${s.conectado.nome || '(sem nome)'} ${s.conectado.id}` : 'Aparelho: não conectado',
    ...s.caracteristicas.map((c) => `Característica ${c.servico} / ${c.uuid}: ${c.props.join(', ')}`),
    '',
  ];
  return [...cab, ...s.registros.map(linhaDoRegistro)].join('\n');
}

// ---------- Captura ----------

/** Limite de linhas guardadas (as mais antigas saem). */
const MAX_REGISTROS = 5000;

const propsDe = (p: BleService['characteristics'][number]['properties']) =>
  (['read', 'write', 'writeWithoutResponse', 'notify', 'indicate'] as const).filter((k) => p[k]);

export class Captura {
  private estado: Estado = 'parado';
  private aparelhos = new Map<string, Aparelho>();
  private anuncios = new Map<string, string>();
  private conectado: Aparelho | null = null;
  private caracteristicas: Caracteristica[] = [];
  private registros: Registro[] = [];
  private ultimos: Record<string, string> = {};
  private inicio = Date.now();
  private iniciado = false;
  comecou = new Date();

  constructor(private ble: Ble, private aoMudar: (s: Snapshot) => void, private agora: () => number = Date.now, private macAlvo = MAC_PADRAO) {
    this.inicio = agora();
  }

  snapshot(): Snapshot {
    return {
      estado: this.estado, aparelhos: [...this.aparelhos.values()].sort((a, b) => Number(b.alvo) - Number(a.alvo) || (b.rssi ?? -999) - (a.rssi ?? -999)),
      conectado: this.conectado, caracteristicas: this.caracteristicas, registros: this.registros, ultimos: { ...this.ultimos },
    };
  }

  private avisar() { this.aoMudar(this.snapshot()); }

  registrar(r: Omit<Registro, 't'>) {
    const ult = this.registros[this.registros.length - 1];
    // Pacote igual ao anterior da mesma característica: só conta a repetição.
    if (r.tipo === 'notificacao' && ult && ult.tipo === 'notificacao' && ult.carac === r.carac && ult.hex === r.hex) {
      ult.repeticoes = (ult.repeticoes ?? 1) + 1;
    } else {
      this.registros.push({ ...r, t: this.agora() - this.inicio });
      if (this.registros.length > MAX_REGISTROS) this.registros.splice(0, this.registros.length - MAX_REGISTROS);
    }
    this.avisar();
  }

  private erro(onde: string, e: unknown) {
    this.registrar({ tipo: 'erro', texto: `${onde}: ${e instanceof Error ? e.message : String(e)}` });
  }

  private async preparar(): Promise<boolean> {
    try {
      if (!this.iniciado) { await this.ble.initialize(); this.iniciado = true; }
      if (!(await this.ble.isEnabled())) await this.ble.requestEnable();
      return true;
    } catch (e) {
      this.erro('Bluetooth', e);
      return false;
    }
  }

  /** Procura aparelhos por perto; o manifold procurado aparece no topo e os anúncios dele são gravados. */
  async procurar() {
    if (this.estado !== 'parado') return;
    if (!(await this.preparar())) return;
    this.estado = 'procurando';
    this.registrar({ tipo: 'info', texto: 'Procurando aparelhos…' });
    try {
      await this.ble.requestLEScan({ allowDuplicates: true }, (r) => this.anuncio(r));
    } catch (e) {
      this.estado = 'parado';
      this.erro('Procurar', e);
    }
  }

  private anuncio(r: ScanResult) {
    const id = r.device.deviceId;
    const nome = r.localName || r.device.name || '';
    const alvo = mesmoMac(id, this.macAlvo) || nomeDeManifold(nome);
    const antes = this.aparelhos.get(id);
    this.aparelhos.set(id, { id, nome: nome || antes?.nome || '', rssi: r.rssi ?? null, alvo: alvo || !!antes?.alvo });
    if (alvo) {
      // Alguns aparelhos mandam as leituras no próprio anúncio: grava quando muda.
      const partes: string[] = [];
      for (const [k, v] of Object.entries(r.manufacturerData ?? {})) partes.push(`fabricante ${k}: ${hexDe(v)}`);
      for (const [k, v] of Object.entries(r.serviceData ?? {})) partes.push(`serviço ${uuidCurto(k)}: ${hexDe(v)}`);
      const texto = partes.join(' · ') || (r.rawAdvertisement ? `bruto: ${hexDe(r.rawAdvertisement)}` : '');
      if (texto && this.anuncios.get(id) !== texto) {
        this.anuncios.set(id, texto);
        this.registrar({ tipo: 'anuncio', texto: `${nome || id} rssi ${r.rssi ?? '?'} · ${texto}` });
        return;
      }
    }
    this.avisar();
  }

  async pararProcura() {
    if (this.estado !== 'procurando') return;
    try { await this.ble.stopLEScan(); } catch (e) { this.erro('Parar procura', e); }
    this.estado = 'parado';
    this.avisar();
  }

  /** Conecta, lista os serviços, lê o que dá para ler e liga todas as notificações. */
  async conectar(id: string) {
    await this.pararProcura();
    if (!(await this.preparar())) return;
    const ap = this.aparelhos.get(id) ?? { id, nome: '', rssi: null, alvo: mesmoMac(id, this.macAlvo) };
    this.estado = 'conectando';
    this.registrar({ tipo: 'info', texto: `Conectando em ${ap.nome || '(sem nome)'} ${id}…` });
    try {
      await this.ble.connect(id, () => {
        this.estado = 'parado';
        this.conectado = null;
        this.registrar({ tipo: 'info', texto: 'Aparelho desconectou.' });
      }, { timeout: 15000 });
    } catch (e) {
      this.estado = 'parado';
      this.erro('Conectar', e);
      return;
    }
    this.conectado = ap;
    this.estado = 'conectado';
    this.registrar({ tipo: 'info', texto: 'Conectado.' });
    let servicos: BleService[] = [];
    try {
      servicos = await this.ble.getServices(id);
    } catch (e) {
      this.erro('Serviços', e);
    }
    this.caracteristicas = servicos.flatMap((s) => s.characteristics.map((c) => ({ servico: s.uuid, uuid: c.uuid, props: propsDe(c.properties) })));
    for (const s of servicos) {
      this.registrar({ tipo: 'servico', texto: `Serviço ${s.uuid}` });
      for (const c of s.characteristics) {
        this.registrar({ tipo: 'servico', carac: uuidCurto(c.uuid), texto: `característica ${c.uuid}: ${propsDe(c.properties).join(', ') || 'sem propriedades'}` });
      }
    }
    for (const c of this.caracteristicas) {
      if (c.props.includes('read')) await this.ler(c);
    }
    for (const c of this.caracteristicas) {
      if (!c.props.includes('notify') && !c.props.includes('indicate')) continue;
      const curto = uuidCurto(c.uuid);
      try {
        await this.ble.startNotifications(id, c.servico, c.uuid, (v) => {
          const hex = hexDe(v);
          this.ultimos[curto] = hex;
          this.registrar({ tipo: 'notificacao', carac: curto, hex, texto: asciiDe(v) });
        });
        this.registrar({ tipo: 'info', carac: curto, texto: 'notificações ligadas' });
      } catch (e) {
        this.erro(`Notificações ${curto}`, e);
      }
    }
  }

  /** Lê uma característica e grava o valor. */
  async ler(c: Caracteristica) {
    if (!this.conectado) return;
    const curto = uuidCurto(c.uuid);
    try {
      const v = await this.ble.read(this.conectado.id, c.servico, c.uuid);
      this.registrar({ tipo: 'leitura', carac: curto, hex: hexDe(v), texto: asciiDe(v) });
    } catch (e) {
      this.erro(`Ler ${curto}`, e);
    }
  }

  /** Envia bytes para uma característica (para testar comandos). */
  async enviar(c: Caracteristica, hex: string): Promise<boolean> {
    const v = bytesDoHex(hex);
    if (!this.conectado || !v) return false;
    const curto = uuidCurto(c.uuid);
    try {
      if (c.props.includes('write')) await this.ble.write(this.conectado.id, c.servico, c.uuid, v);
      else await this.ble.writeWithoutResponse(this.conectado.id, c.servico, c.uuid, v);
      this.registrar({ tipo: 'envio', carac: curto, hex: hexDe(v), texto: '' });
      return true;
    } catch (e) {
      this.erro(`Enviar ${curto}`, e);
      return false;
    }
  }

  /** Anota o que o visor do manifold mostra agora. */
  marcar(texto: string) {
    const t = texto.trim();
    if (t) this.registrar({ tipo: 'marca', texto: t });
  }

  async desconectar() {
    if (!this.conectado) return;
    const id = this.conectado.id;
    try { await this.ble.disconnect(id); } catch (e) { this.erro('Desconectar', e); }
    this.conectado = null;
    this.estado = 'parado';
    this.registrar({ tipo: 'info', texto: 'Desconectado.' });
  }

  limpar() {
    this.registros = [];
    this.ultimos = {};
    this.inicio = this.agora();
    this.comecou = new Date();
    this.avisar();
  }
}
