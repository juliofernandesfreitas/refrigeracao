/**
 * Conexão ao vivo com o manifold Elitech LMG-10W: acha, conecta, manda os comandos de início
 * e entrega uma leitura por segundo. Não depende do plugin (recebe as funções do BLE), para testar sem celular.
 */
import type { ScanResult } from '@capacitor-community/bluetooth-le';
import type { Ble } from './captura';
import { MAC_PADRAO, nomeDeManifold } from './captura';
import { CARAC_COMANDOS, CARAC_LEITURAS, Montador, SERVICO, comandosIniciais, lerLeitura, type LeituraElitech } from './elitech';

export type EstadoAoVivo = 'parado' | 'procurando' | 'conectando' | 'iniciando' | 'lendo' | 'erro';

export interface SituacaoAoVivo {
  estado: EstadoAoVivo;
  leitura: LeituraElitech | null;
  /** Hora (ms) da última leitura. */
  quando: number | null;
  aparelho: string | null;
  erro: string | null;
  /** A conexão caiu e o app está tentando voltar sozinho. */
  reconectando: boolean;
}

/** Sem leitura nova por tanto tempo (ms) com a conexão "viva": o Bluetooth travou sem avisar; derruba e reconecta. */
export const SEM_LEITURA_MS = 6000;

const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const mesmoMac = (a: string, b: string) => a.replace(/[^0-9a-f]/gi, '').toUpperCase() === b.replace(/[^0-9a-f]/gi, '').toUpperCase();

export class ManifoldAoVivo {
  private s: SituacaoAoVivo = { estado: 'parado', leitura: null, quando: null, aparelho: null, erro: null, reconectando: false };
  private iniciado = false;
  private id: string | null = null;
  private vez = 0;
  /** O técnico tocou em Desconectar: não reconecta sozinho. */
  private parouManual = false;
  /** Já chegou leitura nesta conexão (só reconecta sozinho depois de ter funcionado). */
  private funcionou = false;
  /** Confere a cada 2 s se as leituras continuam chegando (a conexão pode travar sem avisar). */
  private vigia: ReturnType<typeof setInterval> | null = null;
  private montador = new Montador();

  constructor(
    private ble: Ble,
    private aoMudar: (s: SituacaoAoVivo) => void,
    private op: {
      agora?: () => Date;
      pausa?: (ms: number) => Promise<void>;
      tempoProcura?: number;
      /** Quanto tempo tenta reconectar sozinho depois de cair (ms). 0 desliga. */
      tempoReconectar?: number;
      /** Guarda o endereço do último manifold que funcionou, para conectar direto da próxima vez. */
      memoria?: { ler(): string | null; gravar(id: string): void };
    } = {},
  ) {}

  situacao(): SituacaoAoVivo { return { ...this.s }; }

  private lendo() { return this.s.estado === 'lendo'; }

  private mudar(p: Partial<SituacaoAoVivo>) {
    this.s = { ...this.s, ...p };
    this.aoMudar(this.situacao());
  }

  private pausa(ms: number) { return (this.op.pausa ?? espera)(ms); }

  /** Procura o manifold (o MAC conhecido ou um nome LMG/Elitech) por até alguns segundos. */
  private async procurar(vez: number): Promise<{ id: string; nome: string } | null> {
    let achado: { id: string; nome: string } | null = null;
    await this.ble.requestLEScan({ allowDuplicates: true }, (r: ScanResult) => {
      const nome = r.localName || r.device.name || '';
      if (!achado && (mesmoMac(r.device.deviceId, MAC_PADRAO) || nomeDeManifold(nome))) achado = { id: r.device.deviceId, nome: nome || r.device.deviceId };
    });
    const limite = this.op.tempoProcura ?? 15000;
    for (let t = 0; t < limite && !achado && vez === this.vez; t += 250) await this.pausa(250);
    try { await this.ble.stopLEScan(); } catch { /* já parou */ }
    return achado;
  }

