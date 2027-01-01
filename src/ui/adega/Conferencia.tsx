/** Carga térmica › Conferência: a adega funcionando, medida pelo alicate e pelo manifold, ao lado da conta. */
import { useMemo, useState } from 'preact/hooks';
import { CICLOS_MINIMOS, HORAS_MINIMAS, analisarCiclos } from '../../core/adega/ciclos';
import { capacidadeNoPonto } from '../../core/adega/capacidadePonto';
import { calcularAdega } from '../../core/adega/cargaAdega';
import { calculadaNasCondicoes, cargaMedida, tendencia, type Conferencia as Feita } from '../../core/adega/conferencia';
import { CATALOGO_COMPRESSORES, NOME_FABRICANTE, buscarCompressores } from '../../core/compressores';
import { idDoFluido } from '../../core/fluidoManifold';
import { temperaturaSaturacao } from '../../core/saturacao';
import { manometricaParaAbsoluta } from '../../core/unidades';
import { conectarAlicate, useAlicate } from '../AlicateBluetooth';
import { conectarManifold, useManifoldAoVivo } from '../ManifoldBluetooth';
import { CampoNumero, Cartao, fmt, lerNumero } from '../campos';
import { errosDeQuantidade, paraProjeto, type FormAdega } from '../cargaAdega';
import { avisoDeMilhar } from '../numeros';
import { Expansivel } from '../comp/Expansivel';
import { Icone } from '../comp/Icone';
import { apagarColeta, comecarColeta, pararColeta, useColeta } from './coleta';
import { gravarCondicoes, gravarConferencias, lerCondicoes, lerConferencias, type Condicoes } from './conferencias';

const W = (w: number) => `${Math.round(w).toLocaleString('pt-BR')} W`;

