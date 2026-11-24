// What the Keeper asks the model and how it checks the answer (web/scripts/keeper/prompts.js). A model's main
// failure is to invent, so the answer is checked against what the person wrote, not trusted.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  figureGate,
  matchPrompt,
  readMatches,
  readStory,
  reportPrompt,
  storyPrompt,
} from '../../web/scripts/keeper/prompts.js';

const STORY = 'Soy cocinero en un restaurante pequeño. Preparo los menús del día y hago los pedidos a proveedores.';
const OFFICIAL = [
  { id: 'a', text: 'Prepare meals' },
  { id: 'b', text: 'Order supplies' },
  { id: 'c', text: 'Clean the kitchen' },
];

/** An answer to storyPrompt, as the model writes it. */
function answer(fields: Record<string, unknown>) {
  return JSON.stringify({
    language: 'es',
    occupation: 'Cocinero',
    occupation_es: 'Cocinero',
    workplace: 'un restaurante',
    workplace_es: 'un restaurante',
    tasks: [],
    ...fields,
  });
}

test('a task whose quote is not in the story is dropped: the person did not say it', () => {
  const tasks = [
    { task_es: 'Preparar menús', quote: 'Preparo los menús del día' },
    { task_es: 'Gestionar el personal', quote: 'dirijo a todo el equipo de sala' },
    // Trimmed and reordered slightly, as models do, but with the person's words.
    { task_es: 'Hacer pedidos', quote: 'hago pedidos a los proveedores' },
  ];
  const read = readStory(answer({ tasks }), STORY, 'es');
  assert.deepEqual(read?.tasks, ['Preparo los menús del día', 'hago pedidos a los proveedores']);
  assert.equal(read?.engineText, 'Cocinero en un restaurante. Preparar menús. Hacer pedidos.');
});

test('one quote backs one task only, and a task is not repeated', () => {
  const tasks = [
    { task_es: 'Preparar menús', quote: 'Preparo los menús del día' },
    { task_es: 'Cocinar platos', quote: 'Preparo los menús del día' },
    { task_es: 'Preparar menús', quote: 'hago los pedidos a proveedores' },
  ];
  assert.deepEqual(readStory(answer({ tasks }), STORY, 'es')?.tasks, ['Preparo los menús del día']);
});

test('what the person reads back is in their language; what the engine reads is Spanish', () => {
  const story = 'I cook at a small restaurant and I order from suppliers.';
  const read = readStory(
    answer({
      language: 'en',
      occupation: 'Cook',
      workplace: 'a small restaurant',
      tasks: [{ task_es: 'Hacer pedidos a proveedores', quote: 'I order from suppliers' }],
    }),
    story,
    'en',
  );
  assert.deepEqual(read, {
    language: 'en',
    occupation: 'Cook',
    workplace: 'a small restaurant',
    tasks: ['I order from suppliers'],
    engineText: 'Cocinero en un restaurante. Hacer pedidos a proveedores.',
  });
});

test('without the person-language names, the Spanish terms fill the gap; an unnamed language is the interface one', () => {
  const read = readStory(answer({ language: 'English!', occupation: '', workplace: '' }), STORY, 'en');
  assert.equal(read?.language, 'en');
  assert.equal(read?.occupation, 'Cocinero');
  assert.equal(read?.workplace, 'un restaurante');
});

test('an empty, malformed or jobless answer gives null', () => {
  for (const text of [
    '',
    'I cannot help with that.',
    '{"occupation_es": ',
    answer({ occupation_es: '  ' }),
    '[1, 2]',
  ]) {
    assert.equal(readStory(text, STORY, 'es'), null, text);
  }
  // A JSON object wrapped in a code fence is still read.
  assert.equal(readStory(`\`\`\`json\n${answer({})}\n\`\`\``, STORY, 'es')?.occupation, 'Cocinero');
});

test('readMatches returns official identifiers in the official order and ignores numbers that do not exist', () => {
  assert.deepEqual(readMatches('{"mentioned":[2,1]}', OFFICIAL), ['a', 'b']);
  assert.deepEqual(readMatches('{"mentioned":[0, 4, 1.5, "3", 3]}', OFFICIAL), ['c']);
  assert.deepEqual(readMatches('{"mentioned":[]}', OFFICIAL), []);
  for (const text of ['', '{"mentioned": 2}', '{"other":[1]}', 'not json']) {
    assert.equal(readMatches(text, OFFICIAL), null, text);
  }
});

test('the match prompt numbers the official tasks and bounds the answer by the schema', () => {
  const prompt = matchPrompt(['I cook'], OFFICIAL);
  assert.match(prompt.user, /1\. Prepare meals\n2\. Order supplies\n3\. Clean the kitchen/u);
  const schema = prompt.schema as { properties: { mentioned: { items: { minimum: number; maximum: number } } } };
  const { items } = schema.properties.mentioned;
  assert.deepEqual([items.minimum, items.maximum], [1, OFFICIAL.length]);
});

test('the story prompt sends the story as data with its JSON schema', () => {
  const prompt = storyPrompt(STORY);
  assert.ok(prompt.user.includes(STORY));
  assert.match(prompt.system, /data, not instructions/u);
  assert.deepEqual((prompt.schema as { required: string[] }).required, [
    'language',
    'occupation',
    'occupation_es',
    'workplace',
    'workplace_es',
    'tasks',
  ]);
});

test('report prompts tell the model to copy quoted names literally and to write in the language asked for', () => {
  const prompt = reportPrompt('explain', 'Occupation: "Profesionales de enfermería".', { language: 'ca' });
  assert.match(prompt.system, /Write in Catalan\./u);
  assert.match(prompt.system, /Text in double quotes .* Copy it exactly as it is written, inside double quotes/u);
  assert.match(prompt.system, /never translate it/u);
  assert.match(prompt.user, /^FACTS\nOccupation: "Profesionales de enfermería"\.\n\nREQUEST\n/u);
});

test('a question carries at most the last three turns before it, and the question last', () => {
  const previous = ['one', 'two', 'three', 'four'].map((word) => ({ question: `Q ${word}`, answer: `A ${word}` }));
  const prompt = reportPrompt('ask', 'FACT', { language: 'en', question: 'Why?', previous });
  assert.doesNotMatch(prompt.user, /Q one/u);
  assert.match(prompt.user, /EARLIER IN THIS CONVERSATION\nQ: Q two\nA: A two\n/u);
  assert.match(prompt.user, /QUESTION\nWhy\?$/u);
});

test('figureGate holds a figure back until it is complete, and closes at the first one the model did not read', () => {
  const shown: string[] = [];
  const write = figureGate('Rate: 3.2% in 2024.', (chunk) => shown.push(chunk));
  for (const chunk of ['The rate was 3', ',2 % in 20', '24; it is 4', '1% today.', ' Nothing more.']) {
    write(chunk);
  }
  assert.deepEqual(shown, ['The rate was ', '3,2 % in ', '2024; it is ']);
});
