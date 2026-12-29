// Jachai: verify a job / opportunity post. Runs on the device, no network.

import { normalizeWithMap, toOriginalSpan } from './normalize.ts';
import { analyzeLinks } from './links.ts';
import { GREEN_RULES, JOB_RULES, SHARED_RULES, has, isTeletalkApplication, rx } from './jobRules.ts';
import { canonicalPhone, detectCategory, extractFields, isFreeEmail } from './extract.ts';
import { checkSalary } from './salary.ts';
import { questionsFor, verifyLinks } from './advice.ts';
import type { Flag, Green, Identifier, L10n, Level, Report, Severity, Span } from './types.ts';

export type * from './types.ts';
export { ROLE_BANDS } from './salary.ts';

const sev = (w: number): Severity => (w >= 0.45 ? 'high' : w >= 0.2 ? 'medium' : 'low');

const BIG_NAMES = rx(
  String.raw`\b(?:walton|grameenphone|robi|banglalink|teletalk|brac|square|pran|aci|unilever|daraz|pathao|foodpanda|bashundhara|akij|beximco|meghna group|city group|navana|partex|summit|bangladesh army|bangladesh navy|bangladesh air force|bangladesh police|bgb|bangladesh bank|biman)\b`,
  String.raw`ওয়ালটন|গ্রামীণফোন|ব্র্যাক|স্কয়ার|প্রাণ|ইউনিলিভার|দারাজ|বসুন্ধরা|আকিজ|বেক্সিমকো|সেনাবাহিনী|নৌবাহিনী|বিমানবাহিনী|বাংলাদেশ পুলিশ|বিজিবি|বাংলাদেশ ব্যাংক|বিমান বাংলাদেশ`,
);
const ADDRESS = GREEN_RULES.find((g) => g.id === 'address')!.re;

function flag(id: string, weight: number, types: string[], title: L10n, detail: L10n, spans: Span[], source: Flag['source']): Flag {
  return { id, weight, severity: sev(weight), types, title, detail, spans, source };
}

const PLATFORM_DOMAINS = new Set(['facebook.com', 'fb.com', 'm.me', 'wa.me', 't.me', 'bdjobs.com', 'linkedin.com', 'google.com', 'forms.gle', 'bit.ly', 'youtube.com', 'telegram.me', 'whatsapp.com']);

