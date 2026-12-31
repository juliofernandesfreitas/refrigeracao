/**
 * Diário da transmissão: por que ela parou. Separa os três trechos (instrumento → app, app funcionando, app → internet)
 * para não ser preciso adivinhar. Só horas e motivos: nenhuma leitura, cliente ou código do link.
 */
export interface Linha { em: number; texto: string }

const GUARDA = 200;
/** Parado mais que isto (ms) vira linha. A cada segundo há ao menos um passo do temporizador. */
const APP_PAROU_MS = 5000;
const SEM_LEITURA_MS = 6000;
const SEM_RESPOSTA_MS = 10_000;

const seg = (ms: number) => { const s = Math.round(ms / 1000); return s < 90 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };

export class Diario {
  private linhas: Linha[];
  private passo: number | null = null;
  private leitura: number | null = null;
  private resposta: number | null = null;
  private semLeitura = false;
  private semResposta = false;

  constructor(guardado: Linha[] = [], private gravar: (l: Linha[]) => void = () => undefined) { this.linhas = guardado.slice(-GUARDA); }

  ver(): readonly Linha[] { return this.linhas; }

  anotar(texto: string, em = Date.now()): void {
    this.linhas = [...this.linhas, { em, texto }].slice(-GUARDA);
    this.gravar(this.linhas);
  }

  comecou(em = Date.now()): void {
    this.passo = this.leitura = this.resposta = em;
    this.semLeitura = this.semResposta = false;
  }

  /** A cada volta do app, venha do temporizador ou de uma leitura. `ligado`: há instrumento em uso. */
  olhar(o: { nova: boolean; ligado: boolean }, em = Date.now()): void {
    if (this.passo === null) return;
    const parado = em - this.passo;
    this.passo = em;
    if (parado > APP_PAROU_MS) {
      this.anotar(`O Android segurou o app por ${seg(parado)}`, em);
      // Parado o app, os outros trechos não têm culpa por esse tempo.
      if (this.leitura !== null) this.leitura += parado;
      if (this.resposta !== null) this.resposta += parado;
    }
    if (o.nova || !o.ligado) {
      if (this.semLeitura && o.nova) this.anotar(`Leituras do Bluetooth voltaram depois de ${seg(em - this.leitura!)}`, em);
      this.semLeitura = false;
      this.leitura = em;
    } else if (!this.semLeitura && em - this.leitura! > SEM_LEITURA_MS) { this.semLeitura = true; this.anotar('Parou de chegar leitura do Bluetooth', em); }
    if (!this.semResposta && em - this.resposta! > SEM_RESPOSTA_MS + (o.ligado ? 0 : SEM_RESPOSTA_MS)) { this.semResposta = true; this.anotar('A internet parou de confirmar os envios', em); }
  }

  confirmou(em = Date.now()): void {
    if (this.semResposta) this.anotar(`A internet voltou depois de ${seg(em - this.resposta!)}`, em);
    this.semResposta = false;
    this.resposta = em;
  }

  parou(): void { this.passo = null; }
}

export const diarioEmTexto = (l: readonly Linha[]) => l.map((x) => `${new Date(x.em).toLocaleString('pt-BR').replace(',', '')}  ${x.texto}`).join('\n');
