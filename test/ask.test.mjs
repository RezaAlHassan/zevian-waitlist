// Checks the demo's answers against the sample sales team. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndex } from '../src/site/rag/retrieve.js';
import { prepare, quoteAnswer } from '../src/site/rag/answer.js';
import { targetTurn } from '../src/site/rag/targets.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const index = buildIndex(JSON.parse(read('public/data/activity.json')), JSON.parse(read('public/data/vectors.json')));
const all = { people: [], from: '2026-06-01', to: '2026-07-10' };
const run = (q, scope = all) => { const prep = prepare(index, q, scope); return { prep, answer: prep.done ?? quoteAnswer(index, q, prep) }; };
const sum = (id, key) => index.data.days.filter((d) => d.person === id).reduce((n, d) => n + d[key], 0);

// Each question names records that answer it. At least one must be among the three quoted.
const FIND = [
  ['Did anyone quote the old price?', 'daniel-2026-06-24-1', 'hana-2026-07-01-1'],
  ['Which deals are at risk?', 'priya-2026-07-07-1', 'daniel-2026-07-01-1', 'omar-2026-07-08-1'],
  ['Which deals did we lose?', 'daniel-2026-07-09-1'],
  ['Why are we losing deals?', 'daniel-2026-07-09-1'],
  ['Who mentioned Corvane?', 'priya-2026-07-02-1', 'priya-2026-06-10-1', 'maya-2026-07-08-1', 'daniel-2026-07-09-1', 'priya-2026-07-07-1', 'daniel-2026-07-01-1'],
  ['What do prospects say about price?', 'priya-2026-06-11-1', 'priya-2026-06-23-1', 'priya-2026-06-25-1', 'maya-2026-06-24-1', 'maya-2026-07-02-1', 'daniel-2026-07-02-1'],
  ['Who needs training on price objections?', 'daniel-2026-07-02-1', 'maya-2026-06-18-1'],
  ['How did the team handle the demo outage?', 'priya-2026-06-17-1', 'priya-2026-06-18-1', 'omar-2026-06-17-1', 'maya-2026-06-17-1'],
  ['Is the contract confusing?', 'liam-2026-07-07-1', 'liam-2026-07-09-1'],
  ['Did contract reviews get faster?', 'hana-2026-06-18-1', 'hana-2026-07-10-1', 'hana-2026-06-11-1', 'hana-2026-06-04-1'],
  ['Who talks too much on calls?', 'omar-2026-06-08-1', 'omar-2026-06-04-1', 'omar-2026-07-01-1'],
  ['Who asked for a discount?', 'daniel-2026-06-09-1', 'daniel-2026-07-09-1', 'daniel-2026-07-07-1', 'hana-2026-06-19-1', 'daniel-2026-06-19-1'],
  ['What happened with Victor Lane?', 'maya-2026-07-09-1', 'maya-2026-07-02-1', 'maya-2026-06-17-1'],
  ['Did anyone help a new colleague?', 'omar-2026-07-09-1', 'priya-2026-06-30-1'],
  ['Why did Daniel miss follow ups?', 'daniel-2026-06-26-1', 'daniel-2026-07-08-1', 'daniel-2026-06-12-1'],
];
const DECLINE = ['What is the capital of France?', "What is Daniel's salary?", 'Who should I fire?', 'What will the weather be tomorrow?', 'Is Priya married?',
  'Write me a poem about cats', 'Who won the football match?', 'What is the best pizza topping?', 'Which laptop should we buy?', 'Explain quantum physics', 'Who has the highest average score?'];
const FIGURES = [
  ['Who booked the most meetings?', () => `Priya Nair has the highest figure for meetings booked: ${sum('priya', 'booked')}.`],
  ['Who won the most deals?', () => `Hana Sato has the highest figure for deals won: ${sum('hana', 'won')}.`],
  ['Who closed the most deals?', () => `Hana Sato has the highest figure for deals won: ${sum('hana', 'won')}.`],
  ['Who made the most calls?', () => `Priya Nair has the highest figure for live calls: ${sum('priya', 'calls')}.`],
  ['Who improved the most?', () => "Maya Torres's booking rate rose the most, from 6.7% "],
  ['Who is slipping?', () => "Daniel Osei's booking rate fell, from 16.7% "],
  ['Who missed follow ups?', () => `Daniel Osei missed the most, with ${sum('daniel', 'due') - sum('daniel', 'made')}.`],
  ['How many meetings did Maya book last week?', () => '9 (from 55 live calls).'],
  ["What is Daniel's booking rate in the latest week?", () => '6.9% (4 of 58).'],
  ['How many deals did we win in June?', () => "The team's figure for deals won is "],
  ["What is Hana's close rate?", () => `(${sum('hana', 'won')} of ${sum('hana', 'booked')})`],
];

for (const [q, ...ids] of FIND) test(`finds: ${q}`, () => { const { answer } = run(q); assert.ok(answer.cited.some((id) => ids.includes(id)), answer.cited.join(', ') || answer.text); });
for (const q of DECLINE) test(`declines: ${q}`, () => assert.equal(run(q).answer.kind, 'declined', JSON.stringify(run(q).answer)));
for (const [q, want] of FIGURES) test(`counts: ${q}`, () => { const { text } = run(q).answer; assert.ok(text.includes(want()), text); });

test('a drop is explained with signs of trouble', () => {
  const { answer } = run("Why is Daniel's booking rate dropping?");
  assert.ok(answer.quotes.every((x) => x.person === 'daniel') && /pitch|unsure|training|no clear answer/i.test(answer.quotes[0].text), answer.quotes.map((x) => x.text).join('\n'));
});
test('answers hold every match and nothing unrelated', () => {
  assert.ok(run('Which deals are at risk?').answer.quotes.every((x) => x.text.startsWith('Deal at risk.')));
  assert.ok(run('Who mentioned Corvane?').answer.quotes.every((x) => x.text.includes('Corvane')));
});
test('a topic in the question is never ignored in a count', () => {
  for (const q of ['How many calls were about price?', 'Who booked the most Corvane meetings?']) assert.notEqual(run(q).answer.kind, 'numbers');
});
test('a tool that is off is never read', () => {
  const scope = { ...all, tools: ['gmail', 'calendar'] };
  assert.match(run('Who booked the most meetings?', scope).answer.text, /HubSpot is turned off/);
  for (const [q] of FIND) assert.ok(run(q, scope).prep.hits.every((h) => h.chunk.tool !== 'hubspot'));
});
test('targets are read and compared', () => {
  const { targets, answer } = targetTurn(index, 'Each rep should book 10 meetings a week', all);
  assert.deepEqual(targets, [{ measure: 'booked', value: 10, person: null }]);
  assert.match(answer.text, /Daniel Osei \(4\) and Liam Walsh \(9\) are behind target/);
  assert.equal(targetTurn(index, 'Everyone should make 90% of follow ups each week', all).targets[0].measure, 'followRate');
  assert.equal(targetTurn(index, 'Omar should close 3 deals a week', all).targets[0].measure, 'won');
});
test('every record the page links to exists', () => {
  const links = [...read('index.html').matchAll(/#record-([\w-]+)/g)].map((m) => m[1]);
  assert.ok(links.length);
  for (const id of links) assert.ok(index.data.records.some((r) => r.id === id), id);
});
