// Shared text helpers. Runs in the browser, in the Cloudflare Worker and in the tests.
const STOP = new Set(('a an and are as at be been but by did do does for from had has have he her him his how i if in into is it its me my ' +
  'of on or our she so than that the their them then there these they this to too us was we were what when where which who whom whose why will with would you your ' +
  'about any can could should tell show give list anyone anybody someone people person team agent agents rep reps report reports say said says mention mentioned week weeks other others thing things please cause causes caused causing get gets got make made makes happen happened prospect prospects handle handled').split(' '));

export const words = (t) => t.toLowerCase().replace(/[’']/g, '').replace(/\b(lose|loses|losing|loss|losses)\b/g, 'lost').replace(/\bfollow(ed|ing)?[ -]?ups?\b/g, 'followup').match(/[a-z]+|\d+/g) ?? [];

// Light stemmer: enough to match "asked" with "ask" and "contracts" with "contract".
export function stem(w) {
  if (w.length > 4) w = w.replace(/ies$/, 'y').replace(/(ss|sh|ch|x)es$/, '$1').replace(/([^s])s$/, '$1');
  if (w.length > 4) w = w.replace(/([a-z]{3})(ing|ed)$/, '$1').replace(/([b-df-hj-km-np-rtv-z])\1$/, '$1');
  return w.replace(/e$/, '');
}
export const content = (t) => words(t).filter((w) => !STOP.has(w));
export const terms = (t) => content(t).map(stem);
export const sentences = (t) => t.match(/[^.!?]+[.!?]+["”]?(?:\s|$)/g)?.map((s) => s.trim()) ?? [t];

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export const niceDate = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${MONTHS[m - 1]} ${d}`; };
export { MONTHS };
