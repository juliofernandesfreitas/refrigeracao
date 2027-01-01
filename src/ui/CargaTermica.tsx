import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { type ResultadoAdega, type LadoAdega, type TipoConstrucao } from '../core/adega/cargaAdega';
import { MICROCLIMA_ADEGA, type UsoAdega } from '../core/adega/microclima';
import { GARRAFAS, type FormatoGarrafa } from '../core/adega/garrafas';
import {
  type Aviso, type CorSuperficie, type MaterialId, type Orientacao, type ProtecaoPorta, type TipoVidro, type UsoCamara, type AtividadeAdega,
  MATERIAIS, VIDROS, vidro, PROTECAO_PORTA, F_USO, PESSOA_ADEGA,
} from '../core/cargaTermica';
import { NOME_FABRICANTE, fluidosDoCatalogo } from '../core/compressores';
import { CLASSES_EVAPORADOR } from '../core/selecao';
import type { Config } from './config';
import { CampoNumero, Cartao, Selecao, fmt, lerNumero } from './campos';
import { avisoDeInteiro, avisoDeMilhar } from './numeros';
import { Expansivel } from './comp/Expansivel';
import { Chave } from './comp/Chave';
import { Icone } from './comp/Icone';
import {
  CHAVE_CARGA_ADEGA, FORM_PADRAO, NOMES_SUPERFICIE, type FormAdega, type SuperficieForm, areaAutomatica, condicaoInterna, informar, lerFormAdega, metodoDoAr, calcularFormulario, avisoDePortas,
} from './cargaAdega';
import { type FaixaAdega, calcularFaixa } from '../core/adega/faixa';
import { gerarPdfDePaginas } from '../core/diagramas/exportar';
import { salvarPdf } from './relatorio/salvarPdf';
import { capacidadeOuConsultar } from './adega/capacidade';
import { balancoUmidade, lerEquipamento } from './adega/umidade';
import { Conferencia } from './adega/Conferencia';
import { Local, ModoRapido } from './adega/ModoRapido';
import { lerConferencias } from './adega/conferencias';
import { premissas, variacoes } from './adega/premissas';

type Parte = 'dados' | 'resultado' | 'equipamentos' | 'conferencia' | 'premissas';
const PARTES = [
  { id: 'dados' as const, nome: 'Dados' },
  { id: 'resultado' as const, nome: 'Resultado' },
  { id: 'equipamentos' as const, nome: 'Equipamentos' },
  { id: 'conferencia' as const, nome: 'Conferência' },
  { id: 'premissas' as const, nome: 'Premissas' },
];

const LADOS: { id: LadoAdega; nome: string }[] = [
  { id: 'sala', nome: 'Ambiente vizinho (sala, loja)' },
  { id: 'rua-sombra', nome: 'Rua, na sombra' },
  { id: 'rua-sol', nome: 'Rua, com sol' },
  { id: 'outro', nome: 'Outro (informar temperatura)' },
];
const CONSTRUCOES: { id: TipoConstrucao; nome: string }[] = [
  { id: 'painel', nome: 'Painel isolante' },
  { id: 'alvenaria', nome: 'Alvenaria + isolante' },
  { id: 'laje', nome: 'Laje de concreto + isolante' },
  { id: 'u', nome: 'U do fabricante' },
];
const ISOLANTES = (Object.keys(MATERIAIS) as MaterialId[]).filter((m) => MATERIAIS[m].isolante).map((id) => ({ id, nome: MATERIAIS[id].nome }));
const ORIENTACOES: { id: Orientacao; nome: string }[] = [
  { id: 'N', nome: 'Norte' }, { id: 'L', nome: 'Leste' }, { id: 'O', nome: 'Oeste' }, { id: 'S', nome: 'Sul' },
];
const CORES: { id: CorSuperficie; nome: string }[] = [{ id: 'clara', nome: 'Clara' }, { id: 'media', nome: 'Média' }, { id: 'escura', nome: 'Escura' }];
const USOS = (Object.keys(MICROCLIMA_ADEGA) as UsoAdega[]).map((id) => ({ id, nome: MICROCLIMA_ADEGA[id].nome }));

const KCALH = 3.6 / 4.1868;
const BTUH = 3.6 / 1.055056;

/** Número inteiro com ponto de milhar (1.868). */
const mil = (n: number) => (Number.isFinite(n) ? Math.round(n).toLocaleString('pt-BR') : '—');
const W = (w: number) => `${mil(w)} W`;
const kW3 = (kw: number) => `${mil(kw * 1000)} W (${mil(kw * BTUH * 1000)} BTU/h)`;

function Avisos({ lista }: { lista: Aviso[] }) {
  const unicos = lista.filter((a, i) => lista.findIndex((b) => b.texto === a.texto) === i);
  return <>{unicos.map((a) => (
    <p class={`alerta ${a.nivel === 'erro' ? 'critico' : 'atencao'}`}><Icone nome="alerta" />{a.texto}</p>
  ))}</>;
}

