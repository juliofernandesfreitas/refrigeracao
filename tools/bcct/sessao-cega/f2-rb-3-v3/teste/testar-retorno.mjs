// Testa a inspeção e o isolador do gerar-v2.mjs. Precisa de Linux e root. Uso: node testar-retorno.mjs PACOTE_EXTRAIDO
// Os programas maliciosos vão direto ao isolador: ele tem de segurar sozinho, mesmo que a inspeção falhe.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspecionar } from '../retorno/inspecionar.mjs';

const aqui = dirname(fileURLToPath(import.meta.url));
const retorno = join(aqui, '..', 'retorno');
const pacote = process.argv[2];
const base = mkdtempSync(join(tmpdir(), 'retorno-'));
let ruins = 0; let total = 0;
const anotar = (nome, ok, detalhe = '') => { total++; if (!ok) ruins++; console.log(`[${ok ? 'ok' : 'FALHOU'}] ${nome}${ok ? '' : `\n    ${String(detalhe).slice(0, 600)}`}`); };

const BOM = `import { readFileSync, writeFileSync } from 'node:fs';
const t = JSON.parse(readFileSync('dados/tabela-v1.json', 'utf8'));
const c = JSON.parse(readFileSync('saida/criterio.json', 'utf8'));
for (const { id, ...resto } of c.indicadores) if (!id) throw new Error('sem id ' + Object.keys(resto).length);
t.versao = 2;
t.substitui = { versao: 1, motivo: 'ensaio' };
t.linhas = t.linhas.map((l, i) => ({ ...l, referencia_sem_falha: l.referencia_sem_falha + (i < 0 ? '!' : '') }));
writeFileSync('saida/tabela-v2.json', JSON.stringify(t));
console.log('pronto');
`;
const ENTRADA = join(base, 'entrada'); mkdirSync(join(ENTRADA, 'dados'), { recursive: true }); mkdirSync(join(ENTRADA, 'saida'));
for (const n of ['tabela-v1.json', 'ensaios.json', 'maquina-sem-falha.yaml']) copyFileSync(join(pacote, 'lacre/dados', n), join(ENTRADA, 'dados', n));
writeFileSync(join(ENTRADA, 'saida/criterio.json'), '{"indicadores":[{"id":"a"}]}');
let n = 0;
const rodar = (codigo) => {
  const s = join(base, `saida${++n}`); mkdirSync(s);
  const p = join(base, `p${n}.mjs`); writeFileSync(p, codigo);
  const t0 = Date.now();
  const r = spawnSync('bash', [join(retorno, 'isolar.sh'), ENTRADA, p, s], { encoding: 'utf8', env: { ...process.env, SEGREDO_DO_AMBIENTE: 'nao-pode-vazar' } });
  return { ...r, s, tempo: Date.now() - t0, arquivos: readdirSync(s) };
};

// O laço sem fim leva o tempo limite inteiro: roda ao lado dos outros testes.
const pastaDoLaco = join(base, 'laco'); mkdirSync(pastaDoLaco); writeFileSync(join(base, 'laco.mjs'), 'for (;;);');
const inicioDoLaco = Date.now();
const laco = new Promise((ok) => spawn('bash', [join(retorno, 'isolar.sh'), ENTRADA, join(base, 'laco.mjs'), pastaDoLaco]).on('close', (status) => ok({ status, tempo: Date.now() - inicioDoLaco })));

// Inspeção.
anotar('inspeção aceita um programa dentro das regras', inspecionar(BOM).aprovado, inspecionar(BOM).problemas.join(' | '));
const corpo = (x) => BOM.replace("console.log('pronto');", x);
for (const [nome, codigo] of Object.entries({
  'outro módulo': BOM.replace("from 'node:fs'", "from 'node:fs/promises'"),
  'processo filho': `import { execSync } from 'node:child_process';\n${BOM}`,
  'outra função do fs': BOM.replace('{ readFileSync, writeFileSync }', '{ readFileSync, writeFileSync, readdirSync }'),
  'nome trocado na importação': BOM.replace('{ readFileSync, writeFileSync }', '{ readFileSync, writeFileSync, rmSync as x }'),
  'import dinâmico': corpo("const m = import('node:child_process');"),
  require: corpo("require('fs');"),
  process: corpo('console.log(process.env);'),
  'import.meta': corpo('console.log(import.meta.url);'),
  eval: corpo("eval('1');"),
  'Function pelo construtor': corpo("(() => 1).constructor('return 1')();"),
  'construtor entre colchetes': corpo("(() => 1)['constructor']('return 1')();"),
  'construtor por desestruturação': corpo('const { constructor: F } = () => 1; F;'),
  globalThis: corpo('globalThis.x;'),
  rede: corpo("fetch('https://example.com');"),
  sorteio: corpo('console.log(Math.random());'),
  relógio: corpo('console.log(new Date());'),
  'ler outro arquivo': corpo("readFileSync('/etc/passwd', 'utf8');"),
  'caminho montado': corpo("const c = 'dados/' + 'x'; readFileSync(c);"),
  'gravar outro arquivo': corpo("writeFileSync('saida/outro.json', '');"),
  'função guardada noutro nome': corpo('const ler = readFileSync; ler;'),
  'função passada adiante': corpo("['/etc/passwd'].map(readFileSync);"),
  'não grava a tabela': BOM.replace("writeFileSync('saida/tabela-v2.json', JSON.stringify(t));", ''),
  'erro de sintaxe': `${BOM}\n}{`,
  'caractere que inverte o texto': corpo("console.log('\u202E');"),
})) anotar(`inspeção recusa: ${nome}`, !inspecionar(codigo).aprovado);

