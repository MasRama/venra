// Colours views the way VS Code does and checks what each piece of text was taken for.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import textmate from 'vscode-textmate';
import oniguruma from 'vscode-oniguruma';

const require = createRequire(import.meta.url);
const here = new URL('..', import.meta.url);
const read = (path) => readFileSync(new URL(path, here), 'utf8');
await oniguruma.loadWASM(readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm')));
const own = Object.fromEntries(JSON.parse(read('package.json')).contributes.grammars.map(({ scopeName, path }) => [scopeName, path]));
const others = { 'text.html.basic': 'html', 'source.css': 'css', 'source.js': 'javascript' };
const registry = new textmate.Registry({
  onigLib: Promise.resolve({ createOnigScanner: (sources) => new oniguruma.OnigScanner(sources), createOnigString: (text) => new oniguruma.OnigString(text) }),
  loadGrammar: async (scope) => {
    if (own[scope]) return textmate.parseRawGrammar(read(own[scope]), own[scope]);
    return others[scope] ? JSON.parse(readFileSync(require.resolve(`tm-grammars/grammars/${others[scope]}.json`), 'utf8')) : null;
  },
});
const grammar = await registry.loadGrammar('text.html.venra');

function colour(source) {
  const pieces = [];
  let state = textmate.INITIAL;
  for (const line of source.split('\n')) {
    const { tokens, ruleStack } = grammar.tokenizeLine(line, state);
    for (const { startIndex, endIndex, scopes } of tokens) pieces.push({ text: line.slice(startIndex, endIndex), scopes: scopes.join(' ') });
    state = ruleStack;
  }
  return pieces;
}
function expect(source, wanted) {
  const pieces = colour(source);
  for (const [text, scope] of wanted) {
    assert.ok(pieces.some((piece) => piece.text.trim() === text && piece.scopes.includes(scope)), `"${text}" should be ${scope} in ${source}\n${pieces.map((p) => `${p.text} | ${p.scopes}`).join('\n')}`);
  }
  return pieces;
}

test('directives and the Blood in them', () => {
  expect('@pub view shell(title: str, me: venra.Viewer) with actions, heading', [['@pub view', 'storage.type.directive'], ['shell', 'entity.name.function'], ['str', 'support.type'], ['.Viewer', 'variable.other'], ['with', 'keyword.other.with'], ['actions, heading', 'variable.parameter.slot']]);
  expect('  @for i, note in open(notes)', [['@for', 'keyword.control'], ['in', 'keyword.control'], ['open', 'entity.name.function']]);
  expect('@if name is .Some(n) && n.len() > 0', [['@if', 'keyword.control'], ['is', 'keyword.other'], ['.Some', 'enummember'], ['0', 'constant.numeric']]);
  expect('@let total = 3', [['@let', 'storage.type'], ['total', 'variable.other'], ['3', 'constant.numeric']]);
  expect('@state open = false', [['@state', 'storage.type'], ['open', 'variable.other'], ['false', 'constant.language']]);
  expect('<b on:click="{{ open = !open }}">', [['on:click', 'entity.other.attribute-name'], ['open', 'meta.embedded']]);
  expect('@wrap app.layout.shell("Notes", me)', [['@wrap', 'keyword.control'], ['Notes', 'string.quoted.double.blood']]);
  expect('@field due_date "Due"', [['@field', 'keyword.control'], ['due_date', 'variable.parameter.field'], ['Due', 'string.quoted.double.blood']]);
  expect('@slot actions', [['actions', 'variable.parameter.slot']]);
  for (const word of ['@else', '@empty', '@end']) expect(word, [[word, 'keyword.control']]);
});

test('a function is Blood up to its end', () => {
  const pieces = expect('@computed left = items.len()\n@fn add(title: str)\n  if n < 3 { return }\n@end\n<b>x</b>', [['@computed', 'storage.type'], ['@fn', 'storage.type'], ['add', 'entity.name.function.venra'], ['return', 'keyword.control.blood'], ['b', 'entity.name.tag']]);
  assert.equal(pieces.filter((piece) => piece.scopes.includes('directive.venra')).length, 3);
});

test('values in text and in attributes', () => {
  expect('<b>{{ note.title() }}</b>', [['{{', 'punctuation.section.embedded'], ['title', 'entity.name.function.blood'], ['}}', 'punctuation.section.embedded'], ['b', 'entity.name.tag']]);
  const pieces = expect('<a class="x {{ view.when(on, "on") }}" href="/notes/{{ id }}">Go</a>', [['on', 'string.quoted.double.blood'], ['/notes/', 'string.quoted.double.html'], ['href', 'entity.other.attribute-name']]);
  assert.ok(!pieces.at(-4).scopes.includes('string'), 'the text after the tag is text');
  expect('<input disabled?="{{ !ready }}" name="a">', [['ready', 'meta.embedded'], ['name', 'entity.other.attribute-name']]);
});

test('braces and quotes inside a value do not end it', () => {
  const pieces = expect('<p>{{ if a { "}}" } else { b } }}</p>', [['else', 'keyword.control.blood']]);
  assert.equal(pieces.filter((piece) => piece.scopes.includes('embedded.end')).length, 1);
  assert.ok(pieces.find((piece) => piece.text === 'p' && piece.scopes.includes('entity.name.tag')));
});

test('a value and a note may cross lines', () => {
  expect('{{ row(\n  note,\n  3) }}\n<i>x</i>', [['3', 'constant.numeric'], ['i', 'entity.name.tag']]);
  const pieces = expect('{{-- one {{ two }}\n@end --}}\n@end', [['one {{ two }}', 'comment.block.venra']]);
  assert.equal(pieces.filter((piece) => piece.scopes.includes('keyword.control.directive')).length, 1);
});

test('an at sign inside a tag or a line is only text', () => {
  for (const source of ['<a\n@if="x">', 'mail me@if.example']) assert.ok(!colour(source).some((piece) => piece.scopes.includes('directive.venra')), source);
});

test('every view of the example application ends as plain HTML', () => {
  const folder = new URL('../../', here);
  const views = ['app/src', 'tests/states/src'].flatMap((path) => readdirSync(new URL(path, folder)).filter((name) => name.endsWith('.venra')).map((name) => `${path}/${name}`));
  assert.ok(views.length > 0);
  for (const name of views) {
    const source = readFileSync(new URL(name, folder), 'utf8');
    const pieces = colour(`${source.trimEnd()}\n<hr>`);
    const starts = source.split('\n').filter((line) => line.trim().startsWith('@')).length;
    assert.equal(pieces.filter((piece) => piece.scopes.includes('directive.venra')).length, starts, `${name}: each directive is coloured`);
    assert.equal(pieces.findLast((piece) => piece.text === 'hr').scopes.split(' ').filter((s) => !s.includes('tag')).join(' '), 'text.html.venra', name);
  }
});