/** Consulta › Carga térmica: adega walk-in pelo método ASHRAE (fichas F-002 e F-007), com seleção dos equipamentos. */
export function CargaTermica({ cfg }: { cfg: Config }) {
  const [f, setF] = useState<FormAdega>(() => lerFormAdega(localStorage.getItem(CHAVE_CARGA_ADEGA)));
  const [parte, setParte] = useState<Parte>('dados');
  useEffect(() => { localStorage.setItem(CHAVE_CARGA_ADEGA, JSON.stringify(f)); }, [f]);
  const set = (m: Partial<FormAdega>) => setF((x) => informar(x, m));
  const altitude = lerNumero(cfg.altitude) ?? 0;
  const r = useMemo(() => calcularFormulario(f, altitude), [f, altitude]);
  const faixa = useMemo(() => (r.ok ? calcularFaixa(r.qReq_W, variacoes(f, altitude)) : null), [f, altitude, r]);

  return (
    <>
      <p class="introducao">Carga térmica de adega climatizada (walk-in) pelo método ASHRAE: paredes e vidro, ar que entra pela porta, garrafas, pessoas, luz e equipamentos. Depois, o evaporador, o compressor e o condensador indicados.</p>
      <Resumo r={r} faixa={faixa} />
      <div class="chips carga-partes" role="tablist" aria-label="Carga térmica">
        {PARTES.map((x) => (
          <button type="button" role="tab" aria-selected={parte === x.id} class={`chip${parte === x.id ? ' ativo' : ''}`} onClick={() => setParte(x.id)}>{x.nome}</button>
        ))}
      </div>
      {parte === 'dados' && (
        <div class="chips adega-modo" role="group" aria-label="Quantos dados preencher">
          {([['rapido', 'Modo rápido'], ['completo', 'Todos os dados']] as const).map(([modo, nome]) => (
            <button type="button" aria-pressed={f.modo === modo} class={`chip${f.modo === modo ? ' ativo' : ''}`} onClick={() => setF((x) => ({ ...x, modo }))}>{nome}</button>
          ))}
        </div>
      )}
      {parte === 'dados' && (f.modo === 'rapido' ? <ModoRapido f={f} mudar={setF} altitude={altitude} /> : <Dados f={f} set={set} mudar={setF} altitude={altitude} />)}
      {parte === 'resultado' && <Resultado r={r} f={f} set={set} faixa={faixa} altitude={altitude} />}
      {parte === 'equipamentos' && <Equipamentos f={f} set={set} r={r} />}
      {parte === 'conferencia' && <Conferencia f={f} altitude={altitude} />}
      {parte === 'premissas' && <Premissas />}
      {parte === 'dados' && (
        <button type="button" class="botao botao-secundario carga-limpar" onClick={() => setF((x) => ({ ...FORM_PADRAO, modo: x.modo }))}>Limpar tudo</button>
      )}
    </>
  );
}

function Resumo({ r, faixa }: { r: ResultadoAdega; faixa: FaixaAdega | null }) {
  if (!r.ok) {
    const falta = r.avisos.find((a) => a.nivel === 'erro');
    return <p class="nota carga-resumo-vazio">{falta ? falta.texto : 'Preencha os dados para ver a carga.'}</p>;
  }
  return (
    <section class="painel-resultado painel-simples" aria-live="polite">
      <div class="painel-numeros">
        <span><small>Carga necessária</small>{W(r.qReq_W)}</span>
        <span><small>Em BTU/h</small>{mil(r.qReq_W * BTUH)}</span>
      </div>
      <p class="carga-resumo-linha">{mil(r.qReq_W * KCALH)} kcal/h · {fmt(r.wPorM3, 0)} W/m³ · SHR {fmt(r.shr, 2)}</p>
      {faixa && faixa.pesos.length > 0 && <p class="carga-resumo-linha">Faixa: <strong>{mil(faixa.min_W)} a {mil(faixa.max_W)} W</strong>, pelos dados assumidos. Pesa mais: {faixa.pesos[0].nome.toLowerCase()}.</p>}
      {r.avisos.some((a) => a.codigo === 'vidro_sol') && <p class="carga-resumo-linha"><strong>Falta o sol pelo vidro:</strong> escolha a cidade ou use o GPS.</p>}
    </section>
  );
}

// ------------------------------------------------------------------ Dados

