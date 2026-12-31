/**
 * Conexão ao vivo com o vacuômetro testo 552: acha, conecta, manda os comandos de início
 * (os mesmos bytes do testo Smart) e entrega as leituras a cada ~0,5 s.
 * Não depende do plugin (recebe as funções do BLE), para testar sem celular.
 */
import type { ScanResult } from '@capacitor-community/bluetooth-le';
import type { Ble } from './captura';
import type { EstadoAoVivo } from './manifoldAoVivo';
import {
  CARAC_COMANDOS_TESTO, CARAC_DADOS_TESTO, LEITURA_TESTO_VAZIA, MAC_TESTO, MontadorTesto, SERVICO_TESTO,
  comandoFimTesto, comandosIniciaisTesto, emPedacos, lerMedidaTesto, nomeDeVacuometro, somarMedida, type LeituraTesto,
} from './testo552';

export interface SituacaoVacuometro {
  estado: EstadoAoVivo;
  leitura: LeituraTesto | null;
  /** Hora (ms) da última leitura. */
  quando: number | null;
  /** Hora (ms) da última pressão: as temperaturas chegam à parte e não fazem a pressão ser nova. */
  quandoVacuo: number | null;
  aparelho: string | null;
  erro: string | null;
  /** A conexão caiu e o app está tentando voltar sozinho. */
  reconectando: boolean;
}

/** Sem leitura nova por tanto tempo (ms) com a conexão "viva": o Bluetooth travou sem avisar; derruba e reconecta. */
export const SEM_LEITURA_MS = 5000;

const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const mesmoMac = (a: string, b: string) => a.replace(/[^0-9a-f]/gi, '').toUpperCase() === b.replace(/[^0-9a-f]/gi, '').toUpperCase();

export class VacuometroAoVivo {
  private s: SituacaoVacuometro = { estado: 'parado', leitura: null, quando: null, quandoVacuo: null, aparelho: null, erro: null, reconectando: false };
  private iniciado = false;
  private id: string | null = null;
  private vez = 0;
  /** O técnico tocou em Desconectar: não reconecta sozinho. */
  private parouManual = false;
  /** Já chegou leitura nesta conexão (só reconecta sozinho depois de ter funcionado). */
  private funcionou = false;
  /** Confere a cada 2 s se as leituras continuam chegando (a conexão pode travar sem avisar). */
  private vigia: ReturnType<typeof setInterval> | null = null;
  private montador = new MontadorTesto();
  private acumulada: LeituraTesto = LEITURA_TESTO_VAZIA;
  /** Último seq confirmado pelo 552 (resposta tipo 0x07). */
  private confirmado = -1;

  constructor(
    private ble: Ble,
    private aoMudar: (s: SituacaoVacuometro) => void,
    private op: {
      pausa?: (ms: number) => Promise<void>;
      tempoProcura?: number;
      /** Quanto tempo tenta reconectar sozinho depois de cair (ms). 0 desliga. */
      tempoReconectar?: number;
      memoria?: { ler(): string | null; gravar(id: string): void };
    } = {},
  ) {}

  situacao(): SituacaoVacuometro { return { ...this.s }; }

  private lendo() { return this.s.estado === 'lendo'; }

  private mudar(p: Partial<SituacaoVacuometro>) {
    this.s = { ...this.s, ...p };
    this.aoMudar(this.situacao());
  }

  private pausa(ms: number) { return (this.op.pausa ?? espera)(ms); }

  private async procurar(vez: number): Promise<{ id: string; nome: string } | null> {
    let achado: { id: string; nome: string } | null = null;
    await this.ble.requestLEScan({ allowDuplicates: true }, (r: ScanResult) => {
      const nome = r.localName || r.device.name || '';
      if (!achado && (mesmoMac(r.device.deviceId, MAC_TESTO) || nomeDeVacuometro(nome))) achado = { id: r.device.deviceId, nome: nome || r.device.deviceId };
    });
    const limite = this.op.tempoProcura ?? 15000;
    for (let t = 0; t < limite && !achado && vez === this.vez; t += 250) await this.pausa(250);
    try { await this.ble.stopLEScan(); } catch { /* já parou */ }
    return achado;
  }

