// Writes public/data/activity.json, the sample sales team behind the demo.
// Usage: npm run sample
// Everything here is invented. No real person, prospect, company or account is described.
import { writeFileSync } from 'node:fs';

const org = 'Fenwick Scheduling';
const people = [
  { id: 'priya', name: 'Priya Nair', title: 'Senior account executive' },
  { id: 'daniel', name: 'Daniel Osei', title: 'Account executive' },
  { id: 'maya', name: 'Maya Torres', title: 'Account executive, joined May 2026' },
  { id: 'liam', name: 'Liam Walsh', title: 'Account executive' },
  { id: 'hana', name: 'Hana Sato', title: 'Senior account executive' },
  { id: 'omar', name: 'Omar Haddad', title: 'Account executive' },
];
const tools = [
  { id: 'hubspot', name: 'HubSpot', owner: 'manager', saves: 'Calls, notes, deals and follow ups' },
  { id: 'aircall', name: 'Aircall', owner: 'manager', saves: 'Call transcripts and short quotes' },
  { id: 'gmail', name: 'Gmail', owner: 'reps', saves: 'Summaries of prospect and team emails' },
  { id: 'calendar', name: 'Google Calendar', owner: 'reps', saves: 'Meetings and their notes' },
];

// HubSpot figures for each week, by its Friday: [live calls, meetings booked, deals won, follow ups due, follow ups made].
const weeks = ['2026-06-05', '2026-06-12', '2026-06-19', '2026-06-26', '2026-07-03', '2026-07-10'];
const figures = {
  priya: [[62, 11, 3, 14, 14], [64, 12, 2, 12, 12], [51, 8, 2, 23, 23], [63, 12, 3, 13, 13], [66, 13, 4, 11, 11], [65, 13, 3, 12, 12]],
  daniel: [[60, 10, 2, 12, 11], [61, 9, 2, 12, 9], [54, 6, 1, 13, 6], [57, 5, 1, 12, 5], [56, 4, 0, 12, 5], [58, 4, 1, 11, 6]],
  maya: [[45, 3, 0, 9, 5], [48, 4, 0, 8, 6], [43, 4, 1, 6, 6], [52, 7, 1, 8, 8], [55, 9, 2, 9, 9], [57, 10, 2, 10, 10]],
  liam: [[60, 8, 1, 9, 7], [61, 8, 2, 9, 7], [53, 7, 1, 8, 6], [60, 8, 1, 9, 7], [62, 9, 2, 7, 6], [62, 9, 1, 9, 8]],
  hana: [[50, 9, 3, 8, 8], [52, 10, 4, 9, 9], [46, 8, 3, 10, 9], null, [52, 10, 5, 11, 10], [53, 10, 4, 9, 9]],
  omar: [[56, 6, 1, 12, 8], [57, 7, 1, 12, 9], [52, 6, 1, 15, 14], [59, 9, 2, 11, 11], [60, 10, 2, 12, 12], [61, 10, 2, 10, 10]],
};

