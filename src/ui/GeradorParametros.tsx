import { useMemo, useState } from 'preact/hooks';
import { Cartao } from './campos';
import { Icone } from './comp/Icone';
import { Expansivel } from './comp/Expansivel';
import {
  APLICACOES, TIPOS_DEGELO, gerarParametros, nomeAplicacao, nomeDegelo, textoValor,
  type Atalhos, type CampoPedido, type Geracao, type LinhaGerada, type Origem, type Pedido,
} from '../core/controladores/gerador';
import { acharControlador } from '../core/controladores/catalogo';
import type { Controlador, Parametro } from '../core/controladores/tipos';
import { novoId } from './atendimentos';
import { etiquetaEquipamento, nomeEquipamento, ordenarEquipamentos, type Cadastro } from './cadastro';
import { montarPreset, usePresets, type PresetParametros } from './presets';

const EXEMPLO = 'Câmara fria de congelados a -18 °C, degelo elétrico 4 vezes ao dia, 2 sensores, proteção de 3 min no compressor';

export const NOME_ORIGEM: Record<Origem, string> = {
  informado: 'Informado',
  calculado: 'Calculado',
  assumido: 'Assumido automaticamente',
};

/** Número com vírgula e sinal de menos de verdade. */
const n = (v: number) => `${v < 0 ? '−' : ''}${String(Math.abs(Math.round(v * 10) / 10)).replace('.', ',')}`;

/** Cada campo entendido, como aparece no cartão "Entendi". */
function entendido(c: CampoPedido, p: Pedido): string {
  switch (c) {
    case 'aplicacao': return `Aplicação: ${nomeAplicacao(p.aplicacao!)}`;
    case 'setpoint': return `Setpoint: ${n(p.setpoint!)} °C`;
    case 'diferencial': return `Diferencial: ${n(p.diferencial!)} °C`;
    case 'degelo': return `Degelo: ${nomeDegelo(p.degelo!)}`;
    case 'degelosPorDia': return `Degelos por dia: ${n(p.degelosPorDia!)}`;
    case 'intervaloDegeloH': return `Intervalo entre degelos: ${n(p.intervaloDegeloH!)} h`;
    case 'duracaoDegeloMin': return `Duração do degelo: ${n(p.duracaoDegeloMin!)} min`;
    case 'fimDegeloC': return `Fim de degelo: ${n(p.fimDegeloC!)} °C`;
    case 'retardoCompressorMin': return `Proteção do compressor: ${n(p.retardoCompressorMin!)} min`;
    case 'gotejamentoMin': return `Gotejamento: ${n(p.gotejamentoMin!)} min`;
    case 'sensores': return p.sensores === 2 ? 'Sensores: ambiente e evaporador' : 'Sensores: só ambiente';
    case 'ventilador': return `Ventilador: ${p.ventilador === 'continuo' ? 'contínuo' : 'junto com o compressor'}`;
    case 'ventiladorNoDegelo': return `Ventilador no degelo: ${p.ventiladorNoDegelo ? 'ligado' : 'desligado'}`;
    case 'alarmeAltaC': return `Alarme de alta: ${n(p.alarmeAltaC!)} °C`;
    case 'alarmeBaixaC': return `Alarme de baixa: ${n(p.alarmeBaixaC!)} °C`;
  }
}

interface Pedida { texto: string; atalhos: Atalhos }

/**
 * Consulta › Controladores › Gerar: o técnico diz o que precisa (texto livre ou atalhos) e recebe a tabela de
 * parâmetros já nos códigos do modelo escolhido, como checklist para ir marcando no painel. Tudo sem internet.
 */
