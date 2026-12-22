# RetireWise Simulator

A comprehensive Monte Carlo retirement planning simulator built with React + TypeScript + Vite, deployed to GitHub Pages.

🔗 **Live App**: [https://blueice2k3.github.io/retirewise-web/](https://blueice2k3.github.io/retirewise-web/)

## Features

- Monte Carlo simulation (1,000 runs) with historical return distributions
- Scenario comparison (A vs B side-by-side)
- Tax-aware withdrawal sequencing (RMDs, Roth conversions, IRMAA)
- Social Security, pension, and custom cash flow events
- Healthcare cost modeling with Medicare/pre-Medicare inflation
- Glide path asset allocation
- Dark mode & responsive layout
- Import/Export configuration as JSON

## Engine notes

- Tax figures (brackets, standard deduction, capital gains, IRMAA, contribution limits, Social Security wage base) use **2026** as the base year and inflate from there. They live in `constants.ts`.
- After the first death of a married couple, the survivor files Single (single brackets, deduction and capital gains limits), keeps the larger Social Security benefit, and spends the **Survivor Spending %** of joint expenses.
- IRMAA is charged per person on Medicare, using two-year-old MAGI that includes pre-tax withdrawals and RMDs.
- The state tax is a flat rate on income other than Social Security (North Carolina and most states don't tax it).
- Pre-tax and Roth deferrals share one cap per person: two workplace plans (for example a 401k/403b plus a 457(b)) and an IRA, with age-based catch-ups.
- Monte Carlo reports the 10th percentile legacy, the average of the worst 5% of trials, and the median age when failing plans run out.

## History

This repo replaces the earlier `Retirement-Simulator` repo (the original Google AI Studio export). Its screen and engine tests were moved here in December 2026. An Excel/VBA port of the engine (`RetireWise_Simulator.xlsm` with `RetireWise.bas`) is kept separately.

## Testing

```bash
npm run test:run   # all tests once (engine + screens)
npm test           # watch mode
```

Tests run on every pull request and before every deploy.

## Deployment

This app is automatically built and deployed to GitHub Pages via GitHub Actions on every push to `main`.

To enable GitHub Pages for the first time:
1. Go to **Settings → Pages**
2. Set **Source** to **GitHub Actions**
3. Push any commit to `main` — the workflow will handle the rest

## Local Development

```bash
npm install
npm run dev       # Starts dev server at http://localhost:3000
npm run build     # Produces production build in dist/
```
