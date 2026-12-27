// Connects the screens to the search code in src/rag.
import { buildIndex, inside, weekStart } from '../rag/retrieve.js';
import { prepare, quoteAnswer, MIN_SUPPORT } from '../rag/answer.js';
import { niceDate } from '../rag/text.js';
import { view } from '../views.js';
import { canTarget, targetTopic, targetTurn } from '../rag/targets.js';

export const SAMPLE_TARGET = 'Each rep should book 10 meetings a week';
export const DEPTHS = { 'Quick read': { read: 3, quotes: 2 }, 'Standard read': { read: 6, quotes: 3 }, 'Deep read': { read: 10, quotes: 6 } };

export async function loadIndex() {
  const load = async (path) => { const r = await fetch(path); if (!r.ok) throw new Error(path); return r.json(); };
  const [data, vectors] = await Promise.all([load(view.data), load('/data/vectors.json')]);
  return buildIndex(data, vectors);
}

export const rangeText = (s) => (s.from === s.to ? niceDate(s.from) : `${niceDate(s.from)} to ${niceDate(s.to)}`);
const sum = (list, key) => list.reduce((n, x) => n + x[key], 0);

export function periods(index) {
  const { days, weeks, records } = index.data;
  const make = (key, name, from, to) => ({ key, name, tag: view.count(
    days.filter((d) => d.date >= from && d.date <= to), records.filter((r) => r.date >= from && r.date <= to)), from, to });
  const start = days.map((d) => d.date).sort()[0], end = weeks.at(-1);
  return [
    make('all', 'All weeks', start, end),
    make('july', 'July', '2026-07-01', end),
    make('june', 'June', start, '2026-06-30'),
    make('latest', 'Latest week', weekStart(end), end),
  ];
}

// This site has no answer server, so the demo quotes the matching records. Set to true once /api/ask exists here.
let live = false;
async function write(question, scope, depth) {
  if (!live) return null;
  try {
    const res = await fetch('/api/ask', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question, scope, depth }), signal: AbortSignal.timeout(12000),
    });
    if ([403, 404, 405, 501].includes(res.status)) live = false; // Static hosting has no server code.
    if (!res.ok) return null;
    const out = await res.json();
    return out.fallback ? null : out;
  } catch { return null; }
}

// Targets stay in this visitor's browser.
const KEY = view.targets;
let targets = [];
export const hasTargets = () => targets.length > 0;
try { const kept = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(kept)) targets = kept.filter(canTarget); } catch { /* Storage is blocked: targets last until the page closes. */ }
function keep(next) {
  targets = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* Same as above. */ }
}

const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

export function think(index, question, period, effort, tools) {
  const chosen = { people: [], from: period.from, to: period.to, tools };
  const target = tools.includes('hubspot') ? targetTurn(index, question, chosen, targets) : null;
  if (target) {
    keep(target.targets);
    return { steps: target.steps, settled: target.settled, answer: Promise.resolve(target.answer) };
  }
  const { read, quotes } = DEPTHS[effort] ?? DEPTHS['Standard read'];
  const scope = { ...chosen, topic: targetTopic(question, targets) };
  const prep = prepare(index, question, scope, read);
  const records = index.chunks.filter((c) => inside(prep.scope, c)).length;
  const calls = sum(index.data.days.filter((d) => inside(prep.scope, d)), 'calls');
  const who = prep.scope.people.length === index.data.people.length ? 'everyone' : and(prep.scope.people.map((p) => index.names[p]));
  const steps = [prep.scope.tools.length ? `Opened ${and(prep.scope.tools.map((t) => index.toolNames[t]))} for ${who}, ${rangeText(prep.scope)}` : 'Found no tool turned on'];
  let settled;
  if (prep.done?.kind === 'numbers') {
    steps.push('Saw a question about figures', `Added up ${calls.toLocaleString('en')} live calls`);
    settled = `Counted from ${calls.toLocaleString('en')} live calls`;
  } else if (prep.done?.kind === 'promises') {
    const n = prep.done.promises.length;
    steps.push('Saw a question about promises', `Matched ${n} promise${n === 1 ? '' : 's'} with the work in Linear`);
    settled = `Checked ${n} promise${n === 1 ? '' : 's'} against the work`;
  } else if (prep.done) {
    steps.push(prep.support < MIN_SUPPORT && prep.support > 0 ? `Checked coverage: ${Math.round(prep.support * 100)}% of the question, ${Math.round(MIN_SUPPORT * 100)}% needed` : 'Found nothing to answer from');
    settled = 'Stopped before answering';
  } else if (prep.hits[0].rule) {
    steps.push('Saw a question about one person', `Read ${prep.hits.length} records, ${prep.hits[0].rule === 'Newest records' ? 'newest first' : 'looking for signs of trouble'}`);
    settled = `Read ${prep.hits.length} of ${records} records`;
  } else {
    steps.push(
      prep.support >= MIN_SUPPORT ? `Checked coverage: ${Math.round(prep.support * 100)}% of the question` : 'Checked coverage: two topic words share a record',
      `Compared ${records} records by words and by meaning`,
      `Kept the ${prep.hits.length} strongest match${prep.hits.length === 1 ? '' : 'es'}`);
    settled = `Searched ${records} records`;
  }
  const answer = prep.done ? Promise.resolve(prep.done)
    : write(question, scope, read).then((w) => (w ? { ...w, cited: (w.sources ?? []).map((s) => s.id) } : quoteAnswer(index, question, prep, quotes)));
  return { prep, steps, settled, answer };
}

export function followUps(index, question, turn) {
  if (turn.answer.kind === 'targets') {
    const behind = turn.answer.groups.flatMap((g) => g.rows).find((r) => r.met === false);
    if (!targets.length) return [SAMPLE_TARGET];
    return [behind && `Why is ${behind.name.split(' ')[0]} behind target?`, 'Who is behind target?', 'Remove all targets'].filter((q) => q && q !== question).slice(0, 3);
  }
  const person = index.chunks.find((c) => c.id === turn.answer.cited?.[0])?.person ?? turn.answer.groups?.[0]?.rows[0]?.person;
  const first = person && index.names[person].split(' ')[0];
  const pool = [first && `How is ${first} doing?`, ...view.followUps];
  return pool.filter((q) => q && q !== question).slice(0, 2);
}