function Dados({ f, set, mudar, altitude }: { f: FormAdega; set: (m: Partial<FormAdega>) => void; mudar: (g: (f: FormAdega) => FormAdega) => void; altitude: number }) {
  const m = MICROCLIMA_ADEGA[f.uso];
  const c = lerNumero(f.c), l = lerNumero(f.l), a = lerNumero(f.a);
  const V = c && l && a ? c * l * a : null;
  const setSup = (i: number, s: Partial<SuperficieForm>) => set({ superficies: f.superficies.map((x, j) => (j === i ? { ...x, ...s } : x)) });
  return (
    <>
      <Cartao titulo="Adega">
        <Selecao rotulo="Uso" valor={f.uso} opcoes={USOS} onValor={(uso) => set({ uso })} />
        <div class="lado-campos">
          <CampoNumero rotulo="Temperatura" unidade="°C" valor={f.ti} onValor={(ti) => set({ ti })} sugestao={{ valor: fmt(m.tPadrao, 1), origem: `Alvo ${fmt(m.t[0], 0)} a ${fmt(m.t[1], 0)} °C` }} />
          <CampoNumero rotulo="Umidade" unidade="%" valor={f.ur} onValor={(ur) => set({ ur })} negativo={false} sugestao={{ valor: fmt(m.urPadrao, 0), origem: `Alvo ${m.ur[0]} a ${m.ur[1]}%` }} />
        </div>
      </Cartao>

      <Cartao titulo="Medidas internas">
        <div class="lado-campos lado-campos-3">
          <CampoNumero rotulo="Comprimento" unidade="m" valor={f.c} onValor={(v) => set({ c: v })} negativo={false} />
          <CampoNumero rotulo="Largura" unidade="m" valor={f.l} onValor={(v) => set({ l: v })} negativo={false} />
          <CampoNumero rotulo="Altura" unidade="m" valor={f.a} onValor={(v) => set({ a: v })} negativo={false} />
        </div>
        {V !== null && <p class="nota">Volume {fmt(V, 2)} m³ · piso {fmt(c! * l!, 2)} m². A parede da porta e a do fundo têm o comprimento; as laterais, a largura.</p>}
      </Cartao>

      <Local f={f} mudar={mudar} semCampos />

      <Cartao titulo="Ar em volta (verão)">
        <p class="nota">Ambiente vizinho é onde fica a porta da adega. Rua é o ar externo de projeto: use o dia quente de verão, não a média.</p>
        <div class="lado-campos">
          <CampoNumero rotulo="Vizinho" unidade="°C" valor={f.salaT} onValor={(salaT) => set({ salaT })} />
          <CampoNumero rotulo="Umidade vizinho" unidade="%" valor={f.salaUr} onValor={(salaUr) => set({ salaUr })} negativo={false} />
          <CampoNumero rotulo="Rua" unidade="°C" valor={f.ruaT} onValor={(ruaT) => set({ ruaT })} />
          <CampoNumero rotulo="Umidade rua" unidade="%" valor={f.ruaUr} onValor={(ruaUr) => set({ ruaUr })} negativo={false} />
        </div>
        <CampoNumero rotulo="Altitude" unidade="m" valor={f.altitude} onValor={(v) => set({ altitude: v })} formato="linha" rodape={avisoDeMilhar(f.altitude, 'm')} sugestao={{ valor: fmt(altitude, 0), origem: 'De Equipamento e local' }} />
      </Cartao>

      <Cartao titulo="Paredes, teto e piso">
        {f.superficies.map((s, i) => (
          <SuperficieCampos s={s} set={(m) => setSup(i, m)} auto={c && l && a ? areaAutomatica(s.id, c, l, a) : null} />
        ))}
      </Cartao>

      <Cartao titulo="Ar que entra (infiltração)">
        <Selecao rotulo="Como calcular" valor={f.metodo} onValor={(metodo) => set({ metodo })}
          opcoes={[{ id: 'auto', nome: `Automático (${metodoDoAr(f) === 'portas' ? 'aberturas' : 'volume'})` }, { id: 'trocas', nome: 'Pelo volume (trocas de ar)' }, { id: 'portas', nome: 'Pelas aberturas da porta' }]} />
        {f.metodo === 'auto' && <p class="nota">Por aberturas quando você informa quantas são (no Modo rápido ou em Pelas aberturas), ou abaixo de 5,7 m³; senão, pelo volume.</p>}
        {metodoDoAr(f) === 'trocas' ? (
          <>
            <Selecao<UsoCamara> rotulo="Uso da porta" valor={f.usoPorta} onValor={(usoPorta) => set({ usoPorta })}
              opcoes={(Object.keys(F_USO) as UsoCamara[]).map((id) => ({ id, nome: `${F_USO[id].nome} (× ${fmt(F_USO[id].f, 1)})` }))} />
            <CampoNumero rotulo="Trocas por dia" valor={f.nManual} onValor={(nManual) => set({ nManual })} negativo={false} formato="linha"
              ajuda="Vazio: pela tabela do volume. Abaixo de 5,7 m³ a tabela não vale: informe aqui, ou deixe no automático." />
          </>
        ) : (
          <>
            <div class="lado-campos">
              <CampoNumero rotulo="Portas iguais" valor={f.portas.qtd} rodape={avisoDePortas(f.portas.qtd)} onValor={(qtd) => set({ portas: { ...f.portas, qtd } })} negativo={false} />
              <CampoNumero rotulo="Aberturas por dia" valor={f.portas.passagens} onValor={(passagens) => set({ portas: { ...f.portas, passagens } })} negativo={false} />
              <CampoNumero rotulo="Largura" unidade="m" valor={f.portas.largura} onValor={(largura) => set({ portas: { ...f.portas, largura } })} negativo={false} />
              <CampoNumero rotulo="Altura" unidade="m" valor={f.portas.altura} onValor={(altura) => set({ portas: { ...f.portas, altura } })} negativo={false} />
              <CampoNumero rotulo="Cada abertura" unidade="s" valor={f.portas.tempo} onValor={(tempo) => set({ portas: { ...f.portas, tempo } })} negativo={false} />
              <CampoNumero rotulo="Parada aberta" unidade="min/dia" valor={f.portas.minutos} onValor={(minutos) => set({ portas: { ...f.portas, minutos } })} negativo={false} />
            </div>
            <Selecao<ProtecaoPorta> rotulo="Proteção na porta" valor={f.portas.protecao} onValor={(protecao) => set({ portas: { ...f.portas, protecao } })}
              opcoes={(Object.keys(PROTECAO_PORTA) as ProtecaoPorta[]).map((id) => ({ id, nome: `${PROTECAO_PORTA[id].nome} (× ${fmt(PROTECAO_PORTA[id].fator, 2)})` }))} />
          </>
        )}
      </Cartao>

      <Cartao titulo="Garrafas">
        <div class="lado-campos">
          <CampoNumero rotulo="Entram por dia" valor={f.repDia} rodape={avisoDeInteiro(f.repDia)} onValor={(repDia) => set({ repDia })} negativo={false} />
          <CampoNumero rotulo="Chegam a" unidade="°C" valor={f.tEnt} onValor={(tEnt) => set({ tEnt })} sugestao={{ valor: f.salaT || '25', origem: 'Do vizinho' }} />
          <CampoNumero rotulo="Esfriam em" unidade="h" valor={f.pullDown} onValor={(pullDown) => set({ pullDown })} negativo={false} />
          <CampoNumero rotulo="Total guardado" valor={f.estoque} rodape={avisoDeInteiro(f.estoque)} onValor={(estoque) => set({ estoque })} negativo={false} />
        </div>
        <Selecao<FormatoGarrafa> rotulo="Garrafa" valor={f.formato} onValor={(formato) => set({ formato })}
          opcoes={(Object.keys(GARRAFAS) as FormatoGarrafa[]).map((id) => ({ id, nome: `${GARRAFAS[id].nome} (${fmt(GARRAFAS[id].c, 2)} kJ/K)` }))} />
        <p class="nota">O total guardado não entra na carga: serve para ver quanto tempo a adega aguenta sem energia.</p>
      </Cartao>

      <Cartao titulo="Pessoas, luz e equipamentos">
        <div class="lado-campos">
          <CampoNumero rotulo="Pessoas" valor={f.pessoasN} rodape={avisoDeInteiro(f.pessoasN)} onValor={(pessoasN) => set({ pessoasN })} negativo={false} />
          <CampoNumero rotulo="Tempo dentro" unidade="h/dia" valor={f.pessoasH} onValor={(pessoasH) => set({ pessoasH })} negativo={false} />
        </div>
        <Selecao<AtividadeAdega> rotulo="Atividade" valor={f.atividade} onValor={(atividade) => set({ atividade })}
          opcoes={(Object.keys(PESSOA_ADEGA) as AtividadeAdega[]).map((id) => ({ id, nome: `${PESSOA_ADEGA[id].rotulo} (${PESSOA_ADEGA[id].S_W + PESSOA_ADEGA[id].L_W} W)` }))} />
        <div class="lado-campos">
          <CampoNumero rotulo="Luz LED" unidade="W/m²" valor={f.luzWm2} onValor={(luzWm2) => set({ luzWm2 })} negativo={false} />
          <CampoNumero rotulo="Luz acesa" unidade="h/dia" valor={f.luzH} onValor={(luzH) => set({ luzH })} negativo={false} />
          <CampoNumero rotulo="Equipamentos" unidade="W" valor={f.equipW} rodape={avisoDeMilhar(f.equipW, 'W')} onValor={(equipW) => set({ equipW })} negativo={false} />
          <CampoNumero rotulo="Ligados" unidade="h/dia" valor={f.equipH} onValor={(equipH) => set({ equipH })} negativo={false} />
        </div>
        <div class="carga-linha-chave">
          <span>Vidro aquecido na porta</span>
          <Chave ligada={f.antiSuor} rotulo="Vidro aquecido na porta" aoMudar={(antiSuor) => set({ antiSuor })} />
        </div>
        {f.antiSuor && (
          <div class="lado-campos">
            <CampoNumero rotulo="Portas" valor={f.antiSuorPortas} rodape={avisoDeInteiro(f.antiSuorPortas)} onValor={(antiSuorPortas) => set({ antiSuorPortas })} negativo={false} />
            <CampoNumero rotulo="Por porta" unidade="W" valor={f.antiSuorW} rodape={avisoDeMilhar(f.antiSuorW, 'W')} onValor={(antiSuorW) => set({ antiSuorW })} negativo={false} />
          </div>
        )}
      </Cartao>

      <Cartao titulo="Fechamento">
        <div class="lado-campos">
          <CampoNumero rotulo="Segurança" unidade="%" valor={f.fs} onValor={(fs) => set({ fs })} negativo={false} />
          <CampoNumero rotulo="Tempo ligado" unidade="h/dia" valor={f.tOp} onValor={(tOp) => set({ tOp })} negativo={false} />
        </div>
        <Selecao rotulo="Ventiladores do evaporador" valor={f.ventModo} onValor={(ventModo) => set({ ventModo })}
          opcoes={[{ id: 'estimado', nome: 'Estimar (73,1 W por kW)' }, { id: 'catalogo', nome: 'Informar a potência' }]} />
        {f.ventModo === 'catalogo' && (
          <div class="lado-campos">
            <CampoNumero rotulo="Potência" unidade="W" valor={f.ventW} rodape={avisoDeMilhar(f.ventW, 'W')} onValor={(ventW) => set({ ventW })} negativo={false} />
            <CampoNumero rotulo="Ligados" unidade="h/dia" valor={f.ventH} onValor={(ventH) => set({ ventH })} negativo={false} />
          </div>
        )}
        <p class="nota">Na adega, a segurança vai até 10%: mais que isso dá ciclo curto e descontrola a umidade.</p>
      </Cartao>
    </>
  );
}

