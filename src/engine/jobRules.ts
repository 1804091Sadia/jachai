// Job / opportunity specific signals (Bangla, English, Banglish).
// Each red flag carries a weight; green flags are positive signs we show so the
// report is fair to genuine employers — they never cancel a strong red flag.

import { E, RULES as SCAM_RULES, S, has, rx } from './scamLexicon.ts';
import type { Rule } from './scamLexicon.ts';
import type { L10n } from './types.ts';

export { has, rx };

const NO_FEE_BEFORE = rx(String.raw`\b(?:no|without|free of|zero|not? (?:any )?|never (?:ask|charge)s?(?: for)?)\s*(?:any\s+)?$`, String.raw`(?:কোনো|কোন)\s*$`);
const NO_FEE_AFTER = rx(String.raw`^\s*(?:is |are )?(?:not required|required:? no|free|waived|nil)\b`, String.raw`^[^।!?\n]{0,25}(?:লাগবে না|নেওয়া হয় না|নেয়া হয় না|নেই|প্রয়োজন নেই|দিতে হবে না|ফ্রি)`);

/** A government job notice that collects its application fee through Teletalk. */
export function isTeletalkApplication(norm: string): boolean {
  return /teletalk|টেলিটক/i.test(norm) && /আবেদন ফি|application fee/i.test(norm);
}

