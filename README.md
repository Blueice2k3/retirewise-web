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
