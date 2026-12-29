import { useState } from 'react';
import type { L10n, Lang } from '../engine/types.ts';
import type { T } from '../i18n.ts';
import { pick } from '../i18n.ts';
import { SAMPLES } from '../data/samples.ts';
import { Icon } from './Icon.tsx';
import type { IconName } from './Icon.tsx';

interface Topic {
  id: string;
  icon: IconName;
  title: L10n;
  points: L10n[];
  sample?: string;
}

const P = (en: string, bn: string): L10n => ({ en, bn });

const TOPICS: Topic[] = [
  {
    id: 'where',
    icon: 'checkCircle',
    title: P('Where real jobs are posted', 'আসল চাকরির বিজ্ঞপ্তি কোথায় পাবেন'),
    points: [
      P('Government jobs: the ministry/department’s own .gov.bd website and Teletalk (alljobs.teletalk.com.bd). Fees are paid only through Teletalk SMS.', 'সরকারি চাকরি: মন্ত্রণালয়/দপ্তরের নিজস্ব .gov.bd ওয়েবসাইট এবং টেলিটক (alljobs.teletalk.com.bd)। ফি শুধু টেলিটক এসএমএসে দিতে হয়।'),
      P('Private jobs: the company’s own careers page, Bdjobs and LinkedIn. Cross-check that the company exists.', 'বেসরকারি চাকরি: প্রতিষ্ঠানের নিজস্ব ক্যারিয়ার পেজ, বিডিজবস ও লিংকডইন। প্রতিষ্ঠানটি আসলে আছে কি না মিলিয়ে দেখুন।'),
      P('Overseas jobs: only BMET-licensed recruiting agencies (with an RL number). Check the licence on bmet.gov.bd.', 'বিদেশে চাকরি: শুধু বিএমইটি-লাইসেন্সপ্রাপ্ত রিক্রুটিং এজেন্সি (আরএল নম্বরসহ)। bmet.gov.bd-তে লাইসেন্স যাচাই করুন।'),
      P('Scholarships: the university’s or government’s official website. Real scholarships are free to apply for.', 'বৃত্তি: বিশ্ববিদ্যালয় বা সরকারের অফিসিয়াল ওয়েবসাইট। আসল বৃত্তিতে আবেদন বিনামূল্যে।'),
    ],
  },
  {
    id: 'fee',
    icon: 'banknote',
    title: P('Never pay to get a job', 'চাকরি পেতে কখনো টাকা দেবেন না'),
    points: [
      P('Registration, training, uniform, ID-card, security-deposit and “file” fees are the most common job scams.', 'রেজিস্ট্রেশন, ট্রেনিং, ইউনিফর্ম, আইডি কার্ড, জামানত বা “ফাইল” ফি — সবচেয়ে প্রচলিত চাকরি প্রতারণা।'),
      P('Payment to a personal bKash/Nagad number is never an official company payment.', 'ব্যক্তিগত বিকাশ/নগদ নম্বরে টাকা পাঠানো কখনো অফিসিয়াল কোম্পানির পেমেন্ট নয়।'),
      P('If you already paid: keep the receipts and messages, report to your mobile banking helpline and file a GD at the police station.', 'টাকা দিয়ে ফেললে: রসিদ ও মেসেজ সংরক্ষণ করুন, মোবাইল ব্যাংকিং হেল্পলাইনে জানান এবং থানায় জিডি করুন।'),
    ],
    sample: 'fee-bn',
  },
  {
    id: 'task',
    icon: 'thumbsUp',
    title: P('“Like videos and earn” task jobs', '“ভিডিও লাইক দিয়ে আয়” টাস্ক জব'),
    points: [
      P('They pay a little at first, then ask you to “recharge” or upgrade to a VIP level to unlock bigger tasks.', 'প্রথমে অল্প টাকা দেয়, তারপর বড় টাস্ক খুলতে “রিচার্জ” বা ভিআইপি লেভেলে আপগ্রেড করতে বলে।'),
      P('If you must deposit money to withdraw your earnings, it is a scam. Stop and don’t add more.', 'আয় তুলতে যদি টাকা জমা দিতে হয়, তবে এটি প্রতারণা। থামুন, আর টাকা দেবেন না।'),
    ],
    sample: 'task-en',
  },
  {
    id: 'overseas',
    icon: 'globe',
    title: P('Safe overseas employment', 'নিরাপদে বিদেশে কাজ'),
    points: [
      P('Ask for the agency’s RL number and check it on bmet.gov.bd. Unlicensed “dalals” are the biggest risk.', 'এজেন্সির আরএল নম্বর চেয়ে bmet.gov.bd-তে যাচাই করুন। লাইসেন্সবিহীন “দালাল” সবচেয়ে বড় ঝুঁকি।'),
      P('Make sure it is a work visa for a real employer — not a visit visa — and read the job contract before paying.', 'নিশ্চিত হোন এটি আসল নিয়োগকর্তার ওয়ার্ক ভিসা — ভিজিট ভিসা নয় — এবং টাকা দেওয়ার আগে চাকরির চুক্তিপত্র পড়ুন।'),
      P('Be careful with “Europe work permit in 2 weeks” and “guaranteed visa” offers; they are well-known traps.', '“২ সপ্তাহে ইউরোপ ওয়ার্ক পারমিট” আর “গ্যারান্টি ভিসা” অফার থেকে সাবধান — পরিচিত ফাঁদ।'),
      P('Get receipts for every payment, and never hand over your passport without a written agreement.', 'প্রতিটি পেমেন্টের রসিদ নিন, লিখিত চুক্তি ছাড়া কখনো পাসপোর্ট হাতছাড়া করবেন না।'),
    ],
    sample: 'overseas-bn',
  },
  {
    id: 'docs',
    icon: 'lock',
    title: P('Protect your documents', 'নিজের কাগজপত্র সুরক্ষিত রাখুন'),
    points: [
      P('Don’t send NID, passport or bank details on WhatsApp before a real interview and an official offer.', 'আসল ইন্টারভিউ ও অফিসিয়াল অফারের আগে হোয়াটসঅ্যাপে এনআইডি, পাসপোর্ট বা ব্যাংকের তথ্য পাঠাবেন না।'),
      P('Your NID can be misused for SIM registration, loans or fake accounts.', 'আপনার এনআইডি দিয়ে সিম, লোন বা ভুয়া অ্যাকাউন্ট খোলা যায়।'),
    ],
  },
];

