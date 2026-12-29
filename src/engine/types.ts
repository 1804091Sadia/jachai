export type Lang = 'en' | 'bn';

export interface L10n {
  en: string;
  bn: string;
}

export interface Span {
  start: number;
  end: number;
}

export type Severity = 'high' | 'medium' | 'low';

/** Free-form tags (shared with the Shotorko lexicon and link checker). */
export type ScamType = string;

export interface Flag {
  id: string;
  severity: Severity;
  weight: number;
  types: ScamType[];
  title: L10n;
  detail: L10n;
  spans: Span[];
  source: 'text' | 'link' | 'sender' | 'combo' | 'salary';
}

export interface Green {
  id: string;
  weight: number;
  title: L10n;
  detail: L10n;
  spans: Span[];
}

export type LinkVerdict = 'official' | 'danger' | 'caution' | 'unknown';

export interface LinkReport {
  raw: string;
  host: string;
  domain: string;
  span: Span;
  verdict: LinkVerdict;
  risk: number;
  official?: string;
  flags: Flag[];
}

export type DateKind = 'deadline' | 'payment' | 'event' | 'expiry' | 'start' | 'issue' | 'birth' | 'other';

export interface FoundDate {
  iso: string;
  kind: DateKind;
  span: Span;
  context: string;
  time?: string;
  inferredYear?: boolean;
}

export type Category = 'job' | 'internship' | 'overseas' | 'scholarship' | 'freelance' | 'other';

export type Period = 'month' | 'day' | 'week' | 'hour' | 'year' | 'task' | 'unknown';

export interface SalaryInfo {
  raw: string;
  min: number;
  max: number;
  period: Period;
  /** Upper end converted to a monthly figure (0 when not convertible). */
  monthly: number;
  span: Span;
}

export interface SalaryCheck {
  role: string;
  label: L10n;
  typicalMin: number;
  typicalMax: number;
  offeredMonthly: number;
  verdict: 'much-higher' | 'higher' | 'typical' | 'lower' | 'below-min-wage';
}

export interface Fields {
  company?: string;
  role?: string;
  location?: string;
  salary?: SalaryInfo;
  negotiable?: boolean;
  deadline?: FoundDate;
  phones: string[];
  emails: string[];
  websites: string[];
  chat: string[];
  countries: string[];
  applyVia?: string;
}

export type Level = 'scam' | 'risky' | 'caution' | 'good' | 'unknown';

export interface VerifyLink {
  id: string;
  label: L10n;
  url: string;
}

export interface Identifier {
  kind: 'phone' | 'email' | 'domain' | 'company';
  value: string;
}

export interface Report {
  text: string;
  category: Category;
  level: Level;
  risk: number;
  fields: Fields;
  flags: Flag[];
  greens: Green[];
  links: LinkReport[];
  salary?: SalaryCheck;
  questions: L10n[];
  verify: VerifyLink[];
  ids: Identifier[];
}
