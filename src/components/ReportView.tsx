import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Category, Flag, Lang, Level, Report, Span } from '../engine/types.ts';
import type { T, UIKey } from '../i18n.ts';
import { digits, money, pick } from '../i18n.ts';
import { fetchCounts, sendReport } from '../lib/reports.ts';
import type { Counts, Reason } from '../lib/reports.ts';
import { shareText, writeClipboard } from '../lib/native.ts';
import { SITE_URL } from '../config.ts';
import { Icon } from './Icon.tsx';
import type { IconName } from './Icon.tsx';

interface Props {
  r: Report;
  t: T;
  lang: Lang;
  onReset: () => void;
  toast: (m: string) => void;
  onSave: () => void;
}

const LEVEL: Record<Level, { title: UIKey; sub: UIKey; icon: IconName }> = {
  scam: { title: 'lvScam', sub: 'lvScamSub', icon: 'octagon' },
  risky: { title: 'lvRisky', sub: 'lvRiskySub', icon: 'alert' },
  caution: { title: 'lvCaution', sub: 'lvCautionSub', icon: 'info' },
  good: { title: 'lvGood', sub: 'lvGoodSub', icon: 'checkCircle' },
  unknown: { title: 'lvUnknown', sub: 'lvUnknownSub', icon: 'help' },
};

export const CATEGORY: Record<Category, UIKey> = {
  job: 'catJob',
  internship: 'catInternship',
  overseas: 'catOverseas',
  scholarship: 'catScholarship',
  freelance: 'catFreelance',
  other: 'catOther',
};

const REASONS: { id: Reason; key: UIKey; verdict: 'scam' | 'legit' }[] = [
  { id: 'asked_fee', key: 'rsFee', verdict: 'scam' },
  { id: 'no_job', key: 'rsNoJob', verdict: 'scam' },
  { id: 'fake_company', key: 'rsFake', verdict: 'scam' },
  { id: 'harassment', key: 'rsHarass', verdict: 'scam' },
  { id: 'got_paid', key: 'rsPaid', verdict: 'legit' },
  { id: 'real_job', key: 'rsReal', verdict: 'legit' },
];

function Highlighted({ text, spans, active }: { text: string; spans: { span: Span; sev: string; id: string }[]; active: string | null }) {
  const sorted = [...spans].sort((a, b) => a.span.start - b.span.start).filter((s, i, a) => i === 0 || s.span.start >= a[i - 1].span.end);
  const out: ReactNode[] = [];
  let pos = 0;
  sorted.forEach((s, i) => {
    if (s.span.start > pos) out.push(<span key={`t${i}`}>{text.slice(pos, s.span.start)}</span>);
    out.push(
      <mark key={`m${i}`} className={`m-${s.sev}${active === s.id ? ' pulse' : ''}`} data-id={s.id}>
        {text.slice(s.span.start, s.span.end)}
      </mark>,
    );
    pos = s.span.end;
  });
  if (pos < text.length) out.push(<span key="end">{text.slice(pos)}</span>);
  return <>{out}</>;
}

