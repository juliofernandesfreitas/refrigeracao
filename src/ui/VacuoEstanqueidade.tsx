/**
 * Vácuo e estanqueidade: teste com nitrogênio (início e fim com a temperatura, corrigido pela
 * temperatura), vácuo em mícrons com meta e teste de decaimento com cronômetro. Usa o manifold e o
 * testo 552 quando estão ao vivo; sem eles, tudo pode ser digitado. O resultado entra no atendimento.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { UNIDADES } from '../core/unidades';
import { FUNDO_VACUOMETRO, converterPressao, fmtDuracao, type PontoVacuo } from '../core/vacuo';
import type { Config } from './config';
import { CampoNumero, Cartao, fmt, lerNumero } from './campos';
import { Icone } from './comp/Icone';
import { Expansivel } from './comp/Expansivel';
import { useManifoldAoVivo } from './ManifoldBluetooth';
import { useVacuometro } from './VacuometroTesto';
import { BarraInstrumentos } from './BarraInstrumentos';
import {
  CASAS_PRESSAO, SERVICO_VAZIO, esperadaNoPonto, extremosN2, pressaoDoLado, TEXTO_DECAIMENTO, avisar, cancelarDecaimento, hora, iniciarVacuo, isolarBomba, marcarN2Fim, marcarN2Inicio,
  microns, mudarServico, refazerN2, refazerVacuo, registrarMicrons, resultadoDecaimento, resultadoN2, servicoVazio, terminarDecaimento,
  useAjustesVacuo, useServicoVacuo, type AjustesVacuo, type ServicoVacuo,
} from './vacuo';

interface Props {
  cfg: Config;
  topo?: ComponentChildren;
  fim?: ComponentChildren;
}

/** Hora de agora, atualizada a cada segundo enquanto `ativo`. */
function useAgora(ativo: boolean): number {
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => {
    if (!ativo) return;
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ativo]);
  return agora;
}

const segundosDesde = (iso: string, agora: number) => (agora - Date.parse(iso)) / 1000;

function Cronometro({ rotulo, segundos, aviso }: { rotulo: string; segundos: number; aviso?: boolean }) {
  return (
    <div class={`vq-cronometro${aviso ? ' vq-cronometro-fim' : ''}`} role="timer" aria-live="off">
      <span class="vq-cronometro-rotulo"><Icone nome="cronometro" tamanho={18} />{rotulo}</span>
      <span class="vq-cronometro-valor">{fmtDuracao(segundos)}</span>
    </div>
  );
}

function Veredito({ tipo, titulo, children }: { tipo: 'ok' | 'critico' | 'atencao'; titulo: string; children: ComponentChildren }) {
  if (tipo === 'ok') {
    return <div class="veredito ok"><span class="veredito-icone"><Icone nome="ok" espessura={3} /></span><div><h2>{titulo}</h2><p>{children}</p></div></div>;
  }
  return <div class={`alerta ${tipo} vq-alerta`}><Icone nome="alerta" /><div><strong>{titulo}</strong><p>{children}</p></div></div>;
}

