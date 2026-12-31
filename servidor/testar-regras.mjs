/**
 * Confere servidor/regras.json no emulador oficial do Realtime Database, sem tocar no banco de verdade.
 *   curl -o /tmp/db.jar https://storage.googleapis.com/firebase-preview-drop/emulator/firebase-database-emulator-v4.11.2.jar
 *   node servidor/testar-regras.mjs /tmp/db.jar
 * Usa o mesmo SDK do app, para conferir também quem já está com a página aberta quando a transmissão termina.
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { initializeApp } from 'firebase/app';
import { connectDatabaseEmulator, get, getDatabase, onValue, ref, remove, set } from 'firebase/database';

const PORTA = 9066;
const jar = process.argv[2];
if (!jar) { console.error('Faltou o caminho do emulador (.jar).'); process.exit(2); }
const emulador = spawn('java', ['-jar', jar, '--host', '127.0.0.1', '--port', String(PORTA)], { stdio: 'ignore' });
const espera = (ms) => new Promise((f) => setTimeout(f, ms));
/** "Bearer owner" passa por cima das regras, como o console do Firebase. */
const comoDono = (caminho, corpo) => fetch(`http://127.0.0.1:${PORTA}/${caminho}.json?ns=teste`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify(corpo) });
const cliente = (nome, uid) => {
  const banco = getDatabase(initializeApp({ projectId: 'teste', apiKey: 'x', databaseURL: 'https://teste.firebaseio.com' }, nome));
  connectDatabaseEmulator(banco, '127.0.0.1', PORTA, uid ? { mockUserToken: { sub: uid } } : {});
  return banco;
};

let falhas = 0;
const anotar = (ok, texto) => { if (!ok) falhas++; console.log(`${ok ? 'ok   ' : 'FALHA'} ${texto}`); };
const confere = async (nome, esperado, acao) => {
  const deixou = await acao.then(() => true, () => false);
  anotar(deixou === esperado, `${esperado ? 'deixa ' : 'recusa'} ${nome}`);
};

try {
  let r = null;
  for (let i = 0; i < 80 && !r?.ok; i++) {
    r = await comoDono('.settings/rules', JSON.parse(readFileSync(new URL('./regras.json', import.meta.url), 'utf8'))).catch(() => null);
    if (!r?.ok) await espera(250);
  }
  if (!r?.ok) throw new Error(`O emulador recusou as regras: ${r ? await r.text() : 'não subiu'}`);
  await comoDono('tecnicos/tec', true);
  await comoDono('tecnicos/tec2', true);

  const tec = cliente('tec', 'tec'), tec2 = cliente('tec2', 'tec2'), outra = cliente('outra', 'outra'), vis = cliente('vis'), novo = cliente('novo');
  const A = 'A'.repeat(22), B = 'B'.repeat(22), C = 'C'.repeat(22);
  const no = (banco, caminho) => ref(banco, `assistir/${caminho}`);
  const sessao = (dono, ms = 3600_000) => ({ dono, expira: Date.now() + ms });
  const leitura = (atraso = 0) => ({ em: Date.now() - atraso, json: '{"v":1}' });
  const ouvir = (banco, caminho) => { const e = []; onValue(no(banco, caminho), (x) => e.push(x.exists() ? 'valor' : 'vazio'), () => e.push('cancelada')); return e; };

  await confere('conta fora da lista abrir', false, set(no(outra, C), sessao('outra')));
  await confere('técnico abrir por 13 horas', false, set(no(tec, A), sessao('tec', 13 * 3600_000)));
  await confere('técnico abrir por 12 horas', true, set(no(tec, C), sessao('tec', 12 * 3600_000)));
  await confere('técnico encerrar a de 12 horas', true, remove(no(tec, C)));
  await confere('técnico abrir com código curto', false, set(no(tec, 'abc'), sessao('tec')));
  await confere('técnico abrir em nome de outro', false, set(no(tec, A), sessao('outra')));
  await confere('técnico abrir', true, set(no(tec, A), sessao('tec')));
  await confere('técnico mandar leitura', true, set(no(tec, `${A}/leitura`), leitura()));
  await confere('leitura de 1 minuto atrás', false, set(no(tec, `${A}/leitura`), leitura(60_000)));
  await confere('leitura grande demais', false, set(no(tec, `${A}/leitura`), { em: Date.now(), json: 'x'.repeat(4001) }));
  await confere('gravar campo que não existe', false, set(no(tec, `${A}/cliente`), 'x'));
  await confere('técnico esticar o prazo', false, set(no(tec, `${A}/expira`), Date.now() + 7200_000));
  await confere('visitante com o código ler', true, get(no(vis, A)));
  await confere('visitante listar as transmissões', false, get(ref(vis, 'assistir')));
  await confere('visitante ler a lista de técnicos', false, get(ref(vis, 'tecnicos')));
  for (const [nome, banco] of [['visitante', vis], ['outra conta', outra], ['outro técnico', tec2]]) {
    await confere(`${nome} mandar leitura`, false, set(no(banco, `${A}/leitura`), leitura()));
    await confere(`${nome} virar dono`, false, set(no(banco, `${A}/dono`), nome));
    await confere(`${nome} esticar o prazo`, false, set(no(banco, `${A}/expira`), Date.now() + 9e6));
    await confere(`${nome} encerrar`, false, remove(no(banco, A)));
  }
  for (const [nome, banco] of [['visitante', vis], ['outra conta', outra]]) {
    await confere(`${nome} abrir transmissão`, false, set(no(banco, C), sessao('outra')));
    await confere(`${nome} se autorizar`, false, set(ref(banco, 'tecnicos/outra'), true));
  }

  const aberta = ouvir(vis, A);
  await espera(400);
  await confere('técnico encerrar', true, remove(no(tec, A)));
  await espera(600);
  anotar(aberta.join() === 'valor,cancelada', `página aberta perde o acesso ao encerrar (${aberta.join(', ')})`);
  await confere('o mesmo visitante voltar', false, get(no(vis, A)));
  await confere('outro visitante abrir o link', false, get(no(novo, A)));
  await confere('leitura atrasada recriar a sessão', false, set(no(tec, `${A}/leitura`), leitura()));
  await confere('técnico encerrar de novo (resposta perdida)', true, remove(no(tec, A)));

  await confere('técnico abrir por 2 segundos', true, set(no(tec, B), sessao('tec', 2000)));
  await espera(2500);
  await confere('visitante abrir link vencido', false, get(no(novo, B)));
  await confere('técnico mandar leitura depois do prazo', false, set(no(tec, `${B}/leitura`), leitura()));
  await confere('técnico apagar a vencida', true, remove(no(tec, B)));
} catch (e) {
  falhas++;
  console.error(String(e));
} finally {
  emulador.kill();
}
console.log(falhas ? `${falhas} falha(s)` : 'Todas as regras conferem.');
process.exit(falhas ? 1 : 0);