  async conectar(auto = false): Promise<void> {
    if (this.s.estado !== 'parado' && this.s.estado !== 'erro') return;
    if (!auto) { this.parouManual = false; this.funcionou = false; this.mudar({ reconectando: false }); }
    const vez = ++this.vez;
    this.montador = new Montador();
    this.mudar({ estado: 'conectando', erro: null, leitura: null, quando: null });
    try {
      if (!this.iniciado) { await this.ble.initialize(); this.iniciado = true; }
      if (!(await this.ble.isEnabled())) await this.ble.requestEnable();
      // 1º: conecta direto no endereço conhecido. Funciona mesmo quando o manifold não anuncia
      // (por exemplo, ainda ligado ao AI Tools em segundo plano, que no Android divide a conexão).
      const conhecido = this.op.memoria?.ler() ?? MAC_PADRAO;
      let achado: { id: string; nome: string } | null = null;
      this.mudar({ estado: 'conectando', aparelho: 'LMG-10W' });
      try {
        await this.ble.connect(conhecido, () => this.caiu(vez), { timeout: 8000 });
        achado = { id: conhecido, nome: 'LMG-10W' };
      } catch {
        if (vez !== this.vez) return;
        // 2º: procura pelo anúncio (MAC ou nome LMG/Elitech) e conecta no que achar.
        this.mudar({ estado: 'procurando' });
        const visto = await this.procurar(vez);
        if (vez !== this.vez) return;
        if (!visto) {
          this.mudar({ estado: 'erro', erro: 'Manifold não encontrado. Confira se ele está ligado e com o Bluetooth ativo, chegue o celular perto e toque em Conectar de novo.' });
          return;
        }
        this.mudar({ estado: 'conectando', aparelho: visto.nome });
        await this.ble.connect(visto.id, () => this.caiu(vez), { timeout: 15000 });
        achado = visto;
      }
      this.id = achado.id;
      this.op.memoria?.gravar(achado.id);
      if (vez !== this.vez) { await this.desligarId(); return; }
      this.vigiar(vez);
      this.mudar({ estado: 'iniciando' });
      await this.ble.startNotifications(achado.id, SERVICO, CARAC_LEITURAS, (v) => this.chegou(vez, v));
      await this.pausa(1000);
      // Manda os comandos de início; sem leitura em ~6 s, manda de novo uma vez antes de desistir.
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        for (const c of comandosIniciais((this.op.agora ?? (() => new Date()))())) {
          if (vez !== this.vez) return;
          await this.ble.writeWithoutResponse(achado.id, SERVICO, CARAC_COMANDOS, new DataView(c.buffer, c.byteOffset, c.byteLength));
          await this.pausa(120);
        }
        for (let t = 0; t < 6000 && vez === this.vez && !this.lendo(); t += 250) await this.pausa(250);
        if (vez !== this.vez || this.lendo()) return;
      }
      await this.desligarId();
      this.vez++;
      this.mudar({ estado: 'erro', erro: 'O manifold conectou mas não mandou as leituras. Feche o AI Tools de vez (arraste para fora da lista de apps recentes) e toque em Conectar de novo.' });
    } catch (e) {
      if (vez !== this.vez) return;
      await this.desligarId();
      this.mudar({ estado: 'erro', erro: `Não deu para conectar: ${e instanceof Error ? e.message : String(e)}` });
    }
  }

  private chegou(vez: number, v: DataView) {
    if (vez !== this.vez) return;
    const pedaco = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    for (const q of this.montador.receber(pedaco)) {
      const l = lerLeitura(q);
      if (l) { this.funcionou = true; this.mudar({ estado: 'lendo', reconectando: false, leitura: l, quando: Date.now() }); }
    }
  }

  private caiu(vez: number) {
    if (vez !== this.vez) return;
    this.pararVigia();
    this.id = null;
    this.vez++;
    const limite = this.op.tempoReconectar ?? 600000;
    if (this.funcionou && !this.parouManual && limite > 0) {
      this.mudar({ estado: 'erro', erro: 'A conexão caiu. Reconectando…', reconectando: true });
      void this.reconectar(limite);
      return;
    }
    this.mudar({ estado: 'erro', erro: 'O manifold desconectou. Toque em Conectar de novo.' });
  }

  /**
   * Tenta voltar sozinho a cada ~3 s até o limite (conta também o tempo gasto em cada tentativa);
   * para se o técnico desconectar ou conectar à mão.
   */
  private async reconectar(limite: number) {
    for (let t = 0; t < limite; t += 3000) {
      await this.pausa(3000);
      if (this.parouManual || !this.s.reconectando) return;
      if (this.s.estado === 'erro') {
        const inicio = Date.now();
        await this.conectar(true);
        t += Date.now() - inicio;
      }
      if (this.lendo()) { this.mudar({ reconectando: false }); return; }
    }
    if (this.parouManual || this.lendo()) return;
    this.vez++;
    await this.desligarId();
    this.mudar({ estado: 'erro', reconectando: false, erro: 'O manifold desconectou e não voltou depois de várias tentativas. Confira se está ligado e perto, e toque em Conectar.' });
  }

  /** Confere a cada 2 s se as leituras continuam chegando; se pararem, derruba a conexão e reconecta. */
  private vigiar(vez: number) {
    this.pararVigia();
    this.vigia = setInterval(() => {
      if (vez !== this.vez) { this.pararVigia(); return; }
      if (this.lendo() && this.s.quando !== null && Date.now() - this.s.quando > SEM_LEITURA_MS) void this.perdeu(vez);
    }, 2000);
  }

  private pararVigia() {
    if (this.vigia) clearInterval(this.vigia);
    this.vigia = null;
  }

  /** A conexão ficou "viva" mas muda: trata como queda (reconecta sozinho) e solta o GATT antigo. */
  private async perdeu(vez: number) {
    if (vez !== this.vez) return;
    const id = this.id;
    this.caiu(vez);
    if (id) { try { await this.ble.disconnect(id); } catch { /* já caiu */ } }
  }

  private async desligarId() {
    const id = this.id;
    this.id = null;
    if (id) { try { await this.ble.disconnect(id); } catch { /* já caiu */ } }
  }

  async desconectar(): Promise<void> {
    this.parouManual = true;
    this.pararVigia();
    this.vez++;
    try { await this.ble.stopLEScan(); } catch { /* não estava procurando */ }
    await this.desligarId();
    this.mudar({ estado: 'parado', erro: null, reconectando: false });
  }
}
