// Rough typical monthly salary ranges in Bangladesh (BDT, 2026). These are wide,
// approximate bands for a sanity check only — never a fact about any employer.

import { normalizePattern, normalizeWithMap, toOriginalSpan } from './normalize.ts';
import type { L10n, Period, SalaryCheck, SalaryInfo } from './types.ts';

interface RoleBand {
  key: string;
  label: L10n;
  words: RegExp;
  min: number;
  max: number;
  /** Legal minimum wage for the sector, if any. */
  floor?: number;
}

const r = (src: string) => new RegExp(normalizePattern(src), 'i');

export const ROLE_BANDS: RoleBand[] = [
  { key: 'data-entry', label: { en: 'Data entry / computer operator', bn: 'ডাটা এন্ট্রি / কম্পিউটার অপারেটর' }, words: r(String.raw`data entry|computer operator|typist|ডাটা এন্ট্রি|ডেটা এন্ট্রি|কম্পিউটার অপারেটর|টাইপিস্ট`), min: 10000, max: 25000 },
  { key: 'office-assistant', label: { en: 'Office assistant / peon', bn: 'অফিস সহায়ক / পিয়ন' }, words: r(String.raw`office (?:assistant|boy|helper|attendant)|peon|অফিস সহায়ক|অফিস সহকারী|পিয়ন|এমএলএসএস`), min: 8000, max: 18000 },
  { key: 'sales', label: { en: 'Sales / marketing executive', bn: 'বিক্রয় / মার্কেটিং এক্সিকিউটিভ' }, words: r(String.raw`sales|marketing (?:executive|officer)|business development|field officer|বিক্রয়|সেলস|মার্কেটিং|বিপণন`), min: 12000, max: 35000 },
  { key: 'call-center', label: { en: 'Call centre / customer service', bn: 'কল সেন্টার / কাস্টমার সার্ভিস' }, words: r(String.raw`call cent(?:er|re)|customer (?:service|support|care)|telemarketing|কল সেন্টার|কাস্টমার সার্ভিস|কাস্টমার কেয়ার`), min: 12000, max: 30000 },
  { key: 'delivery', label: { en: 'Delivery rider / courier', bn: 'ডেলিভারি রাইডার / কুরিয়ার' }, words: r(String.raw`delivery (?:man|rider|boy|executive)|rider|courier|ডেলিভারি|রাইডার|কুরিয়ার`), min: 12000, max: 30000 },
  { key: 'security', label: { en: 'Security guard', bn: 'নিরাপত্তা প্রহরী' }, words: r(String.raw`security guard|guard|নিরাপত্তা প্রহরী|সিকিউরিটি গার্ড|দারোয়ান`), min: 9000, max: 18000 },
  { key: 'driver', label: { en: 'Driver', bn: 'ড্রাইভার / গাড়িচালক' }, words: r(String.raw`\bdriver\b|ড্রাইভার|গাড়িচালক|গাড়ি চালক`), min: 15000, max: 35000 },
  { key: 'garments', label: { en: 'Garments operator', bn: 'গার্মেন্টস অপারেটর' }, words: r(String.raw`garments?|sewing|machine operator|knitting|গার্মেন্টস|সেলাই|অপারেটর`), min: 12500, max: 20000, floor: 12500 },
  { key: 'teacher', label: { en: 'Teacher (private school)', bn: 'শিক্ষক (বেসরকারি স্কুল)' }, words: r(String.raw`\bteacher\b|instructor|শিক্ষক|শিক্ষিকা`), min: 10000, max: 35000 },
  { key: 'tutor', label: { en: 'Home tutor (per student)', bn: 'গৃহশিক্ষক (প্রতি শিক্ষার্থী)' }, words: r(String.raw`\btutor\b|tuition|টিউটর|টিউশন|গৃহশিক্ষক|প্রাইভেট পড়ানো`), min: 3000, max: 15000 },
  { key: 'accountant', label: { en: 'Accountant', bn: 'হিসাবরক্ষক' }, words: r(String.raw`accountant|accounts (?:officer|executive)|হিসাবরক্ষক|অ্যাকাউন্ট্যান্ট|একাউন্ট্যান্ট`), min: 18000, max: 50000 },
  { key: 'software', label: { en: 'Junior software developer', bn: 'জুনিয়র সফটওয়্যার ডেভেলপার' }, words: r(String.raw`software|developer|programmer|web designer|frontend|backend|full[- ]?stack|সফটওয়্যার|ডেভেলপার|প্রোগ্রামার`), min: 25000, max: 70000 },
  { key: 'designer', label: { en: 'Graphic designer', bn: 'গ্রাফিক ডিজাইনার' }, words: r(String.raw`graphic(?:s)? designer|ui designer|video editor|গ্রাফিক ডিজাইনার|ভিডিও এডিটর`), min: 15000, max: 45000 },
  { key: 'nurse', label: { en: 'Nurse', bn: 'নার্স' }, words: r(String.raw`\bnurse\b|নার্স`), min: 15000, max: 40000 },
  { key: 'engineer', label: { en: 'Junior engineer', bn: 'জুনিয়র প্রকৌশলী' }, words: r(String.raw`\bengineer\b|প্রকৌশলী|ইঞ্জিনিয়ার`), min: 25000, max: 60000 },
  { key: 'receptionist', label: { en: 'Receptionist / front desk', bn: 'রিসেপশনিস্ট' }, words: r(String.raw`receptionist|front desk|রিসেপশনিস্ট|অভ্যর্থনা`), min: 12000, max: 25000 },
  { key: 'cook', label: { en: 'Cook / chef', bn: 'বাবুর্চি / শেফ' }, words: r(String.raw`\bcook\b|chef|বাবুর্চি|রাঁধুনি|শেফ`), min: 12000, max: 35000 },
  { key: 'intern', label: { en: 'Intern (stipend)', bn: 'ইন্টার্ন (ভাতা)' }, words: r(String.raw`intern(?:ship)?|ইন্টার্ন|শিক্ষানবিশ`), min: 0, max: 15000 },
  { key: 'online-job', label: { en: '“Online / home-based job” (no clear role)', bn: '“অনলাইন / ঘরে বসে চাকরি” (নির্দিষ্ট পদ নেই)' }, words: r(String.raw`online job|home[- ]based|work from home|part[- ]time job|অনলাইন জব|অনলাইন চাকরি|ঘরে বসে|পার্ট টাইম`), min: 3000, max: 15000 },
];

