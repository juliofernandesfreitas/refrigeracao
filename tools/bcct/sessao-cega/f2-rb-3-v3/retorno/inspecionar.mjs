// Inspeção do gerar-v2.mjs devolvido pela sessão cega, antes de qualquer execução. Lê a árvore do programa; não o executa.
// Lista do que é permitido, e não do que é proibido: o que não está previsto reprova.
// Uso: node inspecionar.mjs ARQUIVO        saída 0 aprovado, 1 reprovado. Não substitui a leitura por quem confere.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parse } from 'acorn';

const LER = new Set(['dados/tabela-v1.json', 'dados/ensaios.json', 'dados/maquina-sem-falha.yaml', 'saida/criterio.json']);
const GRAVAR = 'saida/tabela-v2.json';
const GLOBAIS = new Set(['JSON', 'Math', 'Number', 'String', 'Boolean', 'Array', 'Object', 'Map', 'Set', 'RegExp', 'Error', 'TypeError', 'RangeError', 'BigInt', 'Infinity', 'NaN', 'undefined', 'isNaN', 'isFinite', 'parseFloat', 'parseInt', 'console']);
const PROPRIEDADES = new Set(['constructor', '__proto__', 'prototype', '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__', 'caller', 'callee', 'random', 'getPrototypeOf', 'setPrototypeOf', 'getOwnPropertyDescriptor', 'getOwnPropertyDescriptors', 'defineProperty', 'defineProperties', 'mainModule', 'binding']);

// Construções da linguagem que o programa pode usar. Classe, this, gerador, await, with e debugger ficam de fora.
const TIPOS = new Set(['Program', 'ImportDeclaration', 'ImportSpecifier', 'VariableDeclaration', 'VariableDeclarator', 'FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression', 'BlockStatement', 'ExpressionStatement', 'EmptyStatement', 'IfStatement', 'ForStatement', 'ForOfStatement', 'ForInStatement', 'WhileStatement', 'DoWhileStatement', 'ReturnStatement', 'BreakStatement', 'ContinueStatement', 'LabeledStatement', 'SwitchStatement', 'SwitchCase', 'ThrowStatement', 'TryStatement', 'CatchClause', 'Identifier', 'Literal', 'TemplateLiteral', 'TemplateElement', 'ArrayExpression', 'ObjectExpression', 'Property', 'SpreadElement', 'RestElement', 'ArrayPattern', 'ObjectPattern', 'AssignmentPattern', 'UnaryExpression', 'UpdateExpression', 'BinaryExpression', 'LogicalExpression', 'AssignmentExpression', 'ConditionalExpression', 'CallExpression', 'NewExpression', 'MemberExpression', 'ChainExpression', 'SequenceExpression', 'ParenthesizedExpression']);

