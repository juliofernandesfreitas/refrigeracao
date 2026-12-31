/**
 * Confere as regras do banco (servidor/regras.json, parte do relógio) no emulador oficial do Realtime Database, sem tocar no banco de verdade.
 *   curl -o /tmp/db.jar https://storage.googleapis.com/firebase-preview-drop/emulator/firebase-database-emulator-v4.11.2.jar
 *   node servidor/relogio/testar-regras.mjs /tmp/db.jar
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PORTA = 9055;
const jar = process.argv[2];
if (!jar) { console.error('Faltou o caminho do emulador (.jar).'); process.exit(2); }
const emulador = spawn('java', ['-jar', jar, '--host', '127.0.0.1', '--port', String(PORTA)], { stdio: 'ignore' });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
/** Conta anônima de mentira: o emulador aceita token sem assinatura. */
const conta = (uid) => {
  const s = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none' })}.${b64({ iss: 'https://securetoken.google.com/teste', aud: 'teste', sub: uid, user_id: uid, iat: s, auth_time: s, exp: s + 3600, firebase: { sign_in_provider: 'anonymous', identities: {} } })}.`;
};
/** Conta comum vai em ?auth=. "Bearer" é acesso de administrador, que passa por cima das regras: só para gravá-las. */
const pede = (metodo, caminho, quem, corpo) => fetch(`http://127.0.0.1:${PORTA}/${caminho}.json?ns=teste${quem && quem !== 'owner' ? `&auth=${quem}` : ''}`, {
  method: metodo, body: corpo === undefined ? undefined : JSON.stringify(corpo), headers: quem === 'owner' ? { Authorization: 'Bearer owner' } : {},
});

let falhas = 0;
const confere = async (nome, esperado, resposta) => {
  const ok = (await resposta).ok === esperado;
  if (!ok) falhas++;
  console.log(`${ok ? 'ok   ' : 'FALHA'} ${esperado ? 'deixa ' : 'recusa'} ${nome}`);
};

try {
  let r = null;
  for (let i = 0; i < 60 && !r?.ok; i++) {
    r = await pede('PUT', '.settings/rules', 'owner', JSON.parse(readFileSync(new URL('../regras.json', import.meta.url), 'utf8'))).catch(() => null);
    if (!r?.ok) await new Promise((f) => setTimeout(f, 250));
  }
  if (!r?.ok) throw new Error(`O emulador recusou as regras: ${r ? await r.text() : 'não subiu'}`);
  const cel = conta('cel'), rel = conta('rel'), outro = conta('outro');
  const agora = { '.sv': 'timestamp' };

  await confere('relógio ainda sem par ler', false, pede('GET', 'pares/cel/leitura', rel));
  await confere('relógio se autorizar sozinho', false, pede('PUT', 'pares/cel/relogios/rel', rel, true));
  await confere('celular autorizar o relógio', true, pede('PUT', 'pares/cel/relogios', cel, { rel: true }));
  await confere('celular mandar leitura', true, pede('PUT', 'pares/cel/leitura', cel, '{"v":1}'));
  await confere('relógio do par ler', true, pede('GET', 'pares/cel/leitura', rel));
  await confere('estranho com conta ler', false, pede('GET', 'pares/cel/leitura', outro));
  await confere('sem conta ler', false, pede('GET', 'pares/cel/leitura'));
  await confere('estranho mandar leitura', false, pede('PUT', 'pares/cel/leitura', outro, 'x'));
  await confere('relógio mandar leitura', false, pede('PUT', 'pares/cel/leitura', rel, 'x'));
  await confere('leitura grande demais', false, pede('PUT', 'pares/cel/leitura', cel, 'x'.repeat(8001)));
  await confere('leitura que não é texto', false, pede('PUT', 'pares/cel/leitura', cel, { a: 1 }));
  await confere('relógio pedir leituras', true, pede('PUT', 'pares/cel/pedido/rel', rel, agora));
  await confere('pedido com hora inventada', false, pede('PUT', 'pares/cel/pedido/rel', rel, 5));
  await confere('estranho pedir leituras', false, pede('PUT', 'pares/cel/pedido/outro', outro, agora));
  await confere('estranho pedir no lugar do relógio', false, pede('PUT', 'pares/cel/pedido/rel', outro, agora));
  await confere('celular ver quem pediu', true, pede('GET', 'pares/cel/pedido', cel));
  await confere('relógio parar de pedir', true, pede('DELETE', 'pares/cel/pedido/rel', rel));
  for (const c of ['comando', 'quedas']) {
    await confere(`${c}: relógio mandar`, true, pede('PUT', `pares/cel/${c}/rel`, rel, '{}'));
    await confere(`${c}: estranho mandar`, false, pede('PUT', `pares/cel/${c}/rel`, outro, '{}'));
    await confere(`${c}: estranho ler`, false, pede('GET', `pares/cel/${c}`, outro));
    await confere(`${c}: celular ler`, true, pede('GET', `pares/cel/${c}`, cel));
    await confere(`${c}: celular apagar`, true, pede('DELETE', `pares/cel/${c}/rel`, cel));
  }
  await confere('gravar em lugar que não existe', false, pede('PUT', 'pares/cel/qualquer', cel, 'x'));
  await confere('ler o banco todo', false, pede('GET', 'pares', cel));
  await confere('celular apagar a leitura', true, pede('DELETE', 'pares/cel/leitura', cel));
  await confere('celular tirar o relógio', true, pede('PUT', 'pares/cel/relogios', cel, { novo: true }));
  await confere('relógio tirado ler', false, pede('GET', 'pares/cel/leitura', rel));
} catch (e) {
  falhas++;
  console.error(String(e));
} finally {
  emulador.kill();
}
console.log(falhas ? `${falhas} falha(s)` : 'Todas as regras conferem.');
process.exit(falhas ? 1 : 0);