export function ReportView({ r, t, lang, onReset, toast, onSave }: Props) {
  const [active, setActive] = useState<string | null>(null);
  const [counts, setCounts] = useState<{ enabled: boolean; byId: Map<string, Counts> } | null>(null);
  const [reporting, setReporting] = useState<'scam' | 'legit' | null>(null);
  const [sent, setSent] = useState(false);
  const msgRef = useRef<HTMLDivElement>(null);
  const lv = LEVEL[r.level];
  const f = r.fields;

  useEffect(() => {
    let alive = true;
    if (r.ids.length) void fetchCounts(r.ids).then((c) => alive && setCounts(c));
    else setCounts({ enabled: true, byId: new Map() });
    return () => {
      alive = false;
    };
  }, [r]);

  const totals = useMemo(() => {
    let scam = 0;
    let legit = 0;
    const reasons = new Map<Reason, number>();
    for (const c of counts?.byId.values() ?? []) {
      scam += c.scam;
      legit += c.legit;
      for (const [k, v] of Object.entries(c.reasons)) reasons.set(k as Reason, (reasons.get(k as Reason) ?? 0) + (v ?? 0));
    }
    return { scam, legit, reasons };
  }, [counts]);

  const spans = r.flags.flatMap((x) => x.spans.map((s) => ({ span: s, sev: x.severity, id: x.id })));
  const focus = (fl: Flag) => {
    const next = active === fl.id ? null : fl.id;
    setActive(next);
    if (next && fl.spans.length) requestAnimationFrame(() => msgRef.current?.querySelector(`[data-id="${fl.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };

  const report = async (verdict: 'scam' | 'legit', reason: Reason) => {
    const res = await sendReport(r.ids, verdict, reason);
    if (res === 'ok') {
      setSent(true);
      setReporting(null);
      toast(t('reportThanks'));
      void fetchCounts(r.ids).then(setCounts);
    } else toast(res === 'limit' ? t('reportLimit') : t('reportFail'));
  };

  const share = async () => {
    const lines = [
      `${t(lv.title)} — ${t('risk')} ${digits(r.risk, lang)}/${digits(100, lang)}`,
      ...r.flags.slice(0, 4).map((x) => `⚠️ ${pick(x.title, lang)}`),
      ...r.greens.slice(0, 3).map((g) => `✅ ${pick(g.title, lang)}`),
      '',
      `${t('appName')}: ${SITE_URL}`,
    ];
    const res = await shareText(t('appName'), lines.join('\n'));
    if (res === 'copied') toast(t('copied'));
  };

  const salaryPct = (v: number) => {
    if (!r.salary) return 0;
    const top = Math.max(r.salary.typicalMax * 2.2, r.salary.offeredMonthly * 1.05, 1);
    return Math.min(100, (v / top) * 100);
  };
  const svKey: Record<string, UIKey> = { 'much-higher': 'svMuchHigher', higher: 'svHigher', typical: 'svTypical', lower: 'svLower', 'below-min-wage': 'svMinWage' };

  return (
    <section className={`result lv-${r.level}`} aria-live="polite">
      <div className="verdict">
        <div className="verdict-icon">
          <Icon name={lv.icon} size={28} />
        </div>
        <div className="verdict-body">
          <span className="cat-chip">{t(CATEGORY[r.category])}</span>
          <h2>{t(lv.title)}</h2>
          <p>{t(lv.sub)}</p>
        </div>
        <div className="risk-pill" aria-label={`${t('risk')} ${r.risk}/100`}>
          <strong>{digits(r.risk, lang)}</strong>
          <span>{t('risk')}</span>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">
          <Icon name="briefcase" size={18} /> {t('jobCard')}
        </h3>
        <dl className="facts">
          <dt>{t('company')}</dt>
          <dd dir="auto">{f.company ?? <span className="faint">{t('notStated')}</span>}</dd>
          <dt>{t('role')}</dt>
          <dd dir="auto">{f.role ?? <span className="faint">{t('notStated')}</span>}</dd>
          <dt>{t('salary')}</dt>
          <dd dir="auto">{f.salary ? f.salary.raw : f.negotiable ? t('negotiable') : <span className="faint">{t('notStated')}</span>}</dd>
          <dt>{t('location')}</dt>
          <dd dir="auto">{f.location ?? (f.countries.length ? f.countries.join(', ') : <span className="faint">{t('notStated')}</span>)}</dd>
          {f.deadline && (
            <>
              <dt>{t('deadline')}</dt>
              <dd>{f.deadline.iso.split('-').reverse().join('/')}</dd>
            </>
          )}
          <dt>{t('contact')}</dt>
          <dd className="contact-chips">
            {[...f.phones, ...f.emails, ...f.websites.slice(0, 3), ...f.chat].map((c) => (
              <span key={c} className="mini-chip">
                {c}
              </span>
            ))}
            {!f.phones.length && !f.emails.length && !f.websites.length && !f.chat.length && <span className="faint">{t('notStated')}</span>}
          </dd>
          {f.applyVia && (
            <>
              <dt>{t('applyVia')}</dt>
              <dd dir="auto">{f.applyVia}</dd>
            </>
          )}
        </dl>
      </div>

      <div className="card">
        <h3 className="card-title red">
          <Icon name="alert" size={18} /> {t('redTitle')}
        </h3>
        {r.flags.length ? (
          <ul className="flags">
            {r.flags.map((x) => (
              <li key={`${x.id}-${x.spans[0]?.start ?? x.source}`}>
                <button className={`flag sev-${x.severity}${active === x.id ? ' active' : ''}`} onClick={() => focus(x)}>
                  <span className="flag-dot" />
                  <span className="flag-main">
                    <span className="flag-title">{pick(x.title, lang)}</span>
                    <span className="flag-detail">{pick(x.detail, lang)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t('noRed')}</p>
        )}
        <h3 className="card-title green">
          <Icon name="checkCircle" size={18} /> {t('greenTitle')}
        </h3>
        {r.greens.length ? (
          <ul className="greens">
            {r.greens.map((g) => (
              <li key={g.id}>
                <Icon name="check" size={16} />
                <span>
                  <b>{pick(g.title, lang)}</b> <span className="muted">{pick(g.detail, lang)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small">{t('noGreen')}</p>
        )}
        {spans.length > 0 && (
          <div className="message" ref={msgRef} dir="auto">
            <Highlighted text={r.text} spans={spans} active={active} />
          </div>
        )}
      </div>

      {r.salary && (
        <div className={`card salary sv-${r.salary.verdict}`}>
          <h3 className="card-title">
            <Icon name="banknote" size={18} /> {t('salaryTitle')}
          </h3>
          <div className="salary-bar" aria-hidden="true">
            <i className="band" style={{ left: `${salaryPct(r.salary.typicalMin)}%`, width: `${salaryPct(r.salary.typicalMax) - salaryPct(r.salary.typicalMin)}%` }} />
            <i className="offer" style={{ left: `${salaryPct(r.salary.offeredMonthly)}%` }} />
          </div>
          <p className="small">{t('salaryTypical', { r: pick(r.salary.label, lang), a: money(r.salary.typicalMin, lang), b: money(r.salary.typicalMax, lang) })}</p>
          <p className="small">
            <b>{t('salaryOffered', { v: money(r.salary.offeredMonthly, lang) })}</b> — {t(svKey[r.salary.verdict])}
          </p>
          <p className="fine">{t('salaryNote')}</p>
        </div>
      )}

      <div className="card">
        <h3 className="card-title">
          <Icon name="message" size={18} /> {t('questionsTitle')}
        </h3>
        <ol className="questions">
          {r.questions.map((q) => (
            <li key={q.en}>{pick(q, lang)}</li>
          ))}
        </ol>
        <button
          className="btn btn-secondary btn-sm"
          onClick={async () => {
            await writeClipboard(r.questions.map((q, i) => `${i + 1}. ${pick(q, lang)}`).join('\n'));
            toast(t('copied'));
          }}
        >
          <Icon name="copy" size={16} /> {t('copyQuestions')}
        </button>
      </div>

      {r.verify.length > 0 && (
        <div className="card">
          <h3 className="card-title">
            <Icon name="scan" size={18} /> {t('verifyTitle')}
          </h3>
          <ul className="verify">
            {r.verify.map((v) => (
              <li key={v.id}>
                <a href={v.url} target="_blank" rel="noopener noreferrer">
                  <Icon name="external" size={15} /> {pick(v.label, lang)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {r.ids.length > 0 && (
        <div className="card community">
          <h3 className="card-title">
            <Icon name="users" size={18} /> {t('communityTitle')}
          </h3>
          <p className="muted small">{t('communitySub')}</p>
          {!counts ? (
            <p className="small">
              <span className="spinner sm" />
            </p>
          ) : !counts.enabled ? (
            <p className="small muted">{t('communityOff')}</p>
          ) : totals.scam + totals.legit === 0 ? (
            <p className="small">{t('communityNone')}</p>
          ) : (
            <div className="row wrap">
              {totals.scam > 0 && <span className="badge danger">{t('communityScam', { n: totals.scam })}</span>}
              {totals.legit > 0 && <span className="badge ok">{t('communityLegit', { n: totals.legit })}</span>}
            </div>
          )}
          {counts?.enabled && !sent && (
            <>
              {!reporting ? (
                <div className="row wrap">
                  <button className="btn btn-ghost btn-sm" onClick={() => setReporting('scam')}>
                    <Icon name="alert" size={15} /> {t('reportScam')}
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setReporting('legit')}>
                    <Icon name="checkCircle" size={15} /> {t('reportLegit')}
                  </button>
                </div>
              ) : (
                <div className="report-box rise">
                  <p className="small">
                    <b>{t('reportWhy')}</b>
                  </p>
                  <div className="chips">
                    {REASONS.filter((x) => x.verdict === reporting).map((x) => (
                      <button key={x.id} className="chip" onClick={() => void report(reporting, x.id)}>
                        {t(x.key)}
                      </button>
                    ))}
                    <button className="chip" onClick={() => setReporting(null)}>
                      <Icon name="x" size={14} /> {t('close')}
                    </button>
                  </div>
                  <p className="fine">{t('reportNote')}</p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <div className="result-actions three">
        <button className="btn btn-secondary" onClick={onSave}>
          <Icon name="briefcase" size={18} /> {t('save')}
        </button>
        <button className="btn btn-ghost" onClick={share}>
          <Icon name="share" size={18} /> {t('share')}
        </button>
        <button className="btn btn-ghost" onClick={onReset}>
          <Icon name="rotate" size={18} /> {t('checkAnother')}
        </button>
      </div>
      <p className="fine center">{t('disclaimer')}</p>
    </section>
  );
}