export function Conferencia({ f, altitude }: { f: FormAdega; altitude: number }) {
  const [c, setC] = useState(lerCondicoes);
  const [busca, setBusca] = useState('');
  const [lista, setLista] = useState(lerConferencias);
  const [msg, setMsg] = useState('');
  const alicate = useAlicate(), manifold = useManifoldAoVivo();
  const coleta = useColeta();
  const mudar = (m: Partial<Condicoes>) => { const n = { ...c, ...m }; setC(n); gravarCondicoes(n); setMsg(''); };

  const comp = CATALOGO_COMPRESSORES.compressores.find((x) => x.id === c.compressorId) ?? null;
  const alt = lerNumero(f.altitude) ?? altitude;
  const ci = useMemo(() => analisarCiclos(coleta?.amostras ?? [], comp?.rla_A), [coleta, comp]);

  const ponto = useMemo(() => {
    const l = ci.ligado, id = comp && idDoFluido(comp.fluido);
    if (!comp || !id || !l || l.baixa === null) return null;
    const evap = temperaturaSaturacao(id, manometricaParaAbsoluta(l.baixa, 'psig', alt), 'orvalho');
    const cond = l.alta === null ? null : temperaturaSaturacao(id, manometricaParaAbsoluta(l.alta, 'psig', alt), 'bolha');
    // A pinça da alta só serve como líquido se estiver abaixo da condensação; senão vale a condensação.
    const liq = l.liquido_C !== null && (cond === null || l.liquido_C <= cond + 1) ? l.liquido_C : cond;
    return evap === null || liq === null ? null : { evap, cond, liq, cap: capacidadeNoPonto(comp, evap, liq) };
  }, [ci, comp, alt]);

  const capFab = lerNumero(c.capFabricante);
  const capacidade = capFab && capFab > 0 ? capFab : ponto?.cap?.W ?? null;
  const ti = lerNumero(c.ti), sala = lerNumero(c.sala);
  const temSol = useMemo(() => !errosDeQuantidade(f).length && !!calcularAdega(paraProjeto(f, altitude)).sol, [f, altitude]);
  const faltaSol = temSol && !c.sol;
  const ilegivel = errosDeQuantidade(f)[0];
  const calculada = useMemo(() => (ti === undefined || sala === undefined || faltaSol || errosDeQuantidade(f).length ? null
    : calculadaNasCondicoes(paraProjeto(f, altitude), { ti_C: ti, sala_C: sala, salaUr: lerNumero(c.salaUr), rua_C: lerNumero(c.rua), semSol: c.sol === 'nao' })), [f, altitude, ti, sala, faltaSol, c.sol, c.salaUr, c.rua]);
  const medida = capacidade !== null && ci.fracao !== null && ci.fracao > 0 ? cargaMedida(capacidade, ci.fracao) : null;
  const curta = ci.situacao === 'ok' ? ci.ciclos < CICLOS_MINIMOS || ci.horas < HORAS_MINIMAS : ci.horas < HORAS_MINIMAS;

  const salvar = () => {
    if (medida === null || calculada === null || capacidade === null || ci.fracao === null) return;
    const agora = new Date();
    const nova: Feita = { id: String(agora.getTime()), data: agora.toISOString(), nome: f.nome.trim() || 'Adega sem nome', medida_W: medida, calculada_W: calculada, fracao: ci.fracao,
      capacidade_W: capacidade, origemCapacidade: capFab ? 'fabricante' : 'estimada', ciclos: ci.ciclos, horas: ci.horas, ti_C: ti!, sala_C: sala! };
    const l = [nova, ...lista];
    setLista(l); gravarConferencias(l); setMsg('Conferência guardada.');
  };
  const apagar = (id: string) => { const l = lista.filter((x) => x.id !== id); setLista(l); gravarConferencias(l); };
  const td = tendencia(lista);
  const candidatos = busca.trim().length >= 2 ? buscarCompressores(busca).slice(0, 5) : [];

  const falta = [
    ci.fracao === null && 'o tempo ligado (a coleta com o alicate)',
    capacidade === null && (capFab === undefined && !comp ? 'o compressor, ou a capacidade do fabricante' : 'as pressões do manifold, ou a capacidade do fabricante'),
    (ti === undefined || sala === undefined) && 'as temperaturas da adega e da sala',
    faltaSol && 'dizer se bateu sol no vidro',
  ].filter(Boolean);

  return (
    <>
      <p class="nota">Com a adega já na temperatura e em uso normal: tempo ligado × capacidade do compressor = carga de verdade. Abrace só um fio da alimentação do compressor com o alicate, em corrente alternada.</p>
      <Cartao titulo="Instrumentos">
        <LinhaInstrumento nome="Alicate" ok={alicate.estado === 'lendo'} texto={alicate.estado === 'lendo' ? `${alicate.leitura?.texto ?? '—'} ${alicate.leitura?.unidade ?? ''}` : alicate.erro ?? 'Desconectado'}
          conectando={!['parado', 'erro', 'lendo'].includes(alicate.estado)} aoConectar={() => void conectarAlicate()} />
        {alicate.estado === 'lendo' && alicate.leitura?.funcao !== 'aac' && <p class="nota carga-atencao">Ponha o alicate em corrente alternada (A~).</p>}
        <LinhaInstrumento nome="Manifold" ok={manifold.estado === 'lendo'} texto={manifold.estado === 'lendo' ? `${fmt(manifold.leitura?.pBaixa, 1)} e ${fmt(manifold.leitura?.pAlta, 1)} psi` : manifold.erro ?? 'Desconectado'}
          conectando={!['parado', 'erro', 'lendo'].includes(manifold.estado)} aoConectar={() => void conectarManifold()} />
      </Cartao>

      <Cartao titulo="Tempo ligado">
        {coleta && (
          <div class="painel-numeros adega-ciclos">
            <span><small>Ligado</small>{ci.fracao === null ? '—' : `${fmt(ci.fracao * 100, 0)}%`}</span>
            <span><small>Ciclos inteiros</small>{ci.ciclos}</span>
            <span><small>Coleta</small>{fmt(ci.horas, 1)} h</span>
          </div>
        )}
        <p class="nota" aria-live="polite">{!coleta ? 'Toque em Começar com o alicate conectado. Deixe por alguns ciclos: o celular precisa ficar perto dos instrumentos.'
          : ci.situacao === 'sem-dados' ? 'Esperando a corrente do alicate…'
            : ci.situacao === 'ok' ? `${ci.ligadoAgora ? 'Compressor ligado agora' : 'Compressor parado agora'}. Ligado acima de ${fmt(ci.limite_A, 1)} A.`
              : ci.situacao === 'sempre-ligado' ? 'O compressor não parou nenhuma vez: ele pode estar no limite, ou a adega ainda está esfriando.'
                : ci.situacao === 'sempre-desligado' ? 'O compressor não ligou nenhuma vez.'
                  : 'Ainda sem um ciclo inteiro (de uma partida até a seguinte). Escolher o compressor ajuda a saber se ele está ligado.'}</p>
        {coleta && ci.fracao !== null && curta && <p class="alerta atencao"><Icone nome="alerta" />Amostra curta: o ideal é ter {CICLOS_MINIMOS} ciclos e {HORAS_MINIMAS} h ou mais. E poucas horas não representam o dia todo.</p>}
        <div class="adega-botoes">
          {coleta?.ativa
            ? <button type="button" class="botao botao-principal" onClick={pararColeta}>Parar coleta</button>
            : <button type="button" class="botao botao-principal" disabled={alicate.estado !== 'lendo'} onClick={comecarColeta}>{coleta ? 'Começar outra' : 'Começar'}</button>}
          {coleta && !coleta.ativa && <button type="button" class="botao botao-secundario" onClick={apagarColeta}>Apagar</button>}
        </div>
      </Cartao>

      <Cartao titulo="Compressor">
        {comp ? (
          <div class="carga-linha-chave"><span>{NOME_FABRICANTE[comp.fabricante]} {comp.modelo} · {comp.fluido} · {W(comp.capacidade_W)}</span>
            <button type="button" class="botao botao-texto" onClick={() => mudar({ compressorId: '' })}>Trocar</button></div>
        ) : (
          <>
            <label class="campo-livre"><span class="campo-rotulo">Modelo na etiqueta</span>
              <input type="text" value={busca} placeholder="Ex.: NE6210Z" autocomplete="off" onInput={(e) => setBusca((e.target as HTMLInputElement).value)} /></label>
            <div class="chips">{candidatos.map((x) => <button type="button" class="chip" onClick={() => { mudar({ compressorId: x.id }); setBusca(''); }}>{x.modelo} · {x.fluido}</button>)}</div>
            {busca.trim().length >= 2 && candidatos.length === 0 && <p class="nota">Não está no catálogo do app: use a capacidade do fabricante, abaixo.</p>}
          </>
        )}
        <CampoNumero rotulo="Capacidade do fabricante nesse ponto" unidade="W" valor={c.capFabricante} rodape={avisoDeMilhar(c.capFabricante, 'W')} onValor={(capFabricante) => mudar({ capFabricante })} negativo={false} formato="linha"
          ajuda="Da curva ou do programa do fabricante. Vale no lugar da estimativa." />
        {ponto && <p class="nota">Ligado, em média: evaporação {fmt(ponto.evap, 1)} °C{ponto.cond !== null ? `, condensação ${fmt(ponto.cond, 1)} °C` : ''}, líquido {fmt(ponto.liq, 1)} °C.</p>}
        {ponto?.cap && !capFab && <p class="nota">Estimativa: {ponto.cap.memoria}. O valor do catálogo do app é típico, ainda não conferido com o fabricante.</p>}
        {ponto && !ponto.cap && <p class="nota carga-atencao">Ponto fora da tabela de estimativa: use a capacidade do fabricante.</p>}
      </Cartao>

      <Cartao titulo="Temperaturas agora">
        <div class="lado-campos">
          <CampoNumero rotulo="Adega" unidade="°C" valor={c.ti} onValor={(v) => mudar({ ti: v })} />
          <CampoNumero rotulo="Sala" unidade="°C" valor={c.sala} onValor={(v) => mudar({ sala: v })} />
          <CampoNumero rotulo="Umidade sala" unidade="%" valor={c.salaUr} onValor={(v) => mudar({ salaUr: v })} negativo={false} sugestao={{ valor: f.salaUr, origem: 'Dos dados' }} />
          <CampoNumero rotulo="Rua" unidade="°C" valor={c.rua} onValor={(v) => mudar({ rua: v })} sugestao={{ valor: f.ruaT, origem: 'Dos dados' }} />
        </div>
        {temSol && (
          <>
            <p class="adega-pergunta">Bateu sol no vidro durante a coleta?</p>
            <div class="chips">
              {([['sim', 'Sim, dia limpo'], ['nao', 'Não, nublado ou noite']] as const).map(([id, nome]) => <button type="button" aria-pressed={c.sol === id} class={`chip${c.sol === id ? ' ativo' : ''}`} onClick={() => mudar({ sol: id })}>{nome}</button>)}
            </div>
            {c.sol === 'sim' && <p class="nota">A conta usa a média de um dia limpo inteiro. Para comparar bem, colete o dia todo: só a tarde de sol dá mais, só a manhã dá menos.</p>}
          </>
        )}
      </Cartao>

      <Cartao titulo="Medido × calculado">
        {medida !== null && calculada !== null ? (
          <>
            <div class="painel-numeros adega-ciclos">
              <span><small>Medido</small>{W(medida)}</span>
              <span><small>Calculado</small>{W(calculada)}</span>
            </div>
            <p class="carga-destaque">A conta deu {Math.abs(calculada / medida - 1) < 0.05 ? 'praticamente o mesmo' : `${fmt(Math.abs(calculada / medida - 1) * 100, 0)}% a ${calculada > medida ? 'mais' : 'menos'}`}.</p>
            <p class="nota">Médias nas condições medidas, sem a segurança. Medido = {W(capacidade!)} × {fmt(ci.fracao! * 100, 0)}% ({capFab ? 'capacidade do fabricante' : 'capacidade estimada'}). Diferença grande pode vir da capacidade, do dia de uso ou dos dados assumidos.</p>
            <button type="button" class="botao botao-principal carga-copiar" onClick={salvar}>Guardar conferência</button>
            <p class="nota">{f.nome.trim() ? `O relatório de ${f.nome.trim()} leva a última conferência guardada com esse nome.` : 'Para ela sair no relatório, preencha Cliente ou local no Modo rápido.'}</p>
          </>
        ) : ilegivel ? <p class="nota carga-atencao">{ilegivel.texto}</p>
          : calculada === null && ti !== undefined && sala !== undefined && !faltaSol ? <p class="nota">Complete os dados da adega na parte Dados.</p>
          : <p class="nota">Falta: {falta.join('; ')}.</p>}
        {msg && <p class="nota" aria-live="polite">{msg}</p>}
      </Cartao>

      {td && (
        <Cartao titulo="Histórico">
          <p class="carga-destaque">{td.texto}</p>
          <Expansivel titulo="Conferências" resumo={String(lista.length)}>
            {lista.map((x) => (
              <div class="carga-vidro">
                <p><strong>{x.nome}</strong> · {new Date(x.data).toLocaleDateString('pt-BR')}</p>
                <p class="nota">Medido {W(x.medida_W)} · calculado {W(x.calculada_W)} · {fmt(x.fracao * 100, 0)}% ligado em {fmt(x.horas, 1)} h · capacidade {x.origemCapacidade === 'fabricante' ? 'do fabricante' : 'estimada'}</p>
                <button type="button" class="botao botao-texto perigo" onClick={() => apagar(x.id)}>Apagar</button>
              </div>
            ))}
          </Expansivel>
        </Cartao>
      )}
    </>
  );
}

function LinhaInstrumento({ nome, ok, texto, conectando, aoConectar }: { nome: string; ok: boolean; texto: string; conectando: boolean; aoConectar: () => void }) {
  return (
    <div class="carga-linha-chave">
      <span>{nome}<small class={`adega-instrumento${ok ? ' carga-ok' : ''}`}>{conectando ? 'Conectando…' : texto}</small></span>
      {!ok && <button type="button" class="botao botao-secundario botao-pilula" disabled={conectando} onClick={aoConectar}><Icone nome="bluetooth" />Conectar</button>}
    </div>
  );
}
