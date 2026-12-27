// Tool search and early access form.
// Signups go to Web3Forms, with the same public access key as the older waitlist form.
import { track } from './track.js';
import { view } from './views.js';

const KEY = '73e81c20-e404-4263-a816-b37dfe988984';
// Suggestions, shown once someone types. Visitors can add any other name.
const TOOLS = [...view.tools, 'HubSpot', 'Salesforce', 'Pipedrive', 'Gmail', 'Outlook', 'Google Calendar', 'Slack', 'Zoom', 'Google Meet', 'Microsoft Teams', 'Aircall', 'Dialpad', 'RingCentral', 'JustCall', 'CloudTalk', 'Gong', 'Chorus', 'Fireflies',
  'Apollo', 'Outreach', 'Salesloft', 'Instantly', 'Close', 'Freshsales', 'Zoho CRM', 'Attio', 'Copper', 'Microsoft Dynamics', 'LinkedIn Sales Navigator', 'Calendly', 'Google Sheets', 'Notion', 'Intercom', 'WhatsApp'];
const SHOWN = 6, MOST = 20;

const form = document.getElementById('access-form');
const note = document.getElementById('form-note');
const box = document.getElementById('tools-box');
const input = document.getElementById('tools');
const list = document.getElementById('tools-list');
const live = document.getElementById('tools-live');
let picked = [], options = [], active = -1;

const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const clean = (text) => text.trim().replace(/\s+/g, ' ');

function match(text) {
  if (!text) return [];
  const left = TOOLS.filter((t) => !picked.some((p) => same(p, t))), q = text.toLowerCase();
  const starts = (t) => t.toLowerCase().split(' ').some((w) => w.startsWith(q)) || t.toLowerCase().startsWith(q);
  const found = [...left.filter(starts), ...left.filter((t) => !starts(t) && t.toLowerCase().includes(q))];
  const out = found.slice(0, SHOWN).map((name) => ({ name, label: name }));
  if (![...TOOLS, ...picked].some((t) => same(t, text))) out.push({ name: text, label: `Add “${text}”` });
  return out;
}
function close() {
  list.hidden = true; active = -1;
  input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
}
function point(i) {
  active = i;
  [...list.children].forEach((li, n) => li.setAttribute('aria-selected', n === i));
  if (i < 0) input.removeAttribute('aria-activedescendant'); else input.setAttribute('aria-activedescendant', `tool-${i}`);
}
function open() {
  const text = clean(input.value);
  options = match(text);
  if (!options.length || picked.length >= MOST) { close(); return; }
  list.replaceChildren(...options.map(({ label }, i) => Object.assign(document.createElement('li'), { id: `tool-${i}`, role: 'option', textContent: label })));
  list.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  point(0); // Enter takes the first match.
}
function draw() {
  box.querySelectorAll('.chosen').forEach((b) => b.remove());
  input.before(...picked.map((name) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'chosen', textContent: name });
    b.setAttribute('aria-label', `Remove ${name}`);
    b.addEventListener('click', () => { picked = picked.filter((p) => p !== name); draw(); live.textContent = `${name} removed`; input.focus(); });
    return b;
  }));
  input.placeholder = picked.length ? 'Add another' : 'Search or type a tool';
}
function add(text) {
  const typed = clean(text), name = TOOLS.find((t) => same(t, typed)) ?? typed;
  input.value = '';
  if (!name || picked.length >= MOST || picked.some((p) => same(p, name))) return;
  picked.push(name);
  // A typed name goes to the form only. Analytics gets the word "other".
  track('pick_tool', { view: view.id, tool: TOOLS.includes(name) ? name : 'other' });
  live.textContent = `${name} added`;
  draw();
}

input.addEventListener('focus', open);
input.addEventListener('click', open);
input.addEventListener('input', () => {
  // A comma ends a name, so a pasted list works too.
  if (input.value.includes(',')) { const parts = input.value.split(','), rest = parts.pop(); parts.forEach(add); input.value = rest.trimStart(); }
  open();
});
input.addEventListener('blur', close);
input.addEventListener('keydown', (e) => {
  if (e.isComposing) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (list.hidden) open();
    const n = list.hidden ? 0 : options.length;
    if (n) point(e.key === 'ArrowDown' ? (active + 1) % n : (active <= 0 ? n : active) - 1);
  } else if (e.key === 'Enter') {
    e.preventDefault(); // Enter picks a tool here. The button sends the form.
    const name = !list.hidden && active >= 0 ? options[active].name : input.value;
    if (clean(name)) { add(name); open(); }
  } else if (e.key === 'Escape') close();
  else if (e.key === 'Backspace' && !input.value && picked.length) { live.textContent = `${picked.pop()} removed`; draw(); open(); }
});
list.addEventListener('pointerdown', (e) => e.preventDefault()); // Keeps the cursor in the field.
list.addEventListener('click', (e) => {
  const i = [...list.children].indexOf(e.target.closest('li'));
  if (i >= 0) { add(options[i].name); open(); }
});
box.addEventListener('click', (e) => { if (e.target === box) input.focus(); });

const say = (text, state) => { note.textContent = text; note.dataset.state = state; };

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  add(input.value); // Keeps a name that was typed and left in the field.
  close();
  const button = form.querySelector('[type=submit]');
  const { email, size, role, workplace } = Object.fromEntries(new FormData(form));
  button.disabled = true;
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ access_key: KEY, subject: view.subject, page: view.id, email, team_size: size, role, workplace, tools: picked.join(', ') }),
    });
    if (!res.ok) throw new Error(res.status);
    track('early_access', { view: view.id, team_size: size, tools: picked.length });
    form.reset();
    picked = [];
    draw();
    say('You are on the list. We email you when your tools are ready to connect.', 'sent');
  } catch { say('That did not send. Check your connection and try again.', 'failed'); }
  button.disabled = false;
});
