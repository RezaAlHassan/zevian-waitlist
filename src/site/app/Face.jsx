const COLORS = { priya: '#3451d1', daniel: '#8a3ffc', maya: '#0f766e', liam: '#b4530a', hana: '#be1d5d', omar: '#4b5563',
  ava: '#3451d1', noah: '#8a3ffc', sofia: '#be1d5d', jonah: '#0f766e', leila: '#b4530a', ben: '#4b5563' };
export const faceColor = (id) => COLORS[id] ?? '#4b5563';
export const initials = (name) => name.split(' ').map((n) => n[0]).join('');
export default function Face({ id, name }) {
  return <span className="face" style={{ background: faceColor(id) }} aria-hidden="true">{initials(name)}</span>;
}
