// Pull the basic facts out of a job / opportunity post.

import { normalizePattern, normalizeWithMap } from './normalize.ts';
import { findDates } from './dates.ts';
import { findSalary } from './salary.ts';
import type { Category, Fields } from './types.ts';

const r = (src: string, flags = 'i') => new RegExp(normalizePattern(src), flags);

const COMPANY_PATTERNS = [
  r(String.raw`(?:^|\n)\s*(?:company(?: name)?|organi[sz]ation|employer|agency|প্রতিষ্ঠান(?:ের নাম)?|কোম্পানি(?:র নাম)?|সংস্থা(?:র নাম)?)\s*[:ঃ-]\s*([^\n,|]{2,70})`),
  r(String.raw`\b([A-Z][\w&.'\-]*(?:\s+(?:&\s+)?[A-Z][\w&.'\-]*){0,4}\s+(?:Ltd\.?|Limited|PLC|Group|Inc\.?|LLC|Pvt\.?|Corporation|Foundation|Technologies|Solutions))\b`, ''),
  r(String.raw`(?:^|\n)\s*([A-Z][\w&.'\-]*(?:\s+[A-Z][\w&.'\-]*){0,4})\s+(?:is|are)\s+(?:hiring|looking for|recruiting)`, ''),
];

const ROLE_PATTERNS = [
  r(String.raw`(?:^|\n)\s*(?:position|post(?: name)?|job title|designation|role|vacancy|পদের নাম|পদবি|পদ)\s*[:ঃ-]\s*([^\n,|]{2,70})`),
  r(String.raw`\b(?:hiring|looking for|we need|need|recruiting)\s+(?:an?\s+|\d+\s+)?([A-Za-z][A-Za-z /&+-]{2,40}?)(?=\s+(?:for|at|in|with|who)\b|[.,!(\n]|$)`),
  r(String.raw`([ঀ-৿]{2,20}(?:\s[ঀ-৿]{2,20}){0,2})\s+পদে\s+(?:নিয়োগ|লোক|কর্মী)`),
];

const LOCATION_PATTERNS = [
  r(String.raw`(?:^|\n)\s*(?:job )?(?:location|work ?place|work location|duty station|office address|address|কর্মস্থল|কাজের স্থান|ঠিকানা|অফিস)\s*[:ঃ-]\s*([^\n|]{3,90})`),
];

const COUNTRIES: [string, RegExp][] = [
  ['Malaysia', r(String.raw`\bmalaysia\b|মালয়েশিয়া`)],
  ['Saudi Arabia', r(String.raw`\bsaudi\b|\bksa\b|সৌদি`)],
  ['Qatar', r(String.raw`\bqatar\b|কাতার`)],
  ['UAE', r(String.raw`\b(?:uae|dubai|abu dhabi|sharjah|emirates)\b|দুবাই|আরব আমিরাত`)],
  ['Oman', r(String.raw`\boman\b|ওমান`)],
  ['Kuwait', r(String.raw`\bkuwait\b|কুয়েত`)],
  ['Bahrain', r(String.raw`\bbahrain\b|বাহরাইন`)],
  ['Singapore', r(String.raw`\bsingapore\b|সিঙ্গাপুর`)],
  ['Maldives', r(String.raw`\bmaldives\b|মালদ্বীপ`)],
  ['Jordan', r(String.raw`\bjordan\b|জর্ডান`)],
  ['Romania', r(String.raw`\bromania\b|রোমানিয়া`)],
  ['Poland', r(String.raw`\bpoland\b|পোল্যান্ড`)],
  ['Croatia', r(String.raw`\bcroatia\b|ক্রোয়েশিয়া`)],
  ['Serbia', r(String.raw`\bserbia\b|সার্বিয়া`)],
  ['Portugal', r(String.raw`\bportugal\b|পর্তুগাল`)],
  ['Italy', r(String.raw`\bitaly\b|ইতালি`)],
  ['Greece', r(String.raw`\bgreece\b|গ্রিস`)],
  ['Europe', r(String.raw`\beurope\b|\bschengen\b|ইউরোপ`)],
  ['Japan', r(String.raw`\bjapan\b|জাপান`)],
  ['South Korea', r(String.raw`\bkorea\b|কোরিয়া`)],
  ['Canada', r(String.raw`\bcanada\b|কানাডা`)],
  ['Australia', r(String.raw`\baustralia\b|অস্ট্রেলিয়া`)],
  ['UK', r(String.raw`\b(?:uk|united kingdom|england|london)\b|যুক্তরাজ্য|লন্ডন`)],
  ['USA', r(String.raw`\b(?:usa|united states|america)\b|আমেরিকা|যুক্তরাষ্ট্র`)],
  ['Russia', r(String.raw`\brussia\b|রাশিয়া`)],
  ['Brunei', r(String.raw`\bbrunei\b|ব্রুনাই`)],
];