/** Curva do vácuo em escala logarítmica, com a linha da meta ou do limite. */
function Grafico({ pontos, linha, rotulo }: { pontos: readonly PontoVacuo[]; linha: number; rotulo: string }) {
  if (pontos.length < 2) return null;
  const L = 320, A = 120, mx = 34, my = 8;
  const valores = [...pontos.map((p) => p[1]), linha];
  const lo = Math.log10(Math.max(10, Math.min(...valores) * 0.8)), hi = Math.log10(Math.min(FUNDO_VACUOMETRO, Math.max(...valores) * 1.25));
  const t0 = pontos[0][0], t1 = Math.max(pontos[pontos.length - 1][0], t0 + 1);
  const x = (t: number) => mx + ((t - t0) / (t1 - t0)) * (L - mx - 4);
  const y = (m: number) => my + (1 - (Math.log10(Math.max(m, 10)) - lo) / Math.max(hi - lo, 0.01)) * (A - 2 * my);
  const d = pontos.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
  return (
    <figure class="vq-grafico">
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Curva do vácuo em ${Math.round((t1 - t0) / 60)} minutos`}>
        <line x1={mx} x2={L - 4} y1={y(linha)} y2={y(linha)} class="vq-grafico-meta" />
        <text x={mx - 4} y={y(linha) + 4} class="vq-grafico-texto" text-anchor="end">{Math.round(linha)}</text>
        {Math.abs(y(linha) - my) > 14 && <text x={mx - 4} y={my + 8} class="vq-grafico-texto" text-anchor="end">{Math.round(10 ** hi)}</text>}
        {Math.abs(y(linha) - (A - my)) > 14 && <text x={mx - 4} y={A - my} class="vq-grafico-texto" text-anchor="end">{Math.round(10 ** lo)}</text>}
        <path d={d} class="vq-grafico-linha" />
      </svg>
      <figcaption>{rotulo} · {fmtDuracao(t1 - t0)}</figcaption>
    </figure>
  );
}

/* ---------- Nitrogênio ---------- */

/** Pressões do manifold durante o teste: alta e baixa, e a linha esperada só pela temperatura no lado do teste. */
function AcompanhamentoN2({ s, altitude, uni, casas, correndo }: { s: ServicoVacuo; altitude: number; uni: string; casas: number; correndo: boolean }) {
  const pts = s.monitor;
  const e = extremosN2(s);
  if (pts.length === 0) {
    return correndo ? <p class="nota ajuda">Com o manifold ao vivo, o app anota as pressões de alta e de baixa a cada 10 segundos, mesmo com a tela fechada.</p> : null;
  }
  const L = 320, A = 140, mx = 40, my = 10;
  const esperadas = pts.map((p) => esperadaNoPonto(s, p, altitude));
  // A escala segue o lado do teste (é nele que um vazamento pequeno aparece); o outro lado só entra se couber.
  const doLado = [...pts.map((p) => pressaoDoLado(p, s.lado)), ...esperadas].filter((v): v is number => v !== null);
  const lo0 = Math.min(...doLado), hi0 = Math.max(...doLado);
  const folga = Math.max((hi0 - lo0) * 0.15, 1);
  const lo = lo0 - folga, hi = hi0 + folga;
  const outro = pts.map((p) => (s.lado === 'alta' ? p[1] : p[2]));
  const outroCabe = outro.every((v) => v === null || (v >= lo && v <= hi));
  const ultimoOutro = [...outro].reverse().find((v) => v !== null) ?? null;
  const t1 = Math.max(pts[pts.length - 1][0], 1);
  const x = (t: number) => mx + (t / t1) * (L - mx - 4);
  const y = (v: number) => my + (1 - (v - lo) / (hi - lo)) * (A - 2 * my);
  const linha = (vals: (number | null)[]) => {
    let d = '', solto = true;
    vals.forEach((v, i) => {
      if (v === null) { solto = true; return; }
      d += `${solto ? 'M' : 'L'}${x(pts[i][0]).toFixed(1)},${y(v).toFixed(1)}`;
      solto = false;
    });
    return d;
  };
  const baixa = s.lado === 'baixa' || outroCabe ? linha(pts.map((p) => p[1])) : '';
  const alta = s.lado === 'alta' || outroCabe ? linha(pts.map((p) => p[2])) : '';
  const ultimo = pts[pts.length - 1];
  const agoraLado = pressaoDoLado(ultimo, s.lado);
  return (
    <div class="vq-acompanha">
      <div class="vq-numeros vq-numeros-3">
        <span><small>Menor</small>{e ? `${fmt(e.menor, casas)}` : '—'}</span>
        <span><small>Maior</small>{e ? `${fmt(e.maior, casas)}` : '—'}</span>
        <span><small>Última ({s.lado})</small>{fmt(agoraLado, casas)}</span>
      </div>
      <figure class="vq-grafico">
        <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Pressões do manifold em ${Math.round(t1 / 60)} minutos`}>
          <path d={linha(esperadas)} class="vq-grafico-meta" fill="none" />
          {baixa && <path d={baixa} class="vq-grafico-linha vq-linha-baixa" />}
          {alta && <path d={alta} class="vq-grafico-linha vq-linha-alta" />}
          <text x={mx - 4} y={my + 8} class="vq-grafico-texto" text-anchor="end">{fmt(hi, casas)}</text>
          <text x={mx - 4} y={A - my} class="vq-grafico-texto" text-anchor="end">{fmt(lo, casas)}</text>
        </svg>
        <figcaption>
          <span class="vq-legenda vq-legenda-alta">alta</span> <span class="vq-legenda vq-legenda-baixa">baixa</span>{' '}
          <span class="vq-legenda vq-legenda-esperada">esperada pela temperatura</span> · {uni} · {fmtDuracao(t1)} · {pts.length} leituras
          {!outroCabe && ultimoOutro !== null && <> · lado de {s.lado === 'alta' ? 'baixa' : 'alta'} fora da escala: {fmt(ultimoOutro, casas)} {uni}</>}
        </figcaption>
      </figure>
    </div>
  );
}

