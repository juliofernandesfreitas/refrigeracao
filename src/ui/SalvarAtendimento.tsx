import { comCaminho } from './caminhos';
import { useLayoutEffect, useState } from 'preact/hooks';
import { Folha } from './comp/Folha';
import { Icone } from './comp/Icone';
import { TemperaturaInterna } from './relatorio/TemperaturaInterna';
import { dataHora, type Atendimento } from './atendimentos';
import { etiquetaEquipamento, nomeEquipamento, ordenarEquipamentos, type Cadastro, type Equipamento, type NovoEquipamento } from './cadastro';

/** Cartão no fim do Resultado e da Estática: mostra se o atendimento já foi salvo e abre a folha de salvar. */
export function CartaoSalvar({ atual, aoAbrir }: { atual: Atendimento | undefined; aoAbrir: () => void }) {
  return (
    <section class="cartao salvar-cartao">
      <h2 class="cartao-titulo">Guardar no histórico</h2>
      <p class="nota">
        {atual
          ? `Continuando "${atual.local || 'sem local'}", salvo em ${dataHora(atual.atualizado)}. Salve de novo para guardar o que mudou.`
          : comCaminho('Guarda no celular as leituras do Diagnóstico e da Estática, com o resultado de agora, ligadas ao cliente e ao aparelho. Depois dá para comparar com as próximas visitas.')}
      </p>
      <button type="button" class="botao botao-principal" onClick={aoAbrir}><Icone nome="prancheta" />{atual ? 'Salvar alterações' : comCaminho('Salvar no histórico')}</button>
    </section>
  );
}

/** Faixa no topo das leituras quando um atendimento salvo está sendo continuado. */
export function AvisoContinuando({ atual, aoNovo }: { atual: Atendimento; aoNovo: () => void }) {
  return (
    <div class="continuando" role="status">
      <Icone nome="prancheta" />
      <span class="continuando-texto"><strong>{atual.local || 'Atendimento sem local'}</strong><small>Continuando, salvo em {dataHora(atual.atualizado)}</small></span>
      <button type="button" class="botao botao-texto" onClick={aoNovo}>Começar outro</button>
    </div>
  );
}

/** Faixa no topo das leituras: o aparelho do histórico em que o técnico está trabalhando. */
export function AvisoAparelho({ cadastro, equipamento, aoTirar }: { cadastro: Cadastro; equipamento: Equipamento; aoTirar: () => void }) {
  return (
    <div class="continuando continuando-aparelho" role="status">
      <Icone nome="valvula" />
      <span class="continuando-texto"><strong>{nomeEquipamento(equipamento)}</strong><small>{etiquetaEquipamento(cadastro, equipamento)} · entra no histórico dele</small></span>
      <button type="button" class="botao botao-texto" onClick={aoTirar}>Tirar</button>
    </div>
  );
}

/** O que a folha devolve: o aparelho escolhido (ou um novo, cadastrado na hora). */
export interface DadosSalvar {
  local: string;
  obs: string;
  servicos: string;
  pecas: string;
  recomendacoes: string;
  novo: boolean;
  /** Aparelho já cadastrado; null = sem aparelho. */
  equipamentoId: string | null;
  /** Aparelho para cadastrar agora (e salvar o atendimento nele). */
  novoEquipamento: NovoEquipamento | null;
}

interface FolhaProps {
  aberta: boolean;
  aoFechar: () => void;
  atual: Atendimento | undefined;
  cadastro: Cadastro;
  /** Aparelho a que o que está na tela já está ligado. */
  equipamentoId: string | undefined;
  /** Fluido e tipo de sistema do Diagnóstico de agora: entram sozinhos no aparelho novo. */
  padrao: { fluido: string; perfil: string; resumo: string };
  /** Quantas gravações dos instrumentos entram nesta visita. */
  gravacoes: number;
  /** `novo` = salvar como outro atendimento, mesmo continuando um salvo. */
  aoSalvar: (dados: DadosSalvar) => void;
}

const NOVO = '__novo';
const VAZIO = { cliente: '', local: '', marca: '', modelo: '', serie: '' };
const SEM_TEXTO = { servicos: '', pecas: '', recomendacoes: '' };
const TEXTOS = [
  ['servicos', 'Serviços executados', 'Um por linha'],
  ['pecas', 'Peças trocadas', 'Uma por linha'],
  ['recomendacoes', 'Recomendações', 'O que o cliente deve fazer ou o que falta'],
] as const;