const FREE_EMAIL = new Set(['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com', 'ymail.com', 'icloud.com', 'proton.me', 'protonmail.com', 'aol.com', 'mail.com', 'yandex.com']);
export const isFreeEmail = (email: string) => FREE_EMAIL.has(email.split('@')[1]?.toLowerCase() ?? '');

const PHONE = /(?<![\d])(?:\+?88\s?)?01[3-9]\d{2}[-\s]?\d{3}[-\s]?\d{3}(?!\d)/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const CHAT = r(String.raw`\b(?:whats ?app|telegram|imo|signal|viber|messenger)\b|wa\.me\/\S+|t\.me\/\S+|হোয়াটসঅ্যাপ|হোয়াটস অ্যাপ|টেলিগ্রাম|ইমো|মেসেঞ্জার`, 'gi');
const APPLY = r(String.raw`(?:how to apply|apply (?:via|through|at|on|online|by)|send (?:your )?(?:cv|resume)|submit (?:your )?(?:cv|resume)|email (?:your )?(?:cv|resume)|walk[- ]in interview|আবেদন করুন|আবেদনের নিয়ম|সিভি পাঠান|সিভি জমা)[^\n]{0,90}`);

const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/[*_#]+/g, '').trim().replace(/[.,;:।-]+$/, '').slice(0, 80);

export function canonicalPhone(raw: string): string {
  const d = raw.replace(/\D/g, '');
  return d.startsWith('88') ? d.slice(2) : d;
}

export function extractFields(text: string, websites: string[], now = new Date()): Fields {
  const norm = normalizeWithMap(text).norm;
  const first = (pats: RegExp[]) => {
    for (const p of pats) {
      const m = p.exec(norm);
      if (m?.[1]) return clean(text.length === norm.length ? text.slice(m.index + m[0].indexOf(m[1]), m.index + m[0].indexOf(m[1]) + m[1].length) : m[1]);
    }
    return undefined;
  };
  const { salary, negotiable } = findSalary(text);
  const dates = findDates(text, now);
  const phones = [...new Set([...norm.matchAll(PHONE)].map((m) => canonicalPhone(m[0])))];
  const emails = [...new Set([...text.matchAll(EMAIL)].map((m) => m[0].toLowerCase()))];
  const chat = [...new Set([...norm.matchAll(CHAT)].map((m) => m[0].toLowerCase().replace(/^whats ?app$/, 'whatsapp')))];
  const countries = COUNTRIES.filter(([, re]) => re.test(norm)).map(([c]) => c);
  const apply = APPLY.exec(norm);
  // "a licensed recruiting agency is recruiting drivers" → the role is "drivers", not "agency".
  const NOT_A_ROLE = /^(?:agency|agencies|agent|company|firm|team|people|candidates?|applicants?|you|someone|the|our)\b/i;
  let role: string | undefined;
  for (const p of ROLE_PATTERNS) {
    const g = new RegExp(p.source, p.flags.includes('g') ? p.flags : `${p.flags}g`);
    for (const m of norm.matchAll(g)) {
      const cand = m[1] ? clean(m[1]) : '';
      if (cand.length >= 2 && !NOT_A_ROLE.test(cand)) {
        role = cand;
        break;
      }
    }
    if (role) break;
  }
  return {
    company: first(COMPANY_PATTERNS),
    role,
    location: first(LOCATION_PATTERNS),
    salary,
    negotiable,
    deadline: dates.find((d) => d.kind === 'deadline') ?? undefined,
    phones,
    emails,
    websites,
    chat,
    countries,
    applyVia: apply ? apply[0].replace(/\s+/g, ' ').trim().replace(/[.,;:।-]+$/, '').slice(0, 140) : undefined,
  };
}

export function detectCategory(text: string, f: Fields): Category {
  const norm = normalizeWithMap(text).norm;
  if (/scholarship|fully funded|tuition (?:waiver|fee waiver)|fellowship|বৃত্তি|স্কলারশিপ/i.test(norm)) return 'scholarship';
  if (f.countries.length && /visa|work permit|abroad|overseas|recruiting|manpower|ভিসা|ওয়ার্ক পারমিট|বিদেশ|প্রবাস|এজেন্সি/i.test(norm)) return 'overseas';
  if (/\bintern(?:ship)?\b|ইন্টার্ন/i.test(norm)) return 'internship';
  if (/freelanc|fiverr|upwork|remote (?:work|job)|ফ্রিল্যান্স/i.test(norm)) return 'freelance';
  if (/job|hiring|vacancy|recruit|salary|position|post|apply|career|চাকরি|চাকুরি|নিয়োগ|বেতন|পদ|আবেদন|জব|কর্মী/i.test(norm)) return 'job';
  return 'other';
}