function SuperficieCampos({ s, set, auto }: { s: SuperficieForm; set: (m: Partial<SuperficieForm>) => void; auto: number | null }) {
  const piso = s.id === 'piso';
  const teto = s.id === 'teto';
  const lados = piso
    ? [{ id: 'solo' as LadoAdega, nome: 'Solo (térreo)' }, { id: 'sala' as LadoAdega, nome: 'Ambiente embaixo' }, { id: 'outro' as LadoAdega, nome: 'Outro (informar temperatura)' }]
    : LADOS;
  const resumo = `${lados.find((x) => x.id === s.lado)?.nome.split(' (')[0] ?? ''}${s.vidroTodo || (lerNumero(s.vidroM2) ?? 0) > 0 ? ' · com vidro' : ''}`;
  return (
    <Expansivel titulo={NOMES_SUPERFICIE[s.id]} resumo={resumo} classe="carga-superficie">
      <Selecao<LadoAdega> rotulo="Do outro lado" valor={s.lado} opcoes={lados} onValor={(lado) => set({ lado })} />
      {s.lado === 'rua-sol' && (
        <div class="lado-campos">
          {!teto && <Selecao<Orientacao> rotulo="Virada para" valor={s.orientacao} opcoes={ORIENTACOES} onValor={(orientacao) => set({ orientacao })} />}
          <Selecao<CorSuperficie> rotulo="Cor por fora" valor={s.cor} opcoes={CORES} onValor={(cor) => set({ cor })} />
        </div>
      )}
      {s.lado === 'outro' && <CampoNumero rotulo="Temperatura do outro lado" unidade="°C" valor={s.tOutro} onValor={(tOutro) => set({ tOutro })} formato="linha" />}
      <Selecao<TipoConstrucao> rotulo="Construção" valor={s.construcao} opcoes={CONSTRUCOES} onValor={(construcao) => set({ construcao })} />
      {s.construcao === 'u' ? (
        <CampoNumero rotulo="U" unidade="W/m²K" valor={s.uManual} onValor={(uManual) => set({ uManual })} negativo={false} formato="linha" />
      ) : (
        <div class="lado-campos">
          <Selecao<MaterialId> rotulo="Isolante" valor={s.isolante} opcoes={ISOLANTES} onValor={(isolante) => set({ isolante })} />
          <CampoNumero rotulo="Espessura" unidade="mm" valor={s.espessura} onValor={(espessura) => set({ espessura })} negativo={false} />
        </div>
      )}
      <CampoNumero rotulo="Área" unidade="m²" valor={s.area} onValor={(area) => set({ area })} negativo={false} formato="linha"
        sugestao={auto !== null ? { valor: fmt(auto, 2), origem: 'Pelas medidas' } : undefined} />
      {!piso && (
        <>
          <div class="carga-linha-chave"><span>Toda de vidro</span><Chave ligada={s.vidroTodo} rotulo={`${NOMES_SUPERFICIE[s.id]} toda de vidro`} aoMudar={(vidroTodo) => set({ vidroTodo })} /></div>
          {!s.vidroTodo && <CampoNumero rotulo="Vidro nesta parede" unidade="m²" valor={s.vidroM2} onValor={(vidroM2) => set({ vidroM2 })} negativo={false} formato="linha"
            ajuda="Porta ou visor de vidro. Sai da área opaca." />}
          {(s.vidroTodo || (lerNumero(s.vidroM2) ?? 0) > 0) && (
            <Selecao<TipoVidro> rotulo="Vidro" valor={s.vidro} onValor={(v) => set({ vidro: v })}
              opcoes={VIDROS.map((v) => ({ id: v.id, nome: `${v.nome} (U ${fmt(v.u, 1)})` }))} />
          )}
          {s.lado === 'rua-sol' && (s.vidroTodo || (lerNumero(s.vidroM2) ?? 0) > 0) && (
            <CampoNumero rotulo="Fator solar do vidro" valor={s.fatorSolar} onValor={(fatorSolar) => set({ fatorSolar })} negativo={false} formato="linha" ajuda="Do fabricante, de 0 a 1. Vazio: valor de referência, pelo lado seguro." />
          )}
        </>
      )}
    </Expansivel>
  );
}

