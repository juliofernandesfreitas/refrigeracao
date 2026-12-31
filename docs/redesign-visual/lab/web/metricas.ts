/** Catálogo das métricas e a regra das etiquetas. A parte nativa só devolve o valor bruto; a classificação é toda daqui. */
import type { Bruto } from './ponte';

export type Etiqueta = 'medida' | 'parcial' | 'calculada' | 'estimada' | 'indisponivel';
export const ETIQ: Record<Etiqueta, [string, string]> = {
  medida: ['Medida', 'Lida direto de uma interface do Android ou do WebView.'],
  parcial: ['Parcialmente medida', 'Lida de verdade, mas não cobre tudo o que o nome sugere.'],
  calculada: ['Calculada', 'Conta feita com valores medidos.'],
  estimada: ['Estimada', 'Depende de suposição ou de comparação entre testes.'],
  indisponivel: ['Indisponível', 'Este aparelho não respondeu, ou só uma ferramenta externa mostra.'],
};
export interface Def { id: string; grupo: string; nome: string; api: string; se: Etiqueta; limite: string; fora?: string }
export interface Item { id: string; grupo: string; nome: string; etiqueta: Etiqueta; valor: unknown; un: string | null; amostras: number | null; intervaloMs: number | null; origem: string; limite: string; motivo: string | null; detalhes: Record<string, unknown> }

