// Retrieval: scope filter, then keyword search (BM25) and vector search, joined by rank.
import { content, terms, stem, words, MONTHS } from './text.js';

function decode(b64) {
  if (typeof Buffer !== 'undefined') { const b = Buffer.from(b64, 'base64'); return new Int8Array(b.buffer, b.byteOffset, b.length); }
  return Int8Array.from(atob(b64), (c) => c.charCodeAt(0));
}
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const unit = (v) => { const n = Math.sqrt(dot(v, v)) || 1; return v.map((x) => x / n); };

export function buildIndex(data, vec) {
  const bytes = decode(vec.data);
  const row = new Map(vec.words.split(' ').map((w, i) => [w, i]));
  const cache = new Map();
  const wordVec = (w) => {
    if (!cache.has(w)) {
      const r = row.get(w);
      cache.set(w, r === undefined ? null : unit(Array.from(bytes.subarray(r * vec.dims, (r + 1) * vec.dims))));
    }
    return cache.get(w);
  };
  // Common words say little, so they weigh less in the average.
  const weight = (w) => { const p = 0.1 / ((vec.ranks[row.get(w)] ?? 14000) + 3); return 0.0005 / (0.0005 + p); };
  const mean = (text) => {
    const sum = new Array(vec.dims).fill(0);
    for (const w of content(text)) { const v = wordVec(w); if (v) { const k = weight(w); for (let i = 0; i < sum.length; i++) sum[i] += v[i] * k; } }
    return unit(sum);
  };

  const names = Object.fromEntries(data.people.map((p) => [p.id, p.name]));
  const toolNames = Object.fromEntries(data.tools.map((t) => [t.id, t.name]));
  const chunks = data.records.map((r) => ({ ...r, name: names[r.person], label: `${toolNames[r.tool]} ${r.kind}`, terms: terms(`${r.contact} ${r.text}`) }));

  // Remove what every chunk has in common, so the vectors show how chunks differ.
  const said = (c) => c.text.replace(/\b\w+: (?=“)/g, ''); // Speaker names in a transcript say nothing about the topic.
  const raw = chunks.map((c) => mean(said(c)));
  const centre = raw[0].map((_, i) => raw.reduce((s, v) => s + v[i], 0) / raw.length);
  const embed = (text) => unit(mean(text).map((x, i) => x - centre[i]));
  chunks.forEach((c) => { c.vector = embed(said(c)); });

  const df = new Map();
  chunks.forEach((c) => new Set(c.terms).forEach((t) => df.set(t, (df.get(t) ?? 0) + 1)));
  const idf = (t) => Math.log(1 + (chunks.length - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
  const avgLen = chunks.reduce((s, c) => s + c.terms.length, 0) / chunks.length;
  const vocab = [...new Set(chunks.flatMap((c) => content(c.text)))].filter(wordVec);
  return { data, toolNames, chunks, embed, wordVec, idf, df, avgLen, vocab, names };
}

export const weekStart = (friday) => new Date(Date.parse(friday) - 4 * 864e5).toISOString().slice(0, 10);

// Reads people and dates out of the question. It can narrow the chosen scope, never widen it.
export function resolveScope(index, question, scope) {
  const w = words(question.replace(/['’]s\b/g, ''));
  const named = index.data.people.filter((p) => p.name.toLowerCase().split(' ').some((n) => w.includes(n))).map((p) => p.id);
  const allowed = scope.people?.length ? scope.people : index.data.people.map((p) => p.id);
  let from = scope.from, to = scope.to;
  const fridays = index.data.weeks.filter((d) => d >= from && d <= to);
  const narrow = (a, b) => { from = a > from ? a : from; to = b < to ? b : to; };
  let dated = false;
  MONTHS.forEach((m, i) => {
    const at = w.indexOf(m.toLowerCase());
    if (at < 0 || (m === 'May' && !/\bMay\b/.test(question))) return;
    if (dated) { from = scope.from; to = scope.to; return; } // Two months named: keep the whole scope.
    dated = true;
    const mm = `2026-${String(i + 1).padStart(2, '0')}`;
    const day = [w[at + 1], w[at - 1]].map(Number).find((n) => n >= 1 && n <= 31);
    if (day) { const d = `${mm}-${String(day).padStart(2, '0')}`; narrow(d, d); } else narrow(`${mm}-01`, `${mm}-31`);
  });
  const week = (friday) => narrow(weekStart(friday), friday);
  if (!dated && fridays.length && /\b(this week|latest|most recent)\b/i.test(question)) week(fridays.at(-1));
  if (!dated && fridays.length > 1 && /\blast week\b/i.test(question)) week(fridays.at(-2));
  return { people: named.length ? named.filter((p) => allowed.includes(p)) : allowed, from, to, tools: scope.tools ?? index.data.tools.map((t) => t.id),
    named, outside: named.filter((p) => !allowed.includes(p)) };
}

// Works for records and for daily figures, which all come from HubSpot.
export const inside = (scope, x) => scope.people.includes(x.person) && x.date >= scope.from && x.date <= scope.to && (scope.tools?.includes(x.tool ?? 'hubspot') ?? true);

const nameWords = (index) => new Set([...index.data.people.flatMap((p) => p.name.toLowerCase().split(' ')), ...MONTHS.map((m) => m.toLowerCase())]);

export function search(index, question, scope, limit = 6) {
  const skip = nameWords(index);
  const plain = content(question.replace(/['’]s\b/g, '')).filter((w) => !skip.has(w) && !/^\d+$/.test(w));
  const query = plain.join(' ');
  const pool = index.chunks.filter((c) => inside(scope, c));
  if (!pool.length) return { hits: [], support: 0, together: 0, pool: 0 };

  // Support: does the evidence cover the words in the question, directly or through a close word?
  let have = 0, want = 0;
  for (const w of plain) {
    const known = index.df.has(stem(w));
    const v = index.wordVec(w);
    const closest = known || !v ? 0 : Math.max(...index.vocab.map((x) => dot(v, index.wordVec(x))));
    const near = known ? 1 : closest >= 0.72 ? closest : 0;
    const k = known ? Math.min(index.idf(stem(w)), 3) : 3;
    have += near * k; want += k;
  }
  const support = want ? have / want : 0;

  // Words found in more than one in five sections, such as "customer", cannot tell sections apart.
  // They count only when the question holds nothing rarer.
  const asked = [...new Set(terms(query))], rare = asked.filter((t) => (index.df.get(t) ?? 0) <= index.chunks.length / 5);
  const q = rare.some((t) => index.df.has(t)) ? rare : asked;
  // A name such as Corvane has no meaning to compare, so its records must hold the word itself.
  const byWord = plain.some((w) => index.df.has(stem(w)) && !index.wordVec(w));
  const qv = query ? index.embed(query) : null;
  const scored = pool.map((c) => {
    let keyword = 0, matched = 0;
    for (const t of q) {
      const tf = c.terms.filter((x) => x === t).length;
      if (tf) matched++;
      if (tf) keyword += index.idf(t) * (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * c.terms.length / index.avgLen));
    }
    return { chunk: c, keyword, matched, vector: qv ? dot(qv, c.vector) : 0 };
  });
  const rank = (key) => new Map([...scored].filter((s) => s[key] > 0).sort((a, b) => b[key] - a[key]).map((s, i) => [s, i + 1]));
  const byKeyword = rank('keyword'), byVector = rank('vector');
  scored.forEach((s) => {
    s.keywordRank = byKeyword.get(s) ?? null; s.vectorRank = byVector.get(s) ?? null;
    s.fused = (s.keywordRank ? 1 / (20 + s.keywordRank) : 0) + (s.vectorRank ? 1 / (20 + s.vectorRank) : 0);
  });
  // A rank alone says nothing about quality, so weak matches are cut against the best one.
  const topKeyword = Math.max(...scored.map((s) => s.keyword)) || 1;
  const topVector = Math.max(...scored.map((s) => s.vector)) || 1;
  scored.forEach((s) => { s.strength = (s.keyword / topKeyword + Math.max(0, s.vector) / topVector) / 2; });
  const hits = scored.filter((s) => s.fused > 0 && (!byWord || s.keyword > 0) && s.strength >= 0.4).sort((a, b) => b.fused - a.fused).slice(0, limit);
  return { hits, support, together: Math.max(...scored.map((s) => s.matched)), pool: pool.length };
}