export const JOB_RULES: Rule[] = [
  {
    id: 'fee',
    weight: 0.55,
    types: ['fee'],
    re: rx(
      String.raw`\b(?:registration|processing|training|security|uniform|id ?card|application|joining|medical|visa|service|enrol(?:l)?ment|placement|interview|file|document verification|activation|kit|form|admission|confirmation|seat booking)\s*(?:fee|fees|charge|charges|cost|money|deposit|amount)\b`,
      String.raw`\bsecurity (?:deposit|money)\b|\badvance (?:payment|money|fee)\b|\brefundable (?:deposit|fee|amount)\b`,
      String.raw`\b(?:pay|send|deposit)\b[^.!?\n]{0,30}\b(?:first|in advance|beforehand|before (?:joining|training|interview|the interview|departure|we))\b`,
      String.raw`(?:রেজিস্ট্রেশন|রেজিষ্ট্রেশন|নিবন্ধন|প্রসেসিং|ট্রেনিং|প্রশিক্ষণ|জামানত|সিকিউরিটি|ইউনিফর্ম|আইডি কার্ড|জয়েনিং|মেডিকেল|ভিসা|সার্ভিস|ফরম|ফর্ম|ফাইল|কনফার্মেশন|আবেদন)\s*(?:ফি|ফী|চার্জ|খরচ|বাবদ|মানি)`,
      String.raw`${S}অগ্রিম${E}|${S}অগ্রিম\s*(?:টাকা|ফি|পেমেন্ট)|${S}জামানত`,
      String.raw`\b(?:registration fee|security money|jamanot|agrim taka|fee dite hobe)\b`,
    ),
    title: { en: 'Asks you to pay a fee', bn: 'টাকা বা ফি চাইছে' },
    detail: {
      en: 'Genuine employers pay you — they don’t charge registration, training, uniform, ID-card or security fees. A fee before joining is the most common job scam in Bangladesh.',
      bn: 'আসল চাকরিদাতা বেতন দেয় — রেজিস্ট্রেশন, ট্রেনিং, ইউনিফর্ম, আইডি কার্ড বা জামানতের টাকা নেয় না। যোগদানের আগে ফি চাওয়া বাংলাদেশে সবচেয়ে প্রচলিত চাকরি প্রতারণা।',
    },
    guard: (norm, m) => {
      const i = m.index ?? 0;
      const before = norm.slice(Math.max(0, i - 22), i);
      const after = norm.slice(i + m[0].length, i + m[0].length + 30);
      NO_FEE_BEFORE.lastIndex = 0;
      NO_FEE_AFTER.lastIndex = 0;
      if (NO_FEE_BEFORE.test(before) || NO_FEE_AFTER.test(after)) return false;
      if (isTeletalkApplication(norm) && /আবেদন|application/i.test(norm.slice(Math.max(0, i - 40), i + m[0].length + 40))) return false;
      return true;
    },
  },
  {
    id: 'payPersonal',
    weight: 0.35,
    types: ['fee'],
    re: rx(
      String.raw`\b(?:bkash|b-kash|nagad|rocket|upay)\b[^.!?\n]{0,35}(?:\+?88)?01[3-9]\d{2}[-\s]?\d{3}[-\s]?\d{3}`,
      String.raw`(?:বিকাশ|নগদ|রকেট|উপায়)[^।!?\n]{0,35}(?:\+?88)?01[3-9]\d{2}[-\s]?\d{3}[-\s]?\d{3}`,
      String.raw`(?:\+?88)?01[3-9]\d{2}[-\s]?\d{3}[-\s]?\d{3}[^.!?।\n]{0,25}(?:\b(?:bkash|nagad|rocket)\b|বিকাশ|নগদ|রকেট)\s*(?:\(?personal\)?|পার্সোনাল|করুন|koren)`,
    ),
    title: { en: 'Payment to a personal bKash/Nagad number', bn: 'ব্যক্তিগত বিকাশ/নগদ নম্বরে টাকা পাঠাতে বলছে' },
    detail: {
      en: 'Real companies never collect money through a personal mobile-banking number. Money sent this way is almost impossible to get back.',
      bn: 'আসল প্রতিষ্ঠান কখনো ব্যক্তিগত মোবাইল ব্যাংকিং নম্বরে টাকা নেয় না। এভাবে পাঠানো টাকা ফেরত পাওয়া প্রায় অসম্ভব।',
    },
  },
  {
    id: 'guarantee',
    weight: 0.4,
    types: ['overseas', 'job'],
    re: rx(
      String.raw`\b(?:100\s*% (?:guaranteed|guarantee|sure|confirm)|guaranteed (?:visa|job|placement|selection|approval|appointment)|visa guarantee|job guarantee|no interview|without (?:any )?interview|interview not required)\b`,
      String.raw`(?:গ্যারান্টি|নিশ্চিত)\s*(?:সহকারে\s*)?(?:ভিসা|চাকরি|চাকুরি|নিয়োগ)|ভিসা\s*(?:গ্যারান্টি|নিশ্চিত)|ইন্টারভিউ ছাড়া|ইন্টারভিউ ছাড়াই|সাক্ষাৎকার ছাড়া|১০০\s*%\s*(?:গ্যারান্টি|নিশ্চিত)`,
      String.raw`\b(?:visa guarantee|chakri guarantee|interview chara)\b`,
    ),
    title: { en: 'Promises a guaranteed job or visa', bn: 'নিশ্চিত চাকরি বা ভিসার প্রতিশ্রুতি' },
    detail: {
      en: 'No honest employer or agency can guarantee a visa or skip selection. “100% guaranteed” is used to collect money from many people at once.',
      bn: 'কোনো সৎ চাকরিদাতা বা এজেন্সি ভিসার গ্যারান্টি দিতে বা বাছাই ছাড়া নিয়োগ দিতে পারে না। “১০০% গ্যারান্টি” বলে একসাথে অনেকের কাছ থেকে টাকা তোলা হয়।',
    },
  },
  {
    id: 'fastEurope',
    weight: 0.35,
    types: ['overseas'],
    re: rx(
      String.raw`\b(?:europe|schengen|romania|poland|croatia|serbia|portugal|italy|lithuania|malta|hungary|czech|greece|bulgaria)\b[^.!?\n]{0,70}\b(?:work permit|work visa|job visa|visa)\b[^.!?\n]{0,60}\b(?:\d+\s*(?:days?|weeks?)|fast|quick|urgent|guaranteed|low cost|cheap|easy)\b`,
      String.raw`(?:ইউরোপ|রোমানিয়া|পোল্যান্ড|ক্রোয়েশিয়া|সার্বিয়া|পর্তুগাল|ইতালি|গ্রিস|বুলগেরিয়া)[^।!?\n]{0,70}(?:ওয়ার্ক পারমিট|ভিসা)[^।!?\n]{0,50}(?:\d+\s*দিনে|দ্রুত|গ্যারান্টি|কম খরচে|সহজে)`,
      String.raw`(?:\d+\s*দিনে|দ্রুত|কম খরচে|সহজে)[^।!?\n]{0,40}(?:ইউরোপ|রোমানিয়া|পোল্যান্ড|ক্রোয়েশিয়া|সার্বিয়া|পর্তুগাল|ইতালি|গ্রিস|বুলগেরিয়া)[^।!?\n]{0,40}(?:ওয়ার্ক পারমিট|ভিসা)`,
      String.raw`\b(?:\d+\s*(?:days?|weeks?)|fast|quick|cheap|low[- ]cost)\b[^.!?\n]{0,40}\b(?:europe|schengen|romania|poland|croatia|serbia|portugal|italy|greece)\b[^.!?\n]{0,40}\b(?:work permit|work visa|visa)\b`,
    ),
    title: { en: 'Fast, cheap Europe work permit', bn: 'দ্রুত, সস্তায় ইউরোপের ওয়ার্ক পারমিট' },
    detail: {
      en: 'European work permits take months and are issued by that country’s authorities. “Romania/Poland visa in 2 weeks” offers are a well-known trap.',
      bn: 'ইউরোপের ওয়ার্ক পারমিট পেতে কয়েক মাস লাগে এবং সেই দেশের কর্তৃপক্ষ দেয়। “২ সপ্তাহে রোমানিয়া/পোল্যান্ড ভিসা” — পরিচিত ফাঁদ।',
    },
  },
  {
    id: 'mlm',
    weight: 0.45,
    types: ['mlm'],
    re: rx(
      String.raw`\b(?:refer(?:ral)? (?:bonus|income|commission)|refer and earn|earn by referring|invite (?:your )?friends? (?:and|to) earn|network marketing|multi[- ]level|\bmlm\b|level income|binary income|team income|joining fee|activation fee)\b`,
      String.raw`রেফার করে (?:আয়|ইনকাম)|রেফারেল (?:বোনাস|ইনকাম)|নেটওয়ার্ক মার্কেটিং|এমএলএম|টিম ইনকাম|লেভেল ইনকাম|বন্ধুদের যুক্ত করে আয়`,
      String.raw`\b(?:refer kore income|team income)\b`,
    ),
    title: { en: 'Pays you for bringing in other people (MLM)', bn: 'অন্য লোক আনলে আয় (এমএলএম)' },
    detail: {
      en: 'If income comes from recruiting others or a “joining fee”, it is a pyramid/MLM scheme, not a job. Most people lose money.',
      bn: 'আয় যদি অন্য লোক যুক্ত করা বা “জয়েনিং ফি” থেকে আসে, তবে এটি চাকরি নয় — পিরামিড/এমএলএম স্কিম। বেশিরভাগ মানুষ টাকা হারায়।',
    },
  },
  {
    id: 'idEarly',
    weight: 0.25,
    types: ['identity'],
    re: rx(
      String.raw`\b(?:send|share|whatsapp|submit|upload)\b[^.!?\n]{0,30}\b(?:nid|passport|national id|bank (?:account|details)|photo of (?:your )?id|birth certificate)\b`,
      String.raw`(?:এনআইডি|পাসপোর্ট|জাতীয় পরিচয়পত্র|ব্যাংক অ্যাকাউন্ট)[^।!?\n]{0,30}(?:পাঠান|পাঠাবেন|দিন|হোয়াটসঅ্যাপ করুন|ইনবক্স করুন)`,
    ),
    title: { en: 'Wants your NID/passport before any interview', bn: 'ইন্টারভিউর আগেই এনআইডি/পাসপোর্ট চাইছে' },
    detail: {
      en: 'Your NID or passport can be misused for SIM registration, loans or fake accounts. Share them only after a real interview and an official offer.',
      bn: 'আপনার এনআইডি বা পাসপোর্ট দিয়ে সিম, লোন বা ভুয়া অ্যাকাউন্ট খোলা যায়। আসল ইন্টারভিউ ও অফিসিয়াল অফারের পরেই দিন।',
    },
  },
];

