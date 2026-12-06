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
}

const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const mesmoMac = (a: string, b: string) => a.replace(/[^0-9a-f]/gi, '').toUpperCase() === b.replace(/[^0-9a-f]/gi, '').toUpperCase();

export class ManifoldAoVivo {
  private s: SituacaoAoVivo = { estado: 'parado', leitura: null, quando: null, aparelho: null, erro: null };
  private iniciado = false;
  private id: string | null = null;
  private vez = 0;
  private montador = new Montador();

  constructor(
    private ble: Ble,
    private aoMudar: (s: SituacaoAoVivo) => void,
    private op: { agora?: () => Date; pausa?: (ms: number) => Promise<void>; tempoProcura?: number } = {},
  ) {}

  situacao(): SituacaoAoVivo { return { ...this.s }; }

  private mudar(p: Partial<SituacaoAoVivo>) {
    this.s = { ...this.s, ...p };
    this.aoMudar(this.situacao());
  }

  private pausa(ms: number) { return (this.op.pausa ?? espera)(ms); }

  /** Procura o manifold (o MAC conhecido ou um nome LMG/Elitech) por até alguns segundos. */
  private async procurar(vez: number): Promise<{ id: string; nome: string } | null> {
    let achado: { id: string; nome: string } | null = null;
    await this.ble.requestLEScan({ allowDuplicates: false }, (r: ScanResult) => {
      const nome = r.localName || r.device.name || '';
      if (!achado && (mesmoMac(r.device.deviceId, MAC_PADRAO) || nomeDeManifold(nome))) achado = { id: r.device.deviceId, nome: nome || r.device.deviceId };
    });
    const limite = this.op.tempoProcura ?? 15000;
    for (let t = 0; t < limite && !achado && vez === this.vez; t += 250) await this.pausa(250);
    try { await this.ble.stopLEScan(); } catch { /* já parou */ }
    return achado;
  }

  async conectar(): Promise<void> {
    if (this.s.estado !== 'parado' && this.s.estado !== 'erro') return;
    const vez = ++this.vez;
    this.montador = new Montador();
    this.mudar({ estado: 'procurando', erro: null, leitura: null, quando: null });
    try {
      if (!this.iniciado) { await this.ble.initialize(); this.iniciado = true; }
      if (!(await this.ble.isEnabled())) await this.ble.requestEnable();
      const achado = await this.procurar(vez);
      if (vez !== this.vez) return;
      if (!achado) {
        this.mudar({ estado: 'erro', erro: 'Manifold não encontrado. Ligue o manifold, feche o AI Tools e chegue o celular perto.' });
        return;
      }
      this.mudar({ estado: 'conectando', aparelho: achado.nome });
      await this.ble.connect(achado.id, () => this.caiu(vez), { timeout: 15000 });
      this.id = achado.id;
      if (vez !== this.vez) { await this.desligarId(); return; }
      this.mudar({ estado: 'iniciando' });
      await this.ble.startNotifications(achado.id, SERVICO, CARAC_LEITURAS, (v) => this.chegou(vez, v));
      await this.pausa(1000);
      for (const c of comandosIniciais((this.op.agora ?? (() => new Date()))())) {
        if (vez !== this.vez) return;
        await this.ble.writeWithoutResponse(achado.id, SERVICO, CARAC_COMANDOS, new DataView(c.buffer, c.byteOffset, c.byteLength));
        await this.pausa(120);
      }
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
      if (l) this.mudar({ estado: 'lendo', leitura: l, quando: Date.now() });
    }
  }

  private caiu(vez: number) {
    if (vez !== this.vez) return;
    this.id = null;
    this.vez++;
    this.mudar({ estado: 'erro', erro: 'O manifold desconectou. Toque em Conectar de novo.' });
  }

  private async desligarId() {
    const id = this.id;
    this.id = null;
    if (id) { try { await this.ble.disconnect(id); } catch { /* já caiu */ } }
  }

  async desconectar(): Promise<void> {
    this.vez++;
    try { await this.ble.stopLEScan(); } catch { /* não estava procurando */ }
    await this.desligarId();
    this.mudar({ estado: 'parado', erro: null });
  }
}
