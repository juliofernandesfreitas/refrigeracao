import { diagnosticar, faixaSA, type Leituras } from '../core/diagnostico';
import type { Perfil } from '../core/perfis';
import { UNIDADES } from '../core/unidades';
import type { Config } from './config';
import { CampoNumero, fmt, lerNumero } from './campos';
import { Expansivel } from './comp/Expansivel';
import { Mostrador } from './comp/Mostrador';
import { Icone } from './comp/Icone';
import { ResultadoDiagnostico } from './ResultadoDiagnostico';
import type { ArExterno } from './automatico';
import { useEffect, useState } from 'preact/hooks';
import { FotoManifold } from './FotoManifold';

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

/** Rótulos curtos dos campos obrigatórios, na tela agrupada por lado do manifold. */
const CURTOS: Record<string, string> = { pBaixa: 'Pressão', tSuccao: 'Temp. sucção', pAlta: 'Pressão', tLiquido: 'Temp. líquido' };

/** Leituras extras que mais ajudam em cada tipo de sistema (o resto fica em "Outras leituras"). */
function recomendadas(perfil: Perfil): string[] {
  if (perfil.expansao === 'capilar') return ['tbuRetorno', 'tArCondensador', 'tArRetorno', 'tArInsuflamento', 'corrente', 'correnteNominal'];
  if (perfil.dtAr !== null) return ['tSaidaEvap', 'tArCondensador', 'tArRetorno', 'tArInsuflamento', 'corrente', 'correnteNominal'];
  return ['tSaidaEvap', 'tArRetorno', 'tArCondensador', 'tDescarga', 'corrente', 'correnteNominal'];
}

interface Props {
  cfg: Config;
  leituras: Campos;
  setLeituras: (f: (x: Campos) => Campos) => void;
  arExterno: ArExterno | null;
  aoTrocarFluido: (id: string) => void;
  /** Tela de resultado aberta (como no protótipo): mostra só o resultado. */
  resultadoAberto: boolean;
  abrirResultado: () => void;
  fecharResultado: () => void;
}