/** Reused from Shotorko: easy-money and task-scam language, urgency, remote access, APKs. */
export const SHARED_RULES: Rule[] = SCAM_RULES.filter((r) => ['tooGoodIncome', 'task', 'urgency', 'remoteAccess', 'apk', 'investment'].includes(r.id));

export interface GreenRule {
  id: string;
  weight: number;
  re: RegExp;
  title: L10n;
  detail: L10n;
}

export const GREEN_RULES: GreenRule[] = [
  {
    id: 'noFee',
    weight: 0.2,
    re: rx(
      String.raw`\bno (?:registration |application |processing )?(?:fee|fees|charge|money) (?:is )?(?:required|needed|charged|will be taken)\b|\bfree of (?:any )?(?:cost|charge)\b|\bwithout any (?:fee|charge|cost)\b|\bdoes not (?:charge|ask for) (?:any )?(?:fee|money)\b|\bnever asks? (?:for )?(?:any )?money\b`,
      String.raw`(?:কোনো|কোন)\s*(?:ধরনের\s*)?(?:ফি|টাকা|চার্জ)[^।!?\n]{0,20}(?:লাগবে না|নেওয়া হয় না|নেয়া হয় না|নেই|দিতে হবে না)|বিনামূল্যে আবেদন|সম্পূর্ণ বিনামূল্যে`,
    ),
    title: { en: 'Says clearly that no fee is charged', bn: 'স্পষ্ট লিখেছে কোনো ফি নেওয়া হয় না' },
    detail: { en: 'A good sign — but if anyone asks for money later, stop.', bn: 'ভালো লক্ষণ — তবে পরে কেউ টাকা চাইলে থেমে যান।' },
  },
  {
    id: 'process',
    weight: 0.12,
    re: rx(
      String.raw`\b(?:written (?:test|exam)|viva|assessment|shortlisted|selection process|face[- ]to[- ]face interview|technical interview|interview (?:will be|at our office))\b`,
      String.raw`লিখিত পরীক্ষা|মৌখিক পরীক্ষা|বাছাই প্রক্রিয়া|সংক্ষিপ্ত তালিকা|সাক্ষাৎকারের জন্য ডাকা হবে|ইন্টারভিউ (?:নেওয়া হবে|দিতে হবে)`,
    ),
    title: { en: 'Describes a real selection process', bn: 'বাছাই প্রক্রিয়ার বিবরণ আছে' },
    detail: { en: 'Written tests and interviews are normal for genuine jobs.', bn: 'লিখিত পরীক্ষা ও ইন্টারভিউ আসল চাকরির স্বাভাবিক অংশ।' },
  },
  {
    id: 'address',
    weight: 0.15,
    re: rx(
      String.raw`\b(?:house|road|level|floor|suite|plot|block|sector|avenue|tower|building)\b[^.\n]{0,25}\d|\b\d+(?:st|nd|rd|th)? (?:floor|level)\b`,
      String.raw`(?:বাড়ি|বাসা|রোড|সড়ক|তলা|ফ্লোর|লেভেল|ভবন|সেক্টর|ব্লক|প্লট)\s*(?:নং|নম্বর|#)?\s*[:ঃ-]?\s*\d`,
    ),
    title: { en: 'Gives a full office address', bn: 'পূর্ণ অফিস ঠিকানা দেওয়া আছে' },
    detail: { en: 'You can check it on a map or visit before paying or signing anything.', bn: 'কিছু দেওয়ার বা সই করার আগে ম্যাপে দেখে বা নিজে গিয়ে যাচাই করতে পারবেন।' },
  },
  {
    id: 'bmet',
    weight: 0.3,
    re: rx(String.raw`\brl[-\s.]?(?:no\.?\s*)?\d{2,5}\b|\bbmet\b|recruiting licen[cs]e|লাইসেন্স নং|লাইসেন্স নম্বর|বিএমইটি|আরএল[-\s]?\d`),
    title: { en: 'Shows a recruiting licence number (BMET)', bn: 'রিক্রুটিং লাইসেন্স নম্বর (বিএমইটি) দেওয়া আছে' },
    detail: {
      en: 'Licensed overseas recruiting agencies have an RL number. Check it on bmet.gov.bd before you pay anything.',
      bn: 'লাইসেন্সপ্রাপ্ত বিদেশি নিয়োগ এজেন্সির একটি আরএল নম্বর থাকে। কিছু দেওয়ার আগে bmet.gov.bd-তে যাচাই করুন।',
    },
  },
];