export function GeradorParametros({ c, cadastro, abrirModelo }: { c: Controlador; cadastro?: Cadastro; abrirModelo: (c: Controlador) => void }) {
  const [texto, setTexto] = useState('');
  const [atalhos, setAtalhos] = useState<Atalhos>({});
  const [pedida, setPedida] = useState<Pedida | null>(null);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [equip, setEquip] = useState<string>('');
  const [salvo, setSalvo] = useState<string | null>(null);
  const [presets, setPresets] = usePresets();

  const g = useMemo(() => (pedida ? gerarParametros(pedida.texto, pedida.atalhos, c) : null), [pedida, c]);
  const vazio = !texto.trim() && !atalhos.aplicacao && !atalhos.degelo && !atalhos.sensores;

  const gerar = () => { setPedida({ texto, atalhos: { ...atalhos } }); setMarcados([]); setSalvo(null); };
  const alternar = <K extends keyof Atalhos>(k: K, v: Atalhos[K]) => setAtalhos((a) => ({ ...a, [k]: a[k] === v ? undefined : v }));
  const marcar = (codigo: string) => setMarcados((m) => (m.includes(codigo) ? m.filter((x) => x !== codigo) : [...m, codigo]));

  const salvar = () => {
    if (!g || !pedida) return;
    const agora = new Date().toISOString();
    const p = montarPreset(g, c, { id: novoId(), equipamentoId: equip || null, texto: pedida.texto, atalhos: pedida.atalhos, marcados, agora });
    setPresets((l) => [p, ...l]);
    const e = cadastro?.equipamentos.find((x) => x.id === equip);
    setSalvo(e ? `Salvo na ficha de ${nomeEquipamento(e)}.` : 'Salvo no histórico de presets deste celular.');
  };

  const reabrir = (p: PresetParametros) => {
    const m = acharControlador(p.controladorId);
    if (m && m.id !== c.id) abrirModelo(m);
    setTexto(p.texto);
    setAtalhos(p.atalhos);
    setPedida({ texto: p.texto, atalhos: p.atalhos });
    setMarcados(p.marcados);
    setEquip(p.equipamentoId ?? '');
    setSalvo(null);
  };

  return (
    <>
      <Cartao titulo="O que você precisa?">
        <label class="campo-livre">
          <span class="campo-rotulo">Descreva a instalação</span>
          <textarea rows={4} value={texto} placeholder={`Ex.: ${EXEMPLO}`}
            onInput={(e) => setTexto((e.currentTarget as HTMLTextAreaElement).value)} />
        </label>
        <button type="button" class="botao-texto gp-exemplo" onClick={() => setTexto(EXEMPLO)}>Usar o exemplo</button>

        <p class="ctrl-rotulo" id="gp-aplic">Aplicação</p>
        <div class="chips" role="group" aria-labelledby="gp-aplic">
          {APLICACOES.map((a) => (
            <button type="button" class={`chip chip-grande${atalhos.aplicacao === a.id ? ' ativo' : ''}`} aria-pressed={atalhos.aplicacao === a.id}
              onClick={() => alternar('aplicacao', a.id)}>{a.nome}</button>
          ))}
        </div>
        <p class="ctrl-rotulo" id="gp-degelo">Degelo</p>
        <div class="chips" role="group" aria-labelledby="gp-degelo">
          {TIPOS_DEGELO.map((d) => (
            <button type="button" class={`chip${atalhos.degelo === d.id ? ' ativo' : ''}`} aria-pressed={atalhos.degelo === d.id}
              onClick={() => alternar('degelo', d.id)}>{d.nome}</button>
          ))}
        </div>
        <p class="ctrl-rotulo" id="gp-sensores">Sensores</p>
        <div class="chips" role="group" aria-labelledby="gp-sensores">
          <button type="button" class={`chip${atalhos.sensores === 1 ? ' ativo' : ''}`} aria-pressed={atalhos.sensores === 1} onClick={() => alternar('sensores', 1)}>Só ambiente</button>
          <button type="button" class={`chip${atalhos.sensores === 2 ? ' ativo' : ''}`} aria-pressed={atalhos.sensores === 2} onClick={() => alternar('sensores', 2)}>Ambiente + evaporador</button>
        </div>
        <p class="nota ajuda">Os atalhos marcados valem mais que o texto. O que não for dito entra como padrão técnico seguro, marcado "Assumido automaticamente".</p>
        <button type="button" class="botao botao-principal largura-toda gp-gerar" onClick={gerar} disabled={vazio}>
          <Icone nome="prancheta" />Gerar parâmetros para {c.modelo}
        </button>
      </Cartao>

      {g && pedida && (
        <Resultado g={g} c={c} marcados={marcados} marcar={marcar} />
      )}

      {g && pedida && g.foraDaFaixa.length === 0 && (
        <Cartao titulo="Salvar o preset">
          <label class="campo-livre">
            <span class="campo-rotulo">Equipamento</span>
            <select value={equip} onChange={(e) => { setEquip((e.currentTarget as HTMLSelectElement).value); setSalvo(null); }}>
              <option value="">Sem equipamento (só no histórico)</option>
              {cadastro && ordenarEquipamentos(cadastro).map((e) => (
                <option value={e.id}>{nomeEquipamento(e)} · {etiquetaEquipamento(cadastro, e)}</option>
              ))}
            </select>
          </label>
          <p class="nota ajuda">Fica guardado no celular com o checklist. Na ficha do equipamento aparece em "Parâmetros do controlador".</p>
          <button type="button" class="botao botao-secundario largura-toda" onClick={salvar}><Icone nome="dados" />Salvar preset</button>
          {salvo && <p class="gp-salvo" role="status"><Icone nome="ok" tamanho={18} />{salvo}</p>}
        </Cartao>
      )}

      {presets.length > 0 && (
        <Expansivel titulo="Presets salvos" resumo={String(presets.length)}>
          <ul class="gp-salvos">
            {presets.slice(0, 20).map((p) => {
              const e = cadastro?.equipamentos.find((x) => x.id === p.equipamentoId);
              return (
                <li key={p.id}>
                  <div>
                    <p class="gp-salvo-titulo">{p.controlador} · {p.aplicacao}</p>
                    <p class="nota">{new Date(p.criado).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}{e ? ` · ${nomeEquipamento(e)}` : ''} · {p.marcados.length} de {p.linhas.length} programados</p>
                  </div>
                  <button type="button" class="botao botao-secundario" onClick={() => reabrir(p)}>Abrir</button>
                </li>
              );
            })}
          </ul>
        </Expansivel>
      )}
    </>
  );
}

