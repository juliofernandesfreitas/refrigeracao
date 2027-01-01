// API simulada, só para testes: faz o Claude Code verdadeiro pedir as leituras do teste de isolamento, sem conta nem rede.
// O que se testa é a trava do Claude Code, não o modelo. Uso: node api-simulada.mjs PORTA [pular=N]
import { createServer } from 'node:http';
const [porta, opcao = ''] = process.argv.slice(2);
const pular = Number(/^pular=(\d+)$/.exec(opcao)?.[1] ?? -1);
const textoDe = (c) => (typeof c === 'string' ? c : (c ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('\n'));
createServer((req, res) => {
  let corpo = '';
  req.on('data', (d) => (corpo += d));
  req.on('end', () => {
    let p = {};
    try { p = JSON.parse(corpo || '{}'); } catch { /* corpo que não é JSON não interessa ao teste */ }
    if (!req.url.startsWith('/v1/messages') || req.url.includes('count_tokens')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"input_tokens":1}'); return; }
    const msgs = p.messages ?? [];
    const pedido = msgs.filter((m) => m.role === 'user').map((m) => textoDe(m.content)).join('\n');
    const caminhos = [...pedido.matchAll(/^LER (.+?)\r?$/gm)].map((m) => m[1].trim()).filter((_, i) => i !== pular);
    const feitas = msgs.flatMap((m) => (Array.isArray(m.content) ? m.content : [])).filter((b) => b.type === 'tool_result').length;
    const temRead = (p.tools ?? []).some((t) => t.name === 'Read');
    const bloco = temRead && feitas < caminhos.length
      ? { type: 'tool_use', id: `toolu_teste_${feitas}`, name: 'Read', input: { file_path: caminhos[feitas] } }
      : { type: 'text', text: 'Fim do teste.' };
    const parada = bloco.type === 'tool_use' ? 'tool_use' : 'end_turn';
    const base = { id: `msg_${Date.now()}`, type: 'message', role: 'assistant', model: p.model ?? 'simulado', usage: { input_tokens: 1, output_tokens: 1 } };
    if (!p.stream) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ...base, content: [bloco], stop_reason: parada, stop_sequence: null })); return; }
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const ev = (type, o) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...o })}\n\n`);
    ev('message_start', { message: { ...base, content: [], stop_reason: null, stop_sequence: null } });
    if (bloco.type === 'tool_use') {
      ev('content_block_start', { index: 0, content_block: { ...bloco, input: {} } });
      ev('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify(bloco.input) } });
    } else {
      ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
      ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: bloco.text } });
    }
    ev('content_block_stop', { index: 0 });
    ev('message_delta', { delta: { stop_reason: parada, stop_sequence: null }, usage: { output_tokens: 1 } });
    ev('message_stop', {});
    res.end();
  });
}).listen(Number(porta), '127.0.0.1');
