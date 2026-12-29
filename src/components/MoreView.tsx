import { useEffect, useState } from 'react';
import type { Lang } from '../engine/types.ts';
import type { T } from '../i18n.ts';
import type { ThemePref } from '../App.tsx';
import { APK_URL, APP_VERSION, REPO_URL } from '../config.ts';
import { isNative } from '../lib/native.ts';
import { canInstall, isIos, isStandalone, onInstallChange, promptInstall } from '../lib/pwa.ts';
import { Icon } from './Icon.tsx';

interface Props {
  t: T;
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: ThemePref;
  setTheme: (t: ThemePref) => void;
}

export function MoreView({ t, lang, setLang, theme, setTheme }: Props) {
  const [installable, setInstallable] = useState(canInstall());
  useEffect(() => onInstallChange(() => setInstallable(canInstall())), []);
  return (
    <div className="stack">
      <section className="section-head">
        <h1>{t('moreTitle')}</h1>
      </section>
      <div className="card">
        <h3 className="card-title">
          <Icon name="gear" size={18} /> {t('settings')}
        </h3>
        <div className="setting">
          <span>{t('language')}</span>
          <div className="seg">
            <button className={lang === 'bn' ? 'on' : ''} onClick={() => setLang('bn')}>
              বাংলা
            </button>
            <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>
              English
            </button>
          </div>
        </div>
        <div className="setting">
          <span>{t('theme')}</span>
          <div className="seg">
            {(['system', 'light', 'dark'] as ThemePref[]).map((th) => (
              <button key={th} className={theme === th ? 'on' : ''} onClick={() => setTheme(th)}>
                {t(th === 'system' ? 'themeSystem' : th === 'light' ? 'themeLight' : 'themeDark')}
              </button>
            ))}
          </div>
        </div>
      </div>
      {!isNative && (
        <div className="card">
          <h3 className="card-title">
            <Icon name="smartphone" size={18} /> {t('getApp')}
          </h3>
          <p className="muted small">{t('getAppSub')}</p>
          <div className="stack-sm">
            <a className="btn btn-primary btn-block" href={APK_URL}>
              <Icon name="download" size={18} /> {t('androidApk')}
            </a>
            {installable && !isStandalone() && (
              <button className="btn btn-secondary btn-block" onClick={() => void promptInstall()}>
                <Icon name="download" size={18} /> {t('installPwa')}
              </button>
            )}
            {isIos() && !isStandalone() && <p className="muted small">{t('iosHint')}</p>}
          </div>
        </div>
      )}
      <div className="card card-soft">
        <h3 className="card-title">
          <Icon name="lock" size={18} /> {t('privacyTitle')}
        </h3>
        <p>{t('privacyBody')}</p>
      </div>
      <div className="card">
        <h3 className="card-title">
          <Icon name="info" size={18} /> {t('aboutTitle')}
        </h3>
        <p>{t('aboutBody')}</p>
        <a className="btn btn-ghost" href={REPO_URL} target="_blank" rel="noopener noreferrer">
          <Icon name="code" size={18} /> {t('source')} <Icon name="external" size={14} />
        </a>
        <p className="fine">v{APP_VERSION}</p>
      </div>
    </div>
  );
}