const PERIOD_WORDS: [Period, RegExp][] = [
  ['day', r(String.raw`\b(?:per day|a day|daily|each day|every day|/\s*day)\b|প্রতিদিন|দৈনিক|দিনে|প্রতি দিন`)],
  ['week', r(String.raw`\b(?:per week|a week|weekly|/\s*week)\b|সাপ্তাহিক|সপ্তাহে|প্রতি সপ্তাহ`)],
  ['hour', r(String.raw`\b(?:per hour|an hour|hourly|/\s*h(?:ou)?r)\b|ঘণ্টায়|ঘন্টায়|প্রতি ঘণ্টা`)],
  ['year', r(String.raw`\b(?:per (?:year|annum)|yearly|annually|/\s*year|p\.?a\.?)\b|বার্ষিক|বছরে`)],
  ['task', r(String.raw`\b(?:per task|per order|per click|per video|each task)\b|প্রতি টাস্ক|প্রতি কাজে|প্রতি অর্ডার`)],
  ['month', r(String.raw`\b(?:per month|a month|monthly|/\s*month|pm)\b|মাসিক|মাসে|প্রতি মাস|মাস`)],
];

const SALARY_RE = new RegExp(
  normalizePattern(
    String.raw`(?:salary|pay|remuneration|stipend|wage|income|earn(?:ing)?s?|honorarium|বেতন|সম্মানী|ভাতা|আয়|ইনকাম|উপার্জন)[^\d\n]{0,20}?(?:tk\.?|bdt|৳|টাকা)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?\s*(?:(?:-|–|to|থেকে|হতে)\s*(?:tk\.?|bdt|৳)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?)?\s*(?:tk\.?|taka|bdt|৳|টাকা|\/-)?`,
  ),
  'gi',
);

const toNum = (s: string | undefined, k: string | undefined) => (s ? Number(s.replace(/,/g, '')) * (k ? 1000 : 1) : 0);

export function findSalary(text: string): { salary?: SalaryInfo; negotiable: boolean } {
  const n = normalizeWithMap(text);
  const negotiable = /negotiable|আলোচনা সাপেক্ষে|আলোচনাসাপেক্ষ/i.test(n.norm);
  let best: SalaryInfo | undefined;
  for (const m of n.norm.matchAll(SALARY_RE)) {
    const a = toNum(m[1], m[2]);
    const b = toNum(m[3], m[4] ?? m[2]);
    if (!a || (a < 50 && !m[2])) continue;
    const lo = b ? Math.min(a, b) : a;
    const hi = b ? Math.max(a, b) : a;
    const s = m.index ?? 0;
    const e = s + m[0].length;
    const window = n.norm.slice(e, e + 28) + ' ' + n.norm.slice(Math.max(0, s - 10), s);
    let period: Period = 'unknown';
    for (const [p, re] of PERIOD_WORDS) {
      if (re.test(window)) {
        period = p;
        break;
      }
    }
    if (period === 'unknown' && hi >= 3000) period = 'month';
    const monthly = period === 'month' ? hi : period === 'day' ? hi * 26 : period === 'week' ? Math.round(hi * 4.33) : period === 'hour' ? hi * 8 * 26 : period === 'year' ? Math.round(hi / 12) : 0;
    const span = toOriginalSpan(n, s, e);
    const raw = text
      .slice(span.start, span.end)
      .trim()
      .replace(/^(?:salary|pay|remuneration|stipend|wage|income|earn(?:ing)?s?|honorarium|বেতন|সম্মানী|ভাতা|আয়|ইনকাম|উপার্জন)\s*(?:range|scale)?\s*[:ঃ-]?\s*/i, '');
    const cand: SalaryInfo = { raw, min: lo, max: hi, period, monthly, span };
    // Prefer the most specific (with a period) and the largest monthly figure.
    if (!best || (cand.period !== 'unknown' && best.period === 'unknown') || cand.monthly > best.monthly) best = cand;
  }
  return { salary: best, negotiable };
}

export function checkSalary(text: string, role: string | undefined, salary: SalaryInfo | undefined): SalaryCheck | undefined {
  if (!salary || !salary.monthly) return undefined;
  const hay = normalizeWithMap(`${role ?? ''}\n${text.slice(0, 1500)}`).norm;
  const band = ROLE_BANDS.find((b) => b.words.test(role ? normalizeWithMap(role).norm : '')) ?? ROLE_BANDS.find((b) => b.words.test(hay));
  if (!band) return undefined;
  const offered = salary.monthly;
  let verdict: SalaryCheck['verdict'] = 'typical';
  if (band.floor && salary.period === 'month' && salary.max < band.floor) verdict = 'below-min-wage';
  else if (offered > band.max * 2) verdict = 'much-higher';
  else if (offered > band.max * 1.3) verdict = 'higher';
  else if (band.min > 0 && offered < band.min * 0.7) verdict = 'lower';
  return { role: band.key, label: band.label, typicalMin: band.min, typicalMax: band.max, offeredMonthly: offered, verdict };
}
