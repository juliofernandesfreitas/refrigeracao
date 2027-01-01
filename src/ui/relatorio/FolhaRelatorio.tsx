/** "O que vai no relatório": modelo, marca d'água, partes, gráficos e gravações; gera o PDF da visita. */
import { useEffect, useState } from 'preact/hooks';
import { gerarPdfDePaginas } from '../../core/diagramas/exportar';
import { duracaoS, instrumentosDa, ultimaLeitura, type Gravacao } from '../../core/gravacao';
import { gravacoesSugeridas } from '../../core/relatorio/vinculo';
import type { Atendimento } from '../atendimentos';
import { acharCliente, acharEquipamento, type Cadastro } from '../cadastro';
import { Folha } from '../comp/Folha';
import { Icone } from '../comp/Icone';
import { useGravacoes } from '../gravacoes';
import { ITENS, marcado, montarDados, temDado, type DadosVisita } from './dados';
import { ALTURA, LARGURA, paginasDoRelatorio, type Marca, type Modelo } from './folhas';
import { salvarPdf } from './salvarPdf';
import { montarSeries } from './series';

const CHAVE = 'refrigeracao.relatorio.v1';
const NOMES = { manifold: 'manifold', vacuometro: 'vacuômetro', alicate: 'alicate' };
const MODELOS: [Modelo, string][] = [['A', 'A · faixas azul e laranja'], ['C', 'C · ficha em tabelas']];
const MARCAS: [Marca, string][] = [[1, '1 · símbolo no centro'], [2, '2 · logo no centro'], [3, '3 · logo repetido']];

interface Escolha { modelo: Modelo; marca: Marca }

/** O último modelo e a última marca usados. */
function ultimaEscolha(): Escolha {
  try {
    const x = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Partial<Escolha>;
    return { modelo: x.modelo === 'C' ? 'C' : 'A', marca: x.marca === 2 || x.marca === 3 ? x.marca : 1 };
  } catch { return { modelo: 'A', marca: 1 }; }
}

const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const quando = (ms: number) => `${new Date(ms).toLocaleDateString('pt-BR')} ${hora(ms)}`;

/** O que entra no PDF, a partir das gravações marcadas. */
function juntar(a: Atendimento, cadastro: Cadastro, nomeSistema: string, gravacoes: Gravacao[]): DadosVisita {
  const ordem = [...gravacoes].sort((x, y) => x.inicio - y.inicio);
  const vacuos = ordem.flatMap((g) => g.vacuometro.map((p) => p[1]));
  const equipamento = acharEquipamento(cadastro, a.equipamentoId);
  const horario = ordem.length > 0 ? `${hora(ordem[0].inicio)} às ${hora(Math.max(...ordem.map(ultimaLeitura)))}` : '';
  return montarDados(a, {
    equipamento, cliente: acharCliente(cadastro, equipamento?.clienteId ?? a.clienteId), nomeSistema, horario,
    vacuoFinal: vacuos.filter((v): v is number => v !== null).at(-1) ?? null,
  });
}

