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

const Q = 'Quadros', P = 'Processador e memória', E = 'Bateria e energia', T = 'Temperatura', V = 'Tela e aparelho', D = 'Diagnóstico do sistema';
export const DEFS: Def[] = [
  { id: 'pagina', grupo: Q, nome: 'Cadência da página', api: 'requestAnimationFrame', se: 'parcial', limite: 'É o ritmo do JavaScript. Sozinha, não prova que o quadro chegou à tela.' },
  { id: 'paginaP95', grupo: Q, nome: 'Cadência da página: P95', api: 'requestAnimationFrame', se: 'parcial', limite: '95% dos intervalos foram menores que este.' },
  { id: 'paginaP99', grupo: Q, nome: 'Cadência da página: P99', api: 'requestAnimationFrame', se: 'parcial', limite: '99% dos intervalos foram menores que este.' },
  { id: 'paginaPior', grupo: Q, nome: 'Cadência da página: pior intervalo', api: 'requestAnimationFrame', se: 'parcial', limite: 'O maior espaço entre dois pedidos de quadro.' },
  { id: 'atrasoJs', grupo: Q, nome: 'Atraso do JavaScript', api: 'setTimeout', se: 'parcial', limite: 'Quanto um temporizador atrasou: sobe quando a página está ocupada.' },
  { id: 'janelaTotal', grupo: Q, nome: 'Tempo de quadro da janela', api: 'FrameMetrics.TOTAL_DURATION', se: 'parcial', limite: 'Quadros que o Android desenhou nesta janela. Não inclui o trabalho interno do processo da página.' },
  { id: 'janelaP95', grupo: Q, nome: 'Tempo de quadro da janela: P95', api: 'FrameMetrics.TOTAL_DURATION', se: 'parcial', limite: 'O Android prepara quadros em paralelo: passar de 8,3 ms não é atraso.' },
  { id: 'janelaP99', grupo: Q, nome: 'Tempo de quadro da janela: P99', api: 'FrameMetrics.TOTAL_DURATION', se: 'parcial', limite: 'Mostra os quadros raros e demorados.' },
  { id: 'janelaPior', grupo: Q, nome: 'Tempo de quadro da janela: pior', api: 'FrameMetrics.TOTAL_DURATION', se: 'parcial', limite: 'Um quadro só. Pode ser um evento do sistema.' },
  { id: 'faseEspera', grupo: Q, nome: 'Parte do quadro: espera', api: 'FrameMetrics.UNKNOWN_DELAY_DURATION', se: 'parcial', limite: 'Tempo até a linha principal começar o quadro.' },
  { id: 'faseLayout', grupo: Q, nome: 'Parte do quadro: arrumar a tela', api: 'FrameMetrics.LAYOUT_MEASURE_DURATION', se: 'parcial', limite: 'Da janela do Android, não da página.' },
  { id: 'faseDesenho', grupo: Q, nome: 'Parte do quadro: desenhar', api: 'FrameMetrics.DRAW_DURATION', se: 'parcial', limite: 'Da janela do Android, não da página.' },
  { id: 'faseSincronia', grupo: Q, nome: 'Parte do quadro: passar à linha de desenho', api: 'FrameMetrics.SYNC_DURATION', se: 'parcial', limite: 'Cresce quando há imagem nova para enviar à GPU.' },
  { id: 'faseComandos', grupo: Q, nome: 'Parte do quadro: comandos para a GPU', api: 'FrameMetrics.COMMAND_ISSUE_DURATION', se: 'parcial', limite: 'Inclui o trabalho que o WebView faz na linha de desenho.' },
  { id: 'faseTroca', grupo: Q, nome: 'Parte do quadro: entrega', api: 'FrameMetrics.SWAP_BUFFERS_DURATION', se: 'parcial', limite: 'Entrega do quadro pronto ao sistema.' },
  { id: 'janelaGpu', grupo: Q, nome: 'Tempo de GPU por quadro', api: 'FrameMetrics.GPU_DURATION', se: 'parcial', limite: 'GPU que o Android atribui à janela. Não é o uso da GPU em porcentagem, e a cobertura do WebView não está comprovada.' },
  { id: 'janelaGpuP95', grupo: Q, nome: 'Tempo de GPU por quadro: P95', api: 'FrameMetrics.GPU_DURATION', se: 'parcial', limite: 'O celular muda a velocidade da GPU: não compare versões por aqui.' },
  { id: 'janelaPrazo', grupo: Q, nome: 'Quadros dentro do prazo', api: 'FrameMetrics.DEADLINE', se: 'calculada', limite: 'Compara o tempo de cada quadro com o prazo dado pelo Android.' },
  { id: 'apresentado', grupo: Q, nome: 'Quadros apresentados na tela', api: 'SurfaceControl.TransactionStats', se: 'medida', limite: 'Instante em que o sistema levou a janela à tela. Se corresponde ao conteúdo da página, quem diz é o teste Conferir a evidência.' },
  { id: 'apresentadoP95', grupo: Q, nome: 'Quadros na tela: intervalo P95', api: 'SurfaceControl.TransactionStats', se: 'medida', limite: '95% dos quadros chegaram com intervalo menor que este.' },
  { id: 'apresentadoP99', grupo: Q, nome: 'Quadros na tela: intervalo P99', api: 'SurfaceControl.TransactionStats', se: 'medida', limite: 'Mostra os atrasos raros.' },
  { id: 'apresentadoPior', grupo: Q, nome: 'Quadros na tela: pior intervalo', api: 'SurfaceControl.TransactionStats', se: 'medida', limite: 'Pode ser uma pausa da própria animação.' },
  { id: 'engasgoSistema', grupo: Q, nome: 'Engasgos apontados pelo sistema', api: 'AttachedSurfaceControl.registerOnJankDataListener', se: 'medida', limite: 'O próprio Android classifica cada quadro e diz se a causa foi o app.' },
  { id: 'engasgoOutros', grupo: Q, nome: 'Engasgos que não foram do app', api: 'AttachedSurfaceControl.registerOnJankDataListener', se: 'medida', limite: 'Quadros com atraso atribuído ao compositor do Android ou a outra causa.' },
  { id: 'vsync', grupo: Q, nome: 'Sinal de vsync', api: 'Choreographer.postVsyncCallback', se: 'medida', limite: 'Ritmo oferecido ao app. Não quer dizer que todos os quadros foram usados.' },
  { id: 'vsyncPrazo', grupo: Q, nome: 'Prazo do quadro', api: 'Choreographer.FrameTimeline', se: 'medida', limite: 'Tempo disponível até o prazo, no começo do quadro.' },
  { id: 'taxa', grupo: Q, nome: 'Taxa da tela', api: 'Display.getRefreshRate', se: 'medida', limite: 'Taxa no momento da leitura; a tela adaptável muda sozinha.' },
  { id: 'tarefasLongas', grupo: Q, nome: 'Travamentos da página', api: 'PerformanceObserver longtask', se: 'medida', limite: 'Só conta tarefas acima de 50 ms na linha principal da página.' },
  { id: 'quadrosLongos', grupo: Q, nome: 'Quadros longos da página', api: 'PerformanceObserver long-animation-frame', se: 'medida', limite: 'Só conta quadros acima de 50 ms.' },
  { id: 'travaPior', grupo: Q, nome: 'Maior travamento da página', api: 'PerformanceObserver longtask', se: 'medida', limite: 'Zero quer dizer que nenhuma tarefa passou de 50 ms.' },
  { id: 'animacoes', grupo: Q, nome: 'Animações correndo', api: 'document.getAnimations', se: 'medida', limite: 'Na cena usada pelo teste. Animação sem parar gasta bateria.' },
  { id: 'cpuLab', grupo: P, nome: 'CPU do processo do Lab', api: 'Process.getElapsedCpuTime', se: 'parcial', limite: 'Não inclui o processo isolado da página. O quanto do WebView entra aqui é verificado em Conferir a evidência.' },
  { id: 'cpuCelular', grupo: P, nome: 'CPU do Lab em relação ao celular todo', api: 'cpuLab ÷ núcleos', se: 'calculada', limite: '100% seria ocupar todos os núcleos.' },
  { id: 'cpuPrincipal', grupo: P, nome: 'CPU da linha principal', api: '/proc/self/task', se: 'parcial', limite: 'Da parte Android do Lab, não do JavaScript da página.' },
  { id: 'cpuDesenho', grupo: P, nome: 'CPU da linha de desenho', api: '/proc/self/task (RenderThread)', se: 'parcial', limite: 'Prepara os comandos da GPU.' },
  { id: 'cpuWebGpu', grupo: P, nome: 'CPU da GPU do WebView', api: '/proc/self/task', se: 'parcial', limite: 'Linhas do WebView que cuidam dos gráficos neste processo.' },
  { id: 'cpuMaior', grupo: P, nome: 'Linha de execução mais ocupada', api: '/proc/self/task', se: 'parcial', limite: 'Só as linhas deste processo.' },
  { id: 'linhas', grupo: P, nome: 'Linhas de execução do Lab', api: '/proc/self/task', se: 'medida', limite: 'Muitas linhas não são defeito; crescer sem parar é.' },
  { id: 'cpuGHz', grupo: P, nome: 'Velocidade do núcleo mais rápido', api: 'cpufreq/scaling_cur_freq', se: 'medida', limite: 'Duas leituras por segundo: picos curtos podem escapar.' },
  { id: 'cpuGHzMedia', grupo: P, nome: 'Velocidade média dos núcleos', api: 'cpufreq/scaling_cur_freq', se: 'medida', limite: 'Do celular inteiro. Quanto mais baixa, mais folgado.' },
  { id: 'contaJs', grupo: P, nome: 'Conta de referência do JavaScript', api: 'performance.now', se: 'medida', limite: 'Sempre a mesma conta. Serve para comparar celulares ou o mesmo celular frio e quente.' },
  { id: 'cpuPagina', grupo: P, nome: 'CPU do processo da página', api: 'nenhuma', se: 'indisponivel', limite: '', fora: 'O Android não mostra a um app o processo isolado do WebView. Opcional: ADB ou Perfetto.' },
  { id: 'memLab', grupo: P, nome: 'Memória do processo do Lab', api: 'Debug.getMemoryInfo', se: 'parcial', limite: 'Não inclui o processo isolado da página. O quanto do WebView entra aqui é verificado em Conferir a evidência.' },
  { id: 'memJava', grupo: P, nome: 'Memória: Java', api: 'Debug.MemoryInfo summary.java-heap', se: 'medida', limite: 'Parte da memória do processo do Lab.' },
  { id: 'memNativa', grupo: P, nome: 'Memória: nativa', api: 'Debug.MemoryInfo summary.native-heap', se: 'medida', limite: 'Parte da memória do processo do Lab.' },
  { id: 'memGraficos', grupo: P, nome: 'Memória: gráficos', api: 'Debug.MemoryInfo summary.graphics', se: 'medida', limite: 'Imagens e camadas enviadas à GPU por este processo.' },
  { id: 'memCodigo', grupo: P, nome: 'Memória: código', api: 'Debug.MemoryInfo summary.code', se: 'medida', limite: 'Programas e bibliotecas carregados.' },
  { id: 'memTroca', grupo: P, nome: 'Memória: guardada em troca', api: 'Debug.MemoryInfo summary.total-swap', se: 'medida', limite: 'O que o Android comprimiu por falta de espaço.' },
  { id: 'memRss', grupo: P, nome: 'Memória residente', api: '/proc/self/status VmRSS', se: 'parcial', limite: 'Conta memória dividida com outros apps: dá maior que a do processo.' },
  { id: 'memPico', grupo: P, nome: 'Pico de memória residente', api: '/proc/self/status VmHWM', se: 'parcial', limite: 'O maior valor desde que o Lab abriu.' },
  { id: 'coletas', grupo: P, nome: 'Limpezas de memória do Java', api: 'Debug.getRuntimeStat', se: 'medida', limite: 'Muitas limpezas seguidas podem causar engasgos.' },
  { id: 'ramLivre', grupo: P, nome: 'Memória livre do celular', api: 'ActivityManager.getMemoryInfo', se: 'medida', limite: 'O Android usa a sobra de propósito: pouca memória livre é normal.' },
  { id: 'ramUso', grupo: P, nome: 'Memória do celular em uso', api: 'ActivityManager.getMemoryInfo', se: 'calculada', limite: 'Do celular inteiro.' },
  { id: 'memPagina', grupo: P, nome: 'Memória do processo da página', api: 'ActivityManager.getProcessMemoryInfo', se: 'medida', limite: 'Só se o Android mostrar o processo ao Lab.' },
  { id: 'memJs', grupo: P, nome: 'Memória do JavaScript', api: 'performance.memory', se: 'parcial', limite: 'O WebView arredonda o valor e ele não inclui imagens nem gráficos.' },
  { id: 'gpuUso', grupo: P, nome: 'Uso da GPU em porcentagem', api: 'nenhuma', se: 'indisponivel', limite: '', fora: 'Não há interface pública. Opcional: GPUWatch no próprio aparelho, Perfetto ou Android GPU Inspector.' },
  { id: 'folgaCpu', grupo: P, nome: 'Folga da CPU', api: 'SystemHealthManager.getCpuHeadroom', se: 'medida', limite: 'É o que ainda sobra, não o quanto está em uso.' },
  { id: 'folgaGpu', grupo: P, nome: 'Folga da GPU', api: 'SystemHealthManager.getGpuHeadroom', se: 'medida', limite: 'É o que ainda sobra, não o quanto está em uso.' },
  { id: 'corrente', grupo: E, nome: 'Corrente da bateria', api: 'BatteryManager.CURRENT_NOW', se: 'parcial', limite: 'Do celular inteiro, com a tela e os outros apps.' },
  { id: 'correnteMedia', grupo: E, nome: 'Corrente média', api: 'BatteryManager.CURRENT_NOW', se: 'parcial', limite: 'Média durante o teste, do celular inteiro.' },
  { id: 'correntePico', grupo: E, nome: 'Corrente de pico', api: 'BatteryManager.CURRENT_NOW', se: 'parcial', limite: 'A maior leitura durante o teste.' },
  { id: 'tensao', grupo: E, nome: 'Tensão da bateria', api: 'ACTION_BATTERY_CHANGED', se: 'medida', limite: 'Atualiza devagar.' },
  { id: 'potencia', grupo: E, nome: 'Potência do celular', api: 'corrente × tensão', se: 'calculada', limite: 'Do celular inteiro. Só serve para comparar versões com o mesmo brilho e tema, em testes longos.' },
  { id: 'potenciaMedia', grupo: E, nome: 'Potência média', api: 'corrente média × tensão', se: 'calculada', limite: 'Do celular inteiro, durante o teste.' },
  { id: 'potenciaPico', grupo: E, nome: 'Potência de pico', api: 'corrente de pico × tensão', se: 'calculada', limite: 'Do celular inteiro, na maior leitura.' },
  { id: 'autonomia', grupo: E, nome: 'Autonomia neste ritmo', api: 'carga ÷ corrente média', se: 'estimada', limite: 'Supõe o mesmo gasto até acabar. Oito segundos de teste dão só uma ideia.' },
  { id: 'previsao', grupo: E, nome: 'Previsão de bateria do Android', api: 'PowerManager.getBatteryDischargePrediction', se: 'estimada', limite: 'Conta do próprio Android, pelo seu uso.' },
  { id: 'nivel', grupo: E, nome: 'Nível da bateria', api: 'ACTION_BATTERY_CHANGED', se: 'medida', limite: 'Muda de 1 em 1%.' },
  { id: 'carga', grupo: E, nome: 'Carga restante', api: 'BatteryManager.CHARGE_COUNTER', se: 'medida', limite: 'Do celular inteiro; muda em degraus.' },
  { id: 'energiaBateria', grupo: E, nome: 'Energia restante', api: 'BatteryManager.ENERGY_COUNTER', se: 'medida', limite: 'Muitos aparelhos não informam.' },
  { id: 'energiaWh', grupo: E, nome: 'Energia restante, pela carga', api: 'carga × tensão', se: 'calculada', limite: 'Usa a tensão de agora; ela cai com a bateria.' },
  { id: 'energiaPartes', grupo: E, nome: 'Energia por componente', api: 'SystemHealthManager.getPowerMonitorReadings', se: 'medida', limite: 'Do celular inteiro, separada por componente. Depende de o fabricante expor os medidores.' },
  { id: 'energiaVersao', grupo: E, nome: 'Consumo de cada versão', api: 'diferença entre testes', se: 'estimada', limite: 'Vem do teste de Consumo, pela comparação com uma tela de referência.' },
  { id: 'carregador', grupo: E, nome: 'Carregador', api: 'ACTION_BATTERY_CHANGED', se: 'medida', limite: 'No carregador, corrente e potência não mostram o gasto.' },
  { id: 'economia', grupo: E, nome: 'Economia de energia', api: 'PowerManager.isPowerSaveMode', se: 'medida', limite: 'Ligada, ela pode segurar a tela em 60 Hz.' },
  { id: 'ciclos', grupo: E, nome: 'Ciclos da bateria', api: 'ACTION_BATTERY_CHANGED', se: 'medida', limite: 'Conta do fabricante.' },
  { id: 'saude', grupo: E, nome: 'Saúde da bateria', api: 'ACTION_BATTERY_CHANGED', se: 'medida', limite: 'Aviso de defeito, não a porcentagem de desgaste.' },
  { id: 'tempBateria', grupo: T, nome: 'Temperatura da bateria', api: 'ACTION_BATTERY_CHANGED', se: 'medida', limite: 'É a única temperatura em °C aberta aos apps. Reage devagar.' },
  { id: 'termicoEstado', grupo: T, nome: 'Estado térmico', api: 'PowerManager.getCurrentThermalStatus', se: 'medida', limite: 'Nível de 0 (normal) a 6 (desligamento). Não é temperatura.' },
  { id: 'termicoFolga', grupo: T, nome: 'Folga térmica', api: 'PowerManager.getThermalHeadroom', se: 'medida', limite: 'Fração do limite, não temperatura.' },
  { id: 'termicoPrevisao', grupo: T, nome: 'Folga térmica prevista', api: 'PowerManager.getThermalHeadroom(30)', se: 'estimada', limite: 'Previsão do Android para daqui a 30 s. 1,00 é o limite severo.' },
  { id: 'tempChip', grupo: T, nome: 'Temperatura da CPU, da GPU e da superfície', api: 'nenhuma', se: 'indisponivel', limite: '', fora: 'Fechada aos apps. Opcional: ADB (dumpsys thermalservice).' },
  { id: 'taxaMaxima', grupo: V, nome: 'Maior taxa da tela', api: 'Display.getSupportedModes', se: 'medida', limite: 'O que a tela oferece nesta resolução.' },
  { id: 'resolucao', grupo: V, nome: 'Resolução em uso', api: 'Display.getMode', se: 'medida', limite: 'Mais pontos, mais trabalho para a GPU.' },
  { id: 'brilho', grupo: V, nome: 'Brilho ajustado', api: 'Settings.System.SCREEN_BRIGHTNESS', se: 'parcial', limite: 'Valor do ajuste, não a luz da tela. A escala muda com o fabricante, e o brilho automático pode passar dele.' },
  { id: 'hdr', grupo: V, nome: 'Tela HDR', api: 'Display.isHdr', se: 'medida', limite: 'Só diz se a tela aceita.' },
  { id: 'espaco', grupo: V, nome: 'Espaço livre', api: 'StatFs', se: 'medida', limite: 'Na memória interna.' },
  { id: 'aberturaPagina', grupo: V, nome: 'Abertura da página do Lab', api: 'PerformanceNavigationTiming', se: 'medida', limite: 'Da página do Lab, não do aplicativo oficial.' },
  { id: 'pecas', grupo: V, nome: 'Peças na página', api: 'document.getElementsByTagName', se: 'medida', limite: 'Da cena usada pelo teste.' },
  { id: 'aberto', grupo: V, nome: 'Lab aberto há', api: 'Process.getStartElapsedRealtime', se: 'medida', limite: 'Ajuda a entender calor e memória.' },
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

/** Métricas que saem de outra já lida. Se a de origem faltou, o motivo dela acompanha. */
function parte(b: Record<string, Bruto>, id: string, campo: string, un: string): Bruto {
  const o = b[id]; if (!o) return { ok: false, motivo: 'Não foi testada' }; if (!o.ok) return { ok: false, motivo: o.motivo };
  const v = (o as unknown as Record<string, unknown>)[campo]; return finito(v) ? { ok: true, valor: v, un, n: o.n } : { ok: false, motivo: 'O aparelho não informou esta parte' };
}
const watts = (b: Record<string, Bruto>, id: string) => potencia({ corrente: b[id], tensao: b.tensao });
export function derivadas(b: Record<string, Bruto>): Record<string, Bruto> {
  const c = b.cpuLab, nuc = (c as { nucleos?: unknown } | undefined)?.nucleos, i = b.correnteMedia, q = b.carga, u = b.tensao, e = b.engasgoSistema as (Bruto & { doCompositor?: unknown; outros?: unknown }) | undefined, nao = (motivo: string): Bruto => ({ ok: false, motivo });
  const ms = 'ms', mb = 'MB';
  return {
    paginaP95: parte(b, 'pagina', 'p95', ms), paginaP99: parte(b, 'pagina', 'p99', ms), paginaPior: parte(b, 'pagina', 'pior', ms),
    janelaP95: parte(b, 'janelaTotal', 'p95', ms), janelaP99: parte(b, 'janelaTotal', 'p99', ms), janelaPior: parte(b, 'janelaTotal', 'pior', ms), janelaGpuP95: parte(b, 'janelaGpu', 'p95', ms),
    apresentadoP95: parte(b, 'apresentado', 'p95', ms), apresentadoP99: parte(b, 'apresentado', 'p99', ms), apresentadoPior: parte(b, 'apresentado', 'pior', ms), travaPior: parte(b, 'tarefasLongas', 'pior', ms),
    engasgoOutros: e?.ok && finito(e.doCompositor) && finito(e.outros) ? { ok: true, valor: e.doCompositor + e.outros, un: 'quadros', n: e.n } : nao(e?.motivo ?? 'O aparelho não informou'),
    memJava: parte(b, 'memLab', 'java-heap', mb), memNativa: parte(b, 'memLab', 'native-heap', mb), memGraficos: parte(b, 'memLab', 'graphics', mb), memCodigo: parte(b, 'memLab', 'code', mb), memTroca: parte(b, 'memLab', 'total-swap', mb),
    cpuCelular: c?.ok && finito(c.valor) && finito(nuc) && nuc > 0 ? { ok: true, valor: c.valor / nuc, un: '% de todos os núcleos', n: c.n } : nao('Falta a CPU do Lab'),
    potenciaMedia: watts(b, 'correnteMedia'), potenciaPico: watts(b, 'correntePico'),
    autonomia: b.carregador?.valor !== 'Sem carregar' ? nao('Só com o celular fora do carregador') : i?.ok && q?.ok && finito(i.valor) && finito(q.valor) && i.valor > 0 && i.un === 'µA' ? { ok: true, valor: q.valor / i.valor, un: 'horas', n: 1 } : nao('Falta a carga ou a corrente'),
    energiaWh: q?.ok && u?.ok && finito(q.valor) && finito(u.valor) ? { ok: true, valor: (q.valor / 1e6) * (u.valor / 1e3), un: 'Wh', n: 1 } : nao('Falta a carga ou a tensão'),
  };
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
  const t: Record<string, Bruto> = { ...b, ...derivadas(b), potencia: potencia(b), energiaVersao: { ok: false, motivo: 'Vem do teste de Consumo, em Testes de desempenho' } };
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
