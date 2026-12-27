// Writes public/data/founder.json, the sample company behind the founder demo on the home page.
// Usage: npm run sample
// Everything here is invented. No real person, customer, company or account is described.
import { writeSample } from './sample-file.mjs';

const org = 'Quillstack';
const people = [
  { id: 'ava', name: 'Ava Lindqvist', title: 'Head of sales' },
  { id: 'noah', name: 'Noah Adeyemi', title: 'Account executive' },
  { id: 'sofia', name: 'Sofia Reyes', title: 'Product lead' },
  { id: 'jonah', name: 'Jonah Park', title: 'Engineer' },
  { id: 'leila', name: 'Leila Aziz', title: 'Engineer' },
  { id: 'ben', name: 'Ben Carver', title: 'Customer success lead' },
];
const tools = [
  { id: 'hubspot', name: 'HubSpot', owner: 'founder', saves: 'Calls, notes and deals' },
  { id: 'gmail', name: 'Gmail', owner: 'team', saves: 'Summaries of customer and team emails' },
  { id: 'slack', name: 'Slack', owner: 'founder', saves: 'Summaries of team messages' },
  { id: 'linear', name: 'Linear', owner: 'founder', saves: 'Issues and their status' },
];

// HubSpot figures for each week, by its Friday: [live calls, meetings booked, deals won, follow ups due, follow ups made].
const weeks = ['2026-06-05', '2026-06-12', '2026-06-19', '2026-06-26', '2026-07-03', '2026-07-10'];
const figures = {
  ava: [[24, 6, 2, 8, 8], [26, 6, 1, 9, 9], [22, 5, 2, 8, 7], [25, 7, 2, 9, 9], [27, 7, 3, 8, 8], [26, 8, 2, 9, 9]],
  noah: [[38, 7, 1, 11, 10], [40, 7, 2, 12, 10], [36, 8, 1, 10, 9], [41, 6, 1, 12, 8], [39, 5, 1, 13, 7], [42, 5, 0, 12, 7]],
};

