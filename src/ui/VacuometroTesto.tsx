/**
 * Vacuômetro testo 552 ao vivo pelo Bluetooth: as 4 leituras do testo Smart (pressão em mícrons,
 * temperatura do ar, temperatura de evaporação da água e ΔT) e a bateria, a cada meio segundo.
 */
import { useEffect, useState } from 'preact/hooks';
import { VacuometroAoVivo, type SituacaoVacuometro } from '../bluetooth/vacuometroAoVivo';
import { ble, temBluetooth } from '../bluetooth/plugin';
import { leiturasDeFora, pararLeiturasDeFora, podeUsarOsProprios } from '../bluetooth/origem';
import { fmt } from './campos';
import { CENTRO, caminhoArco, pontoArco } from './mostrador';
import { Icone } from './comp/Icone';
import { telaAcesa } from './telaAcesa';

const CHAVE_VACUOMETRO = 'refrigeracao.vacuometro.v1';

/** Meta usual de vácuo antes do teste de decaimento. */
export const META_MICRONS = 500;
/** O 552 mede até 20.000 mícrons; acima disso marca fora de faixa. */
const FUNDO_MICRONS = 20000;

let conexao: VacuometroAoVivo | null = null;
const ouvintes = new Set<(s: SituacaoVacuometro) => void>();
/** Menor pressão desde que conectou (mícrons). */
let menor: number | null = null;
let estadoAnterior: SituacaoVacuometro['estado'] = 'parado';

function aoMudar(s: SituacaoVacuometro) {
  if ((estadoAnterior === 'parado' || estadoAnterior === 'erro') && s.estado !== 'parado' && s.estado !== 'erro' && !s.reconectando) menor = null;
  telaAcesa('vacuometro', s.estado === 'lendo' || s.reconectando);
  estadoAnterior = s.estado;
  const m = s.leitura?.microns;
  if (s.estado === 'lendo' && m != null) menor = menor === null ? m : Math.min(menor, m);
  ouvintes.forEach((f) => f(s));
}

/** Leitura que chega de outro celular, no lugar da do Bluetooth; null = vale a deste celular. */
let deFora: SituacaoVacuometro | null = null;
export function vacuometroDeFora(s: SituacaoVacuometro | null): void { deFora = s; aoMudar(situacaoAtual()); }
const situacaoAtual = (): SituacaoVacuometro => deFora ?? vacuometro().situacao();

function vacuometro(): VacuometroAoVivo {
  conexao ??= new VacuometroAoVivo(ble, (s) => { if (!deFora) aoMudar(s); }, {
    memoria: {
      ler: () => { try { return localStorage.getItem(CHAVE_VACUOMETRO); } catch { return null; } },
      gravar: (id) => { try { localStorage.setItem(CHAVE_VACUOMETRO, id); } catch { /* sem espaço */ } },
    },
  });
  return conexao;
}

let desconectouAMao = false;
let jaTentouAoAbrir = false;

export async function conectarVacuometro(): Promise<void> { if (!(await podeUsarOsProprios())) return; desconectouAMao = false; return vacuometro().conectar(); }
export async function desconectarVacuometro(): Promise<void> { if (deFora) { pararLeiturasDeFora(); return; } desconectouAMao = true; return vacuometro().desconectar(); }
export function vacuometroConhecido(): boolean { try { return !!localStorage.getItem(CHAVE_VACUOMETRO); } catch { return false; } }

/** Ao abrir a tela: conecta sozinho no testo 552 que já funcionou antes; se não achar, volta quieto. */
export function conectarVacuometroAoAbrir(): Promise<void> {
  const v = vacuometro();
  if (leiturasDeFora() || jaTentouAoAbrir || desconectouAMao || !vacuometroConhecido() || v.situacao().estado !== 'parado') return Promise.resolve();
  jaTentouAoAbrir = true;
  return v.conectar().then(() => {
    const s = v.situacao();
    if (s.estado === 'erro' && !s.reconectando && !desconectouAMao) void v.desconectar();
  });
}

/** Recebe cada mudança do vacuômetro mesmo com a tela fechada (ex.: o cronômetro de vácuo). Devolve a função que para. */
export function ouvirVacuometro(f: (s: SituacaoVacuometro) => void): () => void {
  ouvintes.add(f);
  return () => { ouvintes.delete(f); };
}

/** Situação agora (sem assinar as mudanças). */
export function situacaoVacuometro(): SituacaoVacuometro { return situacaoAtual(); }

export function useVacuometro(): SituacaoVacuometro {
  const [s, setS] = useState(situacaoAtual);
  useEffect(() => {
    ouvintes.add(setS);
    setS(situacaoAtual());
    return () => { ouvintes.delete(setS); };
  }, []);
  return s;
}

/** Fração no arco em escala logarítmica (10 a 20.000 mícrons), como se lê vácuo. */
export function fracaoMicrons(m: number): number {
  const a = Math.log10(10), b = Math.log10(FUNDO_MICRONS);
  return Math.min(1, Math.max(0, (Math.log10(Math.max(m, 10)) - a) / (b - a)));
}

/** Mícrons sem casas, com ponto de milhar como no testo Smart (1.090). */
export const fmtMicrons = (m: number | null) => (m === null ? '—' : Math.round(m).toLocaleString('pt-BR'));