/** Folha de salvar: escolhe o aparelho (ou cadastra na hora), com observação opcional. */
export function FolhaSalvar({ aberta, aoFechar, atual, cadastro, equipamentoId, padrao, gravacoes, aoSalvar }: FolhaProps) {
  const [local, setLocal] = useState('');
  const [obs, setObs] = useState('');
  const [textos, setTextos] = useState(SEM_TEXTO);
  const [escolha, setEscolha] = useState('');
  const [novo, setNovo] = useState(VAZIO);
  useLayoutEffect(() => {
    if (!aberta) return;
    setLocal(atual?.local ?? '');
    setObs(atual?.obs ?? '');
    setTextos({ servicos: atual?.servicos ?? '', pecas: atual?.pecas ?? '', recomendacoes: atual?.recomendacoes ?? '' });
    const id = equipamentoId ?? atual?.equipamentoId;
    setEscolha(id && cadastro.equipamentos.some((e) => e.id === id) ? id : '');
    setNovo(VAZIO);
  }, [aberta]);
  const equipamentos = ordenarEquipamentos(cadastro);
  const cadastrando = escolha === NOVO;
  const novoPreenchido = Object.values(novo).some((v) => v.trim() !== '');
  const podeSalvar = !cadastrando || novoPreenchido;
  const mudar = (k: keyof typeof VAZIO) => (e: Event) => setNovo((n) => ({ ...n, [k]: (e.currentTarget as HTMLInputElement).value }));
  const salvar = (outro: boolean) => aoSalvar({
    local: local.trim(), obs: obs.trim(), novo: outro,
    servicos: textos.servicos.trim(), pecas: textos.pecas.trim(), recomendacoes: textos.recomendacoes.trim(),
    equipamentoId: escolha && !cadastrando ? escolha : null,
    novoEquipamento: cadastrando ? { ...novo, perfil: padrao.perfil, fluido: padrao.fluido } : null,
  });
  const comAparelho = escolha !== '';
  return (
    <Folha aberta={aberta} titulo={atual ? 'Salvar alterações' : comCaminho('Salvar no histórico')} aoFechar={aoFechar} rotuloFechar="Cancelar">
      <label class="campo-livre">
        <span class="campo-rotulo">Aparelho</span>
        <select value={escolha} onChange={(e) => setEscolha((e.currentTarget as HTMLSelectElement).value)}>
          <option value="">Sem aparelho (só o local)</option>
          {equipamentos.map((e) => <option value={e.id}>{nomeEquipamento(e)} — {etiquetaEquipamento(cadastro, e)}</option>)}
          <option value={NOVO}>+ Cadastrar um aparelho novo</option>
        </select>
      </label>
      {cadastrando && (
        <div class="equip-rapido">
          <label class="campo-livre">
            <span class="campo-rotulo">Cliente</span>
            <input type="text" list="clientes-lista" value={novo.cliente} autocomplete="off" placeholder="Ex.: Padaria Central" onInput={mudar('cliente')} />
          </label>
          <datalist id="clientes-lista">{cadastro.clientes.map((c) => <option value={c.nome} />)}</datalist>
          <label class="campo-livre">
            <span class="campo-rotulo">Local ou ambiente</span>
            <input type="text" value={novo.local} autocomplete="off" placeholder="Ex.: câmara 2, sala" onInput={mudar('local')} />
          </label>
          <div class="campos-duplos">
            <label class="campo-livre">
              <span class="campo-rotulo">Marca</span>
              <input type="text" value={novo.marca} autocomplete="off" onInput={mudar('marca')} />
            </label>
            <label class="campo-livre">
              <span class="campo-rotulo">Modelo</span>
              <input type="text" value={novo.modelo} autocomplete="off" onInput={mudar('modelo')} />
            </label>
          </div>
          <label class="campo-livre">
            <span class="campo-rotulo">Número de série, tag ou QR Code</span>
            <input type="text" value={novo.serie} autocomplete="off" onInput={mudar('serie')} />
          </label>
          <p class="nota ajuda">{comCaminho('Entram sozinhos do Diagnóstico')}: {padrao.resumo}. Mais dados do aparelho podem ser preenchidos depois, em {comCaminho('Serviço › Equipamentos')}.</p>
        </div>
      )}
      {!comAparelho && (
        <label class="campo-livre">
          <span class="campo-rotulo">Local ou cliente</span>
          <input type="text" value={local} autocomplete="off" enterKeyHint="next" placeholder="Ex.: Padaria Central, câmara 2"
            onInput={(e) => setLocal((e.currentTarget as HTMLInputElement).value)} />
        </label>
      )}
      {TEXTOS.map(([k, rotulo, dica]) => (
        <label class="campo-livre">
          <span class="campo-rotulo">{rotulo}</span>
          <textarea rows={2} value={textos[k]} placeholder={dica}
            onInput={(e) => { const v = (e.currentTarget as HTMLTextAreaElement).value; setTextos((t) => ({ ...t, [k]: v })); }} />
        </label>
      ))}
      <label class="campo-livre">
        <span class="campo-rotulo">Observação</span>
        <textarea rows={2} value={obs} placeholder="Anotação sua"
          onInput={(e) => setObs((e.currentTarget as HTMLTextAreaElement).value)} />
      </label>
      <TemperaturaInterna />
      {gravacoes > 0 && <p class="nota ajuda">Entra junto: {gravacoes === 1 ? '1 gravação dos instrumentos' : `${gravacoes} gravações dos instrumentos`}.</p>}
      <p class="nota ajuda">
        {comAparelho
          ? 'A visita entra na linha do tempo do aparelho e dá para comparar com as outras. Fluido, tipo de sistema, altitude e todas as leituras entram sozinhos.'
          : comCaminho('Sem aparelho, a visita fica só em Atendimentos. Escolha um aparelho para montar o histórico dele. Fluido, tipo de sistema, altitude e todas as leituras entram sozinhos.')}
      </p>
      <div class="dados-acoes">
        <button type="button" class="botao botao-principal" disabled={!podeSalvar} onClick={() => salvar(false)}>{atual ? 'Salvar alterações' : comCaminho('Salvar no histórico')}</button>
        {atual && <button type="button" class="botao botao-secundario" disabled={!podeSalvar} onClick={() => salvar(true)}>Salvar como novo</button>}
      </div>
    </Folha>
  );
}
