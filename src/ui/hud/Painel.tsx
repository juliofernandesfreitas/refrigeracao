/**
 * Tela inicial dos três temas com o visual da Central do PC. Os números são os mesmos de Medir (contas.ts); aqui só muda o desenho.
 * - ciclo: as peças do circuito com as leituras no lugar;
 * - arco: SA e SR em mostrador e a tendência das pressões;
 * - painel: as pressões grandes e os instrumentos.
 */
import type { Diagnostico } from '../../core/diagnostico';
import type { Perfil } from '../../core/perfis';
import { UNIDADES } from '../../core/unidades';
import type { EstadoAoVivo } from '../../bluetooth/manifoldAoVivo';
import type { Visita } from '../agenda';
import { useAlicate } from '../AlicateBluetooth';
import { lerNumero } from '../campos';
import { componentesDaFalha } from '../ciclo';
import { Icone, type NomeIcone } from '../comp/Icone';
import type { Config } from '../config';
import { OBRIGATORIOS, type Campos, type calcularResultado } from '../leituras';
import { useManifoldAoVivo } from '../ManifoldBluetooth';
import { fmtN, textoConexao } from '../new/AoVivo';
import imgAlicate from '../new/img/alicate.webp';
import imgManifold from '../new/img/manifold.webp';
import imgVacuometro from '../new/img/vacuometro.webp';
import { useVacuometro } from '../VacuometroTesto';
import type { Hud } from '../tema';
import { ladosDaMedicao, type LadoMedido } from '../manifold/contas';
import { VisitasDeHoje } from '../manifold/Inicio';
import { acharFerramenta, type Ferramenta, type FichaMedir } from '../manifold/telas';
import { Ciclo } from './Ciclo';
import { Arco, DesenhoArco, Mini, Titulo, comCasas, corDoEstado, fracaoPressao, textoEstado } from './pecas';
import { Tendencia } from './Tendencia';

/** Nomes que cabem no atalho quadrado. */
const CURTO: Record<Ferramenta, string> = {
  pt: 'P × T', fluido: 'Fluido', linha: 'Linha líq.', estatica: 'Estática', equalizar: 'Equalizar', vet: 'Válvula', compressores: 'Compres.', controladores: 'Controlad.',
  simulador: 'Simulador', carga: 'Carga', vinhos: 'Vinhos', projetos: 'Plantas',
};
const TONS = ['var(--hud-laranja)', 'var(--hud-verde-agua)', 'var(--hud-azul)', 'var(--hud-amarelo)'];

/** Onde o SA ou o SR cai numa escala que vai até o dobro do fim da faixa. */
const fracaoDelta = (l: LadoMedido) => (l.delta === null || !l.faixa ? 0 : Math.min(1, Math.max(0, l.delta / (l.faixa[1] * 2 || 1))));
const graus = (l: LadoMedido) => (l.sat.estado === 'ok' ? `${fmtN(l.sat.t)} °C` : null);
const kelvin = (l: LadoMedido) => (l.delta === null ? null : `${fmtN(l.delta)} K`);

export interface PropsPainel {
  variante: Hud; cfg: Config; perfil: Perfil; leituras: Campos; resultado: ReturnType<typeof calcularResultado>;
  /** Diagnóstico que pode ser mostrado (automático ou já pedido no modo manual); null = só as medições. */
  diag: Pick<Diagnostico, 'normal' | 'hipoteses'> | null;
  local: string | null; visitas: Visita[]; usadas: readonly Ferramenta[]; pausado: boolean;
  aoMedir: (f: FichaMedir) => void; aoAgenda: () => void; aoResultado: () => void; aoGrafico: () => void; aoFerramenta: (id: Ferramenta) => void;
}

