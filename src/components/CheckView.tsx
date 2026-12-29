import { useEffect, useRef, useState } from 'react';
import type { ClipboardEvent, DragEvent } from 'react';
import type { Lang, Report } from '../engine/types.ts';
import type { T } from '../i18n.ts';
import { pick } from '../i18n.ts';
import { SAMPLES } from '../data/samples.ts';
import { readClipboard } from '../lib/native.ts';
import { readImageText, shrinkImage } from '../lib/ocr.ts';
import type { OcrStage } from '../lib/ocr.ts';
import { Icon } from './Icon.tsx';
import { ReportView } from './ReportView.tsx';

interface Props {
  t: T;
  lang: Lang;
  text: string;
  setText: (s: string) => void;
  report: Report | null;
  onRun: (text: string) => void;
  onReset: () => void;
  incomingImage: string | null;
  clearIncomingImage: () => void;
  toast: (m: string) => void;
  onSave: (r: Report) => void;
}

export function CheckView(p: Props) {
  const { t, lang, text, setText, report, onRun, toast } = p;
  const [ocr, setOcr] = useState<{ stage: OcrStage; progress: number } | null>(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const prev = useRef<Report | null>(null);

  useEffect(() => {
    if (report && report !== prev.current) requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    prev.current = report;
  }, [report]);

  const handleImage = async (img: Blob | string) => {
    if (ocr) return;
    setOcr({ stage: 'loading', progress: 0 });
    try {
      const src = typeof img === 'string' ? img : await shrinkImage(img);
      const out = await readImageText(src, (stage, progress) => setOcr({ stage, progress }));
      if (out.replace(/\s/g, '').length < 8) throw new Error('empty');
      setText(out);
      onRun(out);
      toast(t('ocrDone'));
    } catch {
      toast(t('ocrFail'));
    } finally {
      setOcr(null);
    }
  };

  useEffect(() => {
    if (p.incomingImage) {
      const img = p.incomingImage;
      p.clearIncomingImage();
      void handleImage(img);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.incomingImage]);

  const doPaste = async () => {
    try {
      const s = await readClipboard();
      if (!s.trim()) return toast(t('pasteEmpty'));
      setText(s);
      onRun(s);
    } catch {
      toast(t('pasteFail'));
      areaRef.current?.focus();
    }
  };

  const submit = () => (text.trim() ? onRun(text) : areaRef.current?.focus());
  const onPasteEvt = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/'));
    if (f) {
      e.preventDefault();
      void handleImage(f);
    }
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const f = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/'));
    if (f) void handleImage(f);
    else {
      const s = e.dataTransfer.getData('text/plain');
      if (s) setText(s);
    }
  };

  const pct = ocr ? Math.round(ocr.stage === 'reading' ? 40 + ocr.progress * 60 : ocr.progress * 40) : 0;

  return (
    <div className="stack">
      {!report && (
        <section className="hero">
          <h1>{t('heroTitle')}</h1>
          <p className="muted">{t('heroSub')}</p>
        </section>
      )}
      <div
        className={`composer${drag ? ' drag' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
      >
        <textarea
          ref={areaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={onPasteEvt}
          onKeyDown={(e) => e.key === 'Enter' && (e.ctrlKey || e.metaKey) && submit()}
          placeholder={t('placeholder')}
          rows={report ? 3 : 7}
          dir="auto"
          aria-label={t('placeholder')}
        />
        {ocr && (
          <div className="ocr-overlay" role="status">
            <div className="spinner" />
            <span>{ocr.stage === 'loading' ? t('ocrLoading') : t('ocrReading')}</span>
            <div className="progress">
              <i style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
        <div className="composer-tools">
          <button type="button" className="tool" onClick={doPaste}>
            <Icon name="clipboard" size={18} /> {t('paste')}
          </button>
          <button type="button" className="tool" onClick={() => fileRef.current?.click()} disabled={Boolean(ocr)}>
            <Icon name="image" size={18} /> {t('screenshot')}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void handleImage(f);
            }}
          />
          <span className="grow" />
          {text && (
            <button type="button" className="tool ghost" onClick={p.onReset} aria-label={t('clear')}>
              <Icon name="x" size={18} />
            </button>
          )}
        </div>
      </div>
      <button className="btn btn-primary btn-lg btn-block" onClick={submit} disabled={Boolean(ocr)}>
        <Icon name="shield" size={20} /> {t('check')}
      </button>
      <p className="privacy-line">
        <Icon name="lock" size={14} /> {t('privacy')}
      </p>
      {!report && (
        <section>
          <h2 className="mini-head">{t('examples')}</h2>
          <div className="chips">
            {SAMPLES.map((s) => (
              <button
                key={s.id}
                className="chip"
                onClick={() => {
                  setText(s.text);
                  onRun(s.text);
                }}
              >
                <Icon name={s.expect.includes('good') ? 'checkCircle' : 'alert'} size={15} />
                {pick(s.label, lang)}
              </button>
            ))}
          </div>
        </section>
      )}
      {report && (
        <div ref={resultRef} className="result-anchor">
          <ReportView key={report.text} r={report} t={t} lang={lang} onReset={p.onReset} toast={toast} onSave={() => p.onSave(report)} />
        </div>
      )}
    </div>
  );
}