// ------------------------------------------------------------------ Resultado

function Resultado({ r, f, set, faixa, altitude }: { r: ResultadoAdega; f: FormAdega; set: (m: Partial<FormAdega>) => void; faixa: FaixaAdega | null; altitude: number }) {
  const [msg, setMsg] = useState('');
  if (!r.ok || !r.fechamento) return <Avisos lista={r.avisos.length ? r.avisos : [{ nivel: 'aviso', codigo: 'vazio', texto: 'Preencha os dados.' }]} />;
  const fe = r.fechamento;
  const total = fe.Q24h_kJ_dia;
  const sl = fe.divisaoSensivelLatente;
  const equipamento = lerEquipamento({ shr: f.climShr, qS: f.climQs, qL: f.climQl });
  const notaEquipamento = equipamento.tipo === 'erro' ? equipamento.motivo : equipamento.tipo === 'ok' ? equipamento.aviso : undefined;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(textoMemoria(r, f)); setMsg('Memória de cálculo copiada.'); } catch { setMsg('Não deu para copiar neste celular.'); }
  };
  const relatorio = async () => {
    setMsg('Montando o relatório…');
    try {
      const [{ ALTURA, LARGURA, relatorioPaginas }, completo, simbolo] = await Promise.all([import('./adega/relatorio'), import('../assets/logo-jf.png?inline'), import('../assets/logo-jf-simbolo.png?inline')]);
      const nome = f.nome.trim().toLowerCase();
      const conferencia = nome ? lerConferencias().find((c) => c.nome.trim().toLowerCase() === nome) ?? null : null;
      const paginas = relatorioPaginas({ f, r, faixa: faixa!, premissas: premissas(f, altitude), conferencia, data: new Date(), logos: { completo: completo.default, simbolo: simbolo.default }, altitudeM: altitude });
      const arquivo = `carga-adega${nome ? `-${nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}` : ''}.pdf`;
      setMsg(await salvarPdf(await gerarPdfDePaginas(paginas, LARGURA, ALTURA, 'Carga termica da adega'), arquivo, 'Carga térmica da adega'));
    } catch { setMsg('Não deu para gerar o relatório neste celular.'); }
  };
  return (
    <>
      <Avisos lista={r.avisos} />
      {faixa && faixa.pesos.length > 0 && (
        <Cartao titulo="O que mais pesa">
          <p class="nota">Cada dado assumido, variando sozinho. Informe os primeiros para a faixa encolher.</p>
          <ul class="adega-pesos">
            {faixa.pesos.slice(0, 6).map((p) => (
              <li><span><strong>{p.nome}</strong><small>{p.texto}</small></span><span class="num">{mil(p.min_W)} a {mil(p.max_W)} W</span>
                <i aria-hidden="true" style={{ width: `${(100 * p.amplitude_W) / faixa.pesos[0].amplitude_W}%` }} /></li>
            ))}
          </ul>
          <p class="nota">As variações são uma escolha do app para dar ideia do erro; não vêm de norma.</p>
        </Cartao>
      )}
      {r.sol && (
        <Cartao titulo="Sol pelo vidro">
          <p class="carga-destaque">{W(r.sol.total_kJ_dia / 86.4)} na média de 24 h, já somados</p>
          {r.sol.itens.map((i) => <p class="nota">{i.superficie}: {fmt(i.H_Wh_m2 / 1000, 1)} kWh/m² num dia limpo de verão × fator solar {fmt(i.fs, 2)}{i.fsComFonte ? '' : ' (teto: falta o valor do fabricante)'}.</p>)}
          <p class="nota">É a média do dia: na hora do sol forte entra bem mais que isso. Não desconta sombra de prédio, beiral, película ou cortina.</p>
        </Cartao>
      )}
      <Cartao titulo="Parcelas da carga" classe="cartao-tabela">
        <table class="tabela">
          <thead><tr><th>Parcela</th><th>Média 24 h</th><th>%</th></tr></thead>
          <tbody>
            {fe.parcelas.map((p) => (
              <tr><td>{p.nome}</td><td class="num">{W(p.kJ_dia / 86.4)}</td><td class="num">{fmt((100 * p.kJ_dia) / total, 0)}</td></tr>
            ))}
            <tr><td><strong>Total no dia</strong></td><td class="num">{mil(total)} kJ</td><td class="num">100</td></tr>
          </tbody>
        </table>
        <p class="nota">Média 24 h = kJ/dia ÷ 86,4. A carga necessária divide a energia do dia pelas horas de funcionamento ({fmt(fe.horasDivisor_h, 1)} h) e soma a segurança de {fmt(fe.FS * 100, 0)}%.</p>
      </Cartao>

      <Cartao titulo="Calor sensível e umidade">
        <ul class="novidade-itens">
          {sl && <li>Sensível {W(sl.S_kW * 1000)} e latente (umidade) {W(sl.L_kW * 1000)}: SHR da carga {fmt(r.shr, 2)}.</li>}
          {r.umidade && balancoUmidade(r.umidade, equipamento).map((linha) => <li>{linha}</li>)}
          <li>Conferência: {fmt(r.wPorM3, 0)} W/m³ (adega bem isolada: 36 a 47; com paredes de vidro, a partir de 20% das paredes: 47 a 94).</li>
        </ul>
        <Expansivel titulo="Dados do seu equipamento">
          <div class="lado-campos">
            <CampoNumero rotulo="SHR" valor={f.climShr} onValor={(climShr) => set({ climShr })} negativo={false} />
            <CampoNumero rotulo="Capacidade sensível" unidade="W" valor={f.climQs} rodape={avisoDeMilhar(f.climQs, 'W')} onValor={(climQs) => set({ climQs })} negativo={false} />
            <CampoNumero rotulo="Capacidade latente" unidade="W" valor={f.climQl} rodape={avisoDeMilhar(f.climQl, 'W')} onValor={(climQl) => set({ climQl })} negativo={false} />
          </div>
          <p class="nota">Informe o SHR (calor sensível ÷ calor total, de 0 a 1) ou as duas capacidades, do catálogo, no ponto de trabalho da adega. Vazio, valem só as estimativas típicas.</p>
        </Expansivel>
        {notaEquipamento && <p class="alerta atencao" role="alert"><Icone nome="alerta" />{notaEquipamento}</p>}
      </Cartao>

      {r.vidros.length > 0 && (
        <Cartao titulo="Vidro suando por fora?">
          {r.vidros.map((v) => (
            <div class="carga-vidro">
              <p><strong>{v.superficie}</strong> · {vidro(v.vidro).nome}</p>
              <p class={v.r.resultado === 'seco' ? 'carga-ok' : 'carga-atencao'}>{v.r.texto}</p>
              <p class="nota">{v.r.memoria}. O mais simples que fica seco com folga de 2 K: {v.r.vidroMinimo ? vidro(v.r.vidroMinimo).nome.toLowerCase() : 'nenhum (use vidro aquecido)'}.</p>
            </div>
          ))}
        </Cartao>
      )}

      {r.inercia && (
        <Cartao titulo="Sem energia, quanto aguenta?">
          <ul class="novidade-itens">
            <li>Subida das garrafas com a adega desligada: +{fmt(r.inercia.subida6, 1)} K em 6 h, +{fmt(r.inercia.subida12, 1)} K em 12 h e +{fmt(r.inercia.subida24, 1)} K em 24 h.</li>
            <li>Chega a {fmt(r.inercia.tLimite, 1)} °C em {Number.isFinite(r.inercia.horasAte) ? `${fmt(r.inercia.horasAte, 1)} h` : 'nunca'} (constante de tempo {fmt(r.inercia.tau_h, 1)} h).</li>
            <li>Com tanta inércia, o ar oscila e o vinho quase nada: controle pela sonda na garrafa, não pelo ar.</li>
          </ul>
        </Cartao>
      )}

      <Expansivel titulo="Memória de cálculo" classe="carga-memoria">
        {fe.parcelas.map((p) => (
          <div class="carga-memoria-bloco">
            <h3>{p.nome}</h3>
            <ul>{p.memoria.map((m) => <li>{m}</li>)}</ul>
          </div>
        ))}
        <div class="carga-memoria-bloco">
          <h3>Carga necessária</h3>
          <ul>{fe.memoria.map((m) => <li>{m}</li>)}</ul>
        </div>
      </Expansivel>
      <button type="button" class="botao botao-principal carga-copiar" onClick={() => void relatorio()}>Relatório em PDF</button>
      <button type="button" class="botao botao-secundario carga-copiar" onClick={copiar}>Copiar memória de cálculo</button>
      {msg && <p class="nota" aria-live="polite">{msg}</p>}
    </>
  );
}