export function normalizeCompany(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(?:ltd|limited|plc|group|inc|llc|pvt|private|bangladesh|bd|corporation|company|co)\b\.?/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function analyzePost(input: string, now = new Date()): Report {
  const text = input.slice(0, 20000);
  const n = normalizeWithMap(text);
  const norm = n.norm;
  const flags: Flag[] = [];
  const greens: Green[] = [];
  const hit = new Set<string>();

  for (const rule of [...JOB_RULES, ...SHARED_RULES]) {
    const spans: Span[] = [];
    for (const m of norm.matchAll(rule.re)) {
      if (!m[0]) continue;
      if (rule.guard && !rule.guard(norm, m)) continue;
      const i = m.index ?? 0;
      spans.push(toOriginalSpan(n, i, i + m[0].length));
      if (spans.length >= 4) break;
    }
    if (!spans.length) continue;
    // In a job post, "fee" and the generic "advance fee" from Shotorko mean the same thing.
    hit.add(rule.id);
    flags.push(flag(rule.id, rule.weight, rule.types, rule.title, rule.detail, spans, 'text'));
  }

  for (const g of GREEN_RULES) {
    const spans: Span[] = [];
    for (const m of norm.matchAll(g.re)) {
      const i = m.index ?? 0;
      spans.push(toOriginalSpan(n, i, i + m[0].length));
      if (spans.length >= 2) break;
    }
    if (g.id === 'process' && hit.has('guarantee')) continue;
    if (spans.length) greens.push({ id: g.id, weight: g.weight, title: g.title, detail: g.detail, spans });
  }

  const links = analyzeLinks(text);
  for (const l of links) for (const f of l.flags) if (f.weight >= 0.2) flags.push({ ...f });
  const hosts = links.map((l) => l.domain);
  const f = extractFields(text, [...new Set(hosts)], now);
  const category = detectCategory(text, f);

  // Green flags from links and contacts
  const official = links.filter((l) => l.verdict === 'official');
  if (official.some((l) => /teletalk\.com\.bd$/.test(l.host)) || isTeletalkApplication(norm) || /গণপ্রজাতন্ত্রী বাংলাদেশ সরকার|government of the people'?s republic/i.test(norm)) {
    greens.push({ id: 'govt', weight: 0.35, title: { en: 'Official government source', bn: 'সরকারি অফিসিয়াল উৎস' }, detail: { en: 'Government jobs are announced on .gov.bd websites and applied for through Teletalk.', bn: 'সরকারি চাকরির বিজ্ঞপ্তি .gov.bd ওয়েবসাইটে থাকে এবং আবেদন টেলিটকের মাধ্যমে হয়।' }, spans: [] });
  }
  if (links.some((l) => /(^|\.)bdjobs\.com$|(^|\.)linkedin\.com$/.test(l.host))) {
    greens.push({ id: 'board', weight: 0.25, title: { en: 'Posted through a known job site', bn: 'পরিচিত জব সাইটের মাধ্যমে প্রকাশিত' }, detail: { en: 'Bdjobs and LinkedIn listings are easier to verify — still never pay to apply.', bn: 'বিডিজবস ও লিংকডইনের বিজ্ঞপ্তি যাচাই করা সহজ — তবু আবেদনের জন্য টাকা দেবেন না।' }, spans: [] });
  }
  const companyEmails = f.emails.filter((e) => !isFreeEmail(e));
  const emailDomains = companyEmails.map((e) => e.split('@')[1]);
  const siteMatch = emailDomains.some((d) => hosts.some((h) => d === h || d.endsWith(`.${h}`) || h.endsWith(`.${d}`)));
  const nameMatch = f.company ? emailDomains.some((d) => normalizeCompany(f.company!).split(' ').some((w) => w.length >= 4 && d.includes(w))) : false;
  if (emailDomains.some((d) => /\.(gov|edu|ac)\.bd$/.test(d)) || siteMatch || nameMatch) {
    greens.push({ id: 'officialEmail', weight: 0.3, title: { en: 'Uses a company email address', bn: 'প্রতিষ্ঠানের নিজস্ব ইমেইল ব্যবহার করছে' }, detail: { en: 'The email domain matches the company. Scammers usually use Gmail or WhatsApp only.', bn: 'ইমেইলের ডোমেইন প্রতিষ্ঠানের সাথে মেলে। প্রতারকেরা সাধারণত শুধু জিমেইল বা হোয়াটসঅ্যাপ ব্যবহার করে।' }, spans: [] });
  }

  // Combinations and structural signals
  const addFlag = (id: string, w: number, types: string[], title: L10n, detail: L10n, source: Flag['source'] = 'combo') => {
    hit.add(id);
    flags.push(flag(id, w, types, title, detail, [], source));
  };
  const hasAddress = has(ADDRESS, norm);
  const noOfficialContact = f.emails.length === 0 && !links.some((l) => l.verdict !== 'danger' && !PLATFORM_DOMAINS.has(l.domain));
  if (f.chat.length && noOfficialContact && !hasAddress) {
    addFlag('chatOnly', 0.2, ['job'], { en: 'Only a WhatsApp/Telegram contact', bn: 'শুধু হোয়াটসঅ্যাপ/টেলিগ্রামে যোগাযোগ' }, { en: 'No company email, website or address — just a chat app. Real employers can be found and visited.', bn: 'কোনো ইমেইল, ওয়েবসাইট বা ঠিকানা নেই — শুধু চ্যাট অ্যাপ। আসল চাকরিদাতাকে খুঁজে পাওয়া ও অফিসে যাওয়া যায়।' });
  }
  if (f.company && f.emails.length && f.emails.every(isFreeEmail) && /\b(?:ltd|limited|plc|group|corporation)\b/i.test(f.company)) {
    addFlag('freeEmail', 0.1, ['job'], { en: 'A “Ltd.” company using a free email', bn: '“লিমিটেড” প্রতিষ্ঠান, কিন্তু ফ্রি ইমেইল' }, { en: 'Many small firms use Gmail, so this alone isn’t proof — but registered companies usually have their own email domain.', bn: 'অনেক ছোট প্রতিষ্ঠান জিমেইল ব্যবহার করে, তাই এটি একা প্রমাণ নয় — তবে নিবন্ধিত কোম্পানির সাধারণত নিজস্ব ইমেইল থাকে।' });
  }
  if (has(BIG_NAMES, norm) && (hit.has('fee') || hit.has('payPersonal') || hit.has('chatOnly'))) {
    addFlag('bigName', 0.3, ['impersonation'], { en: 'Uses a famous name but asks for money or chats only', bn: 'বড় প্রতিষ্ঠানের নাম, কিন্তু টাকা চাইছে বা শুধু চ্যাটে কথা' }, { en: 'Scammers borrow names like big companies, banks or the armed forces. Check the job on that organisation’s own website.', bn: 'প্রতারকেরা বড় কোম্পানি, ব্যাংক বা বাহিনীর নাম ব্যবহার করে। ওই প্রতিষ্ঠানের নিজস্ব ওয়েবসাইটে চাকরিটি যাচাই করুন।' });
  }
  if (category === 'overseas' && !greens.some((g) => g.id === 'bmet')) {
    addFlag('noLicence', 0.3, ['overseas'], { en: 'Overseas job without a recruiting licence number', bn: 'বিদেশে চাকরি, কিন্তু রিক্রুটিং লাইসেন্স নম্বর নেই' }, { en: 'In Bangladesh, only BMET-licensed agencies (with an RL number) may send workers abroad. Ask for the number and check it.', bn: 'বাংলাদেশে শুধু বিএমইটি-লাইসেন্সপ্রাপ্ত (আরএল নম্বরসহ) এজেন্সি বিদেশে কর্মী পাঠাতে পারে। নম্বর চেয়ে যাচাই করুন।' });
  }
  if (category === 'scholarship' && hit.has('fee')) {
    addFlag('scholarshipFee', 0.4, ['scholarship', 'fee'], { en: 'A “scholarship” that charges you first', bn: 'আগে টাকা চাওয়া “বৃত্তি”' }, { en: 'Real scholarships are free to apply for and are announced on the university’s or government’s own website.', bn: 'আসল বৃত্তিতে আবেদন বিনামূল্যে এবং সেটি বিশ্ববিদ্যালয় বা সরকারের নিজস্ব ওয়েবসাইটে ঘোষণা করা হয়।' });
  }
  // Large sums asked before departure / joining
  const big = [...norm.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(lakh|lac|লক্ষ|লাখ)|(?:tk\.?|bdt|৳)\s*(\d[\d,]{5,})|(\d[\d,]{5,})\s*(?:tk|taka|টাকা)/gi)]
    .map((m) => (m[1] ? Number(m[1].replace(/,/g, '')) * 1e5 : Number((m[3] ?? m[4] ?? '0').replace(/,/g, ''))))
    .filter((v) => v >= 100000);
  if (big.length && (category === 'overseas' || hit.has('fee')) && /(?:pay|advance|deposit|cost|জমা|অগ্রিম|খরচ|দিতে হবে|লাগবে)/i.test(norm)) {
    addFlag('bigUpfront', 0.35, ['overseas', 'fee'], { en: 'Asks for a large sum (lakhs of taka)', bn: 'বড় অঙ্কের টাকা (লাখ টাকা) চাইছে' }, { en: 'Never hand over lakhs before you have a verified work visa, a contract and official receipts.', bn: 'যাচাই করা ওয়ার্ক ভিসা, চুক্তিপত্র ও অফিসিয়াল রসিদ ছাড়া কখনো লাখ টাকা দেবেন না।' });
  }
  if (!f.company && !f.role && text.length < 700 && (hit.has('tooGoodIncome') || hit.has('task') || /online|home|part[- ]time|ঘরে বসে|অনলাইন|পার্ট টাইম/i.test(norm))) {
    addFlag('vague', 0.15, ['job'], { en: 'No company and no clear job', bn: 'কোনো প্রতিষ্ঠান বা নির্দিষ্ট কাজের নাম নেই' }, { en: '“Online job, earn from home” without saying who you work for or what you do is a typical scam opener.', bn: 'কার হয়ে কী কাজ — তা না বলে “অনলাইন জব, ঘরে বসে আয়” প্রতারণার সাধারণ শুরু।' });
  }

  const salary = checkSalary(text, f.role, f.salary);
  if (salary?.verdict === 'much-higher') {
    addFlag('salaryHigh', 0.3, ['job'], { en: 'Pay is far above normal for this kind of work', bn: 'এই ধরনের কাজের তুলনায় বেতন অস্বাভাবিক বেশি' }, { en: 'Very high pay for easy work is bait. Compare with similar jobs on Bdjobs.', bn: 'সহজ কাজে অনেক বেশি বেতন — টোপ। বিডিজবসে একই রকম চাকরির সাথে তুলনা করুন।' }, 'salary');
  } else if (salary?.verdict === 'typical') {
    greens.push({ id: 'salaryOk', weight: 0.1, title: { en: 'Salary looks normal for the role', bn: 'পদের তুলনায় বেতন স্বাভাবিক' }, detail: { en: 'Within the rough typical range for this kind of job in Bangladesh.', bn: 'বাংলাদেশে এই ধরনের কাজের মোটামুটি স্বাভাবিক সীমার মধ্যে।' }, spans: [] });
  }

  flags.sort((a, b) => b.weight - a.weight);
  const risk = 1 - flags.reduce((p, x) => p * (1 - x.weight), 1);
  const greenSum = greens.reduce((a, g) => a + g.weight, 0);
  const level: Level = risk >= 0.7 ? 'scam' : risk >= 0.4 ? 'risky' : risk >= 0.15 ? 'caution' : greenSum >= 0.35 ? 'good' : 'unknown';

  // Things others can report on: phones, emails, websites, company name.
  const ids: Identifier[] = [];
  for (const p of f.phones) ids.push({ kind: 'phone', value: canonicalPhone(p) });
  for (const e of f.emails) ids.push({ kind: 'email', value: e.toLowerCase() });
  for (const d of new Set([...hosts, ...emailDomains])) if (!PLATFORM_DOMAINS.has(d) && !isFreeEmail(`x@${d}`)) ids.push({ kind: 'domain', value: d });
  if (f.company) {
    const c = normalizeCompany(f.company);
    if (c.length >= 3) ids.push({ kind: 'company', value: c });
  }

  return {
    text,
    category,
    level,
    risk: Math.round(risk * 100),
    fields: f,
    flags,
    greens,
    links,
    salary,
    questions: questionsFor(category, f, flags),
    verify: verifyLinks(category, f, [...new Set([...hosts, ...emailDomains])].filter((d) => !PLATFORM_DOMAINS.has(d) && !isFreeEmail(`x@${d}`))),
    ids: ids.slice(0, 8),
  };
}
