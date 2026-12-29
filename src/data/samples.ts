// Example posts for "Try an example" and the tests. All names, numbers and links are invented.
import type { L10n, Level } from '../engine/types.ts';

export interface SamplePost {
  id: string;
  label: L10n;
  text: string;
  expect: Level[];
}

export const SAMPLES: SamplePost[] = [
  {
    id: 'fee-bn',
    label: { en: 'Home job with “registration fee”', bn: 'রেজিস্ট্রেশন ফি-সহ ঘরে বসে চাকরি' },
    text: 'জরুরি নিয়োগ! ঘরে বসে অনলাইনে কাজ, দৈনিক ১৫০০-৩০০০ টাকা আয়। অভিজ্ঞতার প্রয়োজন নেই। রেজিস্ট্রেশন ফি মাত্র ৫০০ টাকা বিকাশ করুন: 01712-345678 (পার্সোনাল)। বিস্তারিত জানতে হোয়াটসঅ্যাপ করুন।',
    expect: ['scam'],
  },
  {
    id: 'good-en',
    label: { en: 'Software job (genuine-looking)', bn: 'সফটওয়্যার চাকরি (আসল মনে হয়)' },
    text: `Shapla Technologies Ltd. is hiring a Junior Software Engineer (Backend).
Location: House 23, Road 7, Dhanmondi, Dhaka
Salary: BDT 40,000–55,000 per month
Selection process: written test and technical interview at our office.
No fee is required at any stage of recruitment.
Apply via bdjobs.com or email your CV to careers@shaplatech.com by 20 January 2027.
Website: www.shaplatech.com`,
    expect: ['good'],
  },
  {
    id: 'overseas-bn',
    label: { en: 'Guaranteed Europe/Malaysia visa', bn: 'গ্যারান্টি দেওয়া ইউরোপ/মালয়েশিয়া ভিসা' },
    text: 'মালয়েশিয়া ও রোমানিয়ায় কাজের ভিসা! ১০০% গ্যারান্টি সহকারে ভিসা, ইন্টারভিউ ছাড়াই। বেতন মাসিক ১,২০,০০০ টাকা। মোট খরচ মাত্র ৪ লাখ টাকা, অগ্রিম ১ লাখ টাকা জমা দিতে হবে। মাত্র ২১ দিনে রোমানিয়া ওয়ার্ক পারমিট। যোগাযোগ: হোয়াটসঅ্যাপ 01898-765432',
    expect: ['scam'],
  },
  {
    id: 'scholarship-en',
    label: { en: '“Fully funded” scholarship with a fee', bn: 'ফি-সহ “সম্পূর্ণ ফান্ডেড” বৃত্তি' },
    text: 'Congratulations! You have been selected for the fully funded Global Excellence Scholarship 2027 in Canada. To secure your seat, pay the processing fee of Tk 18,000 within 48 hours. Contact our agent on WhatsApp +8801755-123456.',
    expect: ['scam'],
  },
  {
    id: 'agency-en',
    label: { en: 'Licensed overseas agency', bn: 'লাইসেন্সপ্রাপ্ত বিদেশি নিয়োগ এজেন্সি' },
    text: `Bismillah Overseas Ltd. (RL-1234), a BMET licensed recruiting agency, is recruiting construction workers for Saudi Arabia.
Salary: SAR 1,500 per month plus food and accommodation.
Visa, ticket and medical are handled as per BMET rules, and official receipts are provided for every payment.
Office: Level 5, House 10, Road 2, Gulshan-1, Dhaka.
Interview at our office. Check our licence at www.bmet.gov.bd.`,
    expect: ['good', 'caution'],
  },
  {
    id: 'task-en',
    label: { en: 'Telegram “like videos” job', bn: 'টেলিগ্রামে “ভিডিও লাইক” চাকরি' },
    text: 'Part time job for students! Like YouTube videos and earn ৳200 per task. Daily income 3000-5000 tk, only a smartphone needed. Join our Telegram group now: t.me/easyjobs_bd',
    expect: ['scam'],
  },
  {
    id: 'mlm-bn',
    label: { en: 'Refer-and-earn “job”', bn: 'রেফার করে আয়ের “চাকরি”' },
    text: 'ছাত্রছাত্রীদের জন্য পার্ট টাইম জব! জয়েনিং ফি মাত্র ১০০০ টাকা দিয়ে একাউন্ট খুলুন, তারপর বন্ধুদের যুক্ত করে আয় করুন। রেফার করে আয় — প্রতি রেফারে ২০০ টাকা কমিশন। টিম ইনকাম আনলিমিটেড!',
    expect: ['scam', 'risky'],
  },
];
