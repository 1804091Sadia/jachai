import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { analyzePost } from './engine/index.ts';
import type { Lang, Report } from './engine/types.ts';
import { initialLang, makeT } from './i18n.ts';
import type { UIKey } from './i18n.ts';
import { load, save } from './lib/storage.ts';
import { exitApp, listenForShares, onBackButton, setSystemBars } from './lib/native.ts';
import { useTracker } from './lib/tracker.ts';
import { Icon, Logo } from './components/Icon.tsx';
import type { IconName } from './components/Icon.tsx';
import { CheckView } from './components/CheckView.tsx';
import { SavedView } from './components/SavedView.tsx';
import { LearnView } from './components/LearnView.tsx';
import { MoreView } from './components/MoreView.tsx';

export type Tab = 'check' | 'saved' | 'learn' | 'more';
export type ThemePref = 'system' | 'light' | 'dark';

const TABS: { id: Tab; icon: IconName; label: UIKey }[] = [
  { id: 'check', icon: 'scan', label: 'navCheck' },
  { id: 'saved', icon: 'briefcase', label: 'navSaved' },
  { id: 'learn', icon: 'book', label: 'navLearn' },
  { id: 'more', icon: 'monitor', label: 'navMore' },
];

export function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [theme, setTheme] = useState<ThemePref>(() => load<ThemePref>('jachai.theme', 'system'));
  const [tab, setTab] = useState<Tab>('check');
  const [text, setText] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [incomingImage, setIncomingImage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const tracker = useTracker();
  const t = useMemo(() => makeT(lang), [lang]);

  useEffect(() => {
    save('jachai.lang', lang);
    document.documentElement.lang = lang;
    document.title = lang === 'bn' ? 'যাচাই · আবেদনের আগে যাচাই করুন' : 'Jachai · Verify before you apply';
  }, [lang]);

  useEffect(() => {
    save('jachai.theme', theme);
    const root = document.documentElement;
    if (theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = theme;
    const apply = () => setSystemBars(theme === 'dark' || (theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches));
    apply();
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener?.('change', apply);
    return () => mq?.removeEventListener?.('change', apply);
  }, [theme]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const toastTimer = useRef<number | undefined>(undefined);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const run = useCallback((txt: string) => {
    if (!txt.trim()) return;
    setReport(analyzePost(txt));
  }, []);

  const loadAndRun = useCallback(
    (txt: string) => {
      setTab('check');
      setText(txt);
      run(txt);
    },
    [run],
  );

  const reset = useCallback(() => {
    setReport(null);
    setText('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const live = useRef({ tab, report, loadAndRun, showToast, t });
  live.current = { tab, report, loadAndRun, showToast, t };

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const shared = [p.get('title'), p.get('text'), p.get('url')].filter((x): x is string => Boolean(x?.trim())).join('\n').trim();
    const tabParam = p.get('tab') as Tab | null;
    if (shared) live.current.loadAndRun(shared);
    else if (tabParam && TABS.some((x) => x.id === tabParam)) setTab(tabParam);
    if (shared || tabParam) window.history.replaceState(null, '', window.location.pathname);
    return listenForShares((d) => {
      if (d.kind === 'text' && d.text) {
        live.current.loadAndRun(d.text);
        live.current.showToast(live.current.t('sharedIn'));
      } else if (d.dataUrl) {
        setTab('check');
        setReport(null);
        setIncomingImage(d.dataUrl);
      }
    });
  }, []);

  useEffect(() => {
    let off = () => {};
    void onBackButton(() => {
      const s = live.current;
      if (s.tab === 'check' && s.report) setReport(null);
      else if (s.tab !== 'check') setTab('check');
      else void exitApp();
    }).then((f) => (off = f));
    return () => off();
  }, []);

  const goTab = (id: Tab) => {
    setTab(id);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="brand" onClick={() => goTab('check')} aria-label={t('appName')}>
            <Logo size={32} />
            <span className="brand-text">
              <strong>{lang === 'bn' ? 'যাচাই' : 'Jachai'}</strong>
              <small>{t('tagline')}</small>
            </span>
          </button>
          <nav className="tabs-desktop" aria-label="Main">
            {TABS.map((x) => (
              <button key={x.id} className={`tab-pill${tab === x.id ? ' active' : ''}`} onClick={() => goTab(x.id)}>
                <Icon name={x.icon} size={18} />
                {t(x.label)}
              </button>
            ))}
          </nav>
          <div className="top-actions">
            <div className="seg" role="group" aria-label={t('language')}>
              <button className={lang === 'bn' ? 'on' : ''} onClick={() => setLang('bn')} lang="bn">
                বাং
              </button>
              <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')} lang="en">
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      {!online && (
        <div className="offline-bar" role="status">
          <Icon name="wifiOff" size={16} /> {t('offline')}
        </div>
      )}

      <main className="main">
        {tab === 'check' && (
          <CheckView
            t={t}
            lang={lang}
            text={text}
            setText={setText}
            report={report}
            onRun={run}
            onReset={reset}
            incomingImage={incomingImage}
            clearIncomingImage={() => setIncomingImage(null)}
            toast={showToast}
            onSave={(r) => {
              tracker.add({
                id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
                title: r.fields.role ?? r.fields.company ?? r.text.slice(0, 60),
                company: r.fields.company,
                text: r.text,
                level: r.level,
                risk: r.risk,
                category: r.category,
                status: r.level === 'scam' ? 'scam' : 'saved',
                note: '',
                deadline: r.fields.deadline?.iso,
                savedAt: Date.now(),
              });
              showToast(t('saved'));
            }}
          />
        )}
        {tab === 'saved' && <SavedView t={t} lang={lang} items={tracker.items} update={tracker.update} remove={tracker.remove} onOpen={loadAndRun} />}
        {tab === 'learn' && <LearnView t={t} lang={lang} onTry={loadAndRun} />}
        {tab === 'more' && <MoreView t={t} lang={lang} setLang={setLang} theme={theme} setTheme={setTheme} />}
      </main>

      <nav className="bottom-nav" aria-label="Main">
        {TABS.map((x) => (
          <button key={x.id} className={tab === x.id ? 'active' : ''} onClick={() => goTab(x.id)}>
            <span className="nav-ico">
              <Icon name={x.icon} size={22} />
              {x.id === 'saved' && tracker.items.length > 0 && <span className="dot">{tracker.items.length}</span>}
            </span>
            <span>{t(x.label)}</span>
          </button>
        ))}
      </nav>

      <div className={`toast${toast ? ' show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
