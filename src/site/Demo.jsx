import { useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, useReducedMotion } from 'motion/react';
import { UserIcon } from '@hugeicons/core-free-icons';
import PromptBar from './reactbits/PromptBar.jsx';
import Turn from './app/Turn.jsx';
import WeekSheet from './app/WeekSheet.jsx';
import { DEPTHS, followUps, loadIndex, periods, think } from './app/engine.js';
import { track } from './track.js';

const IDEAS = ['Who booked the most meetings?', "Why is Daniel's booking rate dropping?", 'Which deals are at risk?', 'Who improved the most?'];
const COMMANDS = [['meetings', 'Who booked the most meetings?'], ['deals', 'Who won the most deals?'], ['improved', 'Who improved the most?'], ['slipping', 'Who is slipping?'], ['followups', 'Who missed follow ups?']]
  .map(([key, send]) => ({ key, name: `/${key}`, description: send, send }));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sheetInHash = () => (/^#(record|week)-/.test(location.hash) ? location.hash.slice(1) : null);

// One question at a time. A new question replaces the last answer, so the page below stays close.
export default function Demo({ portal }) {
  const [index, setIndex] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(sheetInHash());
  const [turn, setTurn] = useState(null);
  const run = useRef(0);
  const result = useRef(null);
  const reduce = useReducedMotion();
  const busy = Boolean(turn?.working);

  useEffect(() => { loadIndex().then(setIndex, () => setFailed(true)); }, []);
  useEffect(() => {
    const read = () => setOpen(sheetInHash());
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  useEffect(() => {
    if (turn?.answer) result.current?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }, [turn?.answer, reduce]);

  const period = useMemo(() => (index ? periods(index) : []), [index]);
  const people = useMemo(() => index?.data.people.map((p) => ({ key: p.id, name: p.name, description: p.title, icon: UserIcon })) ?? [], [index]);

  async function ask(question, { model, effort } = {}, from = 'typed') {
    if (!index || busy) return;
    track('ask_question', { from });
    dispatchEvent(new Event('zevian:ask')); // The lights in the background answer with a ripple.
    const id = ++run.current;
    const used = { period: model ?? period[0], effort: effort ?? 'Standard read' };
    const { prep, steps, settled, answer } = think(index, question, used.period, used.effort, index.data.tools.map((t) => t.id));
    const base = { id, question, used, steps: [], working: true };
    setTurn(base);
    // The search takes a few milliseconds. Steps appear one by one so they can be read.
    for (let i = 1; i <= steps.length; i++) {
      if (run.current !== id) return;
      setTurn({ ...base, steps: steps.slice(0, i) });
      await wait(reduce ? 0 : 280);
    }
    const reply = await answer;
    if (run.current === id) setTurn({ ...base, steps, prep, settled, answer: reply, working: false });
  }
  function stop() { run.current++; setTurn(null); }
  function close() {
    setOpen(null);
    // Clears the address without jumping to the top of the page.
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* The sheet still closes. */ }
  }

  return (
    <MotionConfig reducedMotion="user">
      {portal(
        <>
          {failed ? <p role="alert">The sample could not be loaded. Refresh the page to try again.</p> : null}
          {index ? (
            <PromptBar placeholder="Ask about the sample sales team" inputLabel="Your question" plusLabel="Choose a person" modelLabel="Choose weeks" effortLabel="Choose how much to read"
              sources={people} commands={COMMANDS} models={period} efforts={Object.keys(DEPTHS)} defaultEffort="Standard read"
              busy={busy} onSend={ask} onStop={stop} width={800} sparkColor="#4f6dff" autoFocus={false} />
          ) : failed ? null : <div className="demo-wait" role="status">Loading the sample sales team</div>}
          {turn ? (
            <div className="result" ref={result} key={turn.id} aria-live="polite">
              <Turn index={index} turn={turn} ideas={turn.answer ? followUps(index, turn.question, turn) : []} onAsk={(q) => ask(q, { model: turn.used.period, effort: turn.used.effort }, 'follow_up')} />
            </div>
          ) : null}
        </>, 'demo')}
      {portal(IDEAS.map((q) => <button type="button" key={q} disabled={!index || busy} onClick={() => ask(q, {}, 'suggestion')}>{q}</button>), 'ask-row')}
      {index ? portal(<Days data={index.data} />, 'days') : null}
      {index ? portal(<WeekSheet index={index} open={open} onClose={close} />, 'sheet') : null}
    </MotionConfig>
  );
}

// The sample itself: one square per person per day, brighter after more live calls.
function Days({ data }) {
  const dates = [...new Set(data.days.map((d) => d.date))].sort();
  const all = data.days.map((d) => d.calls), low = Math.min(...all), high = Math.max(...all);
  return (
    <div className="days" role="img" aria-label="Live calls each day for six reps over six weeks">
      {data.people.map((p) => (
        <div key={p.id}>
          <span>{p.name.split(' ')[0]}</span>
          {dates.map((date) => { const d = data.days.find((x) => x.person === p.id && x.date === date); return <i key={date} style={{ opacity: d ? 0.15 + 0.85 * ((d.calls - low) / (high - low || 1)) ** 1.5 : 0.05 }} />; })}
        </div>
      ))}
    </div>
  );
}
