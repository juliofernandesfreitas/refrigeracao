/**
 * Conexão ao vivo com o alicate OWON CMS061: acha, conecta, confere o modelo, recebe as leituras (~5 por segundo)
 * e manda as teclas. Não precisa de comando de início: as leituras vêm assim que o app assina FFF4.
 * Não depende do plugin (recebe as funções do BLE), para testar sem celular.
 */
import type { ScanResult } from '@capacitor-community/bluetooth-le';
import type { Ble } from './captura';
import type { EstadoAoVivo } from './manifoldAoVivo';
import {
  CARAC_APARELHO_ALICATE, CARAC_DADOS_ALICATE, CARAC_TECLAS_ALICATE, MODELO_CMS061, SERVICO_ALICATE,
  comandoTecla, lerQuadros, limparNome, nomeDeAlicate, nomeDoAnuncio, type LeituraAlicate,
} from './cms061';
import { canalCurto, textoDosCanais, type DadoBruto } from './registroAlicate';

/** Aparelho Bluetooth visto na procura, para o técnico escolher quando o nome do alicate foi trocado. */
export interface AparelhoPerto { id: string; nome: string; sinal: number }

export interface SituacaoAlicate {
  estado: EstadoAoVivo;
  leitura: LeituraAlicate | null;
  /** Hora (ms) da última leitura. */
  quando: number | null;
  erro: string | null;
  /** A conexão caiu e o app está tentando voltar sozinho. */
  reconectando: boolean;
  /** Aparelhos por perto na última procura: com nome primeiro, sinal mais forte antes. */
  aparelhos: AparelhoPerto[];
  /** O que falta liberar no celular para a procura funcionar. */
  falta: 'localizacao' | 'permissao' | null;
}

/** Sem leitura nova por tanto tempo (ms) com a conexão "viva": derruba e reconecta. */
export const SEM_LEITURA_ALICATE_MS = 5000;
/**
 * Procura muda por tanto tempo (ms) é refeita: a de outro instrumento, ao terminar, para a do alicate junto.
 * Só quando está muda, porque o Android ignora, sem avisar, quem começa mais de 5 procuras em 30 s.
 */
const REFAZER_PROCURA_MS = 5000;
/** Procura contínua do Android (SCAN_MODE_LOW_LATENCY): acha mais rápido, e só fica ligada enquanto procura. */
const PROCURA_RAPIDA = 2;