export function textoMemoria(r: ResultadoAdega, f: FormAdega): string {
  const fe = r.fechamento!;
  const l = [`Carga térmica da adega: ${mil(r.qReq_W)} W (${mil(r.qReq_W * BTUH)} BTU/h; ${mil(r.qReq_W * KCALH)} kcal/h)`,
    `Volume ${fmt(r.volumeM3, 2)} m³ · ${fmt(r.wPorM3, 0)} W/m³ · SHR ${fmt(r.shr, 2)}`, ''];
  for (const p of fe.parcelas) { l.push(`${p.nome}: ${fmt(p.kJ_dia, 0)} kJ/dia (${fmt(p.kJ_dia / 86.4, 0)} W)`); for (const m of p.memoria) l.push(`  ${m}`); }
  l.push('', ...fe.memoria);
  const s = r.selecao;
  if (s) {
    const watts = (kW: number) => `${fmt(kW * 1000, 0)} W`, minimo = (kW: number) => capacidadeOuConsultar(kW, (x) => `≥ ${watts(x)}`);
    l.push('', `Evaporador: evaporação ${fmt(s.tEvap_C, 1)} °C; capacidade de catálogo ${minimo(s.evaporador.capCatalogo_kW)}`);
    l.push(`Compressor: ${fmt(s.compressor.min_kW * 1000, 0)} a ${fmt(s.compressor.max_kW * 1000, 0)} W no ponto (evaporação ${fmt(s.tEvap_C, 1)} °C, condensação ${fmt(s.tCond_C, 1)} °C)`);
    l.push(`Condensador: rejeição ${capacidadeOuConsultar(s.condensador.thr_kW, watts)}; capacidade de catálogo ${minimo(s.condensador.capCatalogo_kW)}`);
  }
  if (r.umidade) {
    const equipamento = lerEquipamento({ shr: f.climShr, qS: f.climQs, qL: f.climQl });
    l.push('', 'Balanço de umidade por dia:', ...balancoUmidade(r.umidade, equipamento));
    if (equipamento.tipo === 'erro') l.push(equipamento.motivo); else if (equipamento.tipo === 'ok' && equipamento.aviso) l.push(equipamento.aviso);
  }
  l.push('', 'Método ASHRAE (Refrigeration cap. 24), fichas F-002 e F-007 do app.');
  return l.join('\n');
}

// ------------------------------------------------------------------ Equipamentos