function CartaoN2({ cfg, s, ajustes }: { cfg: Config; s: ServicoVacuo; ajustes: AjustesVacuo }) {
  const bt = useManifoldAoVivo();
  const [ladoEscolhido, setLado] = useState<'alta' | 'baixa'>('alta');
  const lado = s.n2Inicio ? s.lado : ladoEscolhido;
  const [pTxt, setPTxt] = useState('');
  const [tTxt, setTTxt] = useState('');
  const correndo = !!s.n2Inicio && !s.n2Fim;
  const agora = useAgora(correndo);
  const unidade = s.n2Inicio ? s.unidade : cfg.unidade;
  const uni = UNIDADES.find((u) => u.id === unidade)!.rotulo;
  const casas = CASAS_PRESSAO[unidade];
  const altitude = lerNumero(cfg.altitude) ?? 0;

  const l = bt.estado === 'lendo' ? bt.leitura : null;
  const psi = l ? (lado === 'alta' ? l.pAlta : l.pBaixa) : null;
  const pinca = l ? (lado === 'alta' ? l.tAlta : l.tBaixa) : null;
  const pVivo = psi !== null ? converterPressao(psi, 'psig', unidade) : null;
  const pressao = lerNumero(pTxt) ?? pVivo ?? undefined;
  const temperatura = lerNumero(tTxt) ?? pinca ?? undefined;
  const pronto = pressao !== undefined && temperatura !== undefined;

  const marcar = (qual: 'inicio' | 'fim') => {
    if (!pronto) return;
    const m = { pressao, temperatura, quando: new Date().toISOString(), fonte: lerNumero(pTxt) === undefined ? 'manifold' as const : 'digitado' as const };
    mudarServico((x) => (qual === 'inicio' ? marcarN2Inicio(x, m, cfg.unidade, ajustes.toleranciaPsi, lado) : marcarN2Fim(x, m)));
    setPTxt(''); setTTxt('');
  };

  const r = resultadoN2(s, altitude);
  // Durante o teste: como está agora, comparado com o esperado pela temperatura de agora.
  const previa = correndo && s.n2Inicio && pronto ? resultadoN2({ ...s, n2Fim: { pressao, temperatura, quando: new Date(agora).toISOString(), fonte: 'manifold' } }, altitude) : null;

  return (
    <Cartao titulo="Teste com nitrogênio" classe="vq-cartao">
      {!r && (
        <>
          <p class="nota ajuda">
            {s.n2Inicio
              ? 'Deixe o nitrogênio parado o tempo do teste. No fim, marque de novo: o app desconta o que a pressão muda só pela temperatura.'
              : 'Pressurize com nitrogênio, feche o cilindro e marque o início. A temperatura pode ser a da pinça no tubo ou a do ambiente.'}
          </p>
          {l && (
            <div class="vq-vivo">
              <p class="bt-ao-vivo" role="status"><span class="bt-ponto" aria-hidden="true" />Manifold ao vivo</p>
              {s.n2Inicio ? <span class="pm-fluido">Lado de {lado}</span> : (
                <div class="chips" role="group" aria-label="Lado do manifold">
                  <button type="button" class={`chip ${lado === 'alta' ? 'ativo' : ''}`} aria-pressed={lado === 'alta'} onClick={() => setLado('alta')}>Lado de alta</button>
                  <button type="button" class={`chip ${lado === 'baixa' ? 'ativo' : ''}`} aria-pressed={lado === 'baixa'} onClick={() => setLado('baixa')}>Lado de baixa</button>
                </div>
              )}
            </div>
          )}
          <div class="lado-campos">
            <CampoNumero rotulo="Pressão" unidade={uni} valor={pTxt} onValor={setPTxt} negativo={false} sequencia={false}
              sugestao={pVivo !== null ? { valor: fmt(pVivo, casas), origem: 'Manifold' } : undefined} />
            <CampoNumero rotulo="Temperatura" unidade="°C" valor={tTxt} onValor={setTTxt} sequencia={false}
              sugestao={pinca !== null ? { valor: fmt(pinca), origem: 'Pinça' } : undefined} />
          </div>
        </>
      )}

      {s.n2Inicio && (
        <p class="vq-marca"><span>Início</span><strong>{fmt(s.n2Inicio.pressao, casas)} {uni} a {fmt(s.n2Inicio.temperatura)} °C</strong><small>{hora(s.n2Inicio.quando)}</small></p>
      )}
      {s.n2Fim && (
        <p class="vq-marca"><span>Fim</span><strong>{fmt(s.n2Fim.pressao, casas)} {uni} a {fmt(s.n2Fim.temperatura)} °C</strong><small>{hora(s.n2Fim.quando)}</small></p>
      )}

      {correndo && s.n2Inicio && <Cronometro rotulo="Tempo de teste" segundos={segundosDesde(s.n2Inicio.quando, agora)} />}
      {previa && (
        <p class="nota vq-previa" role="status">
          Agora: esperado {fmt(previa.esperada, casas)} {uni} pela temperatura, lido {fmt(pressao, casas)} {uni}
          {previa.situacao === 'caiu' ? ` (já caiu ${fmt(previa.queda, casas)} ${uni} a mais)` : ''}.
        </p>
      )}

      <AcompanhamentoN2 s={s} altitude={altitude} uni={uni} casas={casas} correndo={correndo} />

      {r && (
        r.situacao === 'caiu'
          ? <Veredito tipo="critico" titulo={`Caiu ${fmt(r.queda, casas)} ${uni} além do esperado`}>Esperado só pela temperatura: {fmt(r.esperada, casas)} {uni}. Provável vazamento: procure com espuma ou detector antes do vácuo.</Veredito>
          : r.situacao === 'subiu'
            ? <Veredito tipo="atencao" titulo="Sem queda, mas subiu além do esperado">Esperado: {fmt(r.esperada, casas)} {uni}. Confira se a temperatura do início e do fim foram medidas no mesmo lugar.</Veredito>
            : <Veredito tipo="ok" titulo="Sem queda: estanque">Esperado só pela temperatura: {fmt(r.esperada, casas)} {uni}; ficou dentro de {fmt(s.toleranciaPsi)} psi em {Math.round(r.minutos)} min.</Veredito>
      )}

      <div class="dados-acoes">
        {!s.n2Inicio && <button type="button" class="botao botao-principal" disabled={!pronto} onClick={() => marcar('inicio')}><Icone nome="cronometro" />Marcar início</button>}
        {correndo && <button type="button" class="botao botao-principal" disabled={!pronto} onClick={() => marcar('fim')}>Marcar fim</button>}
        {s.n2Inicio && <button type="button" class="botao botao-secundario" onClick={() => mudarServico(refazerN2)}>{r ? 'Refazer o teste' : 'Cancelar'}</button>}
      </div>
      {!pronto && !r && <p class="nota ajuda">{l ? 'Falta a temperatura: a pinça desse lado não está ligada.' : 'Digite a pressão e a temperatura.'}</p>}
    </Cartao>
  );
}