const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class AlicateAoVivo {
  private s: SituacaoAlicate = { estado: 'parado', leitura: null, quando: null, erro: null, reconectando: false, aparelhos: [], falta: null };
  private iniciado = false;
  private id: string | null = null;
  /** Muda a cada conexão, queda ou desconexão: o que é de uma tentativa antiga é ignorado. */
  private vez = 0;
  private parouManual = false;
  /** Já chegou leitura (só reconecta sozinho depois de ter funcionado). */
  private funcionou = false;
  private vigia: ReturnType<typeof setInterval> | null = null;
  /** Registro do Bluetooth: recebe tudo o que chega e o que o app manda. */
  private ouvinte: ((d: DadoBruto) => void) | null = null;
  /** Conexão em que os outros canais já foram assinados. */
  private vezOuvida = -1;

  constructor(
    private ble: Ble,
    private aoMudar: (s: SituacaoAlicate) => void,
    private op: {
      pausa?: (ms: number) => Promise<void>;
      tempoProcura?: number;
      /** Quanto tempo tenta reconectar sozinho depois de cair (ms). */
      tempoReconectar?: number;
      memoria?: { ler(): string | null; gravar(id: string): void };
    } = {},
  ) {}

  situacao(): SituacaoAlicate { return { ...this.s }; }

  private lendo() { return this.s.estado === 'lendo'; }
  private pausa(ms: number) { return (this.op.pausa ?? espera)(ms); }
  private mudar(p: Partial<SituacaoAlicate>) {
    this.s = { ...this.s, ...p };
    this.aoMudar(this.situacao());
  }

  private async procurar(vez: number): Promise<string | null> {
    let achado: string | null = null;
    let muda = 0;
    this.mudar({ aparelhos: [] });
    const limite = this.op.tempoProcura ?? 15000;
    // Sem Localização o Android não entrega nada: não adianta esperar o tempo todo.
    const semLocalizacao = !(await this.localizacaoLigada());
    for (let t = 0; t < (semLocalizacao && this.s.aparelhos.length === 0 ? REFAZER_PROCURA_MS : limite) && !achado && vez === this.vez; t += 250, muda += 250) {
      if (t === 0 || muda >= REFAZER_PROCURA_MS) {
        muda = 0;
        if (t > 0) { try { await this.ble.stopLEScan(); } catch { /* já parou */ } }
        await this.ble.requestLEScan({ allowDuplicates: true, scanMode: PROCURA_RAPIDA }, (r: ScanResult) => {
          if (vez !== this.vez) return;
          muda = 0;
          const nomes = [nomeDoAnuncio(r.rawAdvertisement), limparNome(r.localName ?? ''), limparNome(r.device.name ?? '')];
          this.anotar(r.device.deviceId, nomes.find((x) => x) ?? '', r.rssi ?? -127);
          if (!achado && nomes.some(nomeDeAlicate)) achado = r.device.deviceId;
        });
      }
      if (!achado) await this.pausa(250);
    }
    // Se o técnico escolheu na lista, quem para a procura é o escolher().
    if (vez === this.vez) { try { await this.ble.stopLEScan(); } catch { /* já parou */ } }
    return achado;
  }

  private async localizacaoLigada(): Promise<boolean> {
    try { return (await this.ble.localizacaoLigada?.()) ?? true; } catch { return true; }
  }

  /** Nenhum aparelho apareceu, nem de outra marca: o problema está no celular, não no alicate. */
  private async nadaPorPerto(vez: number) {
    const ligada = await this.localizacaoLigada();
    if (vez !== this.vez) return;
    this.mudar(ligada
      ? { estado: 'erro', erro: 'O celular não mostrou nenhum aparelho Bluetooth. Desligue e ligue o Bluetooth do celular, espere meio minuto e procure de novo. O alicate precisa estar com o símbolo do Bluetooth no visor (tecla Tab) e com o app iMeter fechado.' }
      : { estado: 'erro', falta: 'localizacao', erro: 'A Localização (GPS) do celular está desligada. Sem ela, o Android não mostra os aparelhos Bluetooth ao app. Ligue a Localização e procure de novo.' });
  }

  /** Guarda o aparelho visto; só avisa a tela quando aparece um novo ou quando chega o nome. */
  private anotar(id: string, nome: string, sinal: number) {
    const antes = this.s.aparelhos.find((x) => x.id === id);
    if (antes && (antes.nome || !nome)) return;
    const aparelhos = [...this.s.aparelhos.filter((x) => x.id !== id), { id, nome, sinal }]
      .sort((a, b) => Number(!a.nome) - Number(!b.nome) || b.sinal - a.sinal);
    this.mudar({ aparelhos });
  }

  /** Conecta direto no endereço escolhido na lista ou digitado, sem depender da procura (que pode estar no meio). */
  async escolher(id: string): Promise<void> {
    if (this.s.estado === 'procurando') {
      this.vez++;
      try { await this.ble.stopLEScan(); } catch { /* já parou */ }
      this.mudar({ estado: 'parado' });
    }
    await this.conectar(false, id);
  }

  /** Código do modelo em FFF2; null se o aparelho não deixar ler. */
  private async modelo(id: string): Promise<number | null> {
    try {
      const v = await this.ble.read(id, SERVICO_ALICATE, CARAC_APARELHO_ALICATE);
      return v.byteLength > 0 ? v.getUint8(0) : null;
    } catch { return null; }
  }

  async conectar(auto = false, escolhido: string | null = null): Promise<void> {
    if (this.s.estado !== 'parado' && this.s.estado !== 'erro') return;
    if (!auto) { this.parouManual = false; this.funcionou = false; this.mudar({ reconectando: false }); }
    const vez = ++this.vez;
    this.mudar({ estado: 'conectando', erro: null, leitura: null, quando: null, falta: null });
    try {
      if (!this.iniciado) { await this.ble.initialize(); this.iniciado = true; }
      if (!(await this.ble.isEnabled())) await this.ble.requestEnable();
      let id: string | null = escolhido ?? (this.op.memoria?.ler() || null);
      if (escolhido) {
        try { await this.ble.connect(escolhido, () => this.caiu(vez), { timeout: 15000 }); } catch {
          if (vez !== this.vez) return;
          this.id = escolhido; // para o falhar() soltar a tentativa
          await this.falhar(`O aparelho ${escolhido} não respondeu. Confira o endereço, se o símbolo do Bluetooth está no visor do alicate (tecla Tab) e se o app iMeter está fechado. Chegue o celular perto e tente de novo.`);
          return;
        }
        if (vez !== this.vez) { await this.soltar(escolhido); return; }
      } else if (id) {
        try { await this.ble.connect(id, () => this.caiu(vez), { timeout: 8000 }); } catch { id = null; }
        if (vez !== this.vez) { if (id) await this.soltar(id); return; }
      }
      if (!id) {
        this.mudar({ estado: 'procurando' });
        id = await this.procurar(vez);
        if (vez !== this.vez) return;
        if (!id) {
          if (this.s.aparelhos.length === 0) { await this.nadaPorPerto(vez); return; }
          this.mudar({ estado: 'erro', erro: 'Não reconheci o alicate pelo nome. Se o nome foi trocado, escolha o aparelho na lista em Aparelhos › Alicate. Se ele não estiver na lista, segure a tecla Tab até aparecer o Bluetooth no visor, feche o app iMeter e procure de novo.' });
          return;
        }
        this.mudar({ estado: 'conectando' });
        await this.ble.connect(id, () => this.caiu(vez), { timeout: 15000 });
        if (vez !== this.vez) { await this.soltar(id); return; }
      }
      this.id = id;
      this.mudar({ estado: 'iniciando' });
      const modelo = await this.modelo(id);
      if (vez !== this.vez) return;
      if (modelo !== null && modelo !== MODELO_CMS061) {
        this.op.memoria?.gravar('');
        await this.falhar(escolhido
          ? 'O aparelho escolhido não é o alicate CMS061. Escolha outro na lista.'
          : 'O aparelho encontrado não é o alicate CMS061. Desligue os outros medidores OWON por perto e toque em Conectar de novo.');
        return;
      }
      this.vigiar(vez);
      await this.ble.startNotifications(id, SERVICO_ALICATE, CARAC_DADOS_ALICATE, (v) => this.chegou(vez, v));
      for (let t = 0; t < 5000 && vez === this.vez && !this.lendo(); t += 250) await this.pausa(250);
      if (vez !== this.vez) return;
      // Só guarda o endereço de quem mandou leitura de alicate.
      if (this.lendo()) { this.op.memoria?.gravar(id); return; }
      await this.falhar('O alicate conectou mas não mandou as leituras. Feche o app iMeter de vez, desligue e ligue o alicate e toque em Conectar de novo.');
    } catch (e) {
      if (vez !== this.vez) return;
      if (/permission denied/i.test(e instanceof Error ? e.message : String(e))) {
        await this.falhar('Falta permissão para usar o Bluetooth. Nas permissões do app, libere Dispositivos por perto e Localização (com a opção Exata ligada) e procure de novo.');
        this.mudar({ falta: 'permissao' });
        return;
      }
      await this.falhar(`Não deu para conectar: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  private async falhar(erro: string) {
    this.vez++;
    this.pararVigia();
    await this.soltar(this.id);
    this.id = null;
    this.mudar({ estado: 'erro', erro });
  }

  private chegou(vez: number, v: DataView) {
    if (vez !== this.vez) return;
    const bytes = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    this.ouvinte?.({ de: 'alicate', canal: canalCurto(CARAC_DADOS_ALICATE), bytes: bytes.slice() });
    const l = lerQuadros(bytes).at(-1);
    if (!l) return;
    this.funcionou = true;
    this.mudar({ estado: 'lendo', reconectando: false, leitura: l, quando: Date.now() });
  }

  /** Aperta uma tecla do alicate. O estado na tela só muda quando o próprio alicate responde com a leitura nova. */
  async tecla(codigo: number): Promise<boolean> {
    if (!this.id || !this.lendo()) return false;
    const bytes = comandoTecla(codigo);
    try {
      await this.ble.write(this.id, SERVICO_ALICATE, CARAC_TECLAS_ALICATE, new DataView(bytes.buffer));
      this.ouvinte?.({ de: 'app', canal: canalCurto(CARAC_TECLAS_ALICATE), bytes });
      return true;
    } catch { return false; }
  }

  /**
   * Liga o registro e devolve os canais do alicate. Além das leituras, assina os outros canais que avisam sozinhos,
   * se houver: só escuta, não lê nem escreve em nenhum.
   */
  async ouvir(ouvinte: (d: DadoBruto) => void): Promise<string[]> {
    this.ouvinte = ouvinte;
    const id = this.id, vez = this.vez;
    if (!id || !this.lendo()) return [];
    let servicos: Awaited<ReturnType<Ble['getServices']>>;
    try { servicos = await this.ble.getServices(id); } catch { return []; }
    if (this.vezOuvida !== vez && vez === this.vez) {
      this.vezOuvida = vez;
      for (const s of servicos) for (const c of s.characteristics) {
        if (!(c.properties.notify || c.properties.indicate) || c.uuid.toLowerCase() === CARAC_DADOS_ALICATE) continue;
        try {
          await this.ble.startNotifications(id, s.uuid, c.uuid, (v) => {
            if (vez === this.vez) this.ouvinte?.({ de: 'alicate', canal: canalCurto(c.uuid), bytes: new Uint8Array(v.buffer, v.byteOffset, v.byteLength).slice() });
          });
        } catch { /* canal que não aceita: segue com os outros */ }
      }
    }
    return textoDosCanais(servicos);
  }

  pararDeOuvir() { this.ouvinte = null; }

  private caiu(vez: number) {
    if (vez !== this.vez) return;
    this.pararVigia();
    this.id = null;
    this.vez++;
    if (this.funcionou && !this.parouManual) {
      const jaTentando = this.s.reconectando;
      this.mudar({ estado: 'erro', erro: 'A conexão caiu. Reconectando…', reconectando: true });
      if (jaTentando) return; // caiu de novo no meio de uma tentativa: o laço que já roda continua
      void this.reconectar(this.op.tempoReconectar ?? 600_000);
      return;
    }
    this.mudar({ estado: 'erro', erro: 'O alicate desconectou. Toque em Conectar de novo.' });
  }

  /** Tenta voltar a cada ~3 s até o limite; para se o técnico conectar ou desconectar à mão. */
  private async reconectar(limite: number) {
    for (let t = 0; t < limite; t += 3000) {
      await this.pausa(3000);
      if (this.parouManual || !this.s.reconectando) return;
      if (this.s.estado === 'erro') {
        const inicio = Date.now();
        await this.conectar(true);
        t += Date.now() - inicio;
      }
      if (this.lendo()) return;
    }
    if (this.parouManual || this.lendo() || !this.s.reconectando) return;
    this.mudar({ reconectando: false });
    await this.falhar('O alicate desconectou e não voltou. Confira se está ligado e perto, e toque em Conectar.');
  }

  /** Confere a cada 2 s se as leituras continuam chegando; se pararem, solta a conexão e reconecta. */
  private vigiar(vez: number) {
    this.pararVigia();
    this.vigia = setInterval(() => {
      if (vez !== this.vez) { this.pararVigia(); return; }
      if (this.lendo() && this.s.quando !== null && Date.now() - this.s.quando > SEM_LEITURA_ALICATE_MS) {
        const id = this.id;
        this.caiu(vez);
        void this.soltar(id);
      }
    }, 2000);
  }

  private pararVigia() {
    if (this.vigia) clearInterval(this.vigia);
    this.vigia = null;
  }

  private async soltar(id: string | null) {
    if (id) { try { await this.ble.disconnect(id); } catch { /* já caiu */ } }
  }

  async desconectar(): Promise<void> {
    this.parouManual = true;
    this.pararVigia();
    this.vez++;
    if (this.s.estado === 'procurando') { try { await this.ble.stopLEScan(); } catch { /* não estava procurando */ } }
    const id = this.id;
    this.id = null;
    await this.soltar(id);
    this.mudar({ estado: 'parado', erro: null, reconectando: false, aparelhos: [], falta: null });
  }
}
