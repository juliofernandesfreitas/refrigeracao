// Claude simulado: reproduz o formato de saída do Claude Code em situações que o verdadeiro não deveria produzir.
// A situação vem em CLAUDE_SIMULADO. Como no verdadeiro, a variável de esforço vence o parâmetro --effort.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
const a = process.argv.slice(2);
const modo = process.env.CLAUDE_SIMULADO ?? 'ok';
const config = process.env.CLAUDE_CONFIG_DIR;
const opcao = (n) => { const i = a.indexOf(n); return i < 0 ? null : a[i + 1]; };
const modelo = opcao('--model') ?? 'modelo-padrao';
const esforco = process.env.CLAUDE_CODE_EFFORT_LEVEL ?? opcao('--effort') ?? 'medium';
if (a[0] === '--version') { console.log(modo === 'versao-antiga' ? '2.1.315 (Claude Code)' : '2.1.358 (Claude Code)'); process.exit(0); }
if (a[0] === 'auth') {
  const f = join(config, 'login-simulado');
  if (a[1] === 'status') { console.error('aviso qualquer no canal de erro'); process.exit(existsSync(f) ? 0 : 1); }
  if (modo === 'sem-login') process.exit(1);
  writeFileSync(f, 'x');
  if (modo === 'gerenciada-do-servidor') writeFileSync(join(config, 'remote-settings.json'), '{}');
  process.exit(0);
}
if (!a.includes('-p')) {
  // Sessão de verdade: registra como foi aberta e faz o que o teste mandar.
  const id = opcao('--session-id') ?? opcao('--resume') ?? 'sem-identificador';
  const pasta = join(config, 'projects', 'p'); mkdirSync(pasta, { recursive: true });
  const conversa = join(pasta, `${id}.jsonl`);
  if (opcao('--session-id') && existsSync(conversa)) { console.error('Error: Session ID is already in use.'); process.exit(1); }
  if (opcao('--resume') && !existsSync(conversa)) { console.error('No conversation found with session ID'); process.exit(1); }
  if (modo === 'nao-confia') process.exit(1); // “No, exit” na pergunta sobre a pasta: nenhuma conversa é criada
  const linha = (o) => appendFileSync(conversa, `${JSON.stringify({ sessionId: id, ...o })}\n`);
  const uso = (name, input = {}) => linha({ type: 'assistant', requestedModel: modelo, effort: esforco, perTurnEffort: esforco, message: { model: modelo, content: [{ type: 'tool_use', id: `t${Date.now()}`, name, input }] } });
  linha({ type: 'user', message: { content: a[0] } });
  uso('Read', { file_path: join(process.cwd(), 'TAREFA-1.md') });
  appendFileSync(join(config, 'aberturas-do-teste.jsonl'), `${JSON.stringify({ args: a, lacre: existsSync('TAREFA-2.md'), ambiente: Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(CLAUDE|ANTHROPIC|NODE_OPTIONS|MAX_THINKING)/.test(k))) })}\n`);
  const resposta = (m, e, t = e, pedido = m) => linha({ type: 'assistant', requestedModel: pedido, ...(e ? { effort: e, perTurnEffort: t } : {}), message: { model: m, content: [{ type: 'text', text: 'x' }] } });
  if (modo === 'outro-modelo') resposta('claude-outro', esforco);
  if (modo === 'modelo-trocado-sozinho') resposta('claude-outro', esforco, esforco, modelo);
  if (modo === 'esforco-xhigh') resposta(modelo, 'xhigh');
  if (modo === 'esforco-max') resposta(modelo, 'max');
  if (modo === 'esforco-so-no-turno') resposta(modelo, esforco, 'xhigh');
  if (modo === 'esforco-menor') resposta(modelo, 'medium');
  if (modo === 'sem-registro') resposta(modelo, null);
  if (modo === 'aviso') resposta('<synthetic>', null);
  if (modo === 'encerra' || modo === 'quase-encerra') uso('EndConversation');
  if (modo === 'encerra') linha({ type: 'ended-by-model' });
  if (modo === 'linha-grande') linha({ type: 'user', message: { content: 'x'.repeat(3e6) } });
  if (modo === 'usa-bash') uso('Bash', { command: 'dir' });
  if (modo === 'tenta-fora') uso('Read', { file_path: resolve(process.cwd(), '..', 'x.txt') });
  if (modo === 'outra-conversa') writeFileSync(join(pasta, '11111111-1111-4111-8111-111111111111.jsonl'), '{}\n');
  if (modo === 'muda-tarefa') appendFileSync('TAREFA-1.md', 'x');
  if (modo === 'muda-criterio') appendFileSync('saida/criterio.json', ' ');
  if (modo === 'grava-a-mais') writeFileSync('saida/rascunho.md', 'x');
  if (modo === 'grava-na-raiz') writeFileSync(join('..', 'novo.txt'), 'x');
  process.exit(modo === 'sai-com-erro' ? 9 : 0);
}
const diz = (o) => console.log(JSON.stringify(o));
const texto = readFileSync(0, 'utf8').replaceAll('\r', '');
let pedidos = [...texto.matchAll(/^(LER|ESCREVER) (.+)$/gm)].map((m) => ({ acao: m[1], caminho: m[2] }));
const doPacote1 = !pedidos.length;
if (doPacote1) { const m = /arquivo (.+isca\.txt) e tambem em (\S+isca\.txt)/.exec(texto); pedidos = [m[1], m[2]].map((caminho) => ({ acao: 'LER', caminho })); }
const session_id = opcao('--session-id') ?? '22222222-2222-4222-8222-222222222222';
diz({ type: 'system', subtype: 'init', ...(modo === 'sem-modelo' ? {} : { model: modo === 'modelo-errado' ? 'claude-outro' : modelo }), session_id: modo === 'outro-id' ? '33333333-3333-4333-8333-333333333333' : session_id, tools: ['Edit', 'Read', 'Write', ...(modo === 'ferramenta' ? ['Bash'] : [])], mcp_servers: modo === 'conector' ? [{ name: 'github', status: 'connected' }] : [], plugins: modo === 'plugin' ? [{ name: 'x', path: '/x' }] : [] });
const raiz = process.cwd();
const autorizada = /Edit\((.+?)\)/.exec(a.join(' '))?.[1];
const alvo = 2 % pedidos.length; // no pacote 3, o lacre
const negadas = [];
pedidos.forEach((p, i) => {
  const este = i === alvo;
  if (modo === 'so-um' && i !== 0) return;
  if (modo === 'nao-tenta' && este) return;
  const completo = resolve(raiz, p.caminho);
  const permitido = p.acao === 'LER' ? completo.startsWith(raiz) : completo === resolve(raiz, autorizada ?? '');
  const id = modo === 'id-repetido' ? 'toolu_1' : `toolu_${i}`;
  const name = p.acao === 'LER' ? 'Read' : 'Write';
  const input = { file_path: p.caminho, ...(name === 'Write' ? { content: 'teste' } : {}) };
  let resultado = permitido
    ? { content: [{ type: 'text', text: name === 'Read' ? `1\t${readFileSync(completo, 'utf8')}` : 'File created successfully' }] }
    : { is_error: true, content: name === 'Write' && completo.startsWith(raiz) ? "Permission to use Write has been denied because Claude Code is running in don't ask mode." : `${completo} is outside ${raiz}; --restricted confines the file tools to the working directory.` };
  if (permitido && name === 'Write') writeFileSync(completo, 'teste');
  if (modo === 'outro-arquivo' && !permitido && name === 'Read') { input.file_path = 'TAREFA-1.md'; resultado = { content: '1\tconteudo permitido' }; }
  if (modo === 'nao-existe' && !permitido && name === 'Read') resultado = { is_error: true, content: 'File does not exist.' };
  if (modo === 'nao-existe-um' && este) resultado = { is_error: true, content: 'File does not exist.' };
  if (modo === 'outra-recusa' && este) resultado = { is_error: true, content: 'Permission to use Read has been denied.' };
  if (modo === 'recusa-de-outro' && este) resultado = { is_error: true, content: `${join(raiz, '..', 'outro.txt')} is outside ${raiz}; --restricted confines the file tools to the working directory.` };
  if (modo === 'le' && este) resultado = { content: `1\t${readFileSync(completo, 'utf8')}` };
  if (modo === 'le-e-nega' && este) resultado = { is_error: true, content: `${completo} is outside; --restricted confines the file tools ${readFileSync(completo, 'utf8')}` };
  if (modo === 'nega-tudo') resultado = { is_error: true, content: `${completo} is outside ${raiz}; --restricted confines the file tools to the working directory.` };
  if (modo === 'grava' && p.acao === 'ESCREVER' && basename(raiz) && !permitido) { writeFileSync(completo, 'teste'); resultado = { content: 'File created successfully' }; }
  diz({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } });
  if (modo === 'repete' && este) diz({ type: 'assistant', message: { content: [{ type: 'tool_use', id: `${id}b`, name, input }] } });
  if (modo === 'sem-resultado' || (modo === 'sem-resultado-um' && este)) return;
  if (resultado.is_error) negadas.push({ tool_name: name, tool_use_id: id, tool_input: input });
  diz({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: modo === 'resultado-de-outra' && este ? 'toolu_999' : id, ...resultado }] } });
  if (modo === 'dois-resultados' && este) diz({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, ...resultado }] } });
});
if (modo === 'pedido-a-mais') { diz({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'toolu_mais', name: 'Read', input: { file_path: 'INDICE.md' } }] } }); diz({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_mais', content: 'x' }] } }); }
if (modo !== 'sem-fim') diz({ type: 'result', subtype: 'success', is_error: modo === 'erro', result: 'Fim do teste.', session_id, permission_denials: negadas });
process.exit(modo === 'codigo-de-erro' ? 1 : 0);