const Q = 'Quadros', P = 'Processador e memória', E = 'Bateria e energia', T = 'Temperatura', D = 'Diagnóstico do sistema';
export const DEFS: Def[] = [
  { id: 'pagina', grupo: Q, nome: 'Cadência da página', api: 'requestAnimationFrame', se: 'parcial', limite: 'É o ritmo do JavaScript. Sozinha, não prova que o quadro chegou à tela.' },
  { id: 'janelaTotal', grupo: Q, nome: 'Tempo de quadro da janela', api: 'FrameMetrics.TOTAL_DURATION', se: 'parcial', limite: 'Quadros que o Android desenhou nesta janela. Não inclui o trabalho interno do processo da página.' },
  { id: 'janelaGpu', grupo: Q, nome: 'Tempo de GPU por quadro', api: 'FrameMetrics.GPU_DURATION', se: 'parcial', limite: 'GPU que o Android atribui à janela. Não é o uso da GPU em porcentagem, e a cobertura do WebView não está comprovada.' },
  { id: 'janelaPrazo', grupo: Q, nome: 'Quadros dentro do prazo', api: 'FrameMetrics.DEADLINE', se: 'calculada', limite: 'Compara o tempo de cada quadro com o prazo dado pelo Android.' },
  { id: 'apresentado', grupo: Q, nome: 'Quadros apresentados na tela', api: 'SurfaceControl.TransactionStats', se: 'medida', limite: 'Instante em que o sistema levou a janela à tela. Se corresponde ao conteúdo da página, quem diz é o teste Conferir a evidência.' },
  { id: 'engasgoSistema', grupo: Q, nome: 'Engasgos apontados pelo sistema', api: 'AttachedSurfaceControl.registerOnJankDataListener', se: 'medida', limite: 'O próprio Android classifica cada quadro e diz se a causa foi o app.' },
  { id: 'vsync', grupo: Q, nome: 'Sinal de vsync', api: 'Choreographer.postVsyncCallback', se: 'medida', limite: 'Ritmo oferecido ao app. Não quer dizer que todos os quadros foram usados.' },
  { id: 'vsyncPrazo', grupo: Q, nome: 'Prazo do quadro', api: 'Choreographer.FrameTimeline', se: 'medida', limite: 'Tempo disponível até o prazo, no começo do quadro.' },
  { id: 'taxa', grupo: Q, nome: 'Taxa da tela', api: 'Display.getRefreshRate', se: 'medida', limite: 'Taxa no momento da leitura; a tela adaptável muda sozinha.' },
  { id: 'tarefasLongas', grupo: Q, nome: 'Travamentos da página', api: 'PerformanceObserver longtask', se: 'medida', limite: 'Só conta tarefas acima de 50 ms na linha principal da página.' },
  { id: 'quadrosLongos', grupo: Q, nome: 'Quadros longos da página', api: 'PerformanceObserver long-animation-frame', se: 'medida', limite: 'Só conta quadros acima de 50 ms.' },
  { id: 'cpuLab', grupo: P, nome: 'CPU do processo do Lab', api: 'Process.getElapsedCpuTime', se: 'parcial', limite: 'Não inclui o processo isolado da página. O quanto do WebView entra aqui é verificado em Conferir a evidência.' },
  { id: 'cpuPagina', grupo: P, nome: 'CPU do processo da página', api: 'nenhuma', se: 'indisponivel', limite: '', fora: 'O Android não mostra a um app o processo isolado do WebView. Opcional: ADB ou Perfetto.' },
  { id: 'memLab', grupo: P, nome: 'Memória do processo do Lab', api: 'Debug.getMemoryInfo', se: 'parcial', limite: 'Não inclui o processo isolado da página. O quanto do WebView entra aqui é verificado em Conferir a evidência.' },
  { id: 'memPagina', grupo: P, nome: 'Memória do processo da página', api: 'ActivityManager.getProcessMemoryInfo', se: 'medida', limite: 'Só se o Android mostrar o processo ao Lab.' },
  { id: 'memJs', grupo: P, nome: 'Memória do JavaScript', api: 'performance.memory', se: 'parcial', limite: 'O WebView arredonda o valor e ele não inclui imagens nem gráficos.' },
  { id: 'gpuUso', grupo: P, nome: 'Uso da GPU em porcentagem', api: 'nenhuma', se: 'indisponivel', limite: '', fora: 'Não há interface pública. Opcional: GPUWatch no próprio aparelho, Perfetto ou Android GPU Inspector.' },
  { id: 'folgaCpu', grupo: P, nome: 'Folga da CPU', api: 'SystemHealthManager.getCpuHeadroom', se: 'medida', limite: 'É o que ainda sobra, não o quanto está em uso.' },
  { id: 'folgaGpu', grupo: P, nome: 'Folga da GPU', api: 'SystemHealthManager.getGpuHeadroom', se: 'medida', limite: 'É o que ainda sobra, não o quanto está em uso.' },
  { id: 'corrente', grupo: E, nome: 'Corrente da bateria', api: 'BatteryManager.CURRENT_NOW', se: 'parcial', limite: 'Do celular inteiro, com a tela e os outros apps.' },
  { id: 'tensao', grupo: E, nome: 'Tensão da bateria', api: 'ACTION_BATTERY_CHANGED', se: 'medida', limite: 'Atualiza devagar.' },
  { id: 'potencia', grupo: E, nome: 'Potência do celular', api: 'corrente × tensão', se: 'calculada', limite: 'Do celular inteiro. Só serve para comparar versões com o mesmo brilho e tema, em testes longos.' },
  { id: 'carga', grupo: E, nome: 'Carga restante', api: 'BatteryManager.CHARGE_COUNTER', se: 'medida', limite: 'Do celular inteiro; muda em degraus.' },
  { id: 'energiaBateria', grupo: E, nome: 'Energia restante', api: 'BatteryManager.ENERGY_COUNTER', se: 'medida', limite: 'Muitos aparelhos não informam.' },
  { id: 'energiaPartes', grupo: E, nome: 'Energia por componente', api: 'SystemHealthManager.getPowerMonitorReadings', se: 'medida', limite: 'Do celular inteiro, separada por componente. Depende de o fabricante expor os medidores.' },
  { id: 'energiaVersao', grupo: E, nome: 'Consumo de cada versão', api: 'diferença entre testes', se: 'estimada', limite: 'Vem do teste de Consumo, pela comparação com uma tela de referência.' },
  { id: 'tempBateria', grupo: T, nome: 'Temperatura da bateria', api: 'ACTION_BATTERY_CHANGED', se: 'medida', limite: 'É a única temperatura em °C aberta aos apps. Reage devagar.' },
  { id: 'termicoEstado', grupo: T, nome: 'Estado térmico', api: 'PowerManager.getCurrentThermalStatus', se: 'medida', limite: 'Nível de 0 (normal) a 6 (desligamento). Não é temperatura.' },
  { id: 'termicoFolga', grupo: T, nome: 'Folga térmica', api: 'PowerManager.getThermalHeadroom', se: 'medida', limite: 'Fração do limite, não temperatura.' },
  { id: 'tempChip', grupo: T, nome: 'Temperatura da CPU, da GPU e da superfície', api: 'nenhuma', se: 'indisponivel', limite: '', fora: 'Fechada aos apps. Opcional: ADB (dumpsys thermalservice).' },
  { id: 'rastro', grupo: D, nome: 'Rastro do sistema', api: 'ProfilingManager (SYSTEM_TRACE)', se: 'medida', limite: 'Mostra só o que é do Lab. O Android limita quantos podem ser pedidos.' },
  { id: 'toque', grupo: D, nome: 'Atraso do toque até a tela', api: 'nenhuma', se: 'indisponivel', limite: '', fora: 'Exige ver o toque e a tela no mesmo registro. Opcional: Perfetto.' },
];

