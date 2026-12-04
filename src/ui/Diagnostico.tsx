import { useState } from 'preact/hooks';
import { diagnosticar, faixaSA, type Leituras, type Estado, type Indicadores } from '../core/diagnostico';
import { COMPRESSORES, type TipoCompressor } from '../core/perfis';
import { fluido } from '../core/saturacao';
import { UNIDADES } from '../core/unidades';
import type { Config } from './config';
import { CampoNumero, Cartao, Selecao, fmt, lerNumero } from './campos';
import { Sistema } from './Sistema';

type Campos = Record<string, string>;

const OBRIGATORIOS: { k: string; rotulo: string; tipo: 'p' | 't'; ajuda: string }[] = [
  { k: 'pBaixa', rotulo: 'Pressão de baixa (sucção)', tipo: 'p', ajuda: 'Válvula de serviço da sucção' },
  { k: 'tSuccao', rotulo: 'Temperatura na sucção do compressor', tipo: 't', ajuda: 'Cerca de 15 cm antes do compressor' },
  { k: 'pAlta', rotulo: 'Pressão de alta (líquido ou descarga)', tipo: 'p', ajuda: 'Válvula de serviço do líquido ou da descarga' },
  { k: 'tLiquido', rotulo: 'Temperatura da linha de líquido', tipo: 't', ajuda: 'Saída do condensador' },
];

const EXTRAS: { k: string; rotulo: string; unidade: string; ajuda?: string }[] = [
  { k: 'tArRetorno', rotulo: 'Ar de retorno (ou da câmara), bulbo seco', unidade: '°C' },
  { k: 'tbuRetorno', rotulo: 'Ar de retorno, bulbo úmido', unidade: '°C', ajuda: 'Para o SA alvo em capilar' },
  { k: 'tArInsuflamento', rotulo: 'Ar de insuflamento', unidade: '°C' },
  { k: 'tArCondensador', rotulo: 'Ar de entrada do condensador', unidade: '°C', ajuda: 'Medido à sombra' },
  { k: 'tSaidaEvap', rotulo: 'Saída do evaporador', unidade: '°C', ajuda: 'Junto ao bulbo da válvula' },
  { k: 'tDescarga', rotulo: 'Temperatura de descarga', unidade: '°C', ajuda: '15 cm após o compressor, sensor isolado' },
  { k: 'corrente', rotulo: 'Corrente do compressor', unidade: 'A' },
  { k: 'correnteNominal', rotulo: 'Corrente da placa (RLA)', unidade: 'A' },
  { k: 'tFiltroEntrada', rotulo: 'Entrada do filtro secador', unidade: '°C' },
  { k: 'tFiltroSaida', rotulo: 'Saída do filtro secador', unidade: '°C' },
];

const NOMES: Record<keyof Indicadores, string> = {
  pBaixa: 'Pressão de baixa', pAlta: 'Pressão de alta', sa: 'Superaquecimento', sr: 'Sub-resfriamento',
  corrente: 'Corrente', dtAr: 'Queda de temp. do ar',
};

const SETA: Record<Estado, string> = { baixo: '↓ baixo', normal: '= normal', alto: '↑ alto' };

const PASSOS = [
  'Inspeção do ar e limpeza: filtros, serpentinas, ventiladores, recirculação de ar quente. Antes de ligar o manômetro.',
  'Identificação: fluido da etiqueta, dispositivo de expansão, reservatório de líquido, inverter.',
  'Teste de pressão estática, só se houver suspeita de não condensáveis ou vazamento grande.',
  'Instale os instrumentos e espere de 10 a 20 minutos em regime estável.',
  'Registre todas as leituras ao mesmo tempo.',
  'Conversão pressão × temperatura com altitude: orvalho para SA, bolha para SR (o app faz).',
  'Análise cruzada pela matriz de falhas (o app faz).',
  'Correção e comissionamento: reparo, filtro secador novo, nitrogênio, vácuo abaixo de 500 mícrons com teste de decaimento, carga por balança.',
];

