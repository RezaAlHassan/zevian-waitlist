// Tool picker and early access form.
// Signups go to Web3Forms, with the same public access key as the older waitlist form.
import { track } from './track.js';

const KEY = '73e81c20-e404-4263-a816-b37dfe988984';
const GROUPS = {
  Messages: ['Slack', 'Microsoft Teams', 'Gmail', 'Outlook'],
  Customers: ['HubSpot', 'Salesforce', 'Zendesk', 'Intercom'],
  Meetings: ['Google Calendar', 'Google Meet', 'Zoom', 'Fireflies'],
  Work: ['Jira', 'Notion', 'Asana', 'GitHub'],
};
const TICK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>';

const picker = document.getElementById('picker');
const form = document.getElementById('access-form');
const note = document.getElementById('form-note');
picker.innerHTML = Object.entries(GROUPS).map(([group, tools]) => `<div class="group" role="group" aria-label="${group}"><h3>${group}</h3><div>${tools.map((t) => `<button class="pick" type="button" aria-pressed="false" data-tool="${t}">${t}${TICK}</button>`).join('')}</div></div>`).join('');

picker.addEventListener('click', (e) => {
  const b = e.target.closest('.pick');
  if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on);
  if (on) track('pick_tool', { tool: b.dataset.tool });
});

const say = (text, state) => { note.textContent = text; note.dataset.state = state; };

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = form.querySelector('[type=submit]');
  const tools = [...picker.querySelectorAll('[aria-pressed=true]')].map((b) => b.dataset.tool);
  const { email, size, other } = Object.fromEntries(new FormData(form));
  button.disabled = true;
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ access_key: KEY, subject: 'Zevian early access', email, team_size: size, tools: tools.join(', '), other_tool: other }),
    });
    if (!res.ok) throw new Error(res.status);
    track('early_access', { team_size: size, tools: tools.length });
    form.reset();
    picker.querySelectorAll('.pick').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    say('You are on the list. We email you when your tools are ready to connect.', 'sent');
  } catch { say('That did not send. Check your connection and try again.', 'failed'); }
  button.disabled = false;
});
