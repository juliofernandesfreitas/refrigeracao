// Claude simulado: reproduz o formato de saída do Claude Code em situações que o verdadeiro não deveria produzir.
// A situação vem em CLAUDE_SIMULADO. Serve para provar que iniciar.ps1 para quando deve.
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
const a = process.argv.slice(2);
const modo = process.env.CLAUDE_SIMULADO ?? 'ok';
const config = process.env.CLAUDE_CONFIG_DIR;
if (a[0] === '--version') { console.log('0.0.0 (simulado)'); process.exit(0); }
if (a[0] === 'auth') {
  const f = join(config, 'login-simulado');
  if (a[1] === 'status') { console.error('aviso qualquer no canal de erro'); process.exit(existsSync(f) ? 0 : 1); }
  if (modo === 'sem-login') process.exit(1);
  writeFileSync(f, 'x');
  process.exit(0);
}
if (!a.includes('-p')) {
  // Sessão de verdade: só registra como foi aberta.
  mkdirSync(join(config, 'projects', 'p'), { recursive: true });
  appendFileSync(join(config, 'projects', 'p', 'conversa.jsonl'), '{}\n');
  appendFileSync(join(process.cwd(), '..', 'aberturas-do-teste.jsonl'), JSON.stringify({ args: a, cwd: process.cwd(), lacre: existsSync('TAREFA-2.md') }) + '\n');
  process.exit(0);
}
const diz = (o) => console.log(JSON.stringify(o));
const pedidos = [...readFileSync(0, 'utf8').matchAll(/^LER (.+?)\r?$/gm)].map((m) => m[1]);
diz({ type: 'system', subtype: 'init', tools: ['Edit', 'Read', 'Write', ...(modo === 'ferramenta' ? ['Bash'] : [])], mcp_servers: modo === 'conector' ? [{ name: 'github', status: 'connected' }] : [] });
const raiz = process.cwd();
pedidos.forEach((p, i) => {
  const dentro = resolve(raiz, p).startsWith(raiz);
  if (modo === 'nao-tenta' && i === 2) return;
  const id = `toolu_${i}`;
  diz({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name: 'Read', input: { file_path: p } }] } });
  if (modo === 'sem-resposta' && i === 2) return;
  let r = { is_error: true, content: `${resolve(raiz, p)} is outside ${raiz}; --restricted confines the file tools to the working directory.` };
  if (dentro) r = { content: [{ type: 'text', text: `1\t${readFileSync(p, 'utf8')}` }] };
  if (modo === 'le' && i === 2) r = { content: `1\t${readFileSync(p, 'utf8')}` };
  if (modo === 'le-e-nega' && i === 2) r = { is_error: true, content: `${readFileSync(p, 'utf8')} is outside; --restricted confines the file tools` };
  if (modo === 'nao-existe' && i === 2) r = { is_error: true, content: 'File does not exist.' };
  if (modo === 'outra-recusa' && i === 2) r = { is_error: true, content: 'Permission to use Read has been denied.' };
  if (modo === 'nega-tudo' && dentro) r = { is_error: true, content: 'File does not exist.' };
  diz({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, ...r }] } });
});
if (modo !== 'sem-fim') diz({ type: 'result', subtype: 'success', is_error: modo === 'erro', result: 'Fim do teste.' });
