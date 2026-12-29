import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzePost } from '../src/engine/index.ts';
import { SAMPLES } from '../src/data/samples.ts';

const NOW = new Date(2026, 11, 30);
const ids = (r: ReturnType<typeof analyzePost>) => r.flags.map((f) => f.id);
const greens = (r: ReturnType<typeof analyzePost>) => r.greens.map((g) => g.id);

for (const s of SAMPLES) {
  test(`sample "${s.id}" → ${s.expect.join('/')}`, () => {
    const r = analyzePost(s.text, NOW);
    assert.ok(s.expect.includes(r.level), `level=${r.level} risk=${r.risk} flags=${ids(r).join(',')} greens=${greens(r).join(',')}`);
  });
}

test('genuine job: fields, green flags and a normal salary', () => {
  const r = analyzePost(SAMPLES.find((s) => s.id === 'good-en')!.text, NOW);
  assert.equal(r.fields.company, 'Shapla Technologies Ltd');
  assert.ok(r.fields.role?.startsWith('Junior Software Engineer'), r.fields.role);
  assert.equal(r.fields.salary?.monthly, 55000);
  assert.equal(r.salary?.verdict, 'typical');
  for (const g of ['noFee', 'process', 'address', 'board', 'officialEmail']) assert.ok(greens(r).includes(g), `${g} in ${greens(r).join(',')}`);
  assert.equal(r.fields.deadline?.iso, '2027-01-20');
  assert.ok(!ids(r).includes('fee'), '“No fee is required” must not count as a fee');
});

test('overseas scam: guarantee, advance, no licence, big sum, fast Europe', () => {
  const r = analyzePost(SAMPLES.find((s) => s.id === 'overseas-bn')!.text, NOW);
  assert.equal(r.category, 'overseas');
  for (const f of ['guarantee', 'fee', 'noLicence', 'bigUpfront', 'fastEurope']) assert.ok(ids(r).includes(f), `${f} in ${ids(r).join(',')}`);
  assert.ok(r.questions.some((q) => q.en.includes('BMET')));
});

test('licensed agency gets credit for its RL number', () => {
  const r = analyzePost(SAMPLES.find((s) => s.id === 'agency-en')!.text, NOW);
  assert.ok(greens(r).includes('bmet'), greens(r).join(','));
  assert.ok(!ids(r).includes('noLicence'));
});

test('scholarship that charges a fee is flagged', () => {
  const r = analyzePost(SAMPLES.find((s) => s.id === 'scholarship-en')!.text, NOW);
  assert.equal(r.category, 'scholarship');
  assert.ok(ids(r).includes('scholarshipFee'), ids(r).join(','));
});

test('salary check: far above normal, and below the RMG minimum wage', () => {
  const hi = analyzePost('Data entry operator needed. Salary 90,000 tk per month. No experience needed.', NOW);
  assert.equal(hi.salary?.verdict, 'much-higher');
  assert.ok(ids(hi).includes('salaryHigh'));
  const lo = analyzePost('Sewing machine operator needed at our garments factory in Gazipur. Salary 9,000 taka per month.', NOW);
  assert.equal(lo.salary?.verdict, 'below-min-wage');
});

test('government circular via Teletalk is not treated as a fee scam', () => {
  const text = 'গণপ্রজাতন্ত্রী বাংলাদেশ সরকার\nনিয়োগ বিজ্ঞপ্তি\nপদের নাম: অফিস সহায়ক\nআবেদন ফি বাবদ ১১২ টাকা টেলিটক প্রিপেইড মোবাইল থেকে এসএমএস এর মাধ্যমে জমা দিতে হবে।\nhttp://dcnamunapur.teletalk.com.bd';
  const r = analyzePost(text, NOW);
  assert.ok(!ids(r).includes('fee'), ids(r).join(','));
  assert.ok(greens(r).includes('govt'));
  assert.ok(r.level === 'good' || r.level === 'unknown', r.level);
});

test('identifiers for community reports', () => {
  const r = analyzePost(SAMPLES.find((s) => s.id === 'fee-bn')!.text, NOW);
  assert.ok(r.ids.some((i) => i.kind === 'phone' && i.value === '01712345678'), JSON.stringify(r.ids));
});
