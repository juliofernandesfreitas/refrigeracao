import { comCaminho } from './caminhos';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ManifoldAoVivo, type SituacaoAoVivo } from '../bluetooth/manifoldAoVivo';
import { ble } from '../bluetooth/plugin';
import { leiturasDeFora, pararLeiturasDeFora, podeUsarOsProprios } from '../bluetooth/origem';
import type { LeituraElitech } from '../bluetooth/elitech';
import { SEM_EXTREMOS, somarExtremos, type Extremos } from '../bluetooth/painel';
import { camposDaLeitura } from '../foto/visor';
import { avisoDoFluido } from '../core/fluidoManifold';
import { UNIDADES } from '../core/unidades';
import type { Config } from './config';
import { Folha } from './comp/Folha';
import { Icone } from './comp/Icone';
import { AvisoFluido, type AcoesFluido } from './comp/AvisoFluido';
import { telaAcesa } from './telaAcesa';

/** Endereço do último manifold que conectou. */
const CHAVE_MANIFOLD = 'refrigeracao.manifold.v1';

/** A conexão continua viva com a folha fechada: abrir de novo mostra a leitura na hora. */
let conexao: ManifoldAoVivo | null = null;
const ouvintes = new Set<(s: SituacaoAoVivo) => void>();
/** Mínimo e máximo das pressões desde que conectou (zeram a cada conexão nova ou no botão Zerar). */
let extremos: Extremos = SEM_EXTREMOS;
let ultimaLeitura: number | null = null;
let estadoAnterior: SituacaoAoVivo['estado'] = 'parado';
function aoMudar(s: SituacaoAoVivo) {
  // Mínimo e máximo zeram numa conexão nova, não quando o app reconecta sozinho.
  if ((estadoAnterior === 'parado' || estadoAnterior === 'erro') && s.estado !== 'parado' && s.estado !== 'erro' && !s.reconectando) extremos = SEM_EXTREMOS;
  telaAcesa('manifold', s.estado === 'lendo' || s.reconectando);
  estadoAnterior = s.estado;
  if (s.estado === 'lendo' && s.leitura && s.quando !== ultimaLeitura) {
    ultimaLeitura = s.quando;
    extremos = somarExtremos(extremos, s.leitura);
  }
  ouvintes.forEach((f) => f(s));
}
/** Leitura que chega de outro celular, no lugar da do Bluetooth; null = vale a deste celular. */
let deFora: SituacaoAoVivo | null = null;
export function manifoldDeFora(s: SituacaoAoVivo | null): void { deFora = s; aoMudar(situacaoAtual()); }
const situacaoAtual = (): SituacaoAoVivo => deFora ?? manifold().situacao();

function manifold(): ManifoldAoVivo {
  conexao ??= new ManifoldAoVivo(ble, (s) => { if (!deFora) aoMudar(s); }, {
    memoria: {
      ler: () => { try { return localStorage.getItem(CHAVE_MANIFOLD); } catch { return null; } },
      gravar: (id) => { try { localStorage.setItem(CHAVE_MANIFOLD, id); } catch { /* sem espaço */ } },
    },
  });
  return conexao;
}

/** O técnico desconectou nesta sessão do app: não conecta mais sozinho ao abrir as telas. */
let desconectouAMao = false;
let jaTentouAoAbrir = false;

/** Liga a conexão com o manifold (de qualquer tela). */
export async function conectarManifold(): Promise<void> { if (!(await podeUsarOsProprios())) return; desconectouAMao = false; return manifold().conectar(); }

/** Desliga a conexão a pedido do técnico. */
export async function desconectarManifold(): Promise<void> { if (deFora) { pararLeiturasDeFora(); return; } desconectouAMao = true; return manifold().desconectar(); }

/** Já conectou alguma vez neste celular (sabe o endereço). */
export function manifoldConhecido(): boolean { try { return !!localStorage.getItem(CHAVE_MANIFOLD); } catch { return false; } }

/**
 * Ao abrir o Diagnóstico ou o painel: conecta sozinho no manifold que já funcionou antes, uma vez por uso do app.
 * Se não achar (manifold desligado), volta quieto para Desconectado, sem mensagem de erro.
 */
export function conectarManifoldAoAbrir(): Promise<void> {
  const m = manifold();
  if (leiturasDeFora() || jaTentouAoAbrir || desconectouAMao || !manifoldConhecido() || m.situacao().estado !== 'parado') return Promise.resolve();
  jaTentouAoAbrir = true;
  return m.conectar().then(() => {
    const s = m.situacao();
    if (s.estado === 'erro' && !s.reconectando && !desconectouAMao) void m.desconectar();
  });
}

/** Situação agora (sem assinar as mudanças). */
export function situacaoManifold(): SituacaoAoVivo { return situacaoAtual(); }

/** Mínimo e máximo das pressões (psi) desde que conectou. */
export function extremosDoManifold(): Extremos { return extremos; }

/** Zera o mínimo e o máximo (começam de novo na próxima leitura). */
export function zerarExtremos(): void {
  extremos = SEM_EXTREMOS;
  const s = { ...situacaoAtual() };
  ouvintes.forEach((f) => f(s));
}

