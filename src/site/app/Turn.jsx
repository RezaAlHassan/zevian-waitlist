import { motion } from 'motion/react';
import ThoughtLine from '../reactbits/ThoughtLine.jsx';
import SourceStack from '../reactbits/SourceStack.jsx';
import { niceDate } from '../rag/text.js';
import { rangeText } from './engine.js';
import Figures from './Figures.jsx';
import Promises from './Promises.jsx';
import ToolMark, { withMarks } from './ToolMark.jsx';
import Face, { faceColor, initials } from './Face.jsx';

const rise = (i = 0) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, delay: 0.12 + i * 0.07, ease: [0.23, 1, 0.32, 1] } });

function Marked({ text, mark }) {
  const at = mark && mark !== text ? text.indexOf(mark) : -1;
  if (at < 0) return text;
  return <>{text.slice(0, at)}<mark>{mark}</mark>{text.slice(at + mark.length)}</>;
}

// Turns [2] in a written answer into a link to that record.
function Written({ text, sources }) {
  return text.split(/(\[\d+(?:\s*,\s*\d+)*\])/).map((part, i) => {
    if (!/^\[\d/.test(part)) return part;
    return part.match(/\d+/g).map((n) => {
      const s = sources.find((x) => x.n === Number(n));
      return s ? <a key={`${i}-${n}`} className="cite" href={`#record-${s.id}`} aria-label={`Source ${n}`}>{n}</a> : null;
    });
  });
}

function heading(a) {
  if (a.kind !== 'quotes') return '';
  const people = new Set(a.quotes.map((q) => q.name)).size;
  return `${a.quotes.length} record${a.quotes.length === 1 ? '' : 's'} from ${people === 1 ? a.quotes[0].name : `${people} people`} match${a.quotes.length === 1 ? 'es' : ''} best.`;
}

export default function Turn({ index, turn, ideas, onAsk }) {
  const { answer: a, prep } = turn;
  const stack = a && !['quotes', 'promises'].includes(a.kind) ? [...new Set(a.cited)].map((id) => {
    const c = index.chunks.find((x) => x.id === id);
    return { publisher: c.name, title: `${c.label}, ${niceDate(c.date)}`, href: `#record-${id}`, excerpt: c.text, color: faceColor(c.person), icon: <span className="face-text">{initials(c.name)}</span> };
  }) : [];
  const ranked = prep && !prep.done && !prep.hits[0]?.rule ? prep.hits : [];

  return (
    <>
      <motion.p className="question" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{turn.question}</motion.p>
      <ThoughtLine label="Checking the tools" doneLabel={turn.settled} steps={turn.steps.map(withMarks)} working={turn.working} showTimer={false} color="#f5f5f5" glyphColor="#8ea2ff" fontSize={16} />
      {a ? (
        <div className="answer">
          <motion.p className="lead" {...rise()}>{a.kind === 'written' ? <Written text={a.text} sources={a.sources} /> : a.text || heading(a)}</motion.p>
          {a.groups?.map((g, i) => <motion.div key={g.measure} {...rise(i + 1)}><Figures group={g} /></motion.div>)}
          {a.promises?.length ? <motion.div {...rise(1)}><Promises list={a.promises} /></motion.div> : null}
          {a.quotes ? (
            <ul className="quotes">
              {a.quotes.map((q, i) => (
                <motion.li key={q.id} {...rise(i + 1)}>
                  <a href={`#record-${q.id}`}>
                    <Face id={q.person} name={q.name} />
                    <span className="quote-who"><strong>{q.name}</strong> <ToolMark id={q.tool} /> {q.kind}, {niceDate(q.date)}</span>
                    <span className="quote-open">Open record</span>
                    <span className="quote-text">{q.kind === 'transcript' ? null : <span className="soft">{q.contact}: </span>}<Marked text={q.text} mark={q.mark} /></span>
                  </a>
                </motion.li>
              ))}
            </ul>
          ) : null}
          {stack.length ? <motion.div {...rise(1)}><SourceStack key={stack.length} sources={stack} newTab={false} width={400} label={stack.length === 1 ? 'source' : 'sources'} surfaceColor="#19191b" color="#fafafa" style={{ justifyContent: 'flex-start' }} /></motion.div> : null}
          {ranked.length ? (
            <motion.details className="ranking" {...rise(3)}>
              <summary>How the {ranked.length} matches ranked</summary>
              <p>Period searched: {rangeText(prep.scope)}. Two searches run together and their rankings are combined.</p>
              <table>
                <thead><tr><th scope="col">Record</th><th scope="col">Words</th><th scope="col">Meaning</th></tr></thead>
                <tbody>
                  {ranked.map((h) => (
                    <tr key={h.chunk.id}>
                      <th scope="row"><a href={`#record-${h.chunk.id}`}>{h.chunk.name}, {niceDate(h.chunk.date)}</a><span><ToolMark id={h.chunk.tool} /> {h.chunk.kind}</span></th>
                      <td>{h.keywordRank ?? 'None'}</td><td>{h.vectorRank ?? 'None'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.details>
          ) : null}
          {ideas.length ? <motion.div className="ideas" {...rise(4)}>{ideas.map((q) => <button type="button" key={q} onClick={() => onAsk(q)}>{q}</button>)}</motion.div> : null}
        </div>
      ) : null}
    </>
  );
}