export function FolhaRelatorio({ atendimento: a, atendimentos, cadastro, nomeSistema, aoGuardar, aoFechar }: {
  atendimento: Atendimento | undefined;
  atendimentos: Atendimento[];
  cadastro: Cadastro;
  nomeSistema: (perfil: string) => string;
  /** Guarda na visita o que foi marcado. */
  aoGuardar: (a: Atendimento) => void;
  aoFechar: () => void;
}) {
  const { lista, atual, carregada } = useGravacoes();
  const [marcados, setMarcados] = useState<Record<string, boolean>>({});
  const [incluidas, setIncluidas] = useState<string[]>([]);
  const [escolha, setEscolha] = useState<Escolha>(ultimaEscolha);
  const [outras, setOutras] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [msg, setMsg] = useState('');
  const todas = atual ? [atual, ...lista] : lista;

  useEffect(() => {
    setMarcados(a?.relatorio?.marcados ?? {});
    setIncluidas(a && carregada ? gravacoesSugeridas(a, atendimentos, todas) : []);
    setEscolha(ultimaEscolha());
    setOutras(false); setMsg('');
  }, [a?.id, carregada]);

  if (!a) return null;

  const daVisita = todas.filter((g) => incluidas.includes(g.id)).sort((x, y) => x.inicio - y.inicio);
  const usadas = daVisita.filter((g) => marcado(`grav:${g.id}`, marcados));
  const resto = todas.filter((g) => !incluidas.includes(g.id));
  const dados = juntar(a, cadastro, nomeSistema(a.contexto.perfil), usadas);
  const series = montarSeries(usadas, a.temperaturas ?? [], a.contexto.unidade);
  const partes = ITENS.filter((i) => (i.grupo === 'parte' ? temDado(i.id, dados) : series.some((s) => s.id === i.id)));

  const marcar = (id: string, v: boolean) => setMarcados((m) => ({ ...m, [id]: v }));
  const escolher = (e: Partial<Escolha>) => setEscolha((x) => {
    const nova = { ...x, ...e };
    try { localStorage.setItem(CHAVE, JSON.stringify(nova)); } catch { /* sem espaço */ }
    return nova;
  });

  const gerar = async () => {
    setGerando(true);
    setMsg('Gerando o PDF…');
    try {
      aoGuardar({ ...a, relatorio: { marcados }, ...(carregada ? { gravacoes: incluidas } : {}) });
      const [completo, simbolo] = await Promise.all([import('../../assets/logo-jf.png?inline'), import('../../assets/logo-jf-simbolo.png?inline')]);
      const paginas = paginasDoRelatorio(dados, series, { ...escolha, marcados, logos: { completo: completo.default, simbolo: simbolo.default } });
      const titulo = `Relatório técnico ${a.local}`.trim();
      const nome = `relatorio-${(a.local || 'visita').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${dados.data.replace(/\//g, '-')}-${hora(Date.parse(a.criado)).replace(':', 'h')}.pdf`;
      setMsg(await salvarPdf(await gerarPdfDePaginas(paginas, LARGURA, ALTURA, titulo), nome, titulo));
    } catch {
      setMsg('Não deu para gerar o PDF neste celular.');
    } finally {
      setGerando(false);
    }
  };

  const item = (id: string, nome: string, detalhe?: string) => (
    <label class="grav-chave rel-item">
      <input type="checkbox" checked={marcado(id, marcados)} onChange={(e) => marcar(id, (e.currentTarget as HTMLInputElement).checked)} />
      <span><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</span>
    </label>
  );
  const detalhe = (g: Gravacao) => `${fmtMin(duracaoS(g))} · ${instrumentosDa(g).map((i) => NOMES[i]).join(', ') || 'sem leituras'}`;
  const grupo = (nome: 'parte' | 'grafico', titulo: string) => {
    const itens = partes.filter((i) => i.grupo === nome);
    return itens.length > 0 && <><h3 class="rel-grupo">{titulo}</h3>{itens.map((i) => item(i.id, i.nome))}</>;
  };

  return (
    <Folha aberta titulo="O que vai no relatório" aoFechar={aoFechar} rotuloFechar="Fechar">
      <label class="campo-livre">
        <span class="campo-rotulo">Modelo</span>
        <select value={escolha.modelo} onChange={(e) => escolher({ modelo: (e.currentTarget as HTMLSelectElement).value as Modelo })}>
          {MODELOS.map(([v, n]) => <option value={v}>{n}</option>)}
        </select>
      </label>
      <label class="campo-livre">
        <span class="campo-rotulo">Marca d'água</span>
        <select value={String(escolha.marca)} onChange={(e) => escolher({ marca: Number((e.currentTarget as HTMLSelectElement).value) as Marca })}>
          {MARCAS.map(([v, n]) => <option value={String(v)}>{n}</option>)}
        </select>
      </label>
      {grupo('parte', 'Partes')}
      {grupo('grafico', 'Gráficos')}
      {(daVisita.length > 0 || resto.length > 0) && <h3 class="rel-grupo">Gravações</h3>}
      {!carregada && <p class="nota">Carregando as gravações…</p>}
      {daVisita.map((g) => item(`grav:${g.id}`, quando(g.inicio), detalhe(g)))}
      {resto.length > 0 && (outras ? resto.map((g) => (
        <label class="grav-chave rel-item">
          <input type="checkbox" checked={false} onChange={() => { setIncluidas((l) => [...l, g.id]); marcar(`grav:${g.id}`, true); }} />
          <span><strong>{quando(g.inicio)}</strong><small>{detalhe(g)}{g.obs.trim() && ` · ${g.obs.trim()}`}</small></span>
        </label>
      )) : <button type="button" class="botao botao-texto" onClick={() => setOutras(true)}>Acrescentar outra gravação</button>)}
      <button type="button" class="botao botao-principal largura-toda" disabled={gerando || !carregada} onClick={() => void gerar()}>
        <Icone nome="enviar" />Gerar PDF
      </button>
      {msg && <p class="nota dados-msg" role="status">{msg}</p>}
    </Folha>
  );
}

const fmtMin = (s: number) => (s < 60 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);
