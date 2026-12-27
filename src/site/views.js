// The two landing pages share one demo. <body data-view="founder"> picks the founder version.
const sum = (list, key) => list.reduce((n, x) => n + x[key], 0);
const VIEWS = {
  sales: {
    id: 'sales', data: '/data/activity.json', targets: 'zevian-ask-targets', subject: 'Zevian early access',
    placeholder: 'Ask about the sample sales team', loading: 'Loading the sample sales team',
    ideas: ['Who booked the most meetings?', 'Who needs coaching?', 'Which deals are at risk?', 'Who improved the most?'],
    commands: [['meetings', 'Who booked the most meetings?'], ['deals', 'Who won the most deals?'], ['improved', 'Who improved the most?'], ['slipping', 'Who is slipping?'], ['followups', 'Who missed follow ups?']],
    followUps: ['Who improved the most?', 'Did anyone quote the old price?', 'Which deals are at risk?'],
    tools: [],
    count: (days) => `${sum(days, 'calls').toLocaleString('en')} live calls`,
  },
  founder: {
    id: 'founder', data: '/data/founder.json', targets: 'zevian-ask-founder-targets', subject: 'Zevian early access: founders',
    placeholder: 'Ask about the sample company', loading: 'Loading the sample company',
    ideas: ['What did we promise customers?', 'What needs me today?', 'What is blocked?', 'Which deals are at risk?'],
    commands: [['promises', 'What did we promise customers?'], ['decisions', 'What needs me today?'], ['blocked', 'What is blocked?'], ['shipped', 'What shipped this week?'], ['deals', 'Which deals are at risk?']],
    followUps: ['Which promises are late?', 'What did customers ask for most?', 'Why did we delay the mobile app?', 'What is blocked?'],
    tools: ['Linear', 'Jira', 'GitHub', 'GitLab', 'Asana', 'ClickUp', 'Trello', 'Monday', 'Basecamp', 'Shortcut', 'Discord', 'Zendesk', 'Help Scout', 'Stripe', 'Airtable', 'Confluence', 'Google Drive', 'Figma'],
    count: (days, records) => `${records.length} records`,
  },
};
export const view = VIEWS[globalThis.document?.body.dataset.view] ?? VIEWS.sales;
