// The logo of a connected tool. Its name stays in the alt text and on hover.
// Logos: SVG Logos by Gil Barbara (CC0) and Simple Icons (CC0). The marks belong to their owners.
const NAMES = { hubspot: 'HubSpot', aircall: 'Aircall', gmail: 'Gmail', calendar: 'Google Calendar', slack: 'Slack', linear: 'Linear' };
const any = Object.values(NAMES).join('|');
const RUN = new RegExp(`((?:${any})(?:(?:, | and )(?:${any}))*)`);

export default function ToolMark({ id }) {
  return <img className="tool" src={`/tools/${id}.svg`} alt={NAMES[id]} title={NAMES[id]} width="16" height="16" />;
}

// Shows a list such as "HubSpot, Aircall and Gmail" in a sentence as logos.
export function withMarks(text) {
  return text.split(RUN).map((part, i) => (i % 2 ? (
    <span className="tools-run" key={i}>{Object.keys(NAMES).filter((id) => part.includes(NAMES[id])).map((id) => <ToolMark key={id} id={id} />)}</span>
  ) : part));
}