export function PainelHud(p: PropsPainel) {
  const { variante, cfg, leituras: c, resultado, diag } = p;
  const m = useManifoldAoVivo(), v = useVacuometro(), a = useAlicate();
  const { baixa, alta } = ladosDaMedicao(cfg, p.perfil, c, resultado);
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;
  const medir = () => p.aoMedir('pressoes');
  const falha = diag && !diag.normal ? diag.hipoteses[0]?.falha : undefined;
  const texto = (k: string) => (k === 'corrente' ? (c[k] ? c[k].replace('-', '−') : '–') : comCasas(c[k], cfg.unidade) || '–');

  const pressao = (lado: 'baixa' | 'alta') => {
    const l = lado === 'baixa' ? baixa : alta, k = lado === 'baixa' ? 'pBaixa' : 'pAlta';
    return <Mini rotulo={lado === 'baixa' ? 'Baixa' : 'Alta'} valor={texto(k)} unidade={uni} cor={`var(--cor-${lado})`} fracao={fracaoPressao(lado, c[k], cfg.unidade)}
      pe={l.sat.estado === 'fora' ? 'fora da tabela' : `${lado === 'baixa' ? 'Evap.' : 'Cond.'} ${graus(l) ?? '–'}`} aoTocar={medir} />;
  };
  const delta = (l: LadoMedido, curto: string) => <Mini rotulo={curto} valor={l.delta === null ? '–' : fmtN(l.delta)} unidade="K" cor={corDoEstado(l.estado)} fracao={fracaoDelta(l)}
    pe={l.duvidosa ? 'duvidosa' : textoEstado(l.estado, 'sem leitura')} aoTocar={medir} />;
  const nominal = lerNumero(c.correnteNominal ?? ''), amp = lerNumero(c.corrente ?? '');
  const corrente = <Mini rotulo="Corrente" valor={texto('corrente')} unidade="A" cor="var(--hud-amarelo)"
    fracao={amp !== undefined && nominal ? Math.min(1, Math.max(0, amp / nominal)) : undefined} pe={nominal ? `placa ${fmtN(nominal)} A` : 'Alicate'} aoTocar={() => p.aoMedir('eletrica')} />;

  /* Uma linha só diz em que pé está a medição e leva ao próximo passo. */
  const faltam = OBRIGATORIOS.filter((o) => lerNumero(c[o.k] ?? '') === undefined).length;
  const [tom, titulo, sub]: [string, string, string] = resultado
    ? !diag ? ['azul', 'As quatro leituras estão prontas', 'Ver as medições']
      : diag.normal ? ['ok', 'Leituras dentro das faixas', 'Ver o resultado']
        : falha ? ['atencao', falha.nome, 'Mais provável. Ver o resultado'] : ['atencao', 'Nenhuma falha da tabela combina', 'Ver o resultado']
    : faltam < 4 || p.local ? ['azul', 'Continuar medição', faltam === 1 ? 'Falta 1 de 4 leituras' : `Faltam ${faltam} de 4 leituras`] : ['azul', 'Começar medição', 'Ligue o manifold ou digite as leituras'];
  const passo = (
    <button type="button" class={`hud-cartao hud-passo ${tom}`} onClick={resultado ? p.aoResultado : medir}>
      <i aria-hidden="true" /><span>{p.local && <small>{p.local}</small>}<b>{titulo}</b><small>{sub}</small></span><Icone nome="direita" tamanho={24} />
    </button>
  );

  const atalhos: { icone: NomeIcone; nome: string; rotulo: string; aoTocar: () => void }[] = [
    { icone: 'desce', nome: 'Vácuo', rotulo: 'Medir vácuo', aoTocar: () => p.aoMedir('vacuo') },
    ...p.usadas.map(acharFerramenta).filter((f) => f !== undefined).map((f) => ({ icone: f.icone, nome: CURTO[f.id], rotulo: f.nome, aoTocar: () => p.aoFerramenta(f.id) })),
  ];
  const acesso = (
    <section class="mf-secao"><h2>Acesso rápido</h2>
      <div class="hud-atalhos">{atalhos.map((x, i) => <button type="button" key={x.nome} aria-label={x.rotulo} style={`--tom:${TONS[i % TONS.length]}`} onClick={x.aoTocar}><Icone nome={x.icone} tamanho={24} espessura={2} />{x.nome}</button>)}</div>
    </section>
  );
  const instrumento = (nome: string, foto: string, s: { estado: EstadoAoVivo; reconectando: boolean }, ficha: FichaMedir) => {
    const lendo = s.estado === 'lendo';
    return (
      <button type="button" class={`hud-cartao${lendo ? ' ligado' : ''}`} onClick={() => p.aoMedir(ficha)}>
        <img src={foto} alt="" width={64} height={64} /><b>{nome}</b><small>{lendo ? 'Lendo' : s.estado === 'parado' ? 'Desligado' : textoConexao(s.estado, s.reconectando)}</small>
      </button>
    );
  };
  const instrumentos = (
    <section class="mf-secao"><h2>Instrumentos</h2>
      <div class="hud-instrumentos">{instrumento('Manifold', imgManifold, m, 'pressoes')}{instrumento('Vacuômetro', imgVacuometro, v, 'vacuo')}{instrumento('Alicate', imgAlicate, a, 'eletrica')}</div>
    </section>
  );
  const visitas = <VisitasDeHoje visitas={p.visitas} aoAgenda={p.aoAgenda} />;

  if (variante === 'ciclo') return (
    <>
      <section class="hud-cartao" style="--canto:var(--hud-verde-agua)">
        <Titulo cor="var(--hud-verde-agua)">Ciclo de refrigeração</Titulo>
        <Ciclo expansao={p.perfil.expansao} suspeitos={falha ? componentesDaFalha(falha.id).partes : []} evapora={graus(baixa)} condensa={graus(alta)} sa={kelvin(baixa)} sr={kelvin(alta)}
          vivo={m.estado === 'lendo' && !p.pausado} />
      </section>
      <div class="hud-tres">{pressao('baixa')}{pressao('alta')}{corrente}</div>
      <div class="hud-dois">{delta(baixa, 'Superaquecimento')}{delta(alta, 'Sub-resfriamento')}</div>
      {passo}{acesso}{visitas}
    </>
  );

  if (variante === 'arco') return (
    <>
      <div class="hud-dois">
        {[baixa, alta].map((l, i) => (
          <button type="button" class="hud-cartao hud-relogio" key={i} style={`--canto:${corDoEstado(l.estado)}`} onClick={medir}>
            <small>{i === 0 ? 'Superaquecimento' : 'Sub-resfriamento'}</small>
            <span class="hud-relogio-arco"><DesenhoArco fracao={fracaoDelta(l)} cor={corDoEstado(l.estado)} /><span><b>{l.delta === null ? '–' : fmtN(l.delta)}</b><i>K</i></span></span>
            <span class="hud-relogio-pe" style={`color:${corDoEstado(l.estado)}`}>{l.duvidosa ? 'duvidosa' : textoEstado(l.estado, 'sem leitura')}</span>
            {l.faixa && <span class="mf-faixa">faixa {fmtN(l.faixa[0], 0)} a {fmtN(l.faixa[1], 0)} K</span>}
          </button>
        ))}
      </div>
      <div class="hud-tres">{pressao('baixa')}{pressao('alta')}{corrente}</div>
      {passo}<Tendencia cfg={cfg} pausado={p.pausado} aoAbrir={p.aoGrafico} />{acesso}{visitas}
    </>
  );

  return (
    <>
      <button type="button" class="hud-cartao hud-vivo" style="--canto:var(--hud-verde-agua)" onClick={medir}>
        <Titulo cor="var(--hud-verde-agua)" extra={uni}>{m.estado === 'lendo' ? 'Medição ao vivo' : 'Medição'}</Titulo>
        <span class="hud-dois">
          {(['baixa', 'alta'] as const).map((lado) => {
            const l = lado === 'baixa' ? baixa : alta, k = lado === 'baixa' ? 'pBaixa' : 'pAlta';
            return (
              <span class={`hud-vivo-lado ${lado}`} key={lado}>
                <span class="hud-relogio-arco"><Arco lado={lado} valor={c[k]} unidade={cfg.unidade} /><span><b class={texto(k).length > 5 ? 'longo' : ''}>{texto(k)}</b><i>{uni}</i></span></span>
                <strong>{lado === 'baixa' ? 'Baixa' : 'Alta'}</strong><small>{lado === 'baixa' ? 'Evapora a' : 'Condensa a'} {l.sat.estado === 'fora' ? 'fora da tabela' : graus(l) ?? '–'}</small>
              </span>
            );
          })}
        </span>
      </button>
      <div class="hud-tres">{delta(baixa, 'SA')}{delta(alta, 'SR')}{corrente}</div>
      {passo}{instrumentos}{acesso}{visitas}
    </>
  );
}