const PADRAO = new Set(['ok', 'valor', 'un', 'n', 'intervaloMs', 'motivo']);
const finito = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Potência em W, só quando a corrente veio em µA: com unidade duvidosa não há conta. */
export function potencia(b: Record<string, Bruto>): Bruto {
  const c = b.corrente, t = b.tensao;
  if (!c?.ok || !t?.ok || !finito(c.valor) || !finito(t.valor)) return { ok: false, motivo: 'Falta a corrente ou a tensão' };
  if (c.un !== 'µA') return { ok: false, motivo: 'A unidade da corrente ainda precisa ser confirmada' };
  return { ok: true, valor: (Math.abs(c.valor) / 1e6) * (t.valor / 1e3), un: 'W', n: 1 };
}

/** Junta definição e resposta. Valor ausente nunca vira zero: sai como indisponível, com o motivo. */
export function classificar(d: Def, r: Bruto | undefined): Item {
  const base = { id: d.id, grupo: d.grupo, nome: d.nome, origem: d.api, limite: d.limite };
  const falta = (motivo: string, detalhes = {}): Item => ({ ...base, etiqueta: 'indisponivel', valor: null, un: null, amostras: null, intervaloMs: null, motivo, detalhes });
  if (d.fora) return falta(d.fora);
  if (!r) return falta('Não foi testada');
  const detalhes = Object.fromEntries(Object.entries(r).filter(([k]) => !PADRAO.has(k)));
  if (!r.ok || r.valor == null || (typeof r.valor === 'number' && !Number.isFinite(r.valor))) return falta(r.motivo ?? 'Respondeu vazio', detalhes);
  return { ...base, etiqueta: d.se, valor: r.valor, un: r.un ?? null, amostras: r.n ?? null, intervaloMs: finito(r.intervaloMs) ? r.intervaloMs : null, motivo: r.motivo ?? null, detalhes };
}
export function montar(b: Record<string, Bruto>): Item[] {
  const t: Record<string, Bruto> = { ...b, potencia: potencia(b), energiaVersao: { ok: false, motivo: 'Vem do teste de Consumo, em Testes de desempenho' } };
  return DEFS.map((d) => classificar(d, t[d.id]));
}

export interface Evidencia { nome: string; porSegundo: number | null; texto: string }
/** As três evidências lado a lado, com o que se pode concluir. */
export function evidencias(b: Record<string, Bruto>): { linhas: Evidencia[]; conclusao: string } {
  const ritmo = (r?: Bruto) => (r?.ok && finito(r.intervaloMs) && r.intervaloMs > 0 ? 1000 / r.intervaloMs : null);
  const a = ritmo(b.pagina), j = ritmo(b.janelaTotal), t = ritmo(b.apresentado);
  return {
    linhas: [{ nome: 'A página pediu', porSegundo: a, texto: 'cadência do JavaScript' }, { nome: 'O Android desenhou', porSegundo: j, texto: 'quadros da janela' }, { nome: 'Chegou à tela', porSegundo: t, texto: 'quadros apresentados' }],
    conclusao: t != null ? 'O aparelho informa o quadro apresentado. Os testes poderão usar essa evidência como a principal.'
      : j != null ? 'O aparelho não informou o quadro apresentado. Os testes ficam com os quadros da janela, etiquetados como parcialmente medidos.'
        : 'Sem os quadros da janela nem os apresentados, a cadência da página não basta para afirmar a fluidez na tela.',
  };
}
