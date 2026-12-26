# DuitKu

**How much can I spend today?** A private money tracker for the phone. It works offline, needs no account, and keeps every record on the device.

Current version: **2.0.0** (also shown at the bottom of the app)

## How it works

One sum runs the whole app:

```
(balance − savings − bills due before the next money) ÷ days left = what you can spend today
```

Spend less today and tomorrow goes up. Spend more and the app shows ways to cover it.

## What it does

- **Dashboard:** today's number, this month against last month, the week, balance, savings, bills and loans.
- **Quick entry:** type `13.5`, `8+3.5` or `lunch 12`, or tap a button for the things you buy often. Every save can be undone.
- **Any income:** salary, allowance, or none at all. With no fixed income you choose how many days the money must last.
- **Bills and debts:** monthly, yearly or one-off, set aside before the daily number.
- **Check balance:** enter the real balance and the app works out what was never recorded.
- **Going over:** spread it out, cover it tomorrow, or take it from savings.
- **Weekly story and month pages:** open any past month and correct its records.
- **Malay and English.**

## Your data

- Records live in the browser's IndexedDB on this device. Clearing the site's data deletes them, so make a backup now and then: *Data and settings → Make backup*.
- The backup is a plain JSON file and is **not encrypted**.
- *Bring data in* reads a DuitKu backup (old or new) or pasted notes with headings like `Bulan 11`. It replaces the current records.
- Records from version 1 are converted when version 2 first opens. The originals are not changed and can still be downloaded. Accounts and categories are gone: balances are added together and a category becomes the record's name.

## Run it

```
yarn
yarn dev        # local server
yarn test       # money, import and migration checks
yarn typecheck
yarn build      # output in dist/
```

Built with React, TypeScript and Vite. Netlify publishes `dist/` whenever `main` is pushed. There is no backend and there are no environment variables.

| File | Holds |
|---|---|
| `src/flow.ts` | All the money rules |
| `src/parse.ts` | Reading amounts and pasted notes |
| `src/data.ts` | Backup, import and conversion from version 1 |
| `src/db.ts` | Storage on the device |
| `src/i18n.ts` | Every word in both languages |
| `src/App.tsx`, `src/sheets.tsx`, `src/ui.tsx` | The screens |
| `src/finance.ts`, `src/types.ts` | Version 1 data, kept for conversion |
| `public/sw.js` | Offline support |

`public/icon.svg` is the icon source. Export the 192 and 512 PNG files from it again if it changes.

## Versions

The number follows [Semantic Versioning](https://semver.org) and is set only in `package.json`:

- **Major:** the way the app works or saves data changes.
- **Minor:** something new is added.
- **Patch:** something is fixed.

### 2.0.0

- New dashboard and flow built around today's number
- Bills, loans, savings, weekly story, notes import and one-tap entry
- New icon, and updates now show on the first open
- Accounts, categories and transfers removed

### 1.0.0

- Accounts, categories, monthly summary, JSON backup, Malay and English

## Credit

Made by [mAzmeerm](https://github.com/mAzmeerm).
