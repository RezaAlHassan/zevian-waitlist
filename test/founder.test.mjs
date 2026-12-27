// Checks the founder demo's answers against the sample company. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildIndex } from '../src/site/rag/retrieve.js';
import { prepare, quoteAnswer } from '../src/site/rag/answer.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const index = buildIndex(JSON.parse(read('public/data/founder.json')), JSON.parse(read('public/data/vectors.json')));
const all = { people: [], from: '2026-06-01', to: '2026-07-10' };
const run = (q, scope = all) => { const prep = prepare(index, q, scope); return prep.done ?? quoteAnswer(index, q, prep); };
const customers = (q, scope) => run(q, scope).promises.map((p) => p.customer.split(' ')[0]);

// The answer must quote exactly these records, in any order.
const EXACT = [
  ['What needs me today?', 'ava-2026-07-09-1', 'sofia-2026-07-10-1'],
  ['What is blocked?', 'leila-2026-07-08-1', 'leila-2026-07-10-1'],
  ['Which deals are at risk?', 'ava-2026-07-02-1', 'noah-2026-07-07-1'],
  ['What shipped this week?', 'jonah-2026-07-09-1'],
  ['Why did we delay the mobile app?', 'sofia-2026-06-08-1'],
  ['Why did Harbor Print cancel?', 'ben-2026-07-03-1'],
];
for (const [q, ...ids] of EXACT) test(`finds: ${q}`, () => assert.deepEqual([...run(q).cited].sort(), ids));
test('finds: What did customers ask for most?', () => assert.ok(run('What did customers ask for most?').cited.includes('sofia-2026-06-24-1')));
for (const q of ['What is the capital of France?', 'Who should I fire?', 'What is our revenue?', 'Did we promise a discount?']) {
  test(`declines: ${q}`, () => assert.equal(run(q).kind, 'declined'));
}

test('promises are matched with the work', () => {
  assert.equal(run('What did we promise customers?').text, '3 of 5 promises need attention.');
  assert.deepEqual(customers('Which promises are late?'), ['Halden', 'Marlow', 'Osprey']);
  assert.deepEqual(customers('What did Ava promise?'), ['Brightwater', 'Kestrel']);
  assert.equal(run('What did we promise Halden Foods, and has it shipped?').text, 'Noah Adeyemi promised Halden Foods a CSV export by July 15. The work is blocked.');
  assert.match(run('Is Osprey on track?').text, /No work was found/);
});
test('a tool that is off is never read for promises', () => {
  const [p] = run('What did we promise Halden Foods?', { ...all, tools: ['gmail'] }).promises;
  assert.equal(p.work, null);
  assert.deepEqual(customers('What did we promise customers?', { ...all, tools: ['linear'] }), []);
});
test('every promise and page link points to a record', () => {
  const has = (id) => index.data.records.some((r) => r.id === id);
  for (const p of index.data.promises) assert.ok(has(p.made) && (p.work === null || has(p.work)), p.customer);
  const links = [...read('founders.html').matchAll(/#record-([\w-]+)/g)].map((m) => m[1]);
  assert.ok(links.length && links.every(has), links.join(', '));
});
test('everyone in both samples has a profile picture', () => {
  const sales = JSON.parse(read('public/data/activity.json'));
  for (const p of [...index.data.people, ...sales.people]) assert.ok(existsSync(new URL(`../public/faces/${p.id}.jpg`, import.meta.url)), p.id);
});
