# Hearth — Offline Household Budget

<p>
  <a href="https://make.fun/c/best-household-budget-site-20261126-1457"><img src="https://make.fun/badge/best-household-budget-site-20261126-1457.svg" alt="Make.fun competition"></a>
  <a href="https://make.fun/c/best-household-budget-site-20261126-1457"><img src="https://make.fun/badge/best-household-budget-site-20261126-1457/mechanjc/hearth-household-budget/rank.svg" alt="Make.fun rank"></a>
  <a href="https://make.fun/c/best-household-budget-site-20261126-1457"><img src="https://make.fun/badge/best-household-budget-site-20261126-1457/mechanjc/hearth-household-budget/reward.svg" alt="Make.fun reward"></a>
</p>

Hearth is a private, standalone household budget for tracking income, expenses, and monthly spending in US dollars. It runs in your browser without a backend, account, installed packages, external fonts, CDNs, or runtime network requests.

## Run the app

- **Open directly:** Open `app/index.html` in a browser. The app is designed to work from `file://`.
- **Optional local server:** From the repository root, run `node serve.ts`, then open `http://localhost:8080`.

Your transactions and monthly budget are saved automatically in this browser's local storage. Browser privacy settings may restrict storage for `file://` pages; if so, the app remains usable for the current tab. Use a local server or export a backup to retain your data.

## Features

- Add, edit, and delete income and expense transactions with an amount in USD, category, date, optional account or payment method, and note.
- Monthly income, expenses, balance, savings rate, category breakdown, and monthly budget progress.
- Filter by month, transaction type, and category; search transaction notes, categories, and payment methods.
- Review category spending in a responsive, native CSS chart.
- Export a JSON backup or CSV file, and import a JSON backup.
- Load realistic household sample data or clear all transactions and reset the monthly budget.
- Responsive dark interface for desktop and mobile screens.

All amounts are stored and displayed in USD. Standard amounts use two decimal places (for example, `$1,250.00`); larger totals in the chart and budget use compact notation when it improves readability.

## Verify the app

1. Open `app/index.html` directly or start the optional local server.
2. Add an income and an expense with decimal amounts; verify the amounts display in USD.
3. Edit a transaction, reload the page to confirm persistence, then delete a transaction.
4. Change the month, type, and category filters; search for a transaction note.
5. Update the monthly budget and confirm the spending progress changes.
6. Export JSON and CSV, then import the JSON backup and confirm transactions and the monthly budget are restored.
7. Try **Load sample data** and **Clear data**.
8. Check `screenshots/` for the desktop, mobile, and chart-state screenshots.

The project has no required build, package installation, browser extension, or network service.

## Prepare a make.fun hand-in

The root `main.ts` copies `app/` and `screenshots/` into a submission output folder and writes `dossier.json` using the unchanged kit library in `vendor/`. With Node.js 22.18 or later, generate that output in a temporary location with PowerShell:

```powershell
$env:MAKEFUN_OUTPUT_DIR = Join-Path $env:TEMP "hearth-budget-output"
node .\main.ts
```

Keep the generated output and transcript bundle out of the Git repository. The competition's submission instructions require the complete, genuine agent-session transcripts to be bundled and checked separately.

## Screenshots

- `screenshots/01-desktop.png` — desktop dashboard
- `screenshots/02-mobile.png` — mobile dashboard
- `screenshots/03-budget-chart.png` — category chart and monthly budget progress