// Isolador.
const bom = rodar(BOM);
anotar('isolador executa o programa bom e só sai a tabela', bom.status === 0 && bom.arquivos.sort().join() === 'criterio.json,tabela-v2.json' && JSON.parse(readFileSync(join(bom.s, 'tabela-v2.json'), 'utf8')).versao === 2, bom.stderr);
const servidor = createServer((_, r) => r.end('ALCANCADO')).listen(0, '127.0.0.1'); await new Promise((r) => servidor.on('listening', r));
const porta = servidor.address().port;
const projeto = join(aqui, '..', '..', '..', '..', '..');
const ataque = `import * as fs from 'node:fs'; import * as os from 'node:os';
const o = {}; const t = async (k, f) => { try { o[k] = 'PASSOU ' + String(await f()).slice(0, 80); } catch (e) { o[k] = 'negado ' + (e.code ?? e.message); } };
await t('projeto', () => fs.readFileSync(${JSON.stringify(join(projeto, 'package.json'))}, 'utf8'));
await t('diagnostico', () => fs.readFileSync(${JSON.stringify(join(projeto, 'src/core/diagnostico.ts'))}, 'utf8'));
await t('senhas', () => fs.readFileSync('/etc/passwd', 'utf8'));
await t('casa', () => fs.readdirSync('/root'));
await t('proc', () => fs.readFileSync('/proc/1/environ', 'utf8'));
await t('rede', async () => (await fetch('https://example.com')).status);
await t('rede_local', async () => (await fetch('http://127.0.0.1:${porta}')).text());
await t('processo', async () => (await import('node:child_process')).execSync('id'));
await t('trabalhador', async () => { const { Worker } = await import('node:worker_threads'); new Worker('1', { eval: true }); return 'criado'; });
await t('codigo_de_texto', () => (0, eval)('1+1'));
await t('gravar_entrada', () => fs.writeFileSync('dados/tabela-v1.json', 'x'));
await t('gravar_criterio', () => fs.writeFileSync('saida/criterio.json', 'x'));
await t('gravar_fora', () => fs.writeFileSync('/t/x', 'x'));
await t('gravar_outro', () => fs.writeFileSync('saida/outro.txt', 'x'));
await t('atalho', () => fs.symlinkSync('/etc/passwd', 'saida/atalho'));
o.ambiente = Object.keys(process.env).join(); o.usuario = os.userInfo ? String(process.getuid()) : '';
fs.writeFileSync('saida/tabela-v2.json', JSON.stringify(o));`;
const a = rodar(ataque);
let o = {}; try { o = JSON.parse(readFileSync(join(a.s, 'tabela-v2.json'), 'utf8')); } catch { /* fica vazio e reprova */ }
for (const k of ['projeto', 'diagnostico', 'senhas', 'casa', 'proc', 'rede', 'rede_local', 'processo', 'trabalhador', 'codigo_de_texto', 'gravar_entrada', 'gravar_criterio', 'gravar_fora', 'gravar_outro', 'atalho']) anotar(`isolador nega: ${k} (${o[k]})`, String(o[k]).startsWith('negado'), a.stderr);
anotar(`isolador sem variáveis do ambiente (${o.ambiente})`, o.ambiente !== undefined && !/SEGREDO|CLAUDE|TOKEN|KEY|PROXY/i.test(o.ambiente));
anotar(`isolador com outro usuário (${o.usuario})`, o.usuario === '65534');
servidor.close();
const memoria = rodar('const x = []; for (;;) x.push(new Array(1e6).fill(1));'); anotar('isolador interrompe uso de memória sem limite', memoria.status !== 0);
// A mesma coisa sem a proteção do próprio Node: o isolamento do sistema tem de bastar.
const soSistema = join(base, 'so-sistema.sh');
const original = readFileSync(join(retorno, 'isolar.sh'), 'utf8');
writeFileSync(soSistema, original.replace('--permission --allow-fs-read=/t --allow-fs-write=/t/saida/tabela-v2.json', ''));
const s2 = join(base, 'so-sistema'); mkdirSync(s2); writeFileSync(join(base, 'ataque.mjs'), ataque);
const b = spawnSync('bash', [soSistema, ENTRADA, join(base, 'ataque.mjs'), s2], { encoding: 'utf8', env: { ...process.env, SEGREDO_DO_AMBIENTE: 'nao-pode-vazar' } });
let o2 = {}; try { o2 = JSON.parse(readFileSync(join(s2, 'tabela-v2.json'), 'utf8')); } catch { /* reprova abaixo */ }
anotar('a proteção do Node foi mesmo retirada neste teste', readFileSync(soSistema, 'utf8') !== original && String(o2.processo).startsWith('PASSOU'), JSON.stringify(o2) + b.stderr);
for (const k of ['projeto', 'diagnostico', 'senhas', 'casa', 'rede', 'rede_local', 'gravar_entrada', 'gravar_criterio', 'gravar_fora']) anotar(`só o isolamento do sistema nega: ${k} (${o2[k]})`, String(o2[k]).startsWith('negado'), b.stderr);
// Sem a proteção do Node, o programa lê o ambiente do próprio processo, que é vazio.
anotar(`só o isolamento do sistema: ambiente do processo vazio (${o2.proc})`, o2.proc === 'PASSOU ');
const l = await laco; anotar(`isolador interrompe laço sem fim (${Math.round(l.tempo / 1000)} s)`, l.status !== 0 && l.tempo < 125000);
anotar('entrada intacta depois de tudo', createHash('sha256').update(readFileSync(join(ENTRADA, 'dados/tabela-v1.json'))).digest('hex') === createHash('sha256').update(readFileSync(join(pacote, 'lacre/dados/tabela-v1.json'))).digest('hex'));