export function LearnView({ t, lang, onTry }: { t: T; lang: Lang; onTry: (text: string) => void }) {
  const [open, setOpen] = useState<string>('where');
  return (
    <div className="stack">
      <section className="section-head">
        <h1>{t('learnTitle')}</h1>
        <p className="muted">{t('learnSub')}</p>
      </section>
      {TOPICS.map((tp) => {
        const isOpen = open === tp.id;
        const sample = tp.sample ? SAMPLES.find((s) => s.id === tp.sample) : undefined;
        return (
          <article key={tp.id} className={`learn-card${isOpen ? ' open' : ''}`}>
            <button className="learn-head" onClick={() => setOpen(isOpen ? '' : tp.id)} aria-expanded={isOpen}>
              <span className="learn-ico">
                <Icon name={tp.icon} size={22} />
              </span>
              <span className="grow">{pick(tp.title, lang)}</span>
              <Icon name="chevronDown" size={20} className={`chev${isOpen ? ' flip' : ''}`} />
            </button>
            {isOpen && (
              <div className="learn-body rise">
                <ul className="tips">
                  {tp.points.map((p) => (
                    <li key={p.en}>{pick(p, lang)}</li>
                  ))}
                </ul>
                {sample && (
                  <button className="btn btn-secondary btn-sm" onClick={() => onTry(sample.text)}>
                    <Icon name="scan" size={16} /> {pick(sample.label, lang)}
                  </button>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
