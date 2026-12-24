import { useState } from 'preact/hooks';
import dados from '../data/fluidos-info.json';
import { FLUIDOS } from '../core/saturacao';
import { fmt } from './campos';
import { Folha } from './comp/Folha';

interface Componente { componente: string; nome: string; formula: string; massa: number }
interface Info {
  id: string; rotulo: string; classe: string; classeTexto: string; tipo: string;
  familia: string; oleo: string; aplicacao: string; substitui: string | null;
  nomeQuimico?: string | null; formula?: string; cas?: string | null;
  composicao?: Componente[]; serie?: string; glide?: number;
  gwp: number | null; odp: number; massaMolar: number | null;
  ebulicaoBolha: number | null; ebulicaoOrvalho: number | null;
  tcrit: number | null; pcritBar: number | null; densidadeLiquido25: number | null; nota?: string;
}

const FICHAS = dados.fluidos as Info[];

/** Ficha do fluido: fórmula, composição, propriedades, segurança, óleo e aplicação. */
export function FichaFluido({ id }: { id: string }) {
  const f = FICHAS.find((x) => x.id === id);
  if (!f) return <p class="nota">Sem ficha para este fluido.</p>;
  const mistura = f.tipo === 'mistura';
  const aviso = FLUIDOS.find((x) => x.id === id)?.nota;
  const linhas: [string, string][] = [
    ['Família', f.familia],
    ['Massa molar', f.massaMolar !== null ? `${fmt(f.massaMolar, 2)} g/mol` : '—'],
    [mistura ? 'Ebulição a 1 atm (bolha / orvalho)' : 'Ebulição a 1 atm',
      f.ebulicaoBolha === null ? '—' : mistura ? `${fmt(f.ebulicaoBolha)} / ${fmt(f.ebulicaoOrvalho)} °C` : `${fmt(f.ebulicaoBolha)} °C`],
    ...(mistura && f.glide !== undefined ? [['Glide a 1 atm', `${fmt(f.glide)} K`] as [string, string]] : []),
    ['Temperatura crítica', f.tcrit !== null ? `${fmt(f.tcrit)} °C` : '—'],
    ['Pressão crítica', f.pcritBar !== null ? `${fmt(f.pcritBar)} bar abs.` : '—'],
    ['Líquido a 25 °C', f.densidadeLiquido25 !== null ? `${fmt(f.densidadeLiquido25, 0)} kg/m³` : f.tcrit !== null && f.tcrit <= 25 ? 'acima do ponto crítico' : '—'],
    ['GWP (100 anos)', f.gwp !== null ? f.gwp.toLocaleString('pt-BR') : '—'],
    ['ODP (camada de ozônio)', f.odp === 0 ? '0' : fmt(f.odp, 3)],
    ['Óleo usual', f.oleo],
    ['Aplicação típica', f.aplicacao],
    ...(f.substitui ? [['Substitui', f.substitui] as [string, string]] : []),
    ...(f.cas ? [['Número CAS', f.cas] as [string, string]] : []),
  ];
  return (
    <div class="ficha">
      <div class="ficha-topo">
        <div class="ficha-formula">{mistura ? f.composicao!.map((c) => c.componente).join(' + ') : f.formula}</div>
        <div class="ficha-nome">{mistura ? `Mistura ${f.serie}` : f.nomeQuimico}</div>
        <div class={`ficha-classe classe-${f.classe.startsWith('sem') ? 'sem' : f.classe.toLowerCase()}`}>
          {!f.classe.startsWith('sem') && <strong>{f.classe} </strong>}{f.classeTexto}
        </div>
      </div>

      {mistura && (
        <section>
          <h3 class="ficha-sub">Composição (% em massa)</h3>
          <dl class="grandezas">
            {f.composicao!.map((c) => (
              <div class="grandeza">
                <dt>{c.componente} <span class="ficha-quimico">{c.formula}</span><span class="grandeza-faixa">{c.nome}</span></dt>
                <dd>{fmt(c.massa)} %</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section>
        <h3 class="ficha-sub">Propriedades</h3>
        <dl class="grandezas">
          {linhas.map(([a, b]) => (
            <div class="grandeza"><dt>{a}</dt><dd class="ficha-valor">{b}</dd></div>
          ))}
        </dl>
      </section>

      {aviso && <p class="nota-estimado">{aviso}</p>}
      {f.nota && <p class="nota-estimado">{f.nota}</p>}
      <p class="nota">Propriedades calculadas com {dados.fonte}. Óleo e aplicação são referência geral: confira com o fabricante do compressor.</p>
    </div>
  );
}

/** Botão pequeno "i" que abre a ficha do fluido. */
export function BotaoFichaFluido({ id, rotulo, claro = false }: { id: string; rotulo: string; claro?: boolean }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" class={`botao-info${claro ? ' claro' : ''}`} aria-label={`Informações do ${rotulo}`}
        onClick={(e) => { e.stopPropagation(); setAberta(true); }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" /><path d="M12 11v6" /><path d="M12 7.5h.01" />
        </svg>
      </button>
      <Folha aberta={aberta} titulo={rotulo} aoFechar={() => setAberta(false)}>
        <FichaFluido id={id} />
      </Folha>
    </>
  );
}
