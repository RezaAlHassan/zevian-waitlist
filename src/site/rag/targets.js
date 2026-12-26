// Weekly targets, typed as plain sentences. They are optional. The actual figures come from HubSpot and are compared here in code.
import { resolveScope } from './retrieve.js';
import { byWeek, METRICS, weeksIn } from './figures.js';
import { niceDate, words, MONTHS } from './text.js';

const LIMIT = { booked: 1000, bookRate: 100, calls: 1000, won: 1000, closeRate: 100, followUps: 1000, followRate: 100 };
export const canTarget = (t) => LIMIT[t?.measure] && t.value > 0;
// What a "why" question about a target should look for.
export function targetTopic(question, saved) {
  if (!/\b(targets?|quotas?)\b/i.test(question)) return undefined;
  const topics = [...new Set(saved.map((t) => METRICS[t.measure].topic))];
  return topicOf(question) ?? (topics.length === 1 ? topics[0] : undefined);
}
export const targetName = (t) => METRICS[t.measure].name(t.value);

const EXAMPLE = 'Try “Each rep should book 10 meetings a week”.';
const NUMBER = /(\d+(?:\.\d+)?)\s*(%|percent\b)?/i;
const CUE = /\b(targets?|goals?|quotas?|should|must|needs?|aim|at least|minimum|expect\w*|weekly|(a|per|each|every) week)\b/i;
const QUESTION = /^\s*(who|what|which|why|how|when|did|does|do|is|are|was|were|has|have|can|could|show)\b|\?\s*$/i;
const CHANGE = /\b(set|add|change|update|raise|lower|make)\b.*\b(targets?|goals?|quotas?)\b/i;

function topicOf(text) {
  const w = words(text), has = (...list) => list.some((x) => w.includes(x));
  if (has('followup')) return 'followups';
  if (has('meeting', 'meetings', 'demo', 'demos', 'book', 'booked', 'booking')) return 'meetings';
  if (has('deal', 'deals', 'win', 'close')) return 'deals';
  return has('call', 'calls') ? 'calls' : null;
}
// Each topic has a count and a rate. Calls have a count only.
const MEASURE = { meetings: ['booked', 'bookRate'], deals: ['won', 'closeRate'], followups: ['followUps', 'followRate'], calls: ['calls'] };
const measureOf = (topic, percent) => MEASURE[topic][percent ? 1 : 0] ?? null;

// "10 meetings and 90% of follow ups" holds two targets. A piece without a number belongs to its neighbour.
function pieces(text) {
  const out = [];
  let held = '';
  for (const part of text.split(/[,;]|\band\b/i)) {
    if (NUMBER.test(part)) { out.push(`${held} ${part}`); held = ''; } else held += ` ${part} and`;
  }
  if (held && out.length) out[out.length - 1] += ` ${held}`;
  return out;
}

function readTargets(index, text, saved) {
  const found = [];
  let topic = null, people = [];
  for (const piece of pieces(text)) {
    const [, digits, percent] = piece.match(NUMBER);
    const named = resolveScope(index, piece, { people: [], from: '', to: '9999' }).named;
    if (named.length) people = named;
    else if (/\b(everyone|everybody|each|every|all|team)\b(?! week)/i.test(piece)) people = [];
    topic = topicOf(piece) ?? topic;
    const known = [...new Set(saved.map((t) => t.measure))];
    const measure = topic ? measureOf(topic, percent) : known.length === 1 ? known[0] : null;
    const value = Number(digits);
    if (!measure) return { error: `Targets work with live calls, meetings, deals and follow ups. ${EXAMPLE}` };
    if (!(value > 0 && value <= LIMIT[measure])) return { error: `A target for this must be above 0 and up to ${LIMIT[measure]}. ${EXAMPLE}` };
    for (const person of people.length ? people : [null]) found.push({ measure, value, person });
  }
  return { found };
}

// A new team target replaces every older target for that measure. A personal one replaces only that person's.
const merge = (saved, found) => found.reduce((list, t) => [...list.filter((x) => x.measure !== t.measure || (t.person && x.person !== t.person)), t], saved);

function compare(index, scope, targets) {
  const date = weeksIn(index, scope).at(-1);
  const groups = [...new Set(targets.map((t) => t.measure))].map((measure) => {
    const m = METRICS[measure];
    const rows = scope.people.flatMap((person) => {
      const target = targets.find((t) => t.measure === measure && t.person === person) ?? targets.find((t) => t.measure === measure && !t.person);
      if (!target) return [];
      const weeks = byWeek(index, scope, person).map((w) => ({ friday: w.friday, figure: m.read(w.t) })).filter((w) => w.figure);
      const figure = weeks.find((w) => w.friday === date)?.figure ?? null;
      return [{ person, name: index.names[person], href: figure && `#week-${person}-${date}`, value: figure?.value ?? null, target: target.value,
        actual: figure ? m.show(figure.value) : null, note: figure?.note ?? '',
        met: figure ? figure.value >= target.value : null, status: !figure ? '' : figure.value >= target.value ? 'Met' : `${m.show(target.value - figure.value)} short`,
        detail: `Target ${m.show(target.value)}. Met in ${weeks.filter((w) => w.figure.value >= target.value).length} of ${weeks.length} week${weeks.length === 1 ? '' : 's'}.` }];
    });
    const order = (r) => (r.met === false ? r.value / r.target : r.met ? 10 + r.value / r.target : 100);
    const team = targets.find((t) => t.measure === measure && !t.person);
    return { measure, title: rows.length && rows.every((r) => r.target === rows[0].target) ? `${m.name(rows[0].target)} a week` : team ? `${m.name(team.value)}, with personal targets` : `Personal targets for ${m.topic === 'followups' ? 'follow ups' : m.topic}`,
      rows: rows.sort((a, b) => order(a) - order(b)) };
  }).filter((g) => g.rows.length);
  return { date, groups };
}