function Equipamentos({ f, set, r }: { f: FormAdega; set: (m: Partial<FormAdega>) => void; r: ResultadoAdega }) {
  const fluidos = fluidosDoCatalogo();
  const s = r.selecao;
  const { t } = condicaoInterna(f);
  return (
    <>
      <Cartao titulo="Condições de projeto">
        <div class="lado-campos">
          <CampoNumero rotulo="DT do projeto" unidade="K" valor={f.dtProj} onValor={(dtProj) => set({ dtProj })} negativo={false} />
          <CampoNumero rotulo="DT do catálogo" unidade="K" valor={f.dtCat} onValor={(dtCat) => set({ dtCat })} negativo={false} />
          <CampoNumero rotulo="Ar na condensadora" unidade="°C" valor={f.tAmbCond} onValor={(tAmbCond) => set({ tAmbCond })} sugestao={{ valor: f.ruaT || '32', origem: 'Da rua' }} />
          <CampoNumero rotulo="Condensação acima do ar" unidade="K" valor={f.ctoa} onValor={(ctoa) => set({ ctoa })} negativo={false} />
        </div>
        <Selecao rotulo="Fluido" valor={f.fluido} opcoes={fluidos.map((x) => ({ id: x, nome: x }))} onValor={(fluido) => set({ fluido })} />
        <CampoNumero rotulo="Potência elétrica do compressor" unidade="W" valor={f.wElet} rodape={avisoDeMilhar(f.wElet, 'W')} onValor={(wElet) => set({ wElet })} negativo={false} formato="linha"
          ajuda="Opcional, da folha do fabricante no ponto: confere a rejeição do condensador." />
        <p class="nota">DT = temperatura da adega − evaporação. Adega pede DT de 7 a 9 K (classe 3, umidade de 65 a 80%). DT do catálogo é aquele em que o fabricante dá a capacidade do evaporador.</p>
      </Cartao>
      {!s && <Avisos lista={r.avisos.filter((a) => a.nivel === 'erro')} />}
      {s && (
        <>
          <Avisos lista={s.avisos} />
          <Cartao titulo="Evaporador">
            <p class="carga-destaque">Capacidade de catálogo: {capacidadeOuConsultar(s.evaporador.capCatalogo_kW, (x) => `no mínimo ${kW3(x)} a DT ${fmt(lerNumero(f.dtCat) ?? 8, 1)} K`)}</p>
            <ul class="novidade-itens">
              <li>Evaporação em {fmt(s.tEvap_C, 1)} °C ({fmt(t, 1)} °C − DT {fmt(lerNumero(f.dtProj) ?? 8, 1)} K).</li>
              {s.classe && <li>Classe {s.classe.classe}: umidade resultante {s.classe.ur}, aletas de {s.classe.aletas}.</li>}
              <li>Sem degelo programado: a adega trabalha acima de 0 °C e degela parada (off-cycle).</li>
              <li>Ar sobre as garrafas até 0,4 m/s: mais que isso resseca as rolhas. Ventilador de baixa rotação.</li>
              <li>Prefira climatizador próprio de adega (SHR perto de 0,92), não split de conforto.</li>
            </ul>
            <Expansivel titulo="Conta"><ul class="novidade-itens">{s.evaporador.memoria.map((m) => <li>{m}</li>)}</ul></Expansivel>
          </Cartao>
          <Cartao titulo="Compressor (motor)">
            <p class="carga-destaque">No ponto de projeto: de {kW3(s.compressor.min_kW)} a {kW3(s.compressor.max_kW)}</p>
            <ul class="novidade-itens">
              <li>Evaporação {fmt(s.tEvap_C, 1)} °C e condensação {fmt(s.tCond_C, 1)} °C: compressor de {s.compressor.aplicacao === 'HBP' ? 'alta evaporação (HBP)' : s.compressor.aplicacao === 'MBP' ? 'média evaporação (MBP)' : 'baixa evaporação (LBP)'}, {f.fluido}.</li>
              <li>A margem de 5 a 15% é só aqui: a segurança já está na carga e o tempo de funcionamento já está nas horas. Acima de 15% em adega, ciclo curto e umidade fora.</li>
            </ul>
            {s.compressor.candidatos.length > 0 ? (
              <>
                <p class="nota">Para começar a busca, os menores do catálogo do app cuja capacidade de catálogo passa da carga. Ela é medida em {s.compressor.candidatos[0].condicao}, e não no seu ponto ({fmt(s.tEvap_C, 1)} e {fmt(s.tCond_C, 1)} °C):</p>
                <ul class="novidade-itens">
                  {s.compressor.candidatos.map((x) => (
                    <li><strong>{NOME_FABRICANTE[x.c.fabricante]} {x.c.modelo}</strong> · {x.c.potencia_hp} HP · {mil(x.c.capacidade_W)} W de catálogo ({fmt(x.razao, 2)} × a carga){x.razao > s.compressor.max_kW / (r.qReq_W / 1000) ? ' · acima da faixa' : ''}</li>
                  ))}
                </ul>
                <p class="nota">A capacidade muda com a evaporação e a condensação: confirme na curva ou no programa do fabricante, no ponto acima. Os valores do catálogo do app são típicos, ainda não conferidos.</p>
              </>
            ) : <p class="nota">Nenhum compressor {f.fluido} com capacidade de catálogo em {s.compressor.aplicacao} passa dessa carga. Busque no programa do fabricante com o ponto acima.</p>}
            {s.compressor.semCapacidadeNaFaixa.length > 0 && (
              <>
                <p class="nota">Também trabalham em {s.compressor.aplicacao}, mas o app só tem a capacidade deles em outra faixa. Por isso não são comparados com a carga: veja a curva do fabricante.</p>
                <ul class="novidade-itens">
                  {s.compressor.semCapacidadeNaFaixa.map((x) => (
                    <li><strong>{NOME_FABRICANTE[x.c.fabricante]} {x.c.modelo}</strong> · {x.c.potencia_hp} HP · {mil(x.c.capacidade_W)} W em {x.faixa}, {x.condicao}</li>
                  ))}
                </ul>
              </>
            )}
            <Expansivel titulo="Conta"><ul class="novidade-itens">{s.compressor.memoria.map((m) => <li>{m}</li>)}</ul></Expansivel>
          </Cartao>
          <Cartao titulo="Condensador">
            <p class="carga-destaque">Capacidade de catálogo (ar a 27 °C): {capacidadeOuConsultar(s.condensador.capCatalogo_kW, (x) => `no mínimo ${kW3(x)}`)}</p>
            <ul class="novidade-itens">
              <li>Rejeição de calor (THR): {capacidadeOuConsultar(s.condensador.thr_kW, kW3)}.</li>
              <li>Ar na condensadora até 35 °C (ideal), 43 °C no máximo. Em nicho, deixe de 200 a 400 cm² de ventilação livre.</li>
            </ul>
            <Expansivel titulo="Conta"><ul class="novidade-itens">{s.condensador.memoria.map((m) => <li>{m}</li>)}</ul></Expansivel>
          </Cartao>
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------------ Premissas

function Linha({ titulo, children }: { titulo: string; children: ComponentChildren }) {
  return <div class="carga-premissa"><h3>{titulo}</h3>{children}</div>;
}

function Premissas() {
  return (
    <>
      <Cartao titulo="Método">
        <p>ASHRAE Handbook Refrigeration, cap. 24, pelas fichas F-002 e F-007 do app (os blocos que você mandou). Não usa a NBR 16401 (climatização de conforto).</p>
        <p class="nota">Q₂₄ = Q₁ transmissão + Q₂ infiltração + Q₃ garrafas + Q₄ pessoas, luz e equipamentos + ventiladores (kJ/dia). Sem degelo à parte: a adega degela parada, dentro das horas de funcionamento.</p>
        <p class="nota">q_req = (1 + FS) × Q₂₄ / (3.600 × t_op). FS de 0 a 10% (bloqueia acima); t_op de 20 a 24 h.</p>
      </Cartao>
      <Cartao titulo="Fórmulas e valores">
        <Linha titulo="Ar (psicrometria)"><p class="nota">ASHRAE Fundamentals cap. 1, Hyland-Wexler. Pressão pela altitude. h = 1,006 t + W (2.501 + 1,86 t).</p></Linha>
        <Linha titulo="Transmissão"><p class="nota">U = 1,15 / (R_si + Σ e/λ + R_se) nas partes opacas (1,15 = pontes térmicas). q = U × A × (t_fora − t_adega + Δt solar). Q = 86,4 × q.</p>
          <p class="nota">R_si/R_se (NBR 15220-2): parede para a rua 0,13/0,04; parede interna 0,13/0,13; teto com a rua 0,17/0,04; teto com ambiente 0,17/0,17; piso no solo 0,10/0; piso com ambiente embaixo 0,10/0,10.</p>
          <p class="nota">λ (W/m·K): PIR 0,021 · PUR 0,023 · XPS 0,032 · EPS 0,036 · lã de rocha 0,040 · concreto 1,75 · argamassa 1,15 · tijolo 0,80. Alvenaria = reboco 2 cm + tijolo 14 cm + reboco 2 cm + isolante; laje = concreto 10 cm + isolante.</p>
          <p class="nota">Vidro: U de centro de vidro, sem o fator 1,15. Piso no solo: temperatura do solo = bulbo úmido da rua.</p></Linha>
        <Linha titulo="Δt solar (K), Hemisfério Sul"><p class="nota">Clara: L/O 3, N 2, S 0, telhado 5 · média: L/O 4, N 3, S 0, telhado 9 · escura: L/O 5, N 3, S 0, telhado 11. Onde havia faixa, o valor de cima.</p></Linha>
        <Linha titulo="Infiltração"><p class="nota">Pelo volume: Q = V × N × F_uso × ρ_adega × (h_fora − h_adega), N da tabela Heatcraft/ASHRAE em log-log (de 5,7 a 8.495 m³).</p>
          <p class="nota">Pelas aberturas (Gosney & Olama): q = 0,221 × A × Δh × ρ_adega × (1 − ρ_fora/ρ_adega)^0,5 × (g × H)^0,5 × F_m; média = q × D_t × D_f × (1 − E_f), D_f = 1,1 com até 11 K de diferença.</p>
          <p class="nota">O ar que entra vem do ambiente vizinho (onde fica a porta).</p></Linha>
        <Linha titulo="Garrafas"><p class="nota">Q = N × C × (t_chegada − t_adega), C = m_vinho × 3,80 + m_vidro × 0,84 (750 mL padrão: 3,27 kJ/K). Esfriando em menos de 24 h: × 24/n.</p></Linha>
        <Linha titulo="Pessoas, luz e equipamentos"><p class="nota">Pessoas na adega: sentado 66 + 31 W, leve 72 + 45 W, em pé 75 + 70 W (sensível + latente). LED 2 a 6 W/m². Equipamento: toda a potência vira calor. Vidro aquecido: 100% para dentro.</p></Linha>
        <Linha titulo="Ventiladores"><p class="nota">Estimados em 73,1 W por kW de capacidade, ligados 24 h. Troque pela potência do catálogo ao escolher o evaporador.</p></Linha>
        <Linha titulo="Seleção"><p class="nota">Evaporador: catálogo ≥ q_req × (DT catálogo / DT projeto) × fator de altitude (1,00 a 1,17). Compressor: 1,05 a 1,15 × q_req no ponto. Condensador: THR = q_req × fator pela evaporação (1,47 a −34,4 °C até 1,14 a +10 °C, condensação 43 °C) ou q_req + potência elétrica, o maior; catálogo ≥ THR × altitude / fração do ar (27 °C 100%, 32 °C 93,2%, 38 °C 85%, 43 °C 77,5%).</p></Linha>
        <Linha titulo="Conferências"><p class="nota">W/m³: adega bem isolada 36 a 47, com vidro 47 a 94. Vidro: T_s = T_fora − (U/7,7) × (T_fora − T_adega), sua se T_s ≤ orvalho; folga de 2 K. Inércia: τ = C_garrafas / (UA × 3,6). Estoque típico 42 a 78 garrafas/m³.</p></Linha>
      </Cartao>
      <Cartao titulo="A conferir com você">
        <ul class="novidade-itens">
          <li>Lado mais frio que a adega (solo ou vizinho): conta como 0, lado seguro (pendência P15).</li>
          <li>R do piso no solo 0,10/0 (P10); teto com ambiente 0,17/0,17 e piso com ambiente 0,10/0,10.</li>
          <li>Tijolo com λ 0,80 (P11); Δt solar e proteção da porta pelo lado seguro (P12).</li>
          <li>Volume abaixo de 5,7 m³: no automático, o app calcula pelas aberturas (P13); assume 20 por dia se você não informar.</li>
          <li>Faixa do resultado: variações escolhidas pelo app (sala ± 3 °C, isolante ± 25 mm, aberturas pela metade e pelo dobro), somadas pela raiz dos quadrados.</li>
          <li>Conferência: a capacidade estimada corrige o catálogo pela evaporação e pelo líquido, com o mesmo rendimento do compressor. Limite de ligado: meio entre a corrente baixa e a alta, ou 40% da etiqueta.</li>
          <li>Padrões: segurança 10%, funcionamento 20 h/dia, DT 8 K, condensação 11 K acima do ar.</li>
          <li>Fator de rejeição do condensador pode estar baixo (P3): informe a potência elétrica do compressor para conferir.</li>
          <li>Margem do compressor em adega até 1,15 (P9). Perda pelo ar na condensadora é de referência R-404A.</li>
          <li>Folga de 2 K no vidro (P4). Sol atravessando o vidro: radiação de dia limpo de verão × área × fator solar, somada pela média do dia. Precisa da cidade ou do GPS.</li>
        </ul>
      </Cartao>
    </>
  );
}
