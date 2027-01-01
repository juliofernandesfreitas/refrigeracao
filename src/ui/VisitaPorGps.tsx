/** Ao começar uma gravação, liga-a ao cliente do lugar (pelo GPS) ou pergunta quem é. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { novoId, type Atendimento } from './atendimentos';
import { nomeEquipamento, type Cadastro } from './cadastro';
import { Folha } from './comp/Folha';
import { posicaoAtual, type Ponto } from './enderecoGps';
import { useGravacaoAtual } from './gravacoes';
import { alvoCerto, clientesPerto, desligarGravacao, equipamentosDe, ligarGravacao, type Alvo } from './visitaGps';

/** Gravação reaberta de muito antes não é deste lugar. */
const RECENTE_MS = 5 * 60 * 1000;

export function VisitaPorGps({ atendimentos, cadastro, contexto, aoLigar }: {
  atendimentos: Atendimento[]; cadastro: Cadastro; contexto: Atendimento['contexto'];
  aoLigar: (atendimentos: Atendimento[], cadastro: Cadastro, visita: Atendimento) => void;
}) {
  const atual = useGravacaoAtual();
  const vistas = useRef(new Set<string>());
  const [lido, setLido] = useState<{ gravacao: string; ponto: Ponto } | null>(null);
  const [ligada, setLigada] = useState<string | null>(null);
  const [perguntar, setPerguntar] = useState(false);
  const [escolha, setEscolha] = useState('');
  const [nome, setNome] = useState('');

  useEffect(() => {
    if (!atual || atual.deOutroCelular || vistas.current.has(atual.id)) return;
    vistas.current.add(atual.id);
    if (Date.now() - atual.inicio > RECENTE_MS || atendimentos.some((a) => a.gravacoes?.includes(atual.id))) return;
    const id = atual.id;
    setLigada(null); setPerguntar(false);
    void posicaoAtual().then((p) => { if (!('erro' in p)) setLido({ gravacao: id, ponto: p }); });
  }, [atual?.id]);

  const ligar = (alvo: Alvo) => {
    if (!lido) return;
    const r = ligarGravacao(desligarGravacao(atendimentos, lido.gravacao), cadastro, alvo, lido.gravacao, contexto, lido.ponto, Date.now(), novoId);
    aoLigar(r.atendimentos, r.cadastro, r.visita);
    setLigada(r.visita.local);
    setPerguntar(false);
  };

  // Só depois de a posição chegar, já com os dados de agora.
  useEffect(() => {
    if (!lido) return;
    const alvo = alvoCerto(cadastro, clientesPerto(cadastro, lido.ponto), lido.ponto.precisaoM);
    if (alvo) ligar(alvo);
    else { setEscolha(''); setNome(''); setPerguntar(true); }
  }, [lido]);

  const perto = lido ? clientesPerto(cadastro, lido.ponto) : [];
  const ordem = [...perto, ...cadastro.clientes.filter((c) => !perto.includes(c))];
  const alvos = ordem.flatMap((c): Alvo[] => {
    const eqs = equipamentosDe(cadastro, c.id);
    return eqs.length === 0 ? [{ clienteId: c.id, equipamentoId: null, nome: c.nome }]
      : eqs.map((e) => ({ clienteId: c.id, equipamentoId: e.id, nome: `${c.nome} — ${e.local || nomeEquipamento(e)}` }));
  });
  const escolhido: Alvo | null = escolha === 'novo'
    ? (nome.trim() ? { clienteId: null, equipamentoId: null, nome: nome.trim() } : null)
    : alvos[Number(escolha || NaN)] ?? null;

  return (
    <>
      {ligada && !perguntar && (
        <div class="grav-alerta nivel-ok" role="status">
          <div class="grav-alerta-topo"><span class="grav-alerta-icone" aria-hidden="true">✓</span><strong>Leitura ligada a {ligada}</strong></div>
          <div class="grav-alerta-acoes">
            <button type="button" class="botao botao-secundario" onClick={() => { setEscolha(''); setPerguntar(true); }}>Trocar</button>
            <button type="button" class="botao botao-principal" onClick={() => setLigada(null)}>OK</button>
          </div>
        </div>
      )}
      <Folha aberta={perguntar} titulo="De quem é esta leitura?" aoFechar={() => setPerguntar(false)} rotuloFechar="Agora não">
        <label class="campo-livre">
          <span class="campo-rotulo">Cliente</span>
          <select value={escolha} onChange={(e) => setEscolha((e.currentTarget as HTMLSelectElement).value)}>
            <option value="">Escolha…</option>
            {alvos.map((a, i) => <option value={String(i)}>{a.nome}{perto.some((c) => c.id === a.clienteId) ? ' (aqui perto)' : ''}</option>)}
            <option value="novo">+ Cliente novo</option>
          </select>
        </label>
        {escolha === 'novo' && (
          <label class="campo-livre">
            <span class="campo-rotulo">Nome do cliente</span>
            <input type="text" value={nome} autocomplete="off" onInput={(e) => setNome((e.currentTarget as HTMLInputElement).value)} />
          </label>
        )}
        <p class="nota ajuda">A posição deste lugar fica guardada no cliente, só no celular.</p>
        <button type="button" class="botao botao-principal largura-toda" disabled={!escolhido} onClick={() => escolhido && ligar(escolhido)}>Salvar neste cliente</button>
      </Folha>
    </>
  );
}