/** Situação da conexão, atualizada a cada leitura. */
/** Recebe cada mudança do manifold mesmo com a tela fechada (ex.: o teste com nitrogênio). Devolve a função que para. */
export function ouvirManifold(f: (s: SituacaoAoVivo) => void): () => void {
  ouvintes.add(f);
  return () => { ouvintes.delete(f); };
}

export function useManifoldAoVivo(): SituacaoAoVivo {
  const [s, setS] = useState(situacaoAtual);
  useEffect(() => {
    ouvintes.add(setS);
    setS(situacaoAtual());
    return () => { ouvintes.delete(setS); };
  }, []);
  return s;
}

/** Campos do Diagnóstico (já na unidade do app) a partir da leitura do manifold. */
export function camposDoManifold(l: LeituraElitech, cfg: Config): Record<string, string> {
  return camposDaLeitura({ fluido: l.fluido, unidade: 'psig', pBaixa: l.pBaixa, pAlta: l.pAlta, tl: l.tBaixa, th: l.tAlta,
    meio: { tipo: 'outro', esquerda: null, direita: null } }, cfg.unidade);
}

const TEXTO_ESTADO: Record<SituacaoAoVivo['estado'], string> = {
  parado: 'Desconectado',
  procurando: 'Procurando o manifold pelo anúncio…',
  conectando: 'Conectando…',
  iniciando: 'Pedindo as leituras…',
  lendo: 'Ao vivo',
  erro: '',
};

interface Props {
  cfg: Config;
  aberta: boolean;
  aoFechar: () => void;
  fluido: AcoesFluido;
}

/** Folha com as leituras ao vivo do manifold Elitech pelo Bluetooth. */
export function ManifoldBluetooth({ cfg, aberta, aoFechar, fluido }: Props) {
  const s = useManifoldAoVivo();
  const m = manifold();
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;

  // Abrir a folha já conecta.
  useEffect(() => {
    if (aberta && (s.estado === 'parado')) void conectarManifold();
  }, [aberta]);

  const l = s.leitura;
  const campos = l ? camposDoManifold(l, cfg) : {};
  const outroFluido = l !== null && avisoDoFluido(l.fluido, cfg) !== 'nada';
  // Quando as leituras começam a chegar, a janela fecha sozinha e o Diagnóstico já vem preenchido
  // (fica aberta se o gás do manifold for outro, para o técnico conferir, mesmo com o fluido escolhido à mão).
  const antes = useRef(s.estado);
  useEffect(() => {
    if (aberta && s.estado === 'lendo' && antes.current !== 'lendo' && !outroFluido) aoFechar();
    antes.current = s.estado;
  }, [s.estado, aberta]);
  const ocupado = s.estado === 'procurando' || s.estado === 'conectando' || s.estado === 'iniciando';
  const valor = (k: string, unidade: string) => (
    <p class="bt-valor"><b>{campos[k] ?? '—'}</b> <span>{campos[k] ? unidade : ''}</span></p>
  );

  return (
    <Folha aberta={aberta} titulo="Manifold Bluetooth" aoFechar={aoFechar} rotuloFechar="Fechar">
      <div class="foto">
        {ocupado && <p class="foto-estado" role="status"><span class="girando" aria-hidden="true" />{TEXTO_ESTADO[s.estado]}</p>}
        {s.estado === 'lendo' && <p class="foto-conferida" role="status"><Icone nome="bluetooth" />Ao vivo do {s.aparelho ?? 'manifold'}, uma leitura por segundo.</p>}
        {s.estado === 'erro' && s.erro && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{s.erro}</p>}

        {l && <AvisoFluido cfg={cfg} gas={l.fluido} acoes={fluido} />}

        {l && (
          <div class="foto-campos">
            <section class="foto-lado lado-baixa">
              <h3><span class="lado-marca" aria-hidden="true" />Baixa</h3>
              <p class="bt-rotulo">Pressão</p>{valor('pBaixa', uni)}
              <p class="bt-rotulo">Temp. sucção</p>{valor('tSuccao', '°C')}
            </section>
            <section class="foto-lado lado-alta">
              <h3><span class="lado-marca" aria-hidden="true" />Alta</h3>
              <p class="bt-rotulo">Pressão</p>{valor('pAlta', uni)}
              <p class="bt-rotulo">Temp. líquido</p>{valor('tLiquido', '°C')}
            </section>
          </div>
        )}
        {l && l.tAlta === null && <p class="nota">Sem pinça na alta: digite a temperatura do líquido depois de preencher.</p>}
        {l && l.tBaixa === null && <p class="nota">Sem pinça na baixa: digite a temperatura de sucção depois de preencher.</p>}

        <div class="foto-acoes">
          {s.estado === 'parado' || s.estado === 'erro'
            ? <button type="button" class="botao botao-secundario" onClick={() => void conectarManifold()}><Icone nome="bluetooth" />Conectar</button>
            : <button type="button" class="botao botao-secundario" onClick={() => void desconectarManifold()}>Desconectar</button>}
          <button type="button" class="botao botao-principal" onClick={aoFechar}>{l ? comCaminho('Ver o Diagnóstico') : 'Fechar'}</button>
        </div>
        <p class="nota ajuda">{comCaminho('Enquanto estiver conectado, as leituras entram sozinhas no Diagnóstico e se atualizam a cada segundo. Feche o app AI Tools antes: o manifold só conversa com um aplicativo por vez.')}</p>
      </div>
    </Folha>
  );
}
