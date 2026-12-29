<div align="center">

<img src="public/icons/icon-192.png" width="88" alt="Jachai logo" />

# Jachai · যাচাই

**Verify a job before you apply — a free job, overseas-employment and scholarship checker for Bangladesh.**

Paste a job post, a Facebook “urgent hiring” post, an overseas visa offer, an internship or a scholarship.
Jachai shows the **warning signs and the good signs** (with the exact words highlighted), checks if the
**salary is realistic**, gives you **questions to ask the recruiter**, links to **verify the employer**,
and shows **anonymous community reports** about the same phone numbers and websites.

[**Open the web app**](https://jachai-app.vercel.app) ·
[**Download for Android (APK)**](https://github.com/1804091Sadia/jachai/releases/latest/download/Jachai.apk) ·
[Report an issue](https://github.com/1804091Sadia/jachai/issues)

</div>

| Verify a post | A scam, explained | A genuine job, credited | Safe job search |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/home.png" width="200" alt="Home" /> | <img src="docs/screenshots/scam.png" width="200" alt="Scam report" /> | <img src="docs/screenshots/genuine.png" width="200" alt="Genuine job report" /> | <img src="docs/screenshots/learn.png" width="200" alt="Learn" /> |

## Why

Fake jobs are one of the most common scams in Bangladesh: “registration fee 500 tk”, “earn 3,000 a day from
home”, “guaranteed Malaysia/Romania visa — advance 1 lakh”, “fully funded scholarship, pay the processing fee”.
Students, fresh graduates and migrant workers lose savings, documents and time. Most advice is generic; Jachai
looks at *this* post and explains, fairly, what is right and what is wrong with it.

## Features

- **Trust report** with a risk score and a verdict (likely scam · risky · some concerns · looks genuine · not enough information).
- **Red flags with evidence**, in Bangla, English and Banglish: fees before joining, payment to personal bKash/Nagad numbers, easy-money claims, task/“like videos” jobs, MLM/refer-and-earn, guaranteed visas or jobs, fast Europe work permits, lakh-taka advances, early NID/passport requests, WhatsApp-only contact, big-brand impersonation, risky links (look-alike domains, shorteners, APKs).
- **Green flags** so genuine employers get credit: “no fee” statements, a real selection process, a full office address, company e-mail domain, Bdjobs/LinkedIn listings, government Teletalk circulars, BMET recruiting licence (RL) numbers.
- **Salary reality check** against rough typical monthly ranges for 19 common roles (and the RMG minimum wage).
- **What the post says**: company, position, salary, location, deadline, contacts and how to apply — extracted automatically.
- **Questions to ask the recruiter**, generated from what is missing or worrying (copy and send).
- **Verify it yourself**: one-tap links to search the company and numbers, Google Maps, LinkedIn, Bdjobs, WHOIS, RJSC and BMET.
- **Community reports** (anonymous): see if others reported the same phone, e-mail or website — and report your own experience.
- **My jobs**: a small application tracker (saved → applied → interview → offer), stored on the device.
- **Safe job search** guide, screenshot reading (OCR), share-into-app on Android, PWA (works offline), light/dark.

## Privacy

The post is analysed on the device; nothing is uploaded. Community reports send only **one-way SHA-256 hashes**
of phone numbers, e-mails, domains and company names (never the post, the user’s name, number or IP), stored as
private counters in Vercel Blob. Reports are unverified and shown as such.

## How it works

```
post ─► normalise (Bangla digits, nukta letters, zero-width chars; keep a map to the original text)
     ├─► job rules (fees, guarantees, MLM, overseas …) + shared scam rules from Shotorko ─┐
     ├─► green-flag rules + link analysis (offline)                                       │
     ├─► field extraction (company, role, salary, location, contacts, deadline)           ├─► noisy-OR risk + level
     ├─► salary band check, category (job / overseas / scholarship / internship)          │
     └─► combinations (chat-only, big name + fee, overseas without RL, scholarship fee) ──┘
                                     └─► questions to ask · verification links · identifiers for reports
```

Green flags never cancel a strong red flag: a post with a fee demand stays risky even if it lists an address.

## Run it yourself

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine tests with real-style posts (Node 22+)
npm run build
```

Community reports need a Vercel Blob store connected to the project (`BLOB_READ_WRITE_TOKEN`). Without it the
rest of the app works and the reports card says reports are unavailable.

**Android:** JDK 21 + Android SDK (API 37), then `npm run cap:sync` and `cd android && ./gradlew assembleDebug`.

## Project structure

```
src/engine/       rules, extraction, salary bands, questions, verification links (pure TypeScript)
src/components/   React UI: verify, trust report, my jobs, safe job search, more
api/reports.ts    community reports (Vercel function + private Vercel Blob counters)
android/          Capacitor Android project with a share target for text and screenshots
```

## Disclaimer

Jachai gives guidance, not a guarantee, and says nothing about any specific company beyond what the post itself
shows. Salary ranges are rough estimates. Community reports are anonymous and unverified. Sample posts in this
repository are invented.

## License

[MIT](LICENSE) © 2026 Sadia Islam Nova