export function Diagnostico({ cfg, leituras: c, setLeituras: setC, arExterno, aoTrocarFluido, resultadoAberto, abrirResultado, fecharResultado }: Props) {
  const [foto, setFoto] = useState<File | null>(null);
  const perfil = cfg.perfis.find((p) => p.id === cfg.perfil) ?? cfg.perfis[0];
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;
  // Valores automáticos entram só quando o campo está vazio; o que o técnico digita sempre vale.
  const auto: Campos = arExterno ? { tArCondensador: fmt(arExterno.valor) } : {};
  const campo = (k: string) => c[k] || auto[k] || '';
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

  const faltam = OBRIGATORIOS.filter((o) => num(o.k) === undefined).length;
  const arEstimado = !c.tArCondensador && auto.tArCondensador !== undefined;
  const idsRec = recomendadas(perfil);
  const rec = idsRec.map((k) => EXTRAS.find((e) => e.k === k)!);
  const outras = EXTRAS.filter((e) => !idsRec.includes(e.k));
  const preenchidas = (lista: typeof EXTRAS) => lista.filter((e) => (c[e.k] ?? '') !== '').length;

  const campoExtra = (e: (typeof EXTRAS)[number]) => (
    <CampoNumero formato="linha" rotulo={e.rotulo} unidade={e.unidade} valor={c[e.k] ?? ''} onValor={mudar(e.k)}
      ajuda={e.ajuda} negativo={e.unidade !== 'A'}
      sugestao={auto[e.k] ? { valor: auto[e.k], origem: `Previsão do tempo às ${arExterno!.hora} (estimado)` } : undefined} />
  );

  const lado = (titulo: string, classe: string, nota: string, ks: [string, string]) => (
    <section class={`lado ${classe}`}>
      <div class="lado-topo">
        <span class="lado-marca" aria-hidden="true" />
        <h2>{titulo}</h2>
      </div>
      <div class="lado-campos">
        {ks.map((k) => {
          const o = OBRIGATORIOS.find((x) => x.k === k)!;
          return <CampoNumero rotulo={CURTOS[k]} unidade={o.tipo === 'p' ? uni : '°C'} valor={c[k] ?? ''} onValor={mudar(k)} />;
        })}
      </div>
      <p class="lado-nota">{nota}</p>
    </section>
  );

  const fsa = resultado ? faixaSA(perfil, resultado.d.calculos) : null;
  const rotuloSA = fsa && fsa.origem === 'SA do evaporador' ? 'SA evaporador' : 'SA total';
  const escolherFoto = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = ''; // deixa escolher a mesma foto de novo
    if (f) setFoto(f);
  };
  const botaoFoto = (rotulo: string, icone: 'camera' | 'galeria', classe: string, camera: boolean) => (
    <label class={`botao ${classe} foto-escolher`}>
      <Icone nome={icone} />{rotulo}
      <input type="file" accept="image/*" capture={camera ? 'environment' : undefined} class="so-leitor" onChange={escolherFoto} />
    </label>
  );

  // Sem as quatro leituras não há resultado: a tela de resultado fecha sozinha.
  useEffect(() => { if (resultadoAberto && !resultado) fecharResultado(); }, [resultadoAberto, resultado === null]);

  if (resultadoAberto && resultado) {
    return (
      <>
        <ResultadoDiagnostico {...resultado} perfilId={perfil.id} cfg={cfg} arEstimado={arEstimado ? arExterno : null} continuo />
        <section class="cartao fechar-servico">
          <h2 class="cartao-titulo">Antes de fechar o serviço</h2>
          <p class="nota ajuda">Faltou alguma leitura ou quer conferir de novo? Volte às leituras: tudo que você digitou continua lá.</p>
          <button type="button" class="botao botao-principal" onClick={fecharResultado}>Medir mais</button>
        </section>
      </>
    );
  }

  return (
    <>
      <section class="cartao foto-entrada">
        <h2 class="cartao-titulo">Ler do manifold digital</h2>
        <p class="nota ajuda">Tire uma foto do visor, ou escolha na galeria o print da tela do app do manifold, e o app preenche pressões e temperaturas.</p>
        <div class="foto-entrada-botoes">
          {botaoFoto('Tirar foto', 'camera', 'botao-principal', true)}
          {botaoFoto('Da galeria', 'galeria', 'botao-secundario', false)}
        </div>
      </section>
      <FotoManifold cfg={cfg} arquivo={foto} aoFechar={() => setFoto(null)} aoTrocarFluido={aoTrocarFluido}
        aoPreencher={(campos) => { setC((x) => ({ ...x, ...campos })); setFoto(null); }} />

      {lado('Lado de baixa', 'lado-baixa', `${OBRIGATORIOS[0].ajuda}; temperatura ${OBRIGATORIOS[1].ajuda.toLowerCase()}.`, ['pBaixa', 'tSuccao'])}
      {lado('Lado de alta', 'lado-alta', `${OBRIGATORIOS[2].ajuda}; temperatura na ${OBRIGATORIOS[3].ajuda.toLowerCase()}.`, ['pAlta', 'tLiquido'])}

      <section class="cartao cartao-lista">
        <h2 class="cartao-titulo">Leituras que ajudam neste sistema</h2>
        {rec.map(campoExtra)}
        <Expansivel titulo="Outras leituras" resumo={`${preenchidas(outras)} de ${outras.length}`}>
          {outras.map(campoExtra)}
        </Expansivel>
      </section>

      <Expansivel classe="cartao" titulo="Protocolo em 8 passos">
        <ol class="passos">{PASSOS.map((p) => <li>{p}</li>)}</ol>
      </Expansivel>

      {!resultado && <p class="nota ajuda centro espera">Preencha as quatro leituras do manifold para ver o resultado.</p>}

      <button type="button" class={`barra-resultado ${resultado ? 'completa' : ''}`} onClick={abrirResultado} disabled={!resultado}
        aria-label={resultado ? 'Ver o resultado completo' : `Faltam ${faltam} de 4 leituras`}>
        {resultado && fsa ? (
          <>
            <Mostrador rotulo={rotuloSA} valor={fsa.valor} unidade="K" faixa={fsa.faixa} estado={resultado.d.indicadores.sa} />
            <Mostrador rotulo="Sub-resfr." valor={resultado.d.calculos.sr} unidade="K" faixa={perfil.sr} estado={resultado.d.indicadores.sr} />
            <span class="barra-resultado-seta"><Icone nome="direita" /></span>
          </>
        ) : (
          <span class="barra-resultado-falta">
            <span class="pontos-progresso" aria-hidden="true">
              {OBRIGATORIOS.map((o) => <span class={num(o.k) !== undefined ? 'cheio' : ''} />)}
            </span>
            Faltam {faltam} de 4 leituras
          </span>
        )}
      </button>
    </>
  );
}