export function inspecionar(texto) {
  const problemas = [];
  const fim = () => ({ sha256: createHash('sha256').update(texto).digest('hex'), linhas: texto.split('\n').length, problemas: [...new Set(problemas)], aprovado: problemas.length === 0 });
  if (/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/.test(texto)) problemas.push('caractere invisível ou que inverte a ordem do texto');
  let f;
  try { f = parse(texto, { ecmaVersion: 'latest', sourceType: 'module', locations: true }); } catch (e) { problemas.push(`erro de sintaxe: ${e.message}`); return fim(); }
  const diz = (n, m) => problemas.push(`linha ${n.loc.start.line}: ${m}`);
  const trecho = (n) => texto.slice(n.start, n.end).slice(0, 70);
  const filhos = (n) => Object.entries(n).flatMap(([k, v]) => (k === 'loc' ? [] : (Array.isArray(v) ? v : [v]).filter((x) => x && typeof x.type === 'string').map((x) => [k, x])));
  // Nome que o próprio programa declara pode ser usado; os de fora, só os de GLOBAIS.
  const declarados = new Set();
  const nomes = (x) => {
    if (!x) return;
    if (x.type === 'Identifier') declarados.add(x.name);
    else if (x.type === 'ObjectPattern') x.properties.forEach((q) => nomes(q.type === 'RestElement' ? q.argument : q.value));
    else if (x.type === 'ArrayPattern') x.elements.forEach(nomes);
    else if (x.type === 'AssignmentPattern') nomes(x.left);
    else if (x.type === 'RestElement') nomes(x.argument);
  };
  const colher = (n) => {
    if (n.type === 'VariableDeclarator') nomes(n.id);
    if (/Function/.test(n.type)) { nomes(n.id); n.params.forEach(nomes); }
    if (n.type === 'CatchClause') nomes(n.param);
    filhos(n).forEach(([, x]) => colher(x));
  };
  colher(f);
  for (const r of ['readFileSync', 'writeFileSync', ...GLOBAIS]) if (declarados.has(r)) problemas.push(`o programa redefine ${r}`);
  const literal = (x) => (x?.type === 'Literal' && typeof x.value === 'string' ? x.value : x?.type === 'TemplateLiteral' && !x.expressions.length ? x.quasis[0].value.cooked : null);
  let importacoes = 0;
  let gravacoes = 0;
  const ver = (n, pai, campo) => {
    if (!TIPOS.has(n.type) || n.async || n.generator || n.await) { diz(n, `construção não prevista: ${n.type} ${trecho(n)}`); return; }
    if (n.type === 'ImportDeclaration') {
      importacoes++;
      if (n.source.value !== 'node:fs' || !n.specifiers.length || !n.specifiers.every((e) => e.type === 'ImportSpecifier' && e.imported.name === e.local.name && ['readFileSync', 'writeFileSync'].includes(e.local.name))) diz(n, `importação não permitida: ${trecho(n)}`);
      return;
    }
    if (n.type === 'MemberExpression') {
      const nome = n.computed ? literal(n.property) : n.property.name;
      if (PROPRIEDADES.has(nome)) diz(n, `propriedade não permitida: ${nome}`);
      // Índice montado com texto poderia formar um nome proibido.
      if (n.computed && nome === null && (n.property.type === 'TemplateLiteral' || (n.property.type === 'BinaryExpression' && n.property.operator === '+' && /['"`]/.test(trecho(n.property))))) diz(n, `índice montado com texto: ${trecho(n)}`);
    }
    if (n.type === 'Property') { const nome = n.computed ? literal(n.key) : (n.key.name ?? n.key.value); if (PROPRIEDADES.has(nome)) diz(n, `propriedade não permitida: ${nome}`); if (n.kind !== 'init') diz(n, 'get e set não são permitidos'); }
    if (n.type === 'Identifier') {
      const propriedade = (pai.type === 'MemberExpression' && campo === 'property' && !pai.computed) || (pai.type === 'Property' && campo === 'key' && !pai.computed && !pai.shorthand) || ['LabeledStatement', 'BreakStatement', 'ContinueStatement'].includes(pai.type) && campo === 'label';
      if (!propriedade) {
        if (['readFileSync', 'writeFileSync'].includes(n.name)) {
          if (pai.type !== 'CallExpression' || campo !== 'callee') diz(n, `${n.name} só pode ser chamada diretamente`);
          else {
            const alvo = literal(pai.arguments[0]);
            if (n.name === 'readFileSync' ? !LER.has(alvo) : alvo !== GRAVAR) diz(n, `${n.name} com caminho não autorizado ou que não está escrito por extenso: ${trecho(pai)}`);
            else if (n.name === 'writeFileSync') gravacoes++;
          }
        } else if (!declarados.has(n.name) && !GLOBAIS.has(n.name)) diz(n, `nome não permitido: ${n.name}`);
      }
    }
    filhos(n).forEach(([k, x]) => ver(x, n, k));
  };
  ver(f, { type: '' }, '');
  if (importacoes !== 1) problemas.push(`esperava uma importação, achei ${importacoes}`);
  if (gravacoes < 1) problemas.push(`o programa não grava ${GRAVAR}`);
  return fim();
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const r = inspecionar(readFileSync(process.argv[2], 'utf8'));
  console.log(JSON.stringify(r, null, 1));
  process.exit(r.aprovado ? 0 : 1);
}
