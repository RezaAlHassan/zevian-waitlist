// Turns a hand written sample into the data file that a demo loads.
import { writeFileSync } from 'node:fs';

const TOOL = { call: 'hubspot', note: 'hubspot', transcript: 'aircall', email: 'gmail', meeting: 'calendar', message: 'slack', issue: 'linear' };
const dayBefore = (friday, back) => new Date(Date.parse(friday) - back * 864e5).toISOString().slice(0, 10);
const part = (total, i) => Math.floor((total * (i + 1)) / 5) - Math.floor((total * i) / 5);

export function writeSample(file, { org, people, tools, weeks, figures, records, ...rest }) {
  const days = people.flatMap((p) => weeks.flatMap((friday, w) => {
    const week = figures[p.id]?.[w];
    if (!week) return [];
    return [0, 1, 2, 3, 4].map((i) => {
      const [calls, booked, won, due, made] = week.map((n) => part(n, i));
      return { person: p.id, date: dayBefore(friday, 4 - i), calls, booked, won, due, made };
    });
  }));

  const seen = {};
  const out = records.map(([person, date, kind, contact, text]) => {
    const key = `${person}-${date}`;
    seen[key] = (seen[key] ?? 0) + 1;
    return { id: `${key}-${seen[key]}`, person, date, tool: TOOL[kind], kind, contact, text };
  });

  writeFileSync(new URL(`../public/data/${file}`, import.meta.url), JSON.stringify({ org, people, tools, weeks, days, records: out, ...rest }));
  console.log(`${file}: ${out.length} records and ${days.length} days written`);
}