/* ---------- Vácuo ---------- */

function CartaoVacuo({ s, ajustes }: { s: ServicoVacuo; ajustes: AjustesVacuo }) {
  const v = useVacuometro();
  const [mTxt, setMTxt] = useState('');
  const d = s.decaimento;
  const testando = !!d && !d.fim;
  const agora = useAgora(!!s.vacuoInicio || testando);
  const vivo = v.estado === 'lendo' && v.leitura ? (v.leitura.microns ?? FUNDO_VACUOMETRO) : null;
  const digitado = lerNumero(mTxt);
  const atual = vivo ?? digitado ?? null;

  /** Leitura digitada (sem o vacuômetro): entra na curva como se viesse dele. */
  const registrar = () => {
    if (digitado === undefined) return;
    const r = registrarMicrons(s, digitado, new Date());
    mudarServico(() => r.s);
    if (r.aviso) avisar();
    setMTxt('');
  };

  const rd = resultadoDecaimento(d);
  const restante = testando && d ? d.minutos * 60 - segundosDesde(d.inicio, agora) : 0;
  const acabouTempo = testando && restante <= 0;

  return (
    <Cartao titulo="Vácuo" classe="vq-cartao">
      {vivo !== null ? (
        <div class="vq-leitura" role="status">
          <span class="bt-ao-vivo"><span class="bt-ponto" aria-hidden="true" />testo 552 ao vivo</span>
          <span class={`vq-microns${vivo <= s.meta ? ' ok' : ''}`}>{vivo >= FUNDO_VACUOMETRO ? '> 20.000' : Math.round(vivo).toLocaleString('pt-BR')}<small> mícrons</small></span>
        </div>
      ) : (
        <>
          {(s.vacuoInicio || !d) && (
            <div class="vq-manual">
              <CampoNumero rotulo="Mícrons agora" unidade="µ" valor={mTxt} onValor={setMTxt} negativo={false} sequencia={false} formato="linha" />
              {(s.vacuoInicio && !d) || testando ? (
                <button type="button" class="botao botao-secundario" disabled={digitado === undefined} onClick={registrar}>Anotar</button>
              ) : null}
            </div>
          )}
        </>
      )}

      {!s.vacuoInicio && !d && (
        <>
          <p class="nota ajuda">Ligue a bomba e toque em Começar: o app marca a hora, desenha a curva e avisa com bipe quando chegar a {microns(ajustes.meta)}.</p>
          <div class="dados-acoes">
            <button type="button" class="botao botao-principal" onClick={() => mudarServico((x) => iniciarVacuo(x, ajustes.meta, new Date()))}><Icone nome="cronometro" />Começar o vácuo</button>
            {atual !== null && (
              <button type="button" class="botao botao-secundario" onClick={() => { mudarServico((x) => isolarBomba(x, atual, ajustes.minutos, ajustes.limite, new Date())); setMTxt(''); }}>Só o decaimento</button>
            )}
          </div>
        </>
      )}

      {s.vacuoInicio && !d && (
        <>
          <Cronometro rotulo="Tempo de vácuo" segundos={segundosDesde(s.vacuoInicio, agora)} />
          <div class="vq-numeros">
            <span><small>Meta</small>{microns(s.meta)}</span>
            <span><small>Menor</small>{s.menor === null ? '—' : microns(s.menor)}</span>
          </div>
          {s.metaEm
            ? <Veredito tipo="ok" titulo={`Meta atingida às ${hora(s.metaEm)}`}>Em {fmtDuracao(segundosDesde(s.vacuoInicio, Date.parse(s.metaEm)))}. Feche o registro da bomba e faça o teste de decaimento.</Veredito>
            : <p class="nota">Ainda acima da meta.</p>}
          <Grafico pontos={s.curva} linha={s.meta} rotulo="Curva do vácuo" />
          <div class="dados-acoes">
            <button type="button" class="botao botao-principal" disabled={atual === null}
              onClick={() => { if (atual !== null) { mudarServico((x) => isolarBomba(x, atual, ajustes.minutos, ajustes.limite, new Date())); setMTxt(''); } }}>
              Isolar a bomba e testar
            </button>
            <button type="button" class="botao botao-secundario" onClick={() => mudarServico(refazerVacuo)}>Recomeçar</button>
          </div>
          {atual === null && <p class="nota ajuda">Para isolar a bomba, o app precisa da leitura de agora: conecte o testo 552 ou digite os mícrons.</p>}
          {atual !== null && atual > ajustes.limite && <p class="nota">Ainda acima do limite do decaimento ({microns(ajustes.limite)}): o teste não vai passar. Continue o vácuo.</p>}
        </>
      )}

      {testando && d && (
        <>
          <Cronometro rotulo={acabouTempo ? 'Tempo do teste acabou' : 'Faltam'} segundos={Math.max(0, restante)} aviso={acabouTempo} />
          <div class="vq-numeros">
            <span><small>Bomba isolada com</small>{microns(d.microns0)}</span>
            <span><small>Limite</small>{microns(d.limite)}</span>
          </div>
          {atual !== null && (
            <p class="nota" role="status">
              {atual >= d.microns0
                ? `Subiu ${Math.round(atual - d.microns0).toLocaleString('pt-BR')} µ até agora.`
                : `Desceu ${Math.round(d.microns0 - atual).toLocaleString('pt-BR')} µ: a bomba ainda está puxando? Feche o registro dela.`}
            </p>
          )}
          <Grafico pontos={d.pontos} linha={d.limite} rotulo="Decaimento" />
          <div class="dados-acoes">
            <button type="button" class={`botao ${acabouTempo ? 'botao-principal' : 'botao-secundario'}`} disabled={atual === null}
              onClick={() => { if (atual !== null) { mudarServico((x) => terminarDecaimento(x, atual, new Date())); avisar(); setMTxt(''); } }}>
              Terminar agora
            </button>
            <button type="button" class="botao botao-secundario" onClick={() => mudarServico(cancelarDecaimento)}>Cancelar teste</button>
          </div>
          {vivo !== null && <p class="nota ajuda">Com o testo 552 ao vivo, o teste termina sozinho no fim do tempo, com bipe.</p>}
        </>
      )}

      {rd && d && d.micronsFim !== undefined && (
        <>
          {rd.resultado === 'passou'
            ? <Veredito tipo="ok" titulo="Decaimento: passou">De {microns(d.microns0)} para {microns(d.micronsFim)} em {d.minutos} min, abaixo do limite de {microns(d.limite)}.</Veredito>
            : <Veredito tipo={rd.resultado === 'umidade' || rd.resultado === 'cedo' ? 'atencao' : 'critico'} titulo="Decaimento: não passou">
                De {microns(d.microns0)} para {microns(d.micronsFim)}, acima de {microns(d.limite)}: {TEXTO_DECAIMENTO[rd.resultado].replace('não passou: ', '')}.
              </Veredito>}
          <Grafico pontos={d.pontos} linha={d.limite} rotulo="Decaimento" />
          <div class="dados-acoes">
            <button type="button" class="botao botao-secundario" onClick={() => mudarServico(cancelarDecaimento)}>{rd.resultado === 'passou' ? 'Repetir o teste' : 'Voltar ao vácuo'}</button>
            <button type="button" class="botao botao-secundario" onClick={() => mudarServico(refazerVacuo)}>Recomeçar do zero</button>
          </div>
        </>
      )}
    </Cartao>
  );
}

