import type { Lang } from '../engine/types.ts';
import type { T, UIKey } from '../i18n.ts';
import { digits } from '../i18n.ts';
import type { SavedJob, Status } from '../lib/tracker.ts';
import { Icon } from './Icon.tsx';
import { CATEGORY } from './ReportView.tsx';

const STATUSES: { id: Status; key: UIKey }[] = [
  { id: 'saved', key: 'stSaved' },
  { id: 'applied', key: 'stApplied' },
  { id: 'interview', key: 'stInterview' },
  { id: 'offer', key: 'stOffer' },
  { id: 'rejected', key: 'stRejected' },
  { id: 'scam', key: 'stScam' },
];

interface Props {
  t: T;
  lang: Lang;
  items: SavedJob[];
  update: (id: string, patch: Partial<SavedJob>) => void;
  remove: (id: string) => void;
  onOpen: (text: string) => void;
}

export function SavedView({ t, lang, items, update, remove, onOpen }: Props) {
  return (
    <div className="stack">
      <section className="section-head">
        <h1>{t('savedTitle')}</h1>
        <p className="muted">{t('savedSub')}</p>
      </section>
      {items.length === 0 ? (
        <div className="empty">
          <Icon name="briefcase" size={42} />
          <p>{t('savedEmpty')}</p>
        </div>
      ) : (
        <ul className="saved-list">
          {items.map((j) => (
            <li key={j.id} className={`saved lv-${j.level}`}>
              <div className="saved-head">
                <span className="risk-dot" aria-hidden="true">
                  {digits(j.risk, lang)}
                </span>
                <div className="grow">
                  <strong dir="auto">{j.title}</strong>
                  <div className="muted small">
                    {t(CATEGORY[j.category])}
                    {j.company && ` · ${j.company}`}
                    {j.deadline && ` · ${t('deadline')}: ${j.deadline.split('-').reverse().join('/')}`}
                  </div>
                </div>
                <button className="icon-btn plain" onClick={() => onOpen(j.text)} aria-label={t('open')} title={t('open')}>
                  <Icon name="chevronRight" size={20} />
                </button>
              </div>
              <div className="chips scroll">
                {STATUSES.map((s) => (
                  <button key={s.id} className={`chip sm${j.status === s.id ? ' on' : ''}${s.id === 'scam' ? ' danger' : ''}`} onClick={() => update(j.id, { status: s.id })}>
                    {t(s.key)}
                  </button>
                ))}
              </div>
              <div className="row">
                <input className="input" value={j.note} onChange={(e) => update(j.id, { note: e.target.value })} placeholder={t('notePh')} />
                <button className="icon-btn" onClick={() => remove(j.id)} aria-label={t('delete')} title={t('delete')}>
                  <Icon name="trash" size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
