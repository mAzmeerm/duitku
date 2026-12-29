<div align="center">

<img src="public/icon.svg" width="88" alt="">

# DuitKu

**Open it. See one number. That's what you can spend today.**

A private money tracker for your phone. No account, no signal needed, in Malay and English.

`v2.3.1`

<img src=".github/screens.png" alt="Four DuitKu screens with sample data: what is left of a daily target with a note that the money lasts 9 days, the keypad with name buttons and a reason, the month added up by item, and every grocery trip in it">

<sub>Sample data, not a real wallet.</sub>

</div>

## Why it exists

The first DuitKu was a proper finance app: accounts, categories, forms. I kept going back to my notes app, because typing `13.5 + 6.20` is faster than filling in a form.

So version 2 starts from the notes. Type a number, nothing else is required, and get something back for it: how much is left for today.

## One sum runs everything

```
  RM 1,577.50   in the bank you spend from
− RM   450.00   rent due before payday
─────────────
  RM 1,127.50   ÷ 11 days  =  RM 102.50 today
```

Your savings bank is kept separate and never counts. Spend less and tomorrow goes up. Spend more and DuitKu shows what it costs, then lets you choose how to cover it.

## What you can do

| | |
|---|---|
| ⚡ **Log it in seconds** | Type `13.5`, `8+3.5` or `lunch 12`. The things you buy often become one-tap buttons, and names whose price changes wait on the keypad. Add a reason if you like. Undo is always there. |
| 💸 **Go over without panic** | Spread it until payday, cover it tomorrow, or take it from savings. You see the result before you choose. |
| 🎯 **Set a daily target** | Optional. If it is too high to reach payday, DuitKu says how many days the money lasts and what amount would be enough. |
| 🙈 **Forget to log** | Enter what your spending bank really holds. If it differs, DuitKu asks why: spent, moved to savings, or an earlier mistake. |
| 🏠 **Pay the boring stuff** | Rent, loans and road tax are set aside before they can look like spending money. |
| 🛒 **See what groceries cost** | A month can be added up by item. Tap one to see each purchase, its reason, and how it compares with last month. |
| 📖 **Read your week** | A short story every Sunday: the total, the most expensive day, and what comes next. |
| 🌧️ **Have no salary** | Allowance or no fixed income works too. Say how many days the money has to last. |
| 📝 **Bring your notes** | Paste a list like the one below and it becomes month pages. |

```
Bulan 11
Simpanan - 500
Income
Elaun - 750
Spend
Belanja - 13.5 + 6.20 + 4
```

## Your data stays yours

Records are kept on your phone and are never sent anywhere. That has two consequences:

- **Clearing the browser's data deletes your records.** Make a backup now and then under *Settings*.
- **The backup file is not encrypted.** Keep it somewhere private.

When a new version is out, the app asks you to reload. Your records stay.

Coming from version 1? Your records are converted the first time version 2 opens, and the originals stay untouched and downloadable.

## Run it yourself

```
yarn
yarn dev
```

<details>
<summary><b>For developers</b></summary>

<br>

```
yarn test        # money, import and conversion checks
yarn typecheck
yarn build       # output in dist/
```

React, TypeScript and Vite. No backend and no environment variables. Cloudflare builds and publishes `dist/` whenever `main` is pushed, as a Worker with only static files: build command `yarn build`, deploy command `npx wrangler deploy`, settings in `wrangler.jsonc`. `public/404.html` must stay, or a missing script would be answered with the main page.

| File | Holds |
|---|---|
| `src/flow.ts` | All the money rules |
| `src/parse.ts` | Reading amounts and pasted notes |
| `src/data.ts` | Backup, import and conversion from version 1 |
| `src/db.ts` | Storage on the device (IndexedDB) |
| `src/i18n.ts` | Every word in both languages |
| `src/App.tsx`, `src/sheets.tsx`, `src/ui.tsx` | The screens |
| `src/finance.ts`, `src/types.ts` | Version 1 data, kept for conversion |
| `public/sw.js` | Offline support |

`public/icon.svg` is the icon source. Export the 192 and 512 PNG files from it again if it changes.

**Versioning** follows [Semantic Versioning](https://semver.org). The app reads its number from `package.json`; update the one at the top of this page too.

- **Major:** the way the app works or saves data changes.
- **Minor:** something new is added.
- **Patch:** something is fixed.

</details>

<details>
<summary><b>What changed in each version</b></summary>

<br>

**2.3.1**

- The phone keyboard no longer covers the box you are typing in on Android.

**2.3.0**
- Optional daily target, set from the dashboard, with how many days the money lasts when the target is too high
- Optional reason for each spend
- Month page can add spending up by item
- Names you use often are one tap on the keypad, with or without a fixed price
- When a new version is out while the app is open, it asks you to reload
- Fixed: with reduced motion on, a banknote stayed on screen after spending

**2.2.0**
- One Settings page, opened from the top of the dashboard: income, savings, bills, buttons, language, theme and data
- Start over: delete every record on the phone

**2.1.0**
- Spending bank and savings bank are separate, and money can move between them
- A balance that does not match is no longer assumed to be spending: the app asks why
- Differences already recorded as spending can be corrected from the month page

**2.0.0**
- New dashboard and flow built around today's number
- Bills, loans, savings, weekly story, notes import and one-tap entry
- New icon, and updates now show on the first open
- Accounts, categories and transfers removed

**1.0.0**
- Accounts, categories, monthly summary, JSON backup, Malay and English

</details>

---

<div align="center">

Made by [mAzmeerm](https://github.com/mAzmeerm), for one wallet: mine.

</div>