const join = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
function sentence({ rows }) {
  const behind = rows.filter((r) => r.met === false), silent = rows.filter((r) => r.met === null);
  const counted = rows.length - silent.length;
  const parts = [];
  if (!counted) return 'There is no HubSpot activity for that week.';
  if (!behind.length) parts.push(counted === 1 ? `${rows.find((r) => r.met).name} met the target.` : `All ${counted} people met the target.`);
  else parts.push(`${join(behind.map((r) => `${r.name} (${r.actual})`))} ${behind.length === 1 ? 'is' : 'are'} behind target.`);
  if (silent.length) parts.push(`No activity from ${join(silent.map((r) => r.name))}.`);
  return parts.join(' ');
}

// Returns null when the message is not about targets, so the normal search can answer it.
export function targetTurn(index, message, chosen, saved = []) {
  const months = new RegExp(`\\b(${MONTHS.join('|')})\\s+\\d+|\\b\\d+\\s+(${MONTHS.join('|')})\\b`, 'gi');
  const text = message.replace(months, ' ').replace(/\b(\d+)\s+weeks?\b/gi, ' ');
  const about = /\b(targets?|goals?|quotas?)\b/i.test(text), question = QUESTION.test(text);
  if (/\b(why|how come)\b/i.test(text)) return null;
  const say = (reply, steps, extra) => ({ targets: saved, steps, settled: 'Checked your targets', answer: { kind: 'targets', text: reply, groups: [], cited: [] }, ...extra });

  if (about && !question && /\b(remove|delete|clear|cancel|drop|forget)\b/i.test(text)) {
    const topic = topicOf(text), people = resolveScope(index, message, chosen).named;
    const left = saved.filter((t) => (topic && METRICS[t.measure].topic !== topic) || (people.length && !people.includes(t.person)));
    const gone = saved.length - left.length;
    return say(gone ? `Removed ${gone} target${gone === 1 ? '' : 's'}.` : 'There was no matching target to remove.', ['Looked up your saved targets'], { targets: left, settled: 'Updated your targets' });
  }

  const setting = NUMBER.test(text) && CUE.test(text) && (!question || CHANGE.test(text)) && (about || topicOf(text));
  const asking = question ? about : about && !setting && /\b(behind|check|list|see|met|missed|hit|on track|against|compare|measure)\b/i.test(text);
  if (!setting && !asking) return null;

  let targets = saved, steps = [], show, lead = '';
  if (setting) {
    if (/\b(at most|no more than|under|below|less than|fewer than|maximum)\b/i.test(text)) return say(`Targets here are minimums. ${EXAMPLE}`, ['Read your target']);
    const { found, error } = readTargets(index, text, saved);
    if (error) return say(error, ['Read your target']);
    targets = merge(saved, found);
    show = targets.filter((t) => found.some((f) => f.measure === t.measure));
    const who = (t) => (t.person ? index.names[t.person] : 'everyone');
    steps.push(...found.map((t) => `Understood: ${targetName(t)} a week for ${who(t)}`), 'Saved the target');
    lead = `Target saved: ${join(found.map((t) => `${targetName(t)} a week for ${who(t)}`))}. `;
  } else {
    if (!saved.length) return say(`You have no targets yet. ${EXAMPLE}`, ['Looked up your saved targets']);
    const topic = topicOf(text);
    show = topic ? saved.filter((t) => METRICS[t.measure].topic === topic) : saved;
    if (!show.length) return say(`You have no target for that yet. You have ${join(saved.map(targetName))}.`, ['Looked up your saved targets']);
    steps.push(`Looked up ${show.length} saved target${show.length === 1 ? '' : 's'}`);
  }
  const scope = resolveScope(index, message, chosen);
  if (setting && show.every((t) => t.person)) scope.people = scope.people.filter((p) => show.some((t) => t.person === p));
  const { date, groups } = compare(index, scope, show);
  if (!date || !groups.length) return say(`${lead}There is no HubSpot activity to compare for these people and dates.`, steps, { targets });
  steps.push(`Added up ${index.data.weeks.filter((d) => d >= scope.from && d <= scope.to).length || 1} weeks of HubSpot activity`, `Compared the week ending ${niceDate(date)} with the target`);
  const summary = groups.map((g) => (groups.length > 1 ? `For ${g.title}: ` : '') + sentence(g)).join(' ');
  return { targets, steps, settled: setting ? 'Saved the target and compared the figures' : 'Compared the figures with your targets',
    answer: { kind: 'targets', text: `${lead}In the week ending ${niceDate(date)}: ${summary}`.replace(/: For/, ', for'), groups, cited: [] } };
}
