import type { Category, Fields, Flag, L10n, VerifyLink } from './types.ts';

const q = (en: string, bn: string): L10n => ({ en, bn });

/** Questions to ask the recruiter, chosen from what is missing or worrying. */
export function questionsFor(category: Category, f: Fields, flags: Flag[]): L10n[] {
  const ids = new Set(flags.map((x) => x.id));
  const out: L10n[] = [];
  if (!f.company) out.push(q('What is the full registered name of the company, and its trade licence number?', 'প্রতিষ্ঠানের পূর্ণ নিবন্ধিত নাম এবং ট্রেড লাইসেন্স নম্বর কী?'));
  if (!f.location) out.push(q('What is the office address? Can I come to the office for the interview?', 'অফিসের ঠিকানা কী? আমি কি অফিসে গিয়ে ইন্টারভিউ দিতে পারব?'));
  if (ids.has('fee') || ids.has('payPersonal') || ids.has('jobFee')) out.push(q('Why do I need to pay? Will I get an official money receipt, and is it refundable in writing?', 'কেন টাকা দিতে হবে? অফিসিয়াল মানি রিসিট দেবেন কি, আর ফেরতযোগ্য হলে লিখিতভাবে দেবেন কি?'));
  if (ids.has('chatOnly') || (f.emails.length === 0 && f.chat.length > 0)) out.push(q('Can you send the job details and the offer from an official company email?', 'চাকরির বিস্তারিত ও অফার কি প্রতিষ্ঠানের অফিসিয়াল ইমেইল থেকে পাঠাতে পারবেন?'));
  if (!f.salary) out.push(q('What is the exact monthly salary, and how and when is it paid?', 'মাসিক বেতন ঠিক কত, এবং কীভাবে ও কবে দেওয়া হয়?'));
  if (ids.has('task') || ids.has('tooGoodIncome') || ids.has('mlm')) out.push(q('Will I ever have to deposit money before I can withdraw my earnings?', 'আয় তোলার আগে কি কখনো আমাকে টাকা জমা দিতে হবে?'));
  if (category === 'overseas') {
    out.push(q('What is your BMET recruiting licence (RL) number? I will check it on bmet.gov.bd.', 'আপনাদের বিএমইটি রিক্রুটিং লাইসেন্স (আরএল) নম্বর কত? আমি bmet.gov.bd-তে যাচাই করব।'));
    out.push(q('Is this a work visa for this exact job? Who is the employer abroad, and can I see the job contract before paying?', 'এটা কি এই নির্দিষ্ট কাজের ওয়ার্ক ভিসা? বিদেশে নিয়োগকর্তা কে, আর টাকা দেওয়ার আগে কি চাকরির চুক্তিপত্র দেখতে পারব?'));
    out.push(q('What is the total cost, what does it include (visa, medical, ticket), and will you give receipts?', 'মোট খরচ কত, তাতে কী কী আছে (ভিসা, মেডিকেল, টিকিট), আর রসিদ দেবেন কি?'));
  }
  if (category === 'scholarship') {
    out.push(q('Is this scholarship listed on the university’s or the government’s official website?', 'এই বৃত্তি কি বিশ্ববিদ্যালয় বা সরকারের অফিসিয়াল ওয়েবসাইটে আছে?'));
    out.push(q('Why is a fee needed if the scholarship is fully funded?', 'বৃত্তি সম্পূর্ণ ফান্ডেড হলে ফি কেন লাগবে?'));
  }
  if (!flags.some((x) => x.id === 'guarantee') && category !== 'scholarship') out.push(q('How will candidates be selected — is there a written test or an interview?', 'প্রার্থী কীভাবে বাছাই হবে — লিখিত পরীক্ষা নাকি ইন্টারভিউ?'));
  out.push(q('Can I get the appointment letter or offer in writing before paying or sharing documents?', 'টাকা দেওয়া বা কাগজপত্র দেওয়ার আগে কি নিয়োগপত্র বা অফার লিখিতভাবে পেতে পারি?'));
  return out.slice(0, 7);
}

const enc = encodeURIComponent;

/** Where to check the employer, built from what the post contains. */
export function verifyLinks(category: Category, f: Fields, domains: string[]): VerifyLink[] {
  const out: VerifyLink[] = [];
  const name = f.company;
  if (name) {
    out.push({ id: 'search', label: { en: `Search “${name}” + scam`, bn: `“${name}” + প্রতারণা লিখে খুঁজুন` }, url: `https://www.google.com/search?q=${enc(`"${name}" scam OR fraud OR প্রতারণা`)}` });
    out.push({ id: 'linkedin', label: { en: 'Company page on LinkedIn', bn: 'লিংকডইনে প্রতিষ্ঠানের পেজ' }, url: `https://www.linkedin.com/search/results/companies/?keywords=${enc(name)}` });
    out.push({ id: 'bdjobs', label: { en: 'Jobs from this company on Bdjobs', bn: 'বিডিজবসে এই প্রতিষ্ঠানের চাকরি' }, url: `https://jobs.bdjobs.com/jobsearch.asp?txtsearch=${enc(name)}` });
  }
  if (f.location) out.push({ id: 'map', label: { en: 'Check the address on Google Maps', bn: 'গুগল ম্যাপে ঠিকানা দেখুন' }, url: `https://www.google.com/maps/search/${enc(f.location)}` });
  for (const p of f.phones.slice(0, 2)) out.push({ id: `phone-${p}`, label: { en: `Search the number ${p}`, bn: `${p} নম্বরটি খুঁজুন` }, url: `https://www.google.com/search?q=${enc(`"${p}"`)}` });
  for (const d of domains.slice(0, 2)) out.push({ id: `whois-${d}`, label: { en: `When was ${d} created? (WHOIS)`, bn: `${d} কবে তৈরি? (WHOIS)` }, url: `https://who.is/whois/${enc(d)}` });
  if (category === 'overseas') {
    out.push({ id: 'bmet', label: { en: 'Check the agency licence — BMET', bn: 'এজেন্সির লাইসেন্স যাচাই — বিএমইটি' }, url: 'https://www.bmet.gov.bd' });
  }
  if (name || category === 'job') out.push({ id: 'rjsc', label: { en: 'Is the company registered? — RJSC', bn: 'প্রতিষ্ঠানটি কি নিবন্ধিত? — আরজেএসসি' }, url: 'https://www.roc.gov.bd' });
  if (category === 'scholarship') out.push({ id: 'sch', label: { en: 'Find the scholarship on the official website', bn: 'অফিসিয়াল ওয়েবসাইটে বৃত্তিটি খুঁজুন' }, url: `https://www.google.com/search?q=${enc(`${name ?? ''} scholarship official site`)}` });
  return out;
}
