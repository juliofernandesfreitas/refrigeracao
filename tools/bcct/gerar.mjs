#!/usr/bin/env node
/**
 * BCCT · etapa L · npm run bcct:gerar
 *
 * Regenera tudo o que é gerado na BCCT, nesta ordem:
 *
 *   1. a taxonomia no registro (bcct/taxonomia/, do BCCT-09), os relatórios do Observatório (docs/bcct/observatorio/) e o
 *      Quadro de Ressalvas (docs/bcct/ressalvas/, BCCT-15), pelos próprios testes, com BCCT_GERAR=1;
 *   2. a medição dos testes: npm test inteiro, com o relatório JSON do vitest, gravada em
 *      docs/bcct/observatorio/medicao-testes.json (contagens e duração; a duração é deste computador, não do celular);
 *   3. os relatórios de novo, agora com a medição nova;
 *   4. npm run bcct, para conferir que o que foi gravado é o que os testes esperam.
 *
 * Os relatórios só mudam quando o registro, os documentos, o histórico ou a medição mudam. Nada daqui entra no app.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { contarTestes } from './medicao.mjs';

const raiz = process.cwd();
const vitest = join(raiz, 'node_modules', 'vitest', 'vitest.mjs');
const rodar = (args, env = {}) => {
  const r = spawnSync(process.execPath, [vitest, ...args], { cwd: raiz, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { codigo: r.status ?? 1, saida: `${r.stdout ?? ''}${r.stderr ?? ''}` };
};
const gerar = () => {
  const r = rodar(['run', 'tests/bcct/taxonomia.test.ts', 'tests/bcct/observatorio.test.ts', 'tests/bcct/ressalvas.test.ts'], { BCCT_GERAR: '1' });
  // Os arquivos já foram gravados quando o módulo do teste carregou; uma conferência que falha aqui (por exemplo, a
  // medição ainda inexistente) é refeita no passo 4, que é o que decide.
  if (r.codigo !== 0) console.log('   (conferências pendentes; o passo 4 decide)');
};

console.log('1. gerando taxonomia e relatórios');
gerar();

console.log('2. medindo npm test');
const pasta = mkdtempSync(join(tmpdir(), 'bcct-medicao-'));
const arquivoJson = join(pasta, 'vitest.json');
const medida = rodar(['run', '--reporter=default', '--reporter=json', `--outputFile.json=${arquivoJson}`]);
const j = JSON.parse(readFileSync(arquivoJson, 'utf8'));
rmSync(pasta, { recursive: true, force: true });
const limpa = medida.saida.replace(/\u001b\[[0-9;]*m/g, '');
const duracao = Number((/Duration\s+([\d.]+)s/.exec(limpa) ?? [])[1]);
const rel = (n) => relative(raiz, n).split(sep).join('/');
const porArquivo = j.testResults.map((t) => ({ arquivo: rel(t.name), testes: t.assertionResults.length }));
const soma = (f) => porArquivo.filter((x) => f(x.arquivo)).reduce((s, x) => s + x.testes, 0);
const ADVERSARIAIS = ['tests/bcct/adversariais.test.ts', 'tests/bcct/complementacao.test.ts', 'tests/bcct/correcoes-l.test.ts'];
const contagem = contarTestes(medida.saida, j.numTotalTests);
const hoje = new Date().toISOString().slice(0, 10);
const medicao = {
  data: hoje,
  total: j.numTotalTests,
  ...contagem,
  bcct: soma((a) => a.startsWith('tests/bcct/')),
  adversariais: soma((a) => ADVERSARIAIS.includes(a)),
  arquivos: porArquivo.length,
  duracao_s: duracao,
  procedencia: `npm test (vitest com o relatório JSON) medido por tools/bcct/gerar.mjs em ${hoje}, neste computador; adversariais = ${ADVERSARIAIS.join(', ')}; a duração é a do vitest e não descreve o celular`,
};
writeFileSync(join(raiz, 'docs/bcct/observatorio/medicao-testes.json'), `${JSON.stringify(medicao, null, 1)}\n`);
console.log(`   ${medicao.total} testes (${medicao.passaram} passaram, ${medicao.falhas_esperadas} falhas esperadas, ${medicao.falharam} falharam, ${medicao.ignorados} ignorados), ${medicao.bcct} da BCCT, ${medicao.adversariais} adversariais, ${medicao.arquivos} arquivos, ${duracao} s`);

console.log('3. gerando de novo com a medição');
gerar();

console.log('4. conferindo (npm run bcct)');
const conf = rodar(['run', 'tests/bcct']);
const linha = (/Tests\s+[^\n]+/.exec(conf.saida.replace(/\u001b\[[0-9;]*m/g, '')) ?? [''])[0];
console.log(`   ${linha.trim()}`);
if (conf.codigo !== 0) {
  process.stdout.write(conf.saida);
  process.exit(1);
}
if (medicao.falharam) {
  console.error(`Atenção: ${medicao.falharam} testes falharam na medição; a medição foi gravada assim mesmo, com a contagem.`);
  process.exit(1);
}