// [person, date, kind, contact, text]
const records = [
  ['ava', '2026-06-03', 'call', 'Mona Reid', 'First call with Brightwater Clinics. She runs invoices for 12 sites and wants one login for all staff.'],
  ['ava', '2026-06-04', 'email', 'Dana Wolfe', 'Promised Kestrel Studio an audit log by June 30. Dana signed the yearly plan the same day.'],
  ['ava', '2026-06-11', 'message', 'Sales channel', 'Asked the team to write every delivery date in HubSpot, because two customers were told different things.'],
  ['ava', '2026-06-23', 'call', 'Mona Reid', 'Promised Brightwater Clinics single sign on by July 31. It is the last condition before they sign.'],
  ['ava', '2026-07-02', 'email', 'Greg Nolan', 'Deal at risk. Pinecrest Hotels has a cheaper offer from Corvane and will choose by July 17.'],
  ['ava', '2026-07-09', 'message', 'Founder', 'Needs your decision: Pinecrest Hotels will sign this month for 15 percent off. The limit is 10 percent.'],

  ['noah', '2026-06-05', 'call', 'Erik Dahl', 'Halden Foods moves 900 invoices a month by hand. Booked a demo for the finance team.'],
  ['noah', '2026-06-16', 'email', 'Erik Dahl', 'Promised Halden Foods a CSV export by July 15. Erik will move all four offices once it works.'],
  ['noah', '2026-06-25', 'note', 'Follow up list', 'Four follow ups moved to next week. Too much time goes on questions about delivery dates.'],
  ['noah', '2026-07-01', 'call', 'Tom Vance', 'Promised Osprey Logistics invoices in Spanish by July 17. Tom has 30 drivers who read only Spanish.'],
  ['noah', '2026-07-07', 'email', 'Erik Dahl', 'Deal at risk. Halden Foods asked twice about the export date and will pause the rollout without an answer.'],
  ['noah', '2026-07-08', 'message', 'Product channel', 'Asked who owns invoices in Spanish. Nobody replied.'],

  ['sofia', '2026-06-08', 'message', 'Product channel', 'Delayed the mobile app to October. Only 3 of 41 customers asked for it, and 14 asked for exports.'],
  ['sofia', '2026-06-15', 'issue', 'Roadmap', 'Put exports, single sign on and bulk edit at the top of the July plan.'],
  ['sofia', '2026-06-24', 'message', 'Product channel', 'Customers asked for exports most in June, with 14 requests. Payment reminders came second, with 9.'],
  ['sofia', '2026-07-06', 'message', 'Product channel', 'The July plan is full. Any new customer date has to replace something.'],
  ['sofia', '2026-07-10', 'message', 'Founder', 'Needs your decision: move Leila to exports next week, or keep both engineers on single sign on.'],

  ['jonah', '2026-06-10', 'issue', 'Audit log', 'Started the audit log for Kestrel Studio. It records who changed each invoice.'],
  ['jonah', '2026-06-26', 'issue', 'Audit log', 'Shipped. The audit log is live for Kestrel Studio and every yearly plan.'],
  ['jonah', '2026-06-30', 'issue', 'Payment page', 'Shipped. The payment page now loads in one second, down from four.'],
  ['jonah', '2026-07-07', 'issue', 'Single sign on', 'Single sign on works with test accounts for Brightwater Clinics. The security check is booked for July 20.'],
  ['jonah', '2026-07-09', 'issue', 'Login emails', 'Shipped. Login emails now arrive within a minute. They were the top support complaint in June.'],

  ['leila', '2026-06-17', 'issue', 'CSV export', 'Started the CSV export for Halden Foods. The columns must match their accounting system.'],
  ['leila', '2026-06-29', 'issue', 'Invoice search', 'Shipped. Invoice search now finds a customer by tax number.'],
  ['leila', '2026-07-08', 'issue', 'CSV export', 'Blocked. The CSV export for Halden Foods is waiting for an API key from their accounting partner since July 2.'],
  ['leila', '2026-07-09', 'issue', 'Bulk edit', 'Moved bulk edit for Marlow Dental to July 22, because the export work took the week.'],
  ['leila', '2026-07-10', 'issue', 'Backup test', 'Blocked. The yearly backup test is waiting for access to the old server. Jonah has the login.'],

  ['ben', '2026-06-09', 'email', 'Priscilla Marlow', 'Marlow Dental edits 200 invoices one at a time each month. It takes her a full day.'],
  ['ben', '2026-06-18', 'email', 'Priscilla Marlow', 'Promised Marlow Dental bulk edit by July 8. She renews in August.'],
  ['ben', '2026-06-26', 'message', 'Support channel', 'Support had 31 tickets this week. 12 of them were about late login emails.'],
  ['ben', '2026-07-03', 'email', 'Yusuf Demir', 'Harbor Print cancelled. They waited three weeks for payment reminders and moved to Corvane.'],
  ['ben', '2026-07-08', 'email', 'Priscilla Marlow', 'She asked where bulk edit is. I have no new date to give her.'],
  ['ben', '2026-07-10', 'message', 'Support channel', 'Support had 17 tickets this week, down from 31. The login email complaints stopped.'],
];

// Each promise joins the record where it was made to the latest record of the work.
const promises = [
  { customer: 'Halden Foods', what: 'CSV export', phrase: 'a CSV export', due: '2026-07-15', made: 'noah-2026-06-16-1', work: 'leila-2026-07-08-1', status: 'Blocked' },
  { customer: 'Marlow Dental', what: 'Bulk edit', phrase: 'bulk edit', due: '2026-07-08', made: 'ben-2026-06-18-1', work: 'leila-2026-07-09-1', status: 'Late' },
  { customer: 'Osprey Logistics', what: 'Invoices in Spanish', phrase: 'invoices in Spanish', due: '2026-07-17', made: 'noah-2026-07-01-1', work: null, status: 'Not started' },
  { customer: 'Brightwater Clinics', what: 'Single sign on', phrase: 'single sign on', due: '2026-07-31', made: 'ava-2026-06-23-1', work: 'jonah-2026-07-07-1', status: 'On track' },
  { customer: 'Kestrel Studio', what: 'Audit log', phrase: 'an audit log', due: '2026-06-30', made: 'ava-2026-06-04-1', work: 'jonah-2026-06-26-1', status: 'Shipped' },
];

writeSample('founder.json', { org, people, tools, weeks, figures, records, promises, topics: 'promises, blocked work, customers or deals' });
