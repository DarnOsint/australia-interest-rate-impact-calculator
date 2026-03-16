/* ============================================================
   Australia Interest Rate Impact Calculator
   ============================================================ */

'use strict';

// ── RBA Cash Rate History 2020-2025 ─────────────────────────
const RBA_HISTORY = [
  // 2020
  { date: '2020-03-03', rate: 0.50, change: -0.25, decision: 'Cut' },
  { date: '2020-03-19', rate: 0.25, change: -0.25, decision: 'Cut' },
  { date: '2020-11-03', rate: 0.10, change: -0.15, decision: 'Cut' },
  // 2021
  { date: '2021-02-02', rate: 0.10, change:  0.00, decision: 'Hold' },
  { date: '2021-11-02', rate: 0.10, change:  0.00, decision: 'Hold' },
  // 2022
  { date: '2022-05-03', rate: 0.35, change:  0.25, decision: 'Hike' },
  { date: '2022-06-07', rate: 0.85, change:  0.50, decision: 'Hike' },
  { date: '2022-07-05', rate: 1.35, change:  0.50, decision: 'Hike' },
  { date: '2022-08-02', rate: 1.85, change:  0.50, decision: 'Hike' },
  { date: '2022-09-06', rate: 2.35, change:  0.50, decision: 'Hike' },
  { date: '2022-10-04', rate: 2.60, change:  0.25, decision: 'Hike' },
  { date: '2022-11-01', rate: 2.85, change:  0.25, decision: 'Hike' },
  { date: '2022-12-06', rate: 3.10, change:  0.25, decision: 'Hike' },
  // 2023
  { date: '2023-02-07', rate: 3.35, change:  0.25, decision: 'Hike' },
  { date: '2023-03-07', rate: 3.60, change:  0.25, decision: 'Hike' },
  { date: '2023-05-02', rate: 3.85, change:  0.25, decision: 'Hike' },
  { date: '2023-06-06', rate: 4.10, change:  0.25, decision: 'Hike' },
  { date: '2023-07-04', rate: 4.10, change:  0.00, decision: 'Hold' },
  { date: '2023-08-01', rate: 4.10, change:  0.25, decision: 'Hike' },
  { date: '2023-09-05', rate: 4.10, change:  0.00, decision: 'Hold' },
  { date: '2023-10-03', rate: 4.10, change:  0.00, decision: 'Hold' },
  { date: '2023-11-07', rate: 4.35, change:  0.25, decision: 'Hike' },
  { date: '2023-12-05', rate: 4.35, change:  0.00, decision: 'Hold' },
  // 2024
  { date: '2024-02-06', rate: 4.35, change:  0.00, decision: 'Hold' },
  { date: '2024-03-19', rate: 4.35, change:  0.00, decision: 'Hold' },
  { date: '2024-05-07', rate: 4.35, change:  0.00, decision: 'Hold' },
  { date: '2024-06-18', rate: 4.35, change:  0.00, decision: 'Hold' },
  { date: '2024-08-06', rate: 4.35, change:  0.00, decision: 'Hold' },
  { date: '2024-09-24', rate: 4.35, change:  0.00, decision: 'Hold' },
  { date: '2024-11-05', rate: 4.35, change:  0.00, decision: 'Hold' },
  { date: '2024-12-10', rate: 4.35, change:  0.00, decision: 'Hold' },
  // 2025
  { date: '2025-02-18', rate: 4.10, change: -0.25, decision: 'Cut' },
  { date: '2025-04-01', rate: 4.10, change:  0.00, decision: 'Hold' },
];

const CURRENT_RBA_RATE = 4.10;

// Sensitivity increments above current rate
const SENSITIVITY_STEPS = [0, 0.25, 0.50, 0.75, 1.00, 1.50, 2.00];

// ── Core Mortgage Formulas ───────────────────────────────────