export function Diagnostico({ cfg, set }: { cfg: Config; set: (m: Partial<Config>) => void }) {
  const [c, setC] = useState<Campos>({});
  const [extras, setExtras] = useState(false);
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;
  const campo = (k: string) => c[k] ?? '';
  const mudar = (k: string) => (v: string) => setC((x) => ({ ...x, [k]: v }));

  const num = (k: string) => lerNumero(campo(k));
  const completos = OBRIGATORIOS.every((o) => num(o.k) !== undefined);
  let resultado = null;
  if (completos) {
    const l: Leituras = {
      fluido: cfg.fluido, unidade: cfg.unidade, altitude: lerNumero(cfg.altitude) ?? 0, compressor: cfg.compressor,
      pBaixa: num('pBaixa')!, pAlta: num('pAlta')!, tSuccao: num('tSuccao')!, tLiquido: num('tLiquido')!,
    };
    for (const e of EXTRAS) (l as unknown as Record<string, number | undefined>)[e.k] = num(e.k);
    resultado = { d: diagnosticar(perfil, l), l };
  }

  return (
    <>
      <Cartao titulo="Sistema">
        <Sistema cfg={cfg} set={set} />
        <Selecao rotulo="Tipo de sistema" valor={perfil.id} onValor={(p) => set({ perfil: p })}
          opcoes={cfg.perfis.map((p) => ({ id: p.id, nome: p.nome }))} />
        <Selecao<TipoCompressor> rotulo="Compressor" valor={cfg.compressor} onValor={(compressor) => set({ compressor })}
          opcoes={COMPRESSORES.map((x) => ({ id: x.id, nome: x.nome }))} />
        <p class="nota">Carga: {perfil.carga}.{perfil.observacao ? ` ${perfil.observacao}` : ''}</p>
      </Cartao>

      <details class="cartao passos">
        <summary>Protocolo em 8 passos</summary>
        <ol>{PASSOS.map((p) => <li>{p}</li>)}</ol>
      </details>

      <Cartao titulo="Leituras">
        {OBRIGATORIOS.map((o) => (
          <CampoNumero rotulo={o.rotulo} unidade={o.tipo === 'p' ? uni : '°C'} valor={campo(o.k)} onValor={mudar(o.k)} ajuda={o.ajuda} />
        ))}
        <button type="button" class="secundario" onClick={() => setExtras(!extras)}>
          {extras ? 'Esconder leituras extras' : 'Leituras extras (deixam o diagnóstico mais seguro)'}
        </button>
        {extras && (
          <div class="grade2">
            {EXTRAS.map((e) => (
              <CampoNumero rotulo={e.rotulo} unidade={e.unidade} valor={campo(e.k)} onValor={mudar(e.k)} ajuda={e.ajuda} negativo={e.unidade !== 'A'} />
            ))}
          </div>
        )}
        <button type="button" class="link" onClick={() => setC({})}>Limpar leituras</button>
      </Cartao>

      {!completos && <p class="nota centro">Preencha as quatro leituras para ver o resultado.</p>}
      {resultado && <Resultado {...resultado} perfilId={perfil.id} cfg={cfg} />}
    </>
  );
}

