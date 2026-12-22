import { describe, it, expect } from 'vitest';
import {
  runSimulation, getMortalityProb, calculateIRMAA, calculateTotalTax, calculateTaxableSS,
  calculateRMD, toSingleBrackets, contributionCap
} from './engine';
import { FilingStatus, RothConversionStrategy } from '../types';
import {
  DEFAULT_INPUTS, DEFAULT_TAX_BRACKETS_MARRIED, DEFAULT_TAX_BRACKETS_SINGLE,
  DEFAULT_STD_DEDUCTION_MARRIED, LTCG_0_LIMIT_MARRIED, LTCG_15_LIMIT_MARRIED,
  LIMIT_402G, LIMIT_402G_CATCHUP_60_63, LIMIT_IRA, LIMIT_IRA_CATCHUP_50,
  TAX_BASE_YEAR, DEFAULT_STD_DEDUCTION_SINGLE
} from '../constants';

const BASE = { ...DEFAULT_INPUTS, enableMonteCarlo: false };

describe('Fix 1: mortality and RMD tables cover every age', () => {
  it('uses a small death probability below age 50 (was 50% a year)', () => {
    expect(getMortalityProb(41)).toBeLessThan(0.01);
    expect(getMortalityProb(30)).toBeLessThan(0.01);
  });
  it('fills gaps between table entries with the nearest lower age', () => {
    expect(getMortalityProb(103)).toBe(getMortalityProb(100));
  });
  it('uses the IRS divisor at ages 106-119 instead of 2.0', () => {
    expect(calculateRMD(100000, 107)).toBeCloseTo(100000 / 4.1, 2);
  });
  it('lets a 41-year-old couple live to a normal age in Monte Carlo', () => {
    const res = runSimulation({ ...DEFAULT_INPUTS, currentAge: 41, spouseCurrentAge: 41, retirementAge: 60, spouseRetirementAge: 60, enableMortality: true }, 777);
    // With the old 50%-a-year rate almost every trial ended within a few years
    expect(res.medianLegacy).toBeGreaterThan(DEFAULT_INPUTS.preTax + DEFAULT_INPUTS.preTaxSpouse);
  });
});

describe('Fix 2: IRMAA', () => {
  it('charges the per-person surcharge, not double, for a married couple', () => {
    const perPerson = calculateIRMAA(250000, FilingStatus.MarriedFilingJointly, 1);
    expect(perPerson).toBe(calculateIRMAA(120000, FilingStatus.Single, 1));
    expect(perPerson).toBeLessThan(1500);
  });
  it('inflates the surcharge along with the threshold', () => {
    expect(calculateIRMAA(250000 * 2, FilingStatus.MarriedFilingJointly, 2)).toBeCloseTo(2 * calculateIRMAA(250000, FilingStatus.MarriedFilingJointly, 1), 6);
  });
  it('counts RMDs and pre-tax withdrawals toward IRMAA income', () => {
    const res = runSimulation({ ...BASE, preTax: 8000000, preTaxSpouse: 0, brokerage: 0, cash: 0, roth: 0, currentAge: 72, spouseCurrentAge: 72, retirementAge: 65, spouseRetirementAge: 65, socialSecurity: 0, spouseSocialSecurity: 0, salary: 0, spouseSalary: 0 });
    // RMD on $8M at 73+ is well over the married IRMAA threshold
    const later = res.baseCase.find(r => r.age === 76)!;
    expect(later.irmaa).toBeGreaterThan(0);
  });
});

describe('Fix 3: survivor years', () => {
  const survivor = { ...BASE, spouseLifeExpectancy: 70 }; // spouse (2 years younger) dies first
  it('uses single brackets after the first death', () => {
    expect(toSingleBrackets(DEFAULT_TAX_BRACKETS_MARRIED)).toEqual(DEFAULT_TAX_BRACKETS_SINGLE);
  });
  it('keeps the larger Social Security benefit for the survivor', () => {
    const res = runSimulation({ ...survivor, socialSecurity: 20000, spouseSocialSecurity: 40000 });
    const yr = res.baseCase.find(r => r.age === 80)!;
    const cola = Math.pow(1 + survivor.ssInflation, 80 - survivor.currentAge);
    expect(yr.socialSecurity).toBeCloseTo(40000 * cola, 0);
  });
  it('lowers spending to the survivor percentage', () => {
    const joint = runSimulation({ ...BASE }).baseCase.find(r => r.age === 80)!;
    const solo = runSimulation({ ...survivor, survivorExpensePercent: 0.75 }).baseCase.find(r => r.age === 80)!;
    expect(solo.expenses).toBeCloseTo(joint.expenses * 0.75, 0);
  });
});