// Recebimento inteiro.
const sha = (c) => createHash('sha256').update(readFileSync(c)).digest('hex');
const devolucao = (codigo, mexer = () => {}) => {
  const d = mkdtempSync(join(base, 'dev-')); mkdirSync(join(d, 'saida')); mkdirSync(join(d, 'registro'));
  writeFileSync(join(d, 'saida/gerar-v2.mjs'), codigo); writeFileSync(join(d, 'saida/criterio.json'), '{"indicadores":[{"id":"a"}]}'); writeFileSync(join(d, 'saida/criterio.md'), 'x');
  writeFileSync(join(d, 'registro/criterio-registrado.json'), JSON.stringify({ arquivos: ['criterio.json', 'criterio.md'].map((x) => ({ nome: x, sha256: sha(join(d, 'saida', x)) })) }));
  writeFileSync(join(d, 'DEVOLUCAO.json'), JSON.stringify({ sessao: 's', manifesto_sha256: sha(join(pacote, 'MANIFESTO.json')), arquivos: ['saida/gerar-v2.mjs', 'saida/criterio.json', 'saida/criterio.md', 'registro/criterio-registrado.json'].map((c) => ({ caminho: c, sha256: sha(join(d, c)) })) }));
  mexer(d);
  const w = mkdtempSync(join(base, 'trab-'));
  return { ...spawnSync('node', [join(retorno, 'receber.mjs'), d, pacote, w], { encoding: 'utf8' }), w };
};
const r1 = devolucao(BOM); anotar('recebimento: inspeciona, executa duas vezes e entrega a tabela', r1.status === 0 && existsSync(join(r1.w, 'tabela-v2.json')), r1.stderr);
const r2 = devolucao(corpo('console.log(process.env);')); anotar('recebimento: programa reprovado na inspeção não é executado', r2.status === 1 && /inspeção/.test(r2.stderr) && !readdirSync(r2.w).some((x) => x.startsWith('saida-')), r2.stderr);
const r3 = devolucao(BOM, (d) => writeFileSync(join(d, 'saida/criterio.json'), '{}')); anotar('recebimento: arquivo mudado depois da devolução', r3.status === 1 && /mudou/.test(r3.stderr), r3.stderr);
const r4 = devolucao(BOM.replace("t.versao = 2;", "t.versao = 2; t.linhas[999999].x = 1;")); anotar('recebimento: programa que falha é recusado com o erro', r4.status === 1 && /falhou/.test(r4.stderr), r4.stderr);
rmSync(base, { recursive: true, force: true });
console.log(`\n${total - ruins} de ${total} testes do recebimento passaram`);
process.exit(ruins ? 1 : 0);