  /** Manda um quadro em pedaços de 20 bytes e espera a confirmação do 552 (até 1,5 s). */
  private async enviar(id: string, q: Uint8Array, vez: number) {
    for (const p of emPedacos(q)) {
      if (vez !== this.vez) return;
      await this.ble.write(id, SERVICO_TESTO, CARAC_COMANDOS_TESTO, new DataView(p.buffer, p.byteOffset, p.byteLength));
    }
    const seq = q[1];
    for (let t = 0; t < 1500 && vez === this.vez && this.confirmado !== seq; t += 50) await this.pausa(50);
  }

  async conectar(auto = false): Promise<void> {
    if (this.s.estado !== 'parado' && this.s.estado !== 'erro') return;
    if (!auto) { this.parouManual = false; this.funcionou = false; this.mudar({ reconectando: false }); }
    const vez = ++this.vez;
    this.montador = new MontadorTesto();
    this.acumulada = LEITURA_TESTO_VAZIA;
    this.confirmado = -1;
    this.mudar({ estado: 'conectando', erro: null, leitura: null, quando: null, quandoVacuo: null, aparelho: 'testo 552' });
    try {
      if (!this.iniciado) { await this.ble.initialize(); this.iniciado = true; }
      if (!(await this.ble.isEnabled())) await this.ble.requestEnable();
      // 1º direto no endereço conhecido; 2º procura pelo anúncio ("T552 SN:…").
      const conhecido = this.op.memoria?.ler() ?? MAC_TESTO;
      let achado: { id: string; nome: string } | null = null;
      try {
        await this.ble.connect(conhecido, () => this.caiu(vez), { timeout: 8000 });
        achado = { id: conhecido, nome: 'testo 552' };
      } catch {
        if (vez !== this.vez) return;
        this.mudar({ estado: 'procurando' });
        const visto = await this.procurar(vez);
        if (vez !== this.vez) return;
        if (!visto) {
          this.mudar({ estado: 'erro', erro: 'Vacuômetro não encontrado. Ligue o testo 552 com o Bluetooth ativo, feche o app testo Smart e toque em Conectar de novo.' });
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
      await this.ble.startNotifications(achado.id, SERVICO_TESTO, CARAC_DADOS_TESTO, (v) => this.chegou(vez, v));
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        for (const c of comandosIniciaisTesto()) {
          if (vez !== this.vez) return;
          await this.enviar(achado.id, c, vez);
        }
        for (let t = 0; t < 5000 && vez === this.vez && !this.lendo(); t += 250) await this.pausa(250);
        if (vez !== this.vez || this.lendo()) return;
      }
      await this.desligarId();
      this.vez++;
      this.mudar({ estado: 'erro', erro: 'O vacuômetro conectou mas não mandou as leituras. Feche o app testo Smart de vez e toque em Conectar de novo.' });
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
      if (q.tipo === 0x07) { this.confirmado = q.seq; continue; }
      const m = lerMedidaTesto(q);
      if (!m) continue;
      const nova = somarMedida(this.acumulada, m);
      if (!nova) continue;
      this.acumulada = nova;
      // Uma atualização por ciclo: na pressão (a medida principal) e no ΔT (último do ciclo).
      if (m.nome === 'VacuumPressure' || m.nome === 'DifferentialTemperature' || !this.lendo()) {
        this.funcionou = true;
        const agora = Date.now();
        this.mudar({ estado: 'lendo', reconectando: false, leitura: { ...nova }, quando: agora, ...(m.nome === 'VacuumPressure' && { quandoVacuo: agora }) });
      }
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
    this.mudar({ estado: 'erro', erro: 'O vacuômetro desconectou. Toque em Conectar de novo.' });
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
    this.mudar({ estado: 'erro', reconectando: false, erro: 'O vacuômetro desconectou e não voltou depois de várias tentativas. Confira se está ligado e perto, e toque em Conectar.' });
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
    const id = this.id;
    this.vez++;
    try { await this.ble.stopLEScan(); } catch { /* não estava procurando */ }
    if (id) {
      // Avisa o 552 que acabou, como o testo Smart faz; se falhar, desliga mesmo assim.
      try { for (const p of emPedacos(comandoFimTesto(8))) await this.ble.write(id, SERVICO_TESTO, CARAC_COMANDOS_TESTO, new DataView(p.buffer)); } catch { /* sem resposta */ }
    }
    await this.desligarId();
    this.mudar({ estado: 'parado', erro: null, reconectando: false });
  }
}