// [person, date, kind, contact, text]
const records = [
  ['priya', '2026-06-02', 'call', 'Greta Lund', 'Third call with her. She plans shifts by hand for 40 people and it takes two days a month. Booked a demo for Thursday.'],
  ['priya', '2026-06-04', 'meeting', 'Greta Lund', 'Demo. Showed her own shift plan on screen. She asked for a contract the same afternoon.'],
  ['priya', '2026-06-09', 'email', 'Team', 'Shared a short checklist for first calls, because the same three questions decide most deals.'],
  ['priya', '2026-06-10', 'transcript', 'Nadia Frost', 'Nadia: “Corvane is cheaper.” Priya: “What does an empty shift cost you?” Nadia: “About $200 each time.” She chose us.'],
  ['priya', '2026-06-11', 'call', 'Owen Pike', 'Said the price was too high. Moved him to the smaller plan and he signed.'],
  ['priya', '2026-06-17', 'call', 'Rosa Klein', 'The demo site went down in the middle of her demo. Apologised, walked her through it on slides and booked a second demo.'],
  ['priya', '2026-06-18', 'note', 'Outage list', 'Followed up with all 23 prospects whose demo was cancelled by the outage. Finished by Thursday noon.'],
  ['priya', '2026-06-23', 'call', 'Ivan Marsh', 'Expected the old price of $6 a person. Explained the change to $8 in plain words and offered a yearly plan.'],
  ['priya', '2026-06-25', 'email', 'Sales manager', 'Counted 17 calls about the new price this week. Suggested a one page guide so everyone gives the same answer.'],
  ['priya', '2026-06-30', 'meeting', 'Maya Torres', 'Shadowing session. Maya listened to two price objections, then took the third call herself.'],
  ['priya', '2026-07-02', 'email', 'Sales manager', 'Finished the price guide early. Warned that Corvane is offering three free months to our prospects.'],
  ['priya', '2026-07-07', 'transcript', 'Rosa Klein', 'Deal at risk. Rosa: “Our finance lead prefers Corvane.” Priya: “Can we all talk on Friday?” Rosa agreed.'],
  ['priya', '2026-07-09', 'note', 'Price guide', 'Added four questions that came up after the price guide went live.'],

  ['daniel', '2026-06-03', 'call', 'Peter Holm', 'Good first call. He has 60 staff and his current plan ends in August. Booked a demo.'],
  ['daniel', '2026-06-04', 'call', 'Lucy Dean', 'Asked how long the setup takes. Answered it alone and booked a demo.'],
  ['daniel', '2026-06-09', 'call', 'Marc Ruiz', 'Asked for a discount. Unsure about the rules, so said I would check. The call ended without a next step.'],
  ['daniel', '2026-06-12', 'note', 'Follow up list', 'Three follow ups not made today. Moved them to next week.'],
  ['daniel', '2026-06-16', 'transcript', 'Ines Weber', 'Ines: “You have not asked what we need.” Daniel went straight into the pitch. No meeting booked.'],
  ['daniel', '2026-06-18', 'note', 'Deal notes', 'Several deals only say "had a call". Need to go back and add the next step.'],
  ['daniel', '2026-06-19', 'email', 'Hana Sato', 'Asked Hana to take over 6 price calls this week. Wanted to know how she answers the discount question.'],
  ['daniel', '2026-06-24', 'transcript', 'Carla Voss', 'Daniel quoted the old price. Carla: “What does it cost?” Daniel: “It is $6 a person.” The price is now $8.'],
  ['daniel', '2026-06-26', 'note', 'Follow up list', 'Missed 7 follow ups. No good system for tracking them, and they slip when the day gets busy.'],
  ['daniel', '2026-07-01', 'transcript', 'Peter Holm', 'Deal at risk. Peter: “Why do you cost more than Corvane?” Daniel had no clear answer: “I am not sure. I will check.”'],
  ['daniel', '2026-07-02', 'email', 'Sales manager', 'Asked for training on price objections. Keeps guessing, and 9 calls this week ended when price came up.'],
  ['daniel', '2026-07-07', 'call', 'Sara Lind', 'Asked Hana how to answer the discount question first, then booked the demo.'],
  ['daniel', '2026-07-08', 'meeting', 'Sales manager', 'One to one. Agreed that follow ups need reminders in HubSpot, because the paper list is not working.'],
  ['daniel', '2026-07-09', 'call', 'Marc Ruiz', 'Had waited a month to hear back about the discount and signed with Corvane. Lost the deal.'],

  ['maya', '2026-06-02', 'call', 'Jonas Beck', 'First call alone. He asked for an email and I agreed too early. No meeting booked.'],
  ['maya', '2026-06-04', 'meeting', 'Sales manager', 'One to one. Maya speaks too fast when she is nervous. Agreed to pause after the prospect finishes.'],
  ['maya', '2026-06-05', 'note', 'Deal notes', 'Forgot to write the next step after 9 calls this week.'],
  ['maya', '2026-06-10', 'call', 'Alice Moor', 'Used the first call checklist from Priya. She talked for ten minutes about her shift plan and booked a demo.'],
  ['maya', '2026-06-17', 'call', 'Victor Lane', 'The demo site was down and he was angry. Froze at first, then apologised and booked a new time.'],
  ['maya', '2026-06-18', 'email', 'Sales manager', 'Asked for coaching on price objections. Finished the product course during the outage.'],
  ['maya', '2026-06-24', 'transcript', 'Beth Cole', 'Beth: “The price went up to $8?” Maya: “Yes. What did empty shifts cost you last year?” Demo booked.'],
  ['maya', '2026-07-02', 'transcript', 'Victor Lane', 'Victor: “That price is too high.” Maya: “How many people do you plan shifts for?” She stayed calm and he booked a second demo.'],
  ['maya', '2026-07-08', 'call', 'Dina Shaw', 'Asked about Corvane. Explained the difference in support hours without asking for help.'],
  ['maya', '2026-07-09', 'meeting', 'Victor Lane', 'Second demo. Ran the whole meeting alone and he signed for 35 people.'],

  ['liam', '2026-06-03', 'call', 'Karen Holt', 'Voicemail. Will try again.'],
  ['liam', '2026-06-10', 'call', 'Sam Udall', 'General question about plans. Sent the price page.'],
  ['liam', '2026-06-16', 'call', 'Karen Holt', 'Voicemail again. Sent an email.'],
  ['liam', '2026-06-24', 'call', 'Neil Grant', 'Asked about the price change. Sent the link.'],
  ['liam', '2026-07-01', 'call', 'Karen Holt', 'Reached her on the third try. She left the company in May, so the number belongs to an old contact.'],
  ['liam', '2026-07-02', 'email', 'Marketing', 'Reported that the May webinar list is out of date. Four of the numbers this week reached people who changed jobs.'],
  ['liam', '2026-07-07', 'transcript', 'Olga Petrov', 'Olga: “We wanted to start last week, but the contract is confusing.” Her lawyer has questions about the notice period.'],
  ['liam', '2026-07-09', 'email', 'Sales manager', 'Three prospects said the contract is hard to read. Suggested a one page summary on top.'],

  ['hana', '2026-06-02', 'call', 'Ruth Adler', 'Renewal call. She added 20 people to the plan.'],
  ['hana', '2026-06-04', 'email', 'Legal', 'Asked for a faster contract review. Two deals waited nine days for one signature.'],
  ['hana', '2026-06-10', 'call', 'Paul Easton', 'Worried about switching in the middle of a quarter. Offered to run both systems for one month. He signed.'],
  ['hana', '2026-06-11', 'email', 'Legal', 'Legal agreed to review standard contracts within two days.'],
  ['hana', '2026-06-18', 'email', 'Legal', 'Contract reviews now take two days. No deal is waiting for a signature.'],
  ['hana', '2026-06-19', 'note', 'Price calls', 'Took 6 price calls for Daniel. Most were discount questions that any rep can answer with the guide.'],
  ['hana', '2026-07-01', 'transcript', 'Carla Voss', 'Carla: “I was quoted $6 a person.” Hana: “I will honour the old price once.” Carla signed.'],
  ['hana', '2026-07-03', 'email', 'Sales manager', 'Offered to run a short session on price objections for the team.'],
  ['hana', '2026-07-08', 'meeting', 'Daniel Osei', 'Practised two price objections together. Daniel booked both calls after it.'],
  ['hana', '2026-07-10', 'note', 'Contract reviews', 'Checked the contract reviews again. All of them came back within two days since June.'],

  ['omar', '2026-06-04', 'call', 'Gwen Tate', 'Talked for most of the call and she went quiet. No meeting booked.'],
  ['omar', '2026-06-08', 'meeting', 'Sales manager', 'One to one. Omar talks for most of the call. Agreed to open with three questions and then listen.'],
  ['omar', '2026-06-17', 'call', 'Henry Wolfe', 'His demo was cancelled by the outage. Kept him informed by text and gave him a new time.'],
  ['omar', '2026-06-25', 'transcript', 'Gwen Tate', 'Omar: “How do you plan shifts today?” He opened with three questions and she booked a demo in four minutes.'],
  ['omar', '2026-07-01', 'note', 'Talk time', 'My talk time is down to 45 percent of each call, my best so far. Opening with questions made the difference.'],
  ['omar', '2026-07-08', 'transcript', 'Leo Brandt', 'Deal at risk. Leo: “Our budget is frozen until September.” Omar: “Could one office start now?” Leo agreed.'],
  ['omar', '2026-07-09', 'meeting', 'New starter', 'Showed a new colleague how to open a call with three questions.'],
];

const TOOL = { call: 'hubspot', note: 'hubspot', transcript: 'aircall', email: 'gmail', meeting: 'calendar' };
const dayBefore = (friday, back) => new Date(Date.parse(friday) - back * 864e5).toISOString().slice(0, 10);
const part = (total, i) => Math.floor((total * (i + 1)) / 5) - Math.floor((total * i) / 5);

const days = people.flatMap((p) => weeks.flatMap((friday, w) => {
  const week = figures[p.id][w];
  if (!week) return [];
  return [0, 1, 2, 3, 4].map((i) => {
    const [calls, booked, won, due, made] = week.map((n) => part(n, i));
    return { person: p.id, date: dayBefore(friday, 4 - i), calls, booked, won, due, made };
  });
}));

const seen = {};
const out = records.map(([person, date, kind, contact, text]) => {
  const key = `${person}-${date}`;
  seen[key] = (seen[key] ?? 0) + 1;
  return { id: `${key}-${seen[key]}`, person, date, tool: TOOL[kind], kind, contact, text };
});

writeFileSync(new URL('../public/data/activity.json', import.meta.url), JSON.stringify({ org, people, tools, weeks, days, records: out }));
console.log(`${out.length} records and ${days.length} days written`);
