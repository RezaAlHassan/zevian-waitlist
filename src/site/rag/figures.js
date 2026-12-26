// Counts and rates from the daily HubSpot figures. Everything here is plain arithmetic, never the language model.
import { inside, weekStart } from './retrieve.js';
import { content, niceDate, MONTHS } from './text.js';

const tidy = (n) => String(Math.round(n * 10) / 10);
const percent = (v) => `${tidy(v)}%`;
const rate = (done, total) => (total ? { value: (done / total) * 100, note: `${done} of ${total}` } : null);

// read returns the figure for a set of daily totals, or null when there is nothing to count.
// noun fits after "75", and title heads a list.
export const METRICS = {
  booked: { topic: 'meetings', title: 'Meetings booked', name: (v) => `${v} meetings booked`, show: tidy, read: (t) => ({ value: t.booked, note: `from ${t.calls} live calls` }) },
  bookRate: { topic: 'meetings', title: 'Booking rate', name: (v) => `${v}% of live calls booked`, show: percent, read: (t) => rate(t.booked, t.calls) },
  calls: { topic: 'calls', title: 'Live calls', name: (v) => `${v} live calls`, show: tidy, read: (t) => ({ value: t.calls, note: '' }) },
  won: { topic: 'deals', title: 'Deals won', name: (v) => `${v} deals won`, show: tidy, read: (t) => ({ value: t.won, note: '' }) },
  closeRate: { topic: 'deals', title: 'Close rate', name: (v) => `${v}% of meetings won`, show: percent, read: (t) => rate(t.won, t.booked) },
  followUps: { topic: 'followups', title: 'Follow ups made', name: (v) => `${v} follow ups made`, show: tidy, read: (t) => ({ value: t.made, note: `of ${t.due} due` }) },
  followRate: { topic: 'followups', title: 'Share of follow ups made', name: (v) => `${v}% of follow ups made`, show: percent, read: (t) => rate(t.made, t.due) },
  missed: { topic: 'followups', title: 'Follow ups missed', name: (v) => `${v} missed follow ups`, show: tidy, read: (t) => ({ value: t.due - t.made, note: `of ${t.due} due` }) },
};
const isRate = (metric) => /Rate$/.test(metric);
const ZERO = { calls: 0, booked: 0, won: 0, due: 0, made: 0 };
const add = (list) => list.reduce((s, d) => Object.fromEntries(Object.keys(ZERO).map((k) => [k, s[k] + d[k]])), ZERO);

export function total(index, scope, person, from = scope.from, to = scope.to) {
  const list = index.data.days.filter((d) => d.person === person && d.date >= from && d.date <= to && inside(scope, d));
  if (!list.length) return null;
  return add(list);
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
  if (has(/^followups?$/)) return /\b(miss\w*|forgot\w*|late|not made|outstanding)\b/i.test(text) ? 'missed' : share ? 'followRate' : 'followUps';
  if (/\b(close|win) rate\b/i.test(text)) return 'closeRate';
  if (has(/^(meetings?|book\w*|demos?)$/)) return share ? 'bookRate' : 'booked';
  if (has(/^(deals?|won|wins?|clos\w+)$/)) return share ? 'closeRate' : 'won';
  return has(/^calls?$/) ? 'calls' : null;
}

const UP = /\b(improv\w*|progress\w*|better|growing|grown)\b/, DOWN = /\b(declin\w*|slipping|slipped|dropp?\w*|worse|worsening|falling|fell|struggl\w*)\b/;
const MOST = /\b(most|highest|best|top|strongest|more)\b/, LEAST = /\b(least|fewest|lowest|worst|weakest|bottom|fewer)\b/;
// Words that a question about figures may hold. Any other word is a topic, and the search answers it.
const PLAIN = new RegExp(`^(${[UP, DOWN, MOST, LEAST].map((r) => r.source).join('|')}|live|calls?|meetings?|book\\w*|demos?|deals?|won|wins?|clos\\w+|sales|followups?|took|taken|rate|percent\\w*|share|many|much|number|total|miss\\w*|made|make|average|trend|compare\\w*|june|july|last|latest|recent|month|each|every|everyone|everybody|has|activity|figures|numbers|\\d+)$`);

const rows = (index, scope, metric, order) => scope.people.flatMap((person) => {
  const t = total(index, scope, person), f = t && METRICS[metric].read(t);
  const last = byWeek(index, scope, person).at(-1);
  return f ? [{ person, name: index.names[person], href: last && `#week-${person}-${last.friday}`, value: f.value, actual: METRICS[metric].show(f.value), note: f.note }] : [];
}).sort((a, b) => (order === 'up' ? a.value - b.value : b.value - a.value));

