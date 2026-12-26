// Counts and rates from the daily HubSpot figures. Everything here is plain arithmetic, never the language model.
import { inside, weekStart } from './retrieve.js';
import { content, niceDate, MONTHS } from './text.js';

const tidy = (n) => String(Math.round(n * 10) / 10);
const percent = (v) => `${tidy(v)}%`;
const rate = (done, total) => (total ? { value: (done / total) * 100, note: `${done} of ${total}` } : null);

// read returns the figure for a set of daily totals, or null when there is nothing to count.
// noun fits after "75", and title heads a list.
export const METRICS = {
  closed: { topic: 'calls', title: 'Calls closed', name: (v) => `${v} closed calls`, show: tidy, read: (t) => ({ value: t.closed, note: `of ${t.calls} calls` }) },
  closeRate: { topic: 'calls', title: 'Close rate', name: (v) => `${v}% of calls closed`, show: percent, read: (t) => rate(t.closed, t.calls) },
  handled: { topic: 'calls', title: 'Calls handled', name: (v) => `${v} calls handled`, show: tidy, read: (t) => ({ value: t.calls, note: 'calls' }) },
  callbacks: { topic: 'callbacks', title: 'Call backs made', name: (v) => `${v} call backs made`, show: tidy, read: (t) => ({ value: t.made, note: `of ${t.due} due` }) },
  callbackRate: { topic: 'callbacks', title: 'Share of call backs made', name: (v) => `${v}% of call backs made`, show: percent, read: (t) => rate(t.made, t.due) },
  missed: { topic: 'callbacks', title: 'Call backs missed', name: (v) => `${v} missed call backs`, show: tidy, lowerIsBetter: true, read: (t) => ({ value: t.due - t.made, note: `of ${t.due} due` }) },
};

export function total(index, scope, person, from = scope.from, to = scope.to) {
  const list = index.data.days.filter((d) => d.person === person && d.date >= from && d.date <= to && inside(scope, d));
  if (!list.length) return null;
  return list.reduce((s, d) => ({ calls: s.calls + d.calls, closed: s.closed + d.closed, due: s.due + d.due, made: s.made + d.made }), { calls: 0, closed: 0, due: 0, made: 0 });
}
// Whole weeks, named by their Friday. A scope without a Friday uses the week around it.
export function weeksIn(index, scope) {
  const list = index.data.weeks.filter((d) => d >= scope.from && d <= scope.to);
  return list.length ? list : index.data.weeks.filter((d) => d >= scope.from).slice(0, 1).filter((d) => weekStart(d) <= scope.to);
}
export const byWeek = (index, scope, person) => weeksIn(index, scope).flatMap((friday) => {
  const t = total(index, { ...scope, from: weekStart(friday), to: friday }, person);
  return t ? [{ friday, t }] : [];
});

export function metricOf(text) {
  const w = content(text), has = (re) => w.some((x) => re.test(x));
  const share = /%|\b(rate|percent|percentage|share)\b/i.test(text);
  if (has(/^callbacks?$/)) return /\b(miss\w*|forgot\w*|late|not made|outstanding)\b/i.test(text) ? 'missed' : share ? 'callbackRate' : 'callbacks';
  if (/\bclose rate\b/i.test(text)) return 'closeRate';
  if (!has(/^(calls?|resolution)$/)) return null;
  if (share) return 'closeRate';
  return /\b(clos\w+|resolv\w+)\b/i.test(text) ? 'closed' : 'handled';
}

const UP = /\b(improv\w*|progress\w*|better|growing|grown)\b/, DOWN = /\b(declin\w*|slipping|slipped|dropp?\w*|worse|worsening|falling|fell|struggl\w*)\b/;
const MOST = /\b(most|highest|best|top|strongest|more)\b/, LEAST = /\b(least|fewest|lowest|worst|weakest|bottom|fewer)\b/;
// Words that a question about figures may hold. Any other word is a topic, and the search answers it.
const PLAIN = new RegExp(`^(${[UP, DOWN, MOST, LEAST].map((r) => r.source).join('|')}|calls?|callbacks?|clos\\w+|resol\\w+|handl\\w+|took|taken|rate|percent\\w*|share|many|much|number|total|miss\\w*|made|make|answer\\w*|average|trend|compare\\w*|june|july|last|latest|recent|month|each|every|everyone|everybody|has|activity|figures|numbers|\\d+)$`);

const rows = (index, scope, metric, order) => scope.people.flatMap((person) => {
  const t = total(index, scope, person), f = t && METRICS[metric].read(t);
  const last = byWeek(index, scope, person).at(-1);
  return f ? [{ person, name: index.names[person], href: last && `#week-${person}-${last.friday}`, value: f.value, actual: METRICS[metric].show(f.value), note: f.note }] : [];
}).sort((a, b) => (order === 'up' ? a.value - b.value : b.value - a.value));