/**
 * Monthly P&I repayment using standard amortisation formula.
 * M = P * [r(1+r)^n] / [(1+r)^n - 1]
 * @param {number} principal  - loan balance in dollars
 * @param {number} annualRate - annual interest rate as percent (e.g. 6.5)
 * @param {number} years      - loan term in years
 * @returns {number} monthly repayment
 */
function calcMonthlyPI(principal, annualRate, years) {
  if (principal <= 0 || years <= 0) return 0;
  const r = annualRate / 100 / 12;
  const n = years * 12;
  if (r === 0) return principal / n;
  return principal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

/**
 * Monthly interest-only repayment.
 */
function calcMonthlyIO(principal, annualRate) {
  if (principal <= 0) return 0;
  const r = annualRate / 100 / 12;
  return principal * r;
}

/**
 * Adjust monthly repayment for payment frequency.
 * Fortnightly = monthly * 12 / 26
 * Weekly      = monthly * 12 / 52
 */
function adjustForFrequency(monthlyPayment, frequency) {
  switch (frequency) {
    case 'fortnightly': return monthlyPayment * 12 / 26;
    case 'weekly':      return monthlyPayment * 12 / 52;
    default:            return monthlyPayment; // monthly
  }
}

/**
 * Frequency label for UI display.
 */
function freqLabel(frequency) {
  switch (frequency) {
    case 'fortnightly': return 'Fortnightly';
    case 'weekly':      return 'Weekly';
    default:            return 'Monthly';
  }
}

/**
 * Simulate month-by-month payoff including extra repayments.
 * Returns { months, totalInterest, totalPaid }
 */
function simulatePayoff(principal, annualRate, years, extraMonthly, offsetBalance) {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  const effectivePrincipal = Math.max(0, principal - (offsetBalance || 0));
  const basePayment = r === 0
    ? effectivePrincipal / n
    : effectivePrincipal * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const payment = basePayment + (extraMonthly || 0);

  let balance = effectivePrincipal;
  let totalInterest = 0;
  let months = 0;

  while (balance > 0.01 && months < 1200) {
    const interestCharge = balance * r;
    totalInterest += interestCharge;
    balance = balance + interestCharge - payment;
    if (balance < 0) balance = 0;
    months++;
  }

  return {
    months,
    years: months / 12,
    totalInterest,
    totalPaid: months * payment,
  };
}

/**
 * Total interest payable over full loan term (no extra repayments).
 */
function totalInterest(principal, annualRate, years, offsetBalance) {
  const ep = Math.max(0, principal - (offsetBalance || 0));
  const monthly = calcMonthlyPI(ep, annualRate, years);
  return monthly * years * 12 - ep;
}

// ── DOM Helpers ──────────────────────────────────────────────

function $(id) { return document.getElementById(id); }

function fmt(amount) {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function fmtCompact(amount) {
  if (Math.abs(amount) >= 1000) {
    return new Intl.NumberFormat('en-AU', {
      style: 'currency',
      currency: 'AUD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
  return fmt(amount);
}

function fmtYears(months) {
  const y = Math.floor(months / 12);
  const m = Math.round(months % 12);
  if (y === 0) return `${m} mo`;
  if (m === 0) return `${y} yr`;
  return `${y} yr ${m} mo`;
}

function setText(id, val) {
  const el = $(id);
  if (el) el.textContent = val;
}

function setClass(id, cls) {
  const el = $(id);
  if (el) el.className = el.className.replace(/\b(green|red|yellow|blue|purple)\b/g, '').trim() + ' ' + cls;
}

// ── Build RBA Timeline ───────────────────────────────────────

function buildTimeline() {
  const container = $('rba-timeline');
  if (!container) return;

  const byYear = {};
  RBA_HISTORY.forEach(entry => {
    const year = entry.date.slice(0, 4);
    if (!byYear[year]) byYear[year] = [];
    byYear[year].push(entry);
  });

  let html = '';
  Object.keys(byYear).sort().forEach(year => {
    html += `<div class="timeline-year">${year}</div>`;
    byYear[year].forEach(entry => {
      const d = new Date(entry.date);
      const dateStr = d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
      let chgClass = 'hold';
      let chgText = 'Hold';
      if (entry.change > 0) { chgClass = 'up';   chgText = `+${entry.change.toFixed(2)}%`; }
      if (entry.change < 0) { chgClass = 'down';  chgText = `${entry.change.toFixed(2)}%`; }
      html += `
        <div class="timeline-entry">
          <span class="tdate">${dateStr}</span>
          <span class="trate">${entry.rate.toFixed(2)}%</span>
          <span class="tchg ${chgClass}">${chgText}</span>
        </div>`;
    });
  });

  container.innerHTML = html;
}

// ── Build Sensitivity Table ──────────────────────────────────

function buildSensitivityTable(principal, currentRate, years, frequency, repaymentType, offsetBalance) {
  const tbody = $('sensitivity-tbody');
  if (!tbody) return;

  let html = '';
  SENSITIVITY_STEPS.forEach(step => {
    const testRate = currentRate + step;
    let monthly;
    const ep = Math.max(0, principal - (offsetBalance || 0));
    if (repaymentType === 'io') {
      monthly = calcMonthlyIO(ep, testRate);
    } else {
      monthly = calcMonthlyPI(ep, testRate, years);
    }
    const payment = adjustForFrequency(monthly, frequency);

    const baseMonthly = repaymentType === 'io'
      ? calcMonthlyIO(ep, currentRate)
      : calcMonthlyPI(ep, currentRate, years);
    const basePayment = adjustForFrequency(baseMonthly, frequency);
    const diff = payment - basePayment;

    const diffClass = diff > 0.005 ? 'diff-col pos' : diff < -0.005 ? 'diff-col neg' : 'diff-col';
    const diffText  = diff > 0.005 ? `+${fmt(diff)}` : diff < -0.005 ? fmt(diff) : '—';
    const rowClass  = step === 0 ? 'style="background:rgba(59,130,246,0.05)"' : '';

    html += `
      <tr ${rowClass}>
        <td class="rate-col">${testRate.toFixed(2)}%${step === 0 ? ' <span style="font-size:0.65rem;color:var(--text-muted)">(current)</span>' : ''}</td>
        <td class="payment-col">${fmt(payment)}</td>
        <td class="${diffClass}">${diffText}</td>
      </tr>`;
  });

  tbody.innerHTML = html;
}

// ── Main Calculate Function ──────────────────────────────────

function calculate() {
  // Read inputs
  const principal    = parseFloat($('loan-balance').value)    || 0;
  const currentRate  = parseFloat($('current-rate').value)    || 0;
  const newRateBase  = parseFloat($('new-rate').value)        || 0;
  const years        = parseFloat($('loan-term').value)       || 0;
  const frequency    = $('payment-freq').value;
  const repaymentType = document.querySelector('input[name="repayment-type"]:checked')?.value || 'pi';
  const offsetBal    = parseFloat($('offset-balance').value)  || 0;
  const extraPerMonth = parseFloat($('extra-repayment').value) || 0;
  const rbaSlider    = parseInt($('rba-slider').value)        || 0;

  // Effective new rate = new rate input + slider offset
  const newRate = newRateBase + (rbaSlider * 0.25);

  // Effective principal (offset reduces interest base)
  const effectivePrincipal = Math.max(0, principal - offsetBal);

  // Current repayment
  let currentMonthly;
  if (repaymentType === 'io') {
    currentMonthly = calcMonthlyIO(effectivePrincipal, currentRate);
  } else {
    currentMonthly = calcMonthlyPI(effectivePrincipal, currentRate, years);
  }
  const currentPayment = adjustForFrequency(currentMonthly, frequency);

  // New repayment
  let newMonthly;
  if (repaymentType === 'io') {
    newMonthly = calcMonthlyIO(effectivePrincipal, newRate);
  } else {
    newMonthly = calcMonthlyPI(effectivePrincipal, newRate, years);
  }
  const newPayment = adjustForFrequency(newMonthly, frequency);

  // Difference
  const diffPayment = newPayment - currentPayment;
  const periodsPerYear = frequency === 'fortnightly' ? 26 : frequency === 'weekly' ? 52 : 12;
  const diffAnnual = diffPayment * periodsPerYear;

  // APRA buffer test: serviceability at current rate + 3%
  const bufferRate = currentRate + 3;
  const bufferMonthly = calcMonthlyPI(effectivePrincipal, bufferRate, years);
  const bufferPayment = adjustForFrequency(bufferMonthly, frequency);

  // Payoff simulation (current rate, with extras)
  const simCurrent = simulatePayoff(principal, currentRate, years, extraPerMonth, offsetBal);
  const simNew     = simulatePayoff(principal, newRate,     years, extraPerMonth, offsetBal);

  // Total interest
  const totalIntCurrent = totalInterest(principal, currentRate, years, offsetBal);
  const totalIntNew     = totalInterest(principal, newRate,     years, offsetBal);
  const interestDiff    = totalIntNew - totalIntCurrent;

  const label = freqLabel(frequency);

  // ── Update UI ──

  // Hero comparison
  setText('display-current-payment', fmt(currentPayment));
  setText('display-new-payment', fmt(newPayment));
  setText('display-freq-label-1', label);
  setText('display-freq-label-2', label);
  setText('display-new-rate', `@ ${newRate.toFixed(2)}%`);

  // Difference pills
  const diffMonthly = frequency === 'monthly' ? diffPayment : diffPayment * periodsPerYear / 12;
  const diffAnnualAbs = Math.abs(diffAnnual);
  const isSaving = diffPayment < 0;

  $('pill-monthly').className = `diff-pill${isSaving ? ' saving' : ''}`;
  $('pill-annual').className  = `diff-pill${isSaving ? ' saving' : ''}`;
  setText('pill-monthly-label', 'Monthly Difference');
  setText('pill-monthly-value', (isSaving ? '' : '+') + fmt(diffMonthly));
  setText('pill-annual-label',  'Annual Difference');
  setText('pill-annual-value',  (isSaving ? '' : '+') + fmtCompact(diffAnnual));
  $('pill-monthly-value').className = `pill-value${isSaving ? '' : ''}`;
  $('pill-annual-value').className  = `pill-value${isSaving ? '' : ''}`;
  if (isSaving) {
    $('pill-monthly-value').style.color = 'var(--accent-green)';
    $('pill-annual-value').style.color  = 'var(--accent-green)';
  } else {
    $('pill-monthly-value').style.color = 'var(--accent-red)';
    $('pill-annual-value').style.color  = 'var(--accent-red)';
  }

  // Stats
  setText('stat-total-int-current', fmtCompact(totalIntCurrent));
  setText('stat-total-int-new',     fmtCompact(totalIntNew));
  const intDiffSign = interestDiff >= 0 ? '+' : '';
  setText('stat-interest-diff',     intDiffSign + fmtCompact(interestDiff));
  setClass('stat-interest-diff', interestDiff > 0 ? 'stat-value red' : 'stat-value green');

  setText('stat-payoff-current', fmtYears(simCurrent.months));
  setText('stat-payoff-new',     fmtYears(simNew.months));

  // Extra repayment saving
  if (extraPerMonth > 0) {
    const savedMonths   = simCurrent.months - simNew.months;  // using simNew would double-count; recalc
    const simNoExtra    = simulatePayoff(principal, currentRate, years, 0, offsetBal);
    const simWithExtra  = simulatePayoff(principal, currentRate, years, extraPerMonth, offsetBal);
    const savedMonthsExtra = simNoExtra.months - simWithExtra.months;
    const savedIntExtra    = simNoExtra.totalInterest - simWithExtra.totalInterest;
    setText('stat-extra-saving', fmtCompact(savedIntExtra));
    setText('stat-extra-time',   fmtYears(savedMonthsExtra));
    $('extra-stats').style.display = '';
  } else {
    $('extra-stats').style.display = 'none';
  }

  // APRA buffer
  const bufferBanner = $('buffer-banner');
  if (bufferBanner) {
    const bufferDiff = bufferPayment - currentPayment;
    bufferBanner.className = `buffer-banner ${bufferDiff < currentPayment * 0.5 ? 'pass' : 'fail'}`;
    bufferBanner.innerHTML = `
      <span>${bufferDiff < currentPayment * 0.5 ? '✓' : '⚠'}</span>
      <span>
        APRA buffer test (${bufferRate.toFixed(2)}%):
        <strong>${fmt(bufferPayment)}</strong> ${label.toLowerCase()}
        — ${bufferDiff < currentPayment * 0.5
          ? 'You likely pass the serviceability buffer.'
          : 'Repayments would be significantly higher. Stress-test your budget.'}
      </span>`;
  }

  // Sensitivity table
  buildSensitivityTable(principal, currentRate, years, frequency, repaymentType, offsetBal);

  // RBA slider display
  const sliderDisplay = $('rba-slider-display');
  if (sliderDisplay) {
    const sign = rbaSlider >= 0 ? '+' : '';
    sliderDisplay.textContent = `${sign}${(rbaSlider * 0.25).toFixed(2)}% (${newRate.toFixed(2)}% effective)`;
  }
}

// ── Loan Type Toggle ─────────────────────────────────────────

function setupLoanTypeToggle() {
  const buttons = document.querySelectorAll('.toggle-group button');
  const fixedDateField = $('fixed-date-field');

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const type = btn.dataset.type;
      if (fixedDateField) {
        fixedDateField.classList.toggle('visible', type === 'fixed');
      }
      calculate();
    });
  });
}

// ── Collapsible Sections ─────────────────────────────────────

function setupCollapsibles() {
  document.querySelectorAll('.collapsible-header').forEach(header => {
    header.addEventListener('click', () => {
      const body = header.nextElementSibling;
      header.classList.toggle('open');
      body.classList.toggle('open');
    });
  });
}

// ── Slider ───────────────────────────────────────────────────

function setupSlider() {
  const slider = $('rba-slider');
  if (!slider) return;
  slider.addEventListener('input', () => {
    const val = parseInt(slider.value);
    const sign = val >= 0 ? '+' : '';
    $('slider-display-pill').textContent = `${sign}${val} step${Math.abs(val) !== 1 ? 's' : ''} (${(val * 0.25).toFixed(2)}%)`;
    calculate();
  });
}

// ── Copy address ─────────────────────────────────────────────

function setupCopyAddresses() {
  document.querySelectorAll('.donate-addr .addr').forEach(el => {
    el.addEventListener('click', () => {
      navigator.clipboard.writeText(el.textContent.trim()).then(() => {
        showToast('Address copied!');
      }).catch(() => {});
    });
  });
}

function showToast(msg) {
  let toast = document.querySelector('.copy-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'copy-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

// ── Event Listeners ──────────────────────────────────────────

function setupListeners() {
  const inputIds = [
    'loan-balance', 'current-rate', 'new-rate', 'loan-term',
    'payment-freq', 'offset-balance', 'extra-repayment',
  ];
  inputIds.forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('input', calculate);
  });

  document.querySelectorAll('input[name="repayment-type"]').forEach(radio => {
    radio.addEventListener('change', calculate);
  });
}

// ── Pre-fill Defaults ────────────────────────────────────────

function setDefaults() {
  $('loan-balance').value   = 500000;
  $('current-rate').value   = 6.49;
  $('new-rate').value       = CURRENT_RBA_RATE + 2.39; // typical SVR spread
  $('loan-term').value      = 25;
  $('payment-freq').value   = 'monthly';
  $('offset-balance').value = 0;
  $('extra-repayment').value = 0;
  $('rba-slider').value     = 0;
}

// ── Init ─────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  setDefaults();
  setupLoanTypeToggle();
  setupCollapsibles();
  setupSlider();
  setupCopyAddresses();
  setupListeners();
  buildTimeline();
  calculate();
});