function Resultado({ d, l, perfilId, cfg }: { d: ReturnType<typeof diagnosticar>; l: Leituras; perfilId: string; cfg: Config }) {
  const k = d.calculos;
  const perfil = cfg.perfis.find((p) => p.id === perfilId)!;
  const fsa = faixaSA(perfil, k);
  const mistura = fluido(l.fluido).tipo === 'mistura';
  const faixa = (f: [number, number] | null) => (f ? `${fmt(f[0])} a ${fmt(f[1])}` : '—');
  const linhas: [string, string, string][] = [
    [mistura ? 'Evaporação (orvalho)' : 'Evaporação', `${fmt(k.tEvap)} °C`, ''],
    [mistura ? 'Condensação (bolha / orvalho)' : 'Condensação', mistura ? `${fmt(k.tCondBolha)} / ${fmt(k.tCondOrvalho)} °C` : `${fmt(k.tCondBolha)} °C`, ''],
    ['SA total no compressor', `${fmt(k.saTotal)} K`, perfil.expansao === 'capilar' ? fsa.origem : faixa(perfil.saTotal)],
    ...(k.saEvap !== null ? [['SA do evaporador', `${fmt(k.saEvap)} K`, faixa(perfil.saEvap)] as [string, string, string]] : []),
    ...(k.saLinha !== null ? [['Ganho na linha de sucção', `${fmt(k.saLinha)} K`, ''] as [string, string, string]] : []),
    ['Sub-resfriamento', `${fmt(k.sr)} K`, faixa(perfil.sr)],
    ...(k.ctoa !== null ? [['CTOA (condensação − ar)', `${fmt(k.ctoa)} K`, faixa(perfil.ctoa)] as [string, string, string]] : []),
    ...(k.approach !== null ? [['Approach de líquido', `${fmt(k.approach)} K`, '3 a 6 (modernos)'] as [string, string, string]] : []),
    ...(k.dtd !== null ? [['DTD (ar − evaporação)', `${fmt(k.dtd)} K`, faixa(perfil.dtd)] as [string, string, string]] : []),
    ...(k.dtAr !== null ? [['Queda de temp. do ar', `${fmt(k.dtAr)} K`, faixa(perfil.dtAr)] as [string, string, string]] : []),
    ...(k.saDescarga !== null ? [['SA de descarga', `${fmt(k.saDescarga)} K`, ''] as [string, string, string]] : []),
    ...(k.correnteRel !== null ? [['Corrente / placa', `${fmt(k.correnteRel * 100, 0)} %`, '60 a 100 (a confirmar)'] as [string, string, string]] : []),
  ];
  const conhecidos = (Object.keys(d.indicadores) as (keyof Indicadores)[]).filter((x) => d.indicadores[x] !== null);
  const faltam: string[] = [];
  if (d.indicadores.pBaixa === null) faltam.push('ar de retorno (para avaliar a pressão de baixa)');
  if (d.indicadores.pAlta === null) faltam.push('ar de entrada do condensador (para avaliar a pressão de alta)');
  if (d.indicadores.corrente === null) faltam.push('corrente e corrente de placa');

  return (
    <>
      {k.avisosLeitura.length > 0 && (
        <Cartao classe="aviso">{k.avisosLeitura.map((a) => <p>{a}</p>)}</Cartao>
      )}
      <Cartao titulo="Resultado">
        <table class="tabela">
          <thead><tr><th>Grandeza</th><th>Medido</th><th>Faixa</th></tr></thead>
          <tbody>{linhas.map(([a, b, c]) => <tr><td>{a}</td><td class="num">{b}</td><td class="faixa">{c}</td></tr>)}</tbody>
        </table>
        <div class="indicadores">
          {conhecidos.map((x) => <span class={`ind ${d.indicadores[x]}`}>{NOMES[x]}: {SETA[d.indicadores[x]!]}</span>)}
        </div>
      </Cartao>

      {d.alertas.length > 0 && (
        <Cartao titulo="Alertas">
          {d.alertas.map((a) => <p class={`alerta ${a.nivel}`}>{a.texto}</p>)}
        </Cartao>
      )}

      <Cartao titulo="Diagnóstico provável">
        {d.normal && <p class="ok">As leituras estão dentro das faixas do tipo de sistema escolhido.</p>}
        {!d.normal && d.hipoteses.length === 0 && <p>O padrão não bate com nenhuma falha da tabela. Confira as leituras e complete as extras.</p>}
        {d.hipoteses.map((h, i) => (
          <div class="hipotese">
            <h3>{i + 1}. {h.falha.nome} <span class="pontos">{fmt(h.pontuacao * 100, 0)}%</span></h3>
            {h.contrariam.length > 0 && <p class="nota">Não combina: {h.contrariam.map((x) => NOMES[x].toLowerCase()).join(', ')}.</p>}
            <p><strong>Como confirmar:</strong> {h.falha.confirmar}</p>
          </div>
        ))}
        {faltam.length > 0 && <p class="nota">Para um diagnóstico mais seguro, informe: {faltam.join('; ')}.</p>}
        <p class="nota">Resultado provável. A decisão final é do técnico.</p>
      </Cartao>
    </>
  );
}
