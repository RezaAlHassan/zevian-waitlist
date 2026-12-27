// Promises made to customers, each joined to the work behind it. The joins come from the data, never the language model.
import { inside } from './retrieve.js';
import { content, niceDate, words, MONTHS } from './text.js';

const ABOUT = /\b(promis\w*|commitments?|committed)\b|\bon track\b/i;
const OPEN = ['Blocked', 'Late', 'Not started'];
const TROUBLE = /\b(late|risk|behind|blocked|slipping|overdue|missed|broken|off track|not started)\b/i;
// Words that a question about promises may hold. Any other word is a topic, and the search answers it.
const PLAIN = /^(promis\w*|commitments?|committed|track|customers?|clients?|late|risk|behind|blocked|slipping|overdue|missed|broken|off|not|started|ship\w*|deliver\w*|done|kept|keep|open|status|yet|still|all|every|each|made|how|many|june|july|last|latest|month|today|\d+)$/;

const customerWords = (p) => words(p.customer);

export function promiseAnswer(index, question, scope) {
  const all = index.data.promises;
  if (!all || !ABOUT.test(question) || /\b(why|how come)\b/i.test(question)) return null;
  const asked = words(question.replace(/['’]s\b/g, ''));
  const customers = all.filter((p) => asked.includes(customerWords(p)[0]));
  const skip = new Set([...customers.flatMap(customerWords), ...index.data.people.flatMap((p) => p.name.toLowerCase().split(' ')), ...MONTHS.map((m) => m.toLowerCase())]);
  if (content(question.replace(/['’]s\b/g, '')).some((w) => !skip.has(w) && !PLAIN.test(w))) return null;

  const record = (id) => index.chunks.find((c) => c.id === id);
  // The promise must sit inside the scope. The work behind it can belong to anyone and any later date.
  const found = (customers.length ? customers : all).filter((p) => inside(scope, record(p.made)));
  const say = (text, promises = []) => ({ kind: 'promises', text, promises, cited: promises.flatMap((p) => [p.made, p.work]).filter(Boolean).map((r) => r.id) });
  if (!found.length) return say('No promise was found for these people, customers and dates.');

  const list = TROUBLE.test(question) ? found.filter((p) => OPEN.includes(p.status)) : found;
  const rows = list.map((p) => ({ ...p, open: OPEN.includes(p.status), made: record(p.made), work: p.work && scope.tools.includes(record(p.work).tool) ? record(p.work) : null }));
  if (!rows.length) return say('Every promise in this period is shipped or on track.');
  const [first] = rows, count = rows.filter((p) => p.open).length;
  if (rows.length === 1) {
    const state = { Blocked: 'The work is blocked.', Late: 'It is late.', 'Not started': 'No work was found for it.', 'On track': 'It is on track.', Shipped: 'It has shipped.' }[first.status];
    return say(`${first.made.name} promised ${first.customer} ${first.phrase} by ${niceDate(first.due)}. ${state}`, rows);
  }
  return say(count ? `${count} of ${found.length} promises need attention.` : `All ${found.length} promises are shipped or on track.`, rows);
}