function Resultado({ g, c, marcados, marcar }: { g: Geracao; c: Controlador; marcados: string[]; marcar: (codigo: string) => void }) {
  const campos = Object.keys(g.pedido) as CampoPedido[];
  const assumidos = g.linhas.filter((l) => l.origem === 'assumido').length;
  const feitos = g.linhas.filter((l) => marcados.includes(l.codigo)).length;
  return (
    <>
      <Cartao titulo="Entendi">
        {campos.length === 0 ? (
          <p class="nota">Nada reconhecido no texto: a tabela usa os padrões seguros de {nomeAplicacao(g.aplicacao)}.</p>
        ) : (
          <ul class="gp-entendi">
            {campos.map((k) => (
              <li key={k}>
                <strong>{entendido(k, g.pedido)}</strong>
                {g.interpretacao.trechos[k] && <span class="nota"> · “{g.interpretacao.trechos[k]!.replace(/°c/g, '°C')}”</span>}
                {!g.interpretacao.trechos[k] && <span class="nota"> · atalho</span>}
              </li>
            ))}
            {g.aplicacaoOrigem === 'calculado' && <li><strong>Aplicação: {nomeAplicacao(g.aplicacao)}</strong><span class="nota"> · deduzida pelo setpoint</span></li>}
          </ul>
        )}
      </Cartao>

      {g.foraDaFaixa.length > 0 && (
        <div class="alerta critico" role="alert">
          <Icone nome="alerta" />
          <div><p><strong>Não programe esta tabela.</strong> Valores fora da faixa do controlador:</p>{g.foraDaFaixa.map((e) => <p>{e}</p>)}</div>
        </div>
      )}
      {g.avisos.map((a) => (
        <div class={`alerta ${a.nivel}`} role="note">
          <Icone nome="alerta" />
          <div><p>{a.texto}</p></div>
        </div>
      ))}

      <Cartao titulo="Como entrar nas funções">
        <p class="ctrl-acesso">{c.acesso}</p>
      </Cartao>

      <section class="gp-progresso" aria-live="polite">
        <p><strong>{feitos} de {g.linhas.length}</strong> programados no {c.modelo}</p>
        <div class="gp-barra" role="progressbar" aria-valuemin={0} aria-valuemax={g.linhas.length} aria-valuenow={feitos}>
          <span style={`width:${g.linhas.length ? (feitos / g.linhas.length) * 100 : 0}%`} />
        </div>
        {assumidos > 0 && <p class="nota">{assumidos} {assumidos === 1 ? 'valor assumido' : 'valores assumidos'} automaticamente: revise antes de programar.</p>}
      </section>

      <ul class="ctrl-lista gp-lista">
        {g.linhas.map((l) => <ItemChecklist key={l.codigo} l={l} feito={marcados.includes(l.codigo)} marcar={marcar} />)}
      </ul>

      {g.manterPadrao.length > 0 && (
        <Expansivel titulo="Manter o padrão de fábrica" resumo={String(g.manterPadrao.length)}>
          <ul class="gp-padrao">
            {g.manterPadrao.map((p) => <li key={p.codigo}><span class="gp-codigo-mini">{p.codigo}</span> {p.nome} <span class="nota">· {padrao(p)}</span></li>)}
          </ul>
          <p class="nota">Calibração, código de acesso e funções que o pedido não muda ficam como vieram de fábrica.</p>
        </Expansivel>
      )}
    </>
  );
}

function padrao(p: Parametro): string {
  if (p.padrao === undefined) return p.padraoManual ?? 'Não informado pelo fabricante';
  return textoValor({ valor: p.padrao, unidade: p.unidade, opcao: p.opcoes?.find((o) => o.valor === p.padrao) });
}

function ItemChecklist({ l, feito, marcar }: { l: LinhaGerada; feito: boolean; marcar: (codigo: string) => void }) {
  const id = `gp-${l.codigo.replace(/\W/g, '_')}`;
  return (
    <li class={`ctrl-param gp-item${feito ? ' feito' : ''}${l.origem === 'assumido' ? ' assumido' : ''}`}>
      <div class="ctrl-param-topo">
        <input id={id} type="checkbox" class="gp-check" checked={feito} onChange={() => marcar(l.codigo)} aria-label={`${l.codigo} programado`} />
        <label for={id} class="gp-rotulo">
          <span class="ctrl-codigo">{l.codigo}</span>
          <span class="ctrl-param-nome">
            <span class="gp-nome">{l.nome}</span>
            <span class="gp-valor">{textoValor(l)}</span>
          </span>
        </label>
      </div>
      <p class={`gp-origem gp-origem-${l.origem}`}>{l.origem === 'assumido' && <Icone nome="alerta" tamanho={16} />}{NOME_ORIGEM[l.origem]}</p>
      <p class="ctrl-descricao">{l.justificativa}</p>
      {l.ajuste && <p class="gp-ajuste"><Icone nome="info" tamanho={16} />{l.ajuste}</p>}
    </li>
  );
}
