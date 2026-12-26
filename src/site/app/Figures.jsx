// One figure for each person. With a target, a line on the bar shows where it sits.
export default function Figures({ group }) {
  const top = Math.max(1, ...group.rows.flatMap((r) => [r.target ?? 0, r.value ?? 0])) * (group.rows.some((r) => r.target) ? 1.05 : 1);
  const at = (n) => `${(n / top) * 100}%`;
  return (
    <section className="figures" aria-label={group.title}>
      <h3>{group.title}</h3>
      <ul>
        {group.rows.map((r) => (
          <li key={r.person} data-met={r.met}>
            {r.href ? <a href={r.href}>{r.name}</a> : <span>{r.name}</span>}
            <div className="bar" data-met={r.met} aria-hidden="true"><i style={{ width: at(r.value ?? 0) }} />{r.target ? <b style={{ left: at(r.target) }} /> : null}</div>
            <span>{r.actual ? <>{r.actual} <span className="soft">{r.note}</span></> : <span className="soft">No activity</span>}</span>
            <span className="status">{r.status}</span>
            {r.detail ? <span className="detail">{r.detail}</span> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