export function movement(index, scope, person, metric = 'bookRate') {
  const list = byWeek(index, scope, person).map((w) => ({ ...w, f: METRICS[metric].read(w.t) })).filter((w) => w.f);
  return list.length > 1 ? { first: list[0], last: list.at(-1), change: list.at(-1).f.value - list[0].f.value } : null;
}
export function profile(index, scope, person) {
  const t = total(index, scope, person);
  if (!t) return '';
  const m = movement(index, scope, person);
  const show = (w) => percent(w.f.value);
  return `${index.names[person]} booked ${t.booked} meetings from ${t.calls} live calls, won ${t.won} deals and made ${t.made} of ${t.due} follow ups.`
    + (m ? ` The booking rate went from ${show(m.first)} in the week ending ${niceDate(m.first.friday)} to ${show(m.last)} in the week ending ${niceDate(m.last.friday)}.` : '');
}

export function figureAnswer(index, question, scope) {
  const q = question.toLowerCase().replace(/['’]s\b/g, '');
  const say = (text, groups = []) => ({ kind: 'numbers', text, groups, cited: [] });
  if (/\b(why|how come|reason|cause)\b/.test(q)) return null;
  if (/\b(scor(e|es|ing)|ratings?)\b/.test(q)) return { kind: 'declined', text: 'Zevian works from activity and keeps no scores. Ask about meetings booked, deals won or follow ups.', cited: [] };
  const names = new Set([...index.data.people.flatMap((p) => p.name.toLowerCase().split(' ')), ...MONTHS.map((m) => m.toLowerCase())]);
  const words = content(q).filter((w) => !names.has(w));
  if (!words.length || words.some((w) => !PLAIN.test(w))) return null;
  const asked = metricOf(q), up = UP.test(q), down = DOWN.test(q);
  if (!asked && !up && !down) return null;
  if (!scope.people.some((p) => total(index, scope, p))) {
    return { kind: 'declined', text: scope.tools.includes('hubspot') ? 'There is no HubSpot activity for these people and dates.' : 'HubSpot is turned off in Tools, so there are no sales figures to count.', cited: [] };
  }

  if (up || down) {
    const metric = ['missed', 'followUps'].includes(asked) ? 'followRate' : [null, 'booked'].includes(asked) ? 'bookRate' : asked;
    const m = METRICS[metric], name = m.title.toLowerCase(), least = isRate(metric) ? 3 : 1; // Points for a rate, whole numbers for a count.
    const list = scope.people.flatMap((p) => { const x = movement(index, scope, p, metric); return x ? [{ p, ...x }] : []; }).sort((a, b) => (up ? b.change - a.change : a.change - b.change));
    if (!list.length) return say('One week of activity cannot show a change. Choose a longer period.');
    const moved = scope.named.length ? list : list.filter((x) => (up ? x.change >= least : x.change <= -least));
    if (!moved.length) return say(`Nobody's ${name} moved ${up ? 'up' : 'down'}${isRate(metric) ? ' by 3 points or more' : ''}.`);
    const [x] = moved;
    const word = x.change >= least ? 'rose' : x.change <= -least ? 'fell' : 'held steady';
    return say(`${index.names[x.p]}'s ${name} ${word}${!scope.named.length && moved.length > 1 ? ' the most' : ''}, from ${m.show(x.first.f.value)} in the week ending ${niceDate(x.first.friday)} to ${m.show(x.last.f.value)} in the week ending ${niceDate(x.last.friday)}.`,
      [{ measure: metric, title: `${m.title}, first week to last week`, rows: moved.map((y) => ({ person: y.p, name: index.names[y.p], href: `#week-${y.p}-${y.last.friday}`, value: y.last.f.value, actual: m.show(y.last.f.value), note: `from ${m.show(y.first.f.value)}`, status: `${y.change > 0 ? 'Up' : 'Down'} ${tidy(Math.abs(y.change))}` })) }]);
  }

  const m = METRICS[asked], least = LEAST.test(q), most = MOST.test(q);
  let list = rows(index, scope, asked, least ? 'up' : 'down');
  if (!list.length) return say('There is nothing to count for that in this period.');
  const group = (r) => [{ measure: asked, title: m.title, rows: r }];
  if (scope.named.length === 1) return say(`${list[0].name}: ${m.title.toLowerCase()}, ${list[0].actual}${list[0].note && ` (${list[0].note})`}.`, group(list));
  if (most || least) {
    const tied = list.filter((r) => r.value === list[0].value).map((r) => r.name);
    return say(`${tied.join(' and ')} ${tied.length > 1 ? 'have' : 'has'} the ${least ? 'lowest' : 'highest'} figure for ${m.title.toLowerCase()}: ${list[0].actual}.`, group(list));
  }
  if (asked === 'missed') {
    list = list.filter((r) => r.value > 0);
    if (!list.length) return say('Nobody missed a follow up in this period.');
    return say(`${list.length} ${list.length === 1 ? 'person' : 'people'} missed follow ups. ${list[0].name} missed the most, with ${list[0].actual}.`, group(list));
  }
  const all = scope.people.map((p) => total(index, scope, p)).filter(Boolean);
  const f = m.read(add(all));
  return say(`The team's figure for ${m.title.toLowerCase()} is ${m.show(f.value)}${f.note && ` (${f.note})`}.`, group(list));
}
