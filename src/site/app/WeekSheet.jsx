import { useEffect, useRef } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { niceDate } from '../rag/text.js';
import { weekStart } from '../rag/retrieve.js';
import { total } from '../rag/figures.js';
import Face from './Face.jsx';
import ToolMark from './ToolMark.jsx';

// open is "record-<id>" or "week-<person>-<friday>". A record opens its week, with the record first.
function read(index, open) {
  if (!open) return null;
  const record = open.startsWith('record-') ? index.chunks.find((c) => c.id === open.slice(7)) : null;
  const [, person, date] = open.match(/^week-([a-z]+)-(\d{4}-\d{2}-\d{2})$/) ?? [];
  const who = record?.person ?? person, friday = record ? index.data.weeks.find((w) => w >= record.date) : date;
  if (!index.names[who] || !index.data.weeks.includes(friday)) return null;
  const from = weekStart(friday), list = index.chunks.filter((c) => c.person === who && c.date >= from && c.date <= friday && c !== record);
  return { who, from, friday, record, list, sum: total(index, { people: [who], from, to: friday }, who) };
}

const Item = ({ c, chosen }) => (
  <section data-cited={chosen || undefined}>
    <div className="section-head"><h3>{c.contact}</h3><span className="soft">{niceDate(c.date)}</span></div>
    <p>{c.text}</p>
    <p className="soft"><ToolMark id={c.tool} /> {c.kind}</p>
  </section>
);

export default function WeekSheet({ index, open, onClose }) {
  const ref = useRef(null);
  const week = read(index, open);
  const shown = Boolean(week);
  useEffect(() => {
    const d = ref.current;
    if (shown && !d.open) d.showModal();
    if (!shown && d.open) d.close();
  }, [shown]);
  return (
    <dialog ref={ref} className="sheet" aria-label="Activity" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {week ? (
        <div className="sheet-body">
          <div className="person">
            <Face id={week.who} name={index.names[week.who]} />
            <div><h2>{index.names[week.who]}</h2><p className="soft">{niceDate(week.from)} to {niceDate(week.friday)}</p></div>
            <button type="button" className="icon" onClick={onClose} aria-label="Close activity"><HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} /></button>
          </div>
          {week.record ? <Item c={week.record} chosen /> : null}
          {week.sum ? (
            <dl className="stats">
              <div><dt>Live calls</dt><dd>{week.sum.calls}</dd></div>
              <div><dt>Meetings booked</dt><dd>{week.sum.booked}</dd></div>
              <div><dt>Deals won</dt><dd>{week.sum.won}</dd></div>
              <div><dt>Follow ups</dt><dd>{week.sum.made} of {week.sum.due}</dd></div>
            </dl>
          ) : null}
          {week.list.length ? <h3>{week.record ? 'Also this week' : 'Saved from their tools'}</h3> : null}
          {week.list.map((c) => <Item key={c.id} c={c} />)}
          {!week.record && !week.list.length ? <p className="soft">No notes, emails or meetings were saved this week.</p> : null}
        </div>
      ) : null}
    </dialog>
  );
}
