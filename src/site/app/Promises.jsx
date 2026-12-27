import { niceDate } from '../rag/text.js';
import Face from './Face.jsx';
import ToolMark from './ToolMark.jsx';

const Step = ({ label, record }) => (
  <a href={`#record-${record.id}`}>
    <Face id={record.person} />
    <span className="soft">{label}</span>
    <span>{record.name} <ToolMark id={record.tool} /> <span className="soft">{niceDate(record.date)}</span></span>
  </a>
);

// One card for each promise: what was promised, where it was made and the latest work on it.
export default function Promises({ list }) {
  return (
    <ul className="promises">
      {list.map((p) => (
        <li key={p.customer}>
          <div className="promise-head"><h3>{p.customer}</h3><span className="status" data-open={p.open}>{p.status}</span></div>
          <p>{p.what} <span className="soft">due {niceDate(p.due)}</span></p>
          <div className="promise-steps">
            <Step label="Promised" record={p.made} />
            {p.work ? <Step label="Latest work" record={p.work} /> : <p><span className="soft">Latest work</span><span>None found</span></p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