const TEXTO_ESTADO: Record<SituacaoVacuometro['estado'], string> = {
  parado: 'Desconectado',
  procurando: 'Procurando o testo 552…',
  conectando: 'Conectando ao testo 552…',
  iniciando: 'Pedindo as leituras…',
  lendo: 'Ao vivo',
  erro: '',
};

export function VacuometroTesto() {
  const s = useVacuometro();

  if (!temBluetooth()) {
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">O vacuômetro precisa do app com Bluetooth</h2>
        <p class="nota">Instale o APK 0.1.40 ou mais novo para ler o testo 552 pelo Bluetooth.</p>
      </section>
    );
  }

  const l = s.leitura;
  const ocupado = s.reconectando || s.estado === 'procurando' || s.estado === 'conectando' || s.estado === 'iniciando';
  if (s.estado !== 'lendo' || !l) {
    return (
      <section class="cartao pm-conectar">
        {ocupado
          ? <p class="foto-estado" role="status"><span class="girando" aria-hidden="true" />{s.reconectando ? 'A conexão caiu. Reconectando ao testo 552…' : TEXTO_ESTADO[s.estado]}</p>
          : (
            <>
              {s.erro && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{s.erro}</p>}
              <p class="nota">Ligue o testo 552 e toque em Conectar. O app mostra a pressão de vácuo, a temperatura do ar, a temperatura de evaporação da água e o ΔT a cada meio segundo. Feche o app testo Smart antes: o vacuômetro conversa com um aplicativo por vez.</p>
              <button type="button" class="botao botao-principal" onClick={() => void conectarVacuometro()}><Icone nome="bluetooth" />Conectar ao testo 552</button>
            </>
          )}
      </section>
    );
  }

  const m = l.microns;
  const f = m === null ? 1 : fracaoMicrons(m);
  const ponta = pontoArco(f, 36);
  const fMeta = fracaoMicrons(META_MICRONS);
  const atingiu = m !== null && m <= META_MICRONS;
  const ferve = l.deltaT !== null && l.deltaT < 0;
  return (
    <section class="painel-resultado pm vac" aria-label="Vacuômetro testo 552 ao vivo">
      <div class="pm-topo">
        <p class="bt-ao-vivo pm-status" role="status"><span class="bt-ponto" aria-hidden="true" />Ao vivo · {s.aparelho ?? 'testo 552'}</p>
        {l.bateria !== null && <span class="pm-fluido">Bateria {fmt(l.bateria, 0)}%</span>}
      </div>

      <div class={`pm-mostrador vac-mostrador ${atingiu ? 'vac-ok' : ''}`} role="group"
        aria-label={`Pressão de vácuo: ${m === null ? 'acima de 20.000 mícrons' : `${fmtMicrons(m)} mícrons`}`}>
        <svg class="pm-arco" viewBox="10 4 100 62" aria-hidden="true">
          <path d={caminhoArco(0, 1)} class="pm-trilho" />
          <path d={caminhoArco(0, fMeta)} class="vac-meta" />
          <line x1={CENTRO.x} y1={CENTRO.y} x2={ponta.x.toFixed(2)} y2={ponta.y.toFixed(2)} class="pm-ponteiro" />
          <circle cx={CENTRO.x} cy={CENTRO.y} r="5" class="pm-eixo" />
          <text x="16" y="65" class="pm-escala">10</text>
          <text x="104" y="65" class="pm-escala" text-anchor="end">20.000</text>
        </svg>
        <span class="pm-nome">Pressão</span>
        <span class="pm-valor vac-valor">{m === null ? '> 20.000' : fmtMicrons(m)}<small> mícrons</small></span>
        <span class="pm-extremos">
          <span>menor <b>{fmtMicrons(menor)}</b></span>
          <span class={atingiu ? 'vac-meta-texto ok' : 'vac-meta-texto'}>{atingiu ? `✓ abaixo de ${META_MICRONS}` : `meta ${META_MICRONS}`}</span>
        </span>
      </div>

      <div class="pm-grade">
        <div class="pm-numero">
          <span class="pm-rotulo">Temperatura do ar</span>
          <span class="pm-num">{fmt(l.tAr)}<small> °C</small></span>
        </div>
        <div class="pm-numero">
          <span class="pm-rotulo">Evaporação da água</span>
          <span class="pm-num">{fmt(l.tAgua)}<small> °C</small></span>
          <span class="pm-nota">nessa pressão</span>
        </div>
        <div class="pm-numero vac-delta">
          <span class="pm-rotulo">ΔT (água − ar)</span>
          <span class="pm-num">{fmt(l.deltaT)}<small> K</small></span>
          {l.deltaT !== null && <span class={`pm-estado ${ferve ? 'estado-normal' : 'estado-alto'}`}>{ferve ? '✓ a umidade ferve e sai' : 'a umidade ainda não ferve'}</span>}
        </div>
      </div>

      <div class="pm-rodape">
        <span>Menor pressão desde que conectou</span>
        <button type="button" class="botao botao-pilula pm-zerar" onClick={() => void desconectarVacuometro()}>Desconectar</button>
      </div>
    </section>
  );
}
