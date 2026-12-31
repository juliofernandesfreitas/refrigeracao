/**
 * Sessão de transmissão no celular do técnico: abre, manda a última leitura e encerra apagando tudo do servidor.
 * Não conhece o Firebase nem o Bluetooth (recebe os dois), para testar sem rede.
 */
import { novoCodigo } from './link';

/** O servidor recusou pelas regras (conta não autorizada, sessão encerrada ou leitura velha). */
export class Recusado extends Error {}

export interface Servidor {
  /** Entra com a conta anônima deste celular e liga a conexão. nova = pode criar a conta se não houver. */
  entrar(nova: boolean): Promise<string>;
  /** Avisa já e a cada mudança. Quando avisa true, a hora do servidor já foi acertada. */
  ouvirConexao(f: (conectado: boolean) => void): () => void;
  /** Hora do servidor (ms). */
  agora(): number;
  criar(codigo: string, s: { dono: string; expira: number }): Promise<void>;
  mandar(codigo: string, l: { em: number; json: string }): Promise<void>;
  /** Só termina com a confirmação do servidor: sem internet, espera por ela. */
  apagar(codigo: string): Promise<void>;
  /** Larga a conexão e abre outra já. Com a tela apagada, o Firebase esperaria até 5 minutos para tentar de novo. */
  reconectar(): void;
  desligar(): void;
}

export type Fase = 'parada' | 'abrindo' | 'ativa' | 'encerrando';
export interface EstadoTransmissao {
  fase: Fase;
  codigo: string | null;
  /** Fim do prazo (ms, hora do servidor). */
  expira: number | null;
  conectado: boolean;
  /** Hora (ms, deste celular) do último envio confirmado. */
  enviadoEm: number | null;
  aviso: string | null;
  erro: string | null;
  /** Conta deste celular, quando o servidor diz que ela não está autorizada. */
  contaRecusada: string | null;
}
const PARADA: EstadoTransmissao = { fase: 'parada', codigo: null, expira: null, conectado: false, enviadoEm: null, aviso: null, erro: null, contaRecusada: null };

/** O banco também recusa mais que a maior (servidor/regras.json). */
export const HORAS = [1, 4, 12] as const;
/** Menor intervalo entre envios: cada medição nova sai na hora, até umas duas por segundo. */
const ENVIO_MS = 450;
/** Sem medição nova, repete o pacote de vez em quando (instrumento reconectando, por exemplo). */
const REPETIR_MS = 2000;
/** Envios sem resposta ao mesmo tempo. Esperar a confirmação de cada um somava a demora da rede ao atraso; sem limite, a rede ruim faria fila. */
const SEM_RESPOSTA = 8;
/** Conexão que parece viva mas não responde há tanto tempo está morta (troca de Wi-Fi para 4G, por exemplo). */
const MUDA_MS = 8000;
const RELIGAR_MS = 8000;
/** Sem instrumento ligado: só para o visitante saber que o celular do técnico segue no ar. */
const VIDA_MS = 10_000;
const LIMITE_MS = 15_000;
const TENTAR_DE_NOVO_MS = 5000;

interface Guardada { codigo: string; expira: number; encerrar: boolean }
export interface Memoria { ler(): string | null; gravar(s: string | null): void }

function lerGuardada(s: string | null): Guardada | null {
  try {
    const x = JSON.parse(s ?? 'null') as Guardada | null;
    return x && typeof x.codigo === 'string' && typeof x.expira === 'number' ? { codigo: x.codigo, expira: x.expira, encerrar: x.encerrar === true } : null;
  } catch { return null; }
}