export function movement(index, scope, person, metric = 'closeRate') {
  const list = byWeek(index, scope, person).map((w) => ({ ...w, f: METRICS[metric].read(w.t) })).filter((w) => w.f);
  return list.length > 1 ? { first: list[0], last: list.at(-1), change: list.at(-1).f.value - list[0].f.value } : null;
}
export function profile(index, scope, person) {
  const t = total(index, scope, person);
  if (!t) return '';
  const m = movement(index, scope, person);
  const show = (w) => percent(w.f.value);
  return `${index.names[person]} closed ${t.closed} of ${t.calls} calls and made ${t.made} of ${t.due} call backs.`
    + (m ? ` The close rate went from ${show(m.first)} in the week ending ${niceDate(m.first.friday)} to ${show(m.last)} in the week ending ${niceDate(m.last.friday)}.` : '');
}

export function figureAnswer(index, question, scope) {
  const q = question.toLowerCase().replace(/['’]s\b/g, '');
  const say = (text, groups = []) => ({ kind: 'numbers', text, groups, cited: [] });
  if (/\b(why|how come|reason|cause)\b/.test(q)) return null;
  if (/\b(scor(e|es|ing)|ratings?)\b/.test(q)) return { kind: 'declined', text: 'Zevian works from activity and keeps no scores. Ask about closed calls, close rate or call backs.', cited: [] };
  const names = new Set([...index.data.people.flatMap((p) => p.name.toLowerCase().split(' ')), ...MONTHS.map((m) => m.toLowerCase())]);
  const words = content(q).filter((w) => !names.has(w));
  if (!words.length || words.some((w) => !PLAIN.test(w))) return null;
  const asked = metricOf(q), up = UP.test(q), down = DOWN.test(q);
  if (!asked && !up && !down) return null;
  if (!scope.people.some((p) => total(index, scope, p))) {
    return { kind: 'declined', text: scope.tools.includes('hubspot') ? 'There is no HubSpot activity for these people and dates.' : 'HubSpot is turned off in Tools, so there are no call figures to count.', cited: [] };
  }

  if (up || down) {
    const metric = asked === 'missed' ? 'callbackRate' : ['closed', 'handled', null].includes(asked) ? 'closeRate' : asked;
    const m = METRICS[metric], name = metric === 'closeRate' ? 'close rate' : 'share of call backs made';
    const list = scope.people.flatMap((p) => { const x = movement(index, scope, p, metric); return x ? [{ p, ...x }] : []; }).sort((a, b) => (up ? b.change - a.change : a.change - b.change));
    if (!list.length) return say('One week of activity cannot show a change. Choose a longer period.');
    const moved = scope.named.length ? list : list.filter((x) => (up ? x.change >= 3 : x.change <= -3));
    if (!moved.length) return say(`Nobody's ${name} moved ${up ? 'up' : 'down'} by 3 points or more.`);
    const [x] = moved;
    const word = x.change >= 3 ? 'rose' : x.change <= -3 ? 'fell' : 'held steady';
    return say(`${index.names[x.p]}'s ${name} ${word}${!scope.named.length && moved.length > 1 ? ' the most' : ''}, from ${m.show(x.first.f.value)} in the week ending ${niceDate(x.first.friday)} to ${m.show(x.last.f.value)} in the week ending ${niceDate(x.last.friday)}.`,
      [{ measure: metric, title: `${m.title}, first week to last week`, rows: moved.map((y) => ({ person: y.p, name: index.names[y.p], href: `#week-${y.p}-${y.last.friday}`, value: y.last.f.value, actual: m.show(y.last.f.value), note: `from ${m.show(y.first.f.value)}`, status: `${y.change > 0 ? 'Up' : 'Down'} ${tidy(Math.abs(y.change))}` })) }]);
  }

  const m = METRICS[asked], least = LEAST.test(q), most = MOST.test(q);
  let list = rows(index, scope, asked, least ? 'up' : 'down');
  if (!list.length) return say('There is nothing to count for that in this period.');
  const group = (r) => [{ measure: asked, title: m.title, rows: r }];
  if (scope.named.length === 1) return say(`${list[0].name}: ${m.title.toLowerCase()}, ${list[0].actual}${list[0].note === 'calls' ? '' : ` (${list[0].note})`}.`, group(list));
  if (most || least) {
    const tied = list.filter((r) => r.value === list[0].value).map((r) => r.name);
    return say(`${tied.join(' and ')} ${tied.length > 1 ? 'have' : 'has'} the ${least ? 'lowest' : 'highest'} figure for ${m.title.toLowerCase()}: ${list[0].actual}.`, group(list));
  }
  if (asked === 'missed') {
    list = list.filter((r) => r.value > 0);
    if (!list.length) return say('Nobody missed a call back in this period.');
    return say(`${list.length} ${list.length === 1 ? 'person' : 'people'} missed call backs. ${list[0].name} missed the most, with ${list[0].actual}.`, group(list));
  }
  const all = scope.people.map((p) => total(index, scope, p)).filter(Boolean).reduce((s, t) => ({ calls: s.calls + t.calls, closed: s.closed + t.closed, due: s.due + t.due, made: s.made + t.made }));
  const f = m.read(all);
  return say(`The team's figure for ${m.title.toLowerCase()} is ${m.show(f.value)}${f.note === 'calls' ? '' : ` (${f.note})`}.`, group(list));
}
