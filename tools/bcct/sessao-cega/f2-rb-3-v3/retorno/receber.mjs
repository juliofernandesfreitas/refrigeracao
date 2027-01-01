// Recebe a devolução: confere o ZIP já extraído, inspeciona o programa, executa duas vezes isolado e compara.
// Uso: node receber.mjs PASTA_DA_DEVOLUCAO PACOTE_EXTRAIDO PASTA_DE_TRABALHO
// Não publica nada e não muda a devolução. A tabela gerada ainda precisa passar pelo validador e pela conferência nas fontes.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspecionar } from './inspecionar.mjs';

const aqui = dirname(fileURLToPath(import.meta.url));
const [devolucao, pacote, trabalho] = process.argv.slice(2);
const sha = (c) => createHash('sha256').update(readFileSync(c)).digest('hex');
const parar = (m) => { console.error(`RECUSADA: ${m}`); process.exit(1); };

const d = JSON.parse(readFileSync(join(devolucao, 'DEVOLUCAO.json'), 'utf8'));
if (sha(join(pacote, 'MANIFESTO.json')) !== d.manifesto_sha256) parar('a devolução é de outro pacote');
const todos = (p, r = '') => readdirSync(join(p, r), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? todos(p, join(r, e.name)) : [join(r, e.name).replaceAll('\\', '/')]));
const lista = new Map(d.arquivos.map((a) => [a.caminho, a.sha256]));
for (const c of todos(devolucao)) if (c !== 'DEVOLUCAO.json' && lista.get(c) !== sha(join(devolucao, c))) parar(`${c} não está na lista ou mudou`);
for (const c of lista.keys()) if (!existsSync(join(devolucao, c))) parar(`falta ${c}`);
const marca = JSON.parse(readFileSync(join(devolucao, 'registro/criterio-registrado.json'), 'utf8'));
for (const a of marca.arquivos) if (sha(join(devolucao, 'saida', a.nome)) !== a.sha256) parar(`${a.nome} mudou depois de registrado`);

const programa = join(devolucao, 'saida/gerar-v2.mjs');
const inspecao = inspecionar(readFileSync(programa, 'utf8'));
writeFileSync(join(trabalho, 'inspecao.json'), `${JSON.stringify(inspecao, null, 1)}\n`);
if (!inspecao.aprovado) parar(`inspeção do programa:\n  ${inspecao.problemas.join('\n  ')}`);

const entrada = mkdtempSync(join(trabalho, 'entrada-'));
mkdirSync(join(entrada, 'dados')); mkdirSync(join(entrada, 'saida'));
for (const n of ['tabela-v1.json', 'ensaios.json', 'maquina-sem-falha.yaml']) copyFileSync(join(pacote, 'lacre/dados', n), join(entrada, 'dados', n));
copyFileSync(join(devolucao, 'saida/criterio.json'), join(entrada, 'saida/criterio.json'));
copyFileSync(programa, join(entrada, 'programa.mjs'));
const resultados = [1, 2].map(() => {
  const s = mkdtempSync(join(trabalho, 'saida-'));
  const r = spawnSync('bash', [join(aqui, 'isolar.sh'), entrada, join(entrada, 'programa.mjs'), s], { encoding: 'utf8' });
  if (r.status !== 0) parar(`o programa falhou (código ${r.status}):\n${(r.stderr || r.stdout).slice(0, 3000)}`);
  const extras = readdirSync(s).filter((n) => !['tabela-v2.json', 'criterio.json'].includes(n));
  if (extras.length || !existsSync(join(s, 'tabela-v2.json'))) parar(`saída inesperada: ${readdirSync(s).join(', ')}`);
  return join(s, 'tabela-v2.json');
});
if (sha(resultados[0]) !== sha(resultados[1])) parar('duas execuções deram resultados diferentes');
copyFileSync(resultados[0], join(trabalho, 'tabela-v2.json'));
console.log(JSON.stringify({ sessao: d.sessao, programa_sha256: inspecao.sha256, tabela_sha256: sha(resultados[0]), execucoes_iguais: 2 }, null, 1));