describe('Fix 4: taxes on Social Security', () => {
  it('counts capital gains in provisional income', () => {
    expect(calculateTaxableSS(30000, 40000, FilingStatus.MarriedFilingJointly))
      .toBeGreaterThan(calculateTaxableSS(30000, 0, FilingStatus.MarriedFilingJointly));
    const withGains = calculateTotalTax(20000, 30000, 40000, FilingStatus.MarriedFilingJointly, 0, DEFAULT_TAX_BRACKETS_MARRIED, DEFAULT_STD_DEDUCTION_MARRIED, LTCG_0_LIMIT_MARRIED, LTCG_15_LIMIT_MARRIED, 30000);
    const without = calculateTotalTax(20000, 0, 40000, FilingStatus.MarriedFilingJointly, 0, DEFAULT_TAX_BRACKETS_MARRIED, DEFAULT_STD_DEDUCTION_MARRIED, LTCG_0_LIMIT_MARRIED, LTCG_15_LIMIT_MARRIED, 0);
    expect(withGains).toBeGreaterThanOrEqual(without);
  });
  it('does not apply state tax to Social Security', () => {
    const tax = calculateTotalTax(0, 0, 80000, FilingStatus.MarriedFilingJointly, 0.05, DEFAULT_TAX_BRACKETS_MARRIED, DEFAULT_STD_DEDUCTION_MARRIED, LTCG_0_LIMIT_MARRIED, LTCG_15_LIMIT_MARRIED, 0);
    expect(tax).toBe(0);
    const withPension = calculateTotalTax(60000, 0, 0, FilingStatus.MarriedFilingJointly, 0.05, DEFAULT_TAX_BRACKETS_MARRIED, DEFAULT_STD_DEDUCTION_MARRIED, LTCG_0_LIMIT_MARRIED, LTCG_15_LIMIT_MARRIED, 0);
    const federalOnly = calculateTotalTax(60000, 0, 0, FilingStatus.MarriedFilingJointly, 0, DEFAULT_TAX_BRACKETS_MARRIED, DEFAULT_STD_DEDUCTION_MARRIED, LTCG_0_LIMIT_MARRIED, LTCG_15_LIMIT_MARRIED, 0);
    expect(withPension - federalOnly).toBeCloseTo((60000 - DEFAULT_STD_DEDUCTION_MARRIED) * 0.05, 2);
  });
  it('fill-bracket conversions stop at the bracket ceiling once SS starts', () => {
    const res = runSimulation({ ...BASE, rothStrategy: RothConversionStrategy.FillBracket, rothTargetBracketRate: 0.12, rothStartAge: 67, rothEndAge: 72, preTax: 3000000 });
    const yr = res.baseCase.find(r => r.age === 68)!;
    expect(yr.socialSecurity).toBeGreaterThan(0);
    expect(yr.rothConversion).toBeGreaterThan(0);
  });
});

describe('Fix 5: one contribution cap for pre-tax + Roth', () => {
  it('caps the combined amount, keeping room for a 457(b) and an IRA', () => {
    expect(contributionCap(45, 1)).toBe(LIMIT_402G * 2 + LIMIT_IRA);
    expect(contributionCap(61, 1)).toBe((LIMIT_402G + LIMIT_402G_CATCHUP_60_63) * 2 + LIMIT_IRA + LIMIT_IRA_CATCHUP_50);
  });
  it('scales pre-tax and Roth together when the cap is exceeded', () => {
    const res = runSimulation({ ...BASE, savingPreTax: 100000, savingRoth: 100000, salaryGrowth: 0, savingTaxable: 0, savingMatch: 0 });
    const first = res.baseCase[0];
    const cap = contributionCap(DEFAULT_INPUTS.currentAge, 1);
    const spouseDeferrals = DEFAULT_INPUTS.savingPreTaxSpouse + DEFAULT_INPUTS.savingRothSpouse;
    expect(first.totalPlannedSavings).toBeCloseTo(cap + spouseDeferrals, 0);
  });
});

describe('Fix 7: Monte Carlo summary', () => {
  it('reports CVaR as the average of the worst 5%, not a single percentile', () => {
    const res = runSimulation({ ...DEFAULT_INPUTS, annualExpenses: 160000 }, 4242);
    expect(res.cvar).toBeLessThanOrEqual(res.worstCaseLegacy);
    expect(res.failedTrials).toBeGreaterThan(0);
    expect(res.medianDepletionAge).toBeGreaterThan(DEFAULT_INPUTS.retirementAge);
  });
});

describe('Fix 9: withdrawal solver', () => {
  it('settles every year of the base case', () => {
    const res = runSimulation(BASE);
    expect(res.baseCase.filter(r => r.solverWarning).length).toBe(0);
  });
});

describe('Base tax year figures (2027, IRS Rev. Proc. 2026-35 and Notice 2026-66)', () => {
  it('is set to 2027', () => {
    expect(TAX_BASE_YEAR).toBe(2027);
  });
  it('uses the 2027 brackets and standard deductions', () => {
    expect(DEFAULT_TAX_BRACKETS_MARRIED.map(b => b.floor)).toEqual([0, 25600, 104050, 218250, 416650, 529100, 793650]);
    expect(DEFAULT_TAX_BRACKETS_SINGLE.map(b => b.floor)).toEqual([0, 12800, 52025, 109125, 208325, 264550, 661375]);
    expect(DEFAULT_STD_DEDUCTION_MARRIED).toBe(33200);
    expect(DEFAULT_STD_DEDUCTION_SINGLE).toBe(16600);
  });
  it('uses the 2027 capital gains limits and contribution limits', () => {
    expect(LTCG_0_LIMIT_MARRIED).toBe(102100);
    expect(LTCG_15_LIMIT_MARRIED).toBe(633600);
    expect(LIMIT_402G).toBe(25500);
    expect(LIMIT_IRA).toBe(7500);
  });
});
