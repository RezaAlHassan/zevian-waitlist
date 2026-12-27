// Turns retrieved evidence into an answer.
import { inside, resolveScope, search } from './retrieve.js';
import { figureAnswer, profile } from './figures.js';
import { promiseAnswer } from './promises.js';
import { content, terms, sentences } from './text.js';

export const MIN_SUPPORT = 0.72;
const DOWN = /^(behind|drop\w*|slip\w*|declin\w*|fall\w*|fell|down|worse|struggl\w*|low|lower|lowest|lose|losing|loss|lost)$/;
const META = new RegExp(DOWN.source.slice(0, -2) + '|targets?|quotas?|doing|going|getting|summar\\w*|update|progress|latest|recent|recently|perform\\w*|improv\\w*|better|up|high|higher|clos\\w*|book\\w*|meetings?|deals?|won|win\\w*|rate|calls?|followups?|last|june|july|\\d+)$');
// "Why is Daniel dropping?" names no topic, so these words find the records that describe trouble.
const TROUBLE = {
  meetings: 'no meeting booked, went straight into the pitch, unsure about the discount rules, no clear answer on price, asked for training on price objections',
  followups: 'missed follow ups, no reminders, follow up list, moved to next week',
};

// Steps 1 to 4. The server runs the same steps before it calls the model.
export function prepare(index, question, chosen, depth = 6) {
  const scope = resolveScope(index, question, chosen);
  const stop = (text, rest) => ({ scope, hits: [], support: 0, ...rest, done: { kind: 'declined', text, cited: [] } });
  if (scope.outside.length && !scope.people.length) return stop(`${scope.outside.map((p) => index.names[p]).join(' and ')} is outside the scope you picked. Add them to the scope and ask again.`);
  if (!scope.tools.length) return stop('Every tool is turned off. Turn one on in Tools and ask again.');
  const promised = promiseAnswer(index, question, scope);
  if (promised) return { scope, hits: [], support: 1, done: promised };
  const counted = figureAnswer(index, question, scope);
  if (counted) return { scope, hits: [], support: 1, done: counted };
  const { hits, support, together, pool } = search(index, question, scope, depth);
  if (!pool) return stop('There is no activity for these people, dates and tools.');

  // "How is Maya doing?" and "Why is Daniel dropping?" name a person but no topic.
  // They read that person's own records: signs of trouble for a drop, the newest ones otherwise.
  const topic = content(question.replace(/['’]s\b/g, '')).filter((w) => !index.data.people.some((p) => p.name.toLowerCase().split(' ').includes(w)));
  if (scope.named.length && topic.every((w) => META.test(w))) {
    const falling = topic.some((w) => DOWN.test(w));
    const about = chosen.topic ?? (topic.some((w) => /^followups?$/.test(w)) ? 'followups' : 'meetings');
    const found = falling ? search(index, (TROUBLE[about] ?? TROUBLE.meetings), scope, depth).hits
      : index.chunks.filter((c) => inside(scope, c)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, depth).map((chunk) => ({ chunk }));
    if (found.length) return { scope, hits: found.map((h) => ({ ...h, rule: falling ? 'Signs of trouble' : 'Newest records' })), support: 1, lead: scope.people.map((p) => profile(index, scope, p)).join(' ') };
  }
  // Go on when most of the question is covered, or when two of its topic words share a record.
  if ((support < MIN_SUPPORT && together < 2) || !hits.length) {
    return stop(`The connected tools hold nothing on that. Try a longer period, or ask about ${index.data.topics ?? 'calls, meetings, deals or follow ups'}.`, { hits, support });
  }
  return { scope, hits, support, together, lead: '' };
}

// Used when no language model is available: quote the best records word for word and mark the closest sentence.
export function quoteAnswer(index, question, prep, most = 3) {
  const qv = index.embed(question), qt = new Set(terms(question));
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const fit = (s) => dot(qv, index.embed(s)) + [...new Set(terms(s))].reduce((n, t) => n + (qt.has(t) ? index.idf(t) : 0), 0) / 3;
  const quotes = prep.hits.slice(0, most).map(({ chunk: c, rule }) => ({ id: c.id, person: c.person, name: c.name, date: c.date, label: c.label, tool: c.tool, kind: c.kind, contact: c.contact, text: c.text,
    mark: rule ? '' : sentences(c.text).map((s) => [s, fit(s)]).sort((a, b) => b[1] - a[1])[0][0] }));
  return { kind: 'quotes', text: prep.lead || '', quotes, cited: quotes.map((q) => q.id) };
}