const noPrazo = <T>(p: Promise<T>, ms: number): Promise<T> => new Promise((ok, falha) => {
  const t = setTimeout(() => falha(new Error('Sem resposta do servidor.')), ms);
  p.then((x) => { clearTimeout(t); ok(x); }, (e) => { clearTimeout(t); falha(e); });
});
const horario = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export class Transmissao {
  private s: EstadoTransmissao = PARADA;
  private servidor: Servidor | null = null;
  private pararConexao: (() => void) | null = null;
  private ultimoEnvio = 0;
  /** Hora em que saiu cada envio ainda sem resposta. */
  private semResposta = new Set<{ saiu: number }>();
  private religouEm = 0;
  private recusas = 0;

  constructor(private op: {
    /** Carrega o servidor só quando precisa. */
    servidor: () => Promise<Servidor>;
    /** O pacote de agora, em texto, e se há instrumento ligado. */
    pacote: () => { json: string; ligado: boolean };
    memoria: Memoria;
    aoMudar: (s: EstadoTransmissao) => void;
    /** Para o diário: o servidor confirmou um envio; a conexão foi religada. */
    aoConfirmar?: () => void;
    aoReligar?: (motivo: 'caiu' | 'muda') => void;
    limite?: number;
    tentarDeNovo?: number;
  }) {}

  estado(): EstadoTransmissao { return this.s; }
  private mudar(p: Partial<EstadoTransmissao>) { this.s = { ...this.s, ...p }; this.op.aoMudar(this.s); }
  private guardar(g: Guardada | null) { this.op.memoria.gravar(g ? JSON.stringify(g) : null); }

  private async ligar(nova: boolean): Promise<{ srv: Servidor; conta: string }> {
    const srv = this.servidor ??= await this.op.servidor();
    const conta = await srv.entrar(nova);
    this.pararConexao ??= srv.ouvirConexao((conectado) => { this.mudar({ conectado }); if (conectado) this.passo(); });
    return { srv, conta };
  }

  private async esperarConexao(srv: Servidor): Promise<void> {
    let parar: (() => void) | undefined;
    try {
      await noPrazo(new Promise<void>((ok) => { parar = srv.ouvirConexao((c) => { if (c) ok(); }); }), this.op.limite ?? LIMITE_MS);
    } finally { parar?.(); }
  }

  private acabou(p: Partial<EstadoTransmissao>) {
    this.pararConexao?.();
    this.pararConexao = null;
    this.servidor?.desligar();
    this.ultimoEnvio = 0;
    this.recusas = 0;
    this.semResposta.clear();
    this.mudar({ ...PARADA, ...p });
  }

  async iniciar(horas: number): Promise<void> {
    if (this.s.fase !== 'parada') return;
    this.mudar({ ...PARADA, fase: 'abrindo' });
    let conta: string;
    let srv: Servidor;
    try {
      ({ srv, conta } = await noPrazo(this.ligar(true), this.op.limite ?? LIMITE_MS));
      await this.esperarConexao(srv);
    } catch (e) {
      this.acabou({ erro: e instanceof Recusado ? e.message : 'Não deu para falar com o servidor. Confira a internet deste celular e tente de novo.' });
      return;
    }
    const codigo = novoCodigo();
    const expira = srv.agora() + horas * 3600_000;
    // Guarda antes de criar: se a resposta se perder ou o app fechar agora, a sessão ainda é apagada depois.
    this.guardar({ codigo, expira, encerrar: false });
    this.mudar({ codigo, expira });
    try {
      await noPrazo(srv.criar(codigo, { dono: conta, expira }), this.op.limite ?? LIMITE_MS);
    } catch (e) {
      if (e instanceof Recusado) {
        this.guardar(null);
        this.acabou({ erro: 'O servidor recusou: este celular ainda não está autorizado a transmitir.', contaRecusada: conta });
      } else {
        await this.encerrar('A transmissão não abriu: o servidor não respondeu a tempo.');
      }
      return;
    }
    this.mudar({ fase: 'ativa' });
    this.passo();
  }

  /** Ao abrir o app: continua a transmissão que estava no ar, ou termina de apagar a que venceu ou foi encerrada. */
  async retomar(): Promise<void> {
    const g = lerGuardada(this.op.memoria.ler());
    if (!g || this.s.fase !== 'parada') return;
    this.mudar({ ...PARADA, fase: 'ativa', codigo: g.codigo, expira: g.expira });
    if (g.encerrar || Date.now() >= g.expira) { await this.encerrar(); return; }
    try { await this.ligar(false); } catch {
      this.guardar(null);
      this.acabou({ erro: `Não deu para retomar a transmissão. O link antigo para sozinho às ${horario(g.expira)}.` });
      return;
    }
    this.passo();
  }

  /** Apaga a sessão. Só diz "encerrada" com a confirmação do servidor; até lá, continua tentando. */
  async encerrar(motivo?: string): Promise<void> {
    const { codigo, expira, fase } = this.s;
    if (!codigo || expira === null || fase === 'parada' || fase === 'encerrando') return;
    this.guardar({ codigo, expira, encerrar: true });
    this.mudar({ fase: 'encerrando', aviso: null, erro: null });
    for (;;) {
      try {
        const { srv } = await this.ligar(false);
        await srv.apagar(codigo);
        this.guardar(null);
        this.acabou(motivo ? { erro: motivo } : { aviso: 'Transmissão encerrada. O link não abre mais.' });
        return;
      } catch (e) {
        if (e instanceof Recusado) {
          this.guardar(null);
          this.acabou({ erro: `O servidor recusou o encerramento. O link para sozinho às ${horario(expira)}.` });
          return;
        }
        await new Promise((ok) => setTimeout(ok, this.op.tentarDeNovo ?? TENTAR_DE_NOVO_MS));
      }
    }
  }

  /** Religa a conexão que caiu ou emudeceu. Chamado pelas leituras do Bluetooth, que chegam mesmo com a tela apagada. */
  private vigiar(srv: Servidor, agora: number): void {
    const maisVelho = Math.min(...[...this.semResposta].map((x) => x.saiu));
    const muda = this.s.conectado && agora - maisVelho > MUDA_MS;
    if ((this.s.conectado && !muda) || agora - this.religouEm < RELIGAR_MS) return;
    this.religouEm = agora;
    // Os que estavam no ar são da conexão velha: a resposta deles não diz nada da nova.
    this.semResposta.clear();
    this.op.aoReligar?.(muda ? 'muda' : 'caiu');
    srv.reconectar();
  }

  /** Chamado a cada medição nova e a cada segundo: manda só a última. Sem conexão ou com a rede entupida, pula em vez de guardar em fila. */
  passo(nova = false): void {
    const srv = this.servidor;
    const { fase, codigo, expira, conectado } = this.s;
    if (fase !== 'ativa' || !codigo || expira === null) return;
    // Sem conexão a hora do servidor pode não estar acertada, mas o prazo vale assim mesmo.
    if ((srv?.agora() ?? Date.now()) >= expira) { void this.encerrar(); return; }
    if (!srv) return;
    const agora = Date.now();
    this.vigiar(srv, agora);
    if (!conectado || this.semResposta.size >= SEM_RESPOSTA) return;
    const { json, ligado } = this.op.pacote();
    if (agora - this.ultimoEnvio < (!ligado ? VIDA_MS : nova ? ENVIO_MS : REPETIR_MS) - 50) return;
    this.ultimoEnvio = agora;
    const envio = { saiu: agora };
    this.semResposta.add(envio);
    srv.mandar(codigo, { em: srv.agora(), json }).then(
      () => { this.recusas = 0; this.op.aoConfirmar?.(); if (this.s.fase === 'ativa') this.mudar({ enviadoEm: Date.now() }); },
      (e) => {
        // Recusa que demorou é de leitura que ficou presa numa queda e envelheceu: não diz nada da sessão.
        // Três seguidas de leituras frescas: a sessão não vale mais.
        if (Date.now() - envio.saiu > MUDA_MS) return;
        if (e instanceof Recusado && this.s.fase === 'ativa' && ++this.recusas >= 3) void this.encerrar('O servidor parou de aceitar as leituras. A transmissão foi encerrada.');
      },
    ).finally(() => { this.semResposta.delete(envio); });
  }
}