/* ---------- Ajustes ---------- */

function CampoAjuste({ rotulo, unidade, valor, aoMudar }: { rotulo: string; unidade: string; valor: number; aoMudar: (n: number) => void }) {
  const [t, setT] = useState(() => fmt(valor, valor % 1 ? 1 : 0));
  return (
    <CampoNumero rotulo={rotulo} unidade={unidade} valor={t} formato="linha" negativo={false} sequencia={false}
      onValor={(x) => { setT(x); const n = lerNumero(x); if (n !== undefined && n > 0) aoMudar(n); }} />
  );
}

export function VacuoEstanqueidade({ cfg, topo, fim }: Props) {
  const s = useServicoVacuo();
  const [ajustes, setAjustes] = useAjustesVacuo();
  const [confirmar, setConfirmar] = useState(false);
  return (
    <>
      {topo}
      <p class="introducao">Comprovante do serviço: estanqueidade com nitrogênio, vácuo em mícrons e teste de decaimento. Entra no atendimento quando você salvar.</p>
      <BarraInstrumentos />
      <CartaoN2 cfg={cfg} s={s} ajustes={ajustes} />
      <CartaoVacuo s={s} ajustes={ajustes} />
      <Expansivel classe="cartao" titulo="Ajustes do teste" resumo={`${ajustes.meta} µ · ${ajustes.minutos} min · ${ajustes.limite} µ`}>
        <CampoAjuste rotulo="Meta de vácuo" unidade="µ" valor={ajustes.meta} aoMudar={(meta) => setAjustes({ meta })} />
        <CampoAjuste rotulo="Tempo do decaimento" unidade="min" valor={ajustes.minutos} aoMudar={(minutos) => setAjustes({ minutos })} />
        <CampoAjuste rotulo="Limite do decaimento" unidade="µ" valor={ajustes.limite} aoMudar={(limite) => setAjustes({ limite })} />
        <CampoAjuste rotulo="Tolerância do nitrogênio" unidade="psi" valor={ajustes.toleranciaPsi} aoMudar={(toleranciaPsi) => setAjustes({ toleranciaPsi })} />
        <p class="nota ajuda">Valem para o próximo teste; o que já está correndo continua com os valores do início.</p>
      </Expansivel>
      {!servicoVazio(s) && fim}
      {!servicoVazio(s) && (
        <div class="atendimento-apagar">
          {confirmar ? (
            <>
              <span>Apagar o nitrogênio e o vácuo desta tela?</span>
              <button type="button" class="botao botao-perigo" onClick={() => { mudarServico(() => SERVICO_VAZIO); setConfirmar(false); }}>Apagar</button>
              <button type="button" class="botao botao-secundario" onClick={() => setConfirmar(false)}>Não</button>
            </>
          ) : (
            <button type="button" class="botao botao-texto perigo" onClick={() => setConfirmar(true)}><Icone nome="limpar" tamanho={18} />Limpar esta tela</button>
          )}
        </div>
      )}
    </>
  );
}
