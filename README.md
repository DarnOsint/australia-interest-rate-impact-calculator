## 💖 Support This Free Tool — Donate to Keep It Running!

This tool is 100% free. If it saved you time or money, please consider a small donation:

- **Bitcoin (BTC):** `bc1pzwa89e05x3ym25729tdduc0t77ktpe2xf24mwlw6ryamx3dz6v9q478eul`
- **Solana (SOL):** `DScse4Skd1JpW3sc7RrdMeJdZVkUpXw6X98B28Uv9Gmp`

Your support keeps this project free for everyone. Thank you! 🙏

---

# Australia Interest Rate Impact Calculator 2025 — RBA Rate Rise Mortgage Tool

**australia interest rate calculator 2025** | **rba rate rise mortgage impact** | **how much more will i pay if rates rise australia** | **rba cash rate mortgage repayment calculator** | **australia home loan rate change calculator** | **apra serviceability buffer calculator australia**

A free, open-source web tool that calculates exactly how RBA cash rate changes affect your Australian mortgage repayments. Supports variable, fixed, and split loans with offset accounts, extra repayments, fortnightly/weekly payment frequency, and a full sensitivity table.

## Features

- **Current & New Rate Comparison** — enter your existing rate and any new rate to see the repayment difference instantly
- **RBA Cash Rate Reference** — built-in history of RBA rate decisions 2020–2025 (currently 4.10% as of early 2025 after cuts)
- **Loan Types** — variable, fixed (with expiry date), and split loan support
- **Payment Frequency** — monthly, fortnightly, and weekly calculations
- **Offset Account** — reduces interest on your outstanding balance
- **Extra Repayments** — see how paying extra each period cuts your loan term and total interest
- **RBA Rate Change Slider** — model +/- 0.25% increments step by step
- **APRA Buffer Test** — checks if you can service your loan at 3% above your current rate (standard serviceability buffer)
- **Break-Even Calculator** — how many years until your loan is paid off under current and new rates
- **Sensitivity Table** — repayments at +0.25%, +0.50%, +0.75%, +1.00%, +1.50%, and +2.00% above your current rate
- **Historical RBA Cash Rate Timeline** — text-based chart of rate decisions from 2020 to 2025
- **Dark theme, mobile-first** — works on any device, no install needed

## Or simply visit: https://DarnOsint.github.io/australia-interest-rate-impact-calculator

No sign-up. No tracking. No ads. Just the calculator.

## Install & Run Locally

```bash
git clone https://github.com/DarnOsint/australia-interest-rate-impact-calculator.git
cd australia-interest-rate-impact-calculator
open index.html
```

No build step, no dependencies, no Node.js required. Pure HTML, CSS, and JavaScript.

## Tech Stack

- HTML5
- CSS3 (custom dark theme, CSS variables, mobile-first responsive)
- Vanilla JavaScript (no frameworks, no libraries)

## Calculations Used

- Standard principal & interest amortisation formula: `M = P[r(1+r)^n] / [(1+r)^n - 1]`
- Interest-only: `M = P * r`
- Offset: effective balance = loan balance - offset balance
- Extra repayments: iterative month-by-month simulation to find actual payoff date

## License

MIT License © 2025 DarnOsint
