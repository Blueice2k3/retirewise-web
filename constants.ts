
import { FilingStatus, SpendingStrategy, AssetStrategy, UserInputs, RothConversionStrategy } from './types';

// IRS Uniform Lifetime Table for RMDs
export const IRS_UNIFORM_LIFETIME_TABLE: Record<number, number> = {
  72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0,
  79: 21.1, 80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16.0,
  86: 15.2, 87: 14.4, 88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8,
  93: 10.1, 94: 9.5, 95: 8.9, 96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8,
  100: 6.4, 101: 6.0, 102: 5.6, 103: 5.2, 104: 4.9, 105: 4.6, 106: 4.3, 107: 4.1,
  108: 3.9, 109: 3.7, 110: 3.5, 111: 3.4, 112: 3.3, 113: 3.1, 114: 3.0, 115: 2.9,
  116: 2.8, 117: 2.7, 118: 2.5, 119: 2.3, 120: 2.0
};

// Simplified SSA Period Life Table 2020 (annual probability of death).
// Ages below the first entry use MORTALITY_PROB_UNDER_50; ages between entries
// use the nearest lower entry (see getMortalityProb in services/engine.ts).
export const MORTALITY_PROB_UNDER_50 = 0.003;
export const MORTALITY_TABLE: Record<number, number> = {
  50: 0.004, 51: 0.005, 52: 0.005, 53: 0.006, 54: 0.006, 55: 0.007,
  56: 0.008, 57: 0.008, 58: 0.009, 59: 0.010, 60: 0.011, 61: 0.012,
  62: 0.013, 63: 0.014, 64: 0.015, 65: 0.017, 66: 0.018, 67: 0.020,
  68: 0.021, 69: 0.023, 70: 0.025, 71: 0.027, 72: 0.030, 73: 0.032,
  74: 0.035, 75: 0.039, 76: 0.042, 77: 0.046, 78: 0.051, 79: 0.056,
  80: 0.062, 81: 0.068, 82: 0.075, 83: 0.083, 84: 0.091, 85: 0.101,
  86: 0.111, 87: 0.123, 88: 0.135, 89: 0.149, 90: 0.164, 91: 0.180,
  92: 0.198, 93: 0.217, 94: 0.237, 95: 0.258, 96: 0.280, 97: 0.303,
  98: 0.327, 99: 0.351, 100: 0.375, 105: 0.500, 110: 1.00
};

// Default Tax Constants. TAX_BASE_YEAR is the tax year every dollar figure in
// this file is set for (IRS Rev. Proc. 2026-35 for 2027); the engine inflates
// them from there. Update TAX_BASE_YEAR and TAX_BASE_YEAR_SOURCE whenever these
// figures are refreshed: the app's bracket note reads them.
export const TAX_BASE_YEAR = 2027;
export const TAX_BASE_YEAR_SOURCE = 'IRS Rev. Proc. 2026-35';

// Ordinary income brackets for TAX_BASE_YEAR (2027)
export const DEFAULT_TAX_BRACKETS_SINGLE = [
  { floor: 0, rate: 0.10 },
  { floor: 12800, rate: 0.12 },
  { floor: 52025, rate: 0.22 },
  { floor: 109125, rate: 0.24 },
  { floor: 208325, rate: 0.32 },
  { floor: 264550, rate: 0.35 },
  { floor: 661375, rate: 0.37 }
];

export const DEFAULT_TAX_BRACKETS_MARRIED = [
  { floor: 0, rate: 0.10 },
  { floor: 25600, rate: 0.12 },
  { floor: 104050, rate: 0.22 },
  { floor: 218250, rate: 0.24 },
  { floor: 416650, rate: 0.32 },
  { floor: 529100, rate: 0.35 },
  { floor: 793650, rate: 0.37 }
];

// Earlier default tables. Saved inputs that still match one of these exactly
// are moved to the current defaults on load (see upgradeTaxDefaults in utils.ts),
// so a browser that saved the old defaults doesn't keep stale brackets.
export const PREVIOUS_TAX_DEFAULTS = [
  {
    year: 2026,
    single: { brackets: [0, 12400, 50400, 105700, 201775, 256225, 640600], standardDeduction: 16100 },
    married: { brackets: [0, 24800, 100800, 211400, 403550, 512450, 768700], standardDeduction: 32200 }
  }
];

export const DEFAULT_STD_DEDUCTION_SINGLE = 16600;
export const DEFAULT_STD_DEDUCTION_MARRIED = 33200;
export const STD_DEDUCTION_CATCHUP_SINGLE = 2100; // Age 65+ (2027)
export const STD_DEDUCTION_CATCHUP_MARRIED = 1700; // Age 65+ (per person, 2027)

export const RMD_START_AGE = 73;

// 2027 Capital Gains Brackets (taxable income ceilings; inflated in the sim)
export const LTCG_0_LIMIT_SINGLE = 51050;
export const LTCG_0_LIMIT_MARRIED = 102100;
export const LTCG_15_LIMIT_SINGLE = 563200;
export const LTCG_15_LIMIT_MARRIED = 633600;

// IRMAA (2027, CMS 2027 Medicare Parts A & B premiums fact sheet). Surcharge =
// annual Part B + Part D adjustment PER PERSON on Medicare. Each enrolled spouse
// pays it, so do NOT double these for couples; only the MAGI thresholds differ.
// Part B adjustments: $83.70 / $209.40 / $335.00 / $460.60 / $502.40 per month;
// Part D: $15.40 / $39.70 / $64.00 / $88.30 / $96.40 per month.
export const IRMAA_BRACKETS_SINGLE = [
  { threshold: 112000, surcharge: 0 },
  { threshold: 141000, surcharge: 1189.20 }, // Tier 1
  { threshold: 177000, surcharge: 2989.20 }, // Tier 2
  { threshold: 212000, surcharge: 4788.00 }, // Tier 3
  { threshold: 500000, surcharge: 6586.80 }, // Tier 4
  { threshold: Infinity, surcharge: 7185.60 } // Tier 5
];

export const IRMAA_BRACKETS_MARRIED = [
  { threshold: 224000, surcharge: 0 },
  { threshold: 282000, surcharge: 1189.20 },
  { threshold: 354000, surcharge: 2989.20 },
  { threshold: 424000, surcharge: 4788.00 },
  { threshold: 750000, surcharge: 6586.80 },
  { threshold: Infinity, surcharge: 7185.60 }
];

// Social Security wage base (2027, SSA), used for FICA
export const SS_WAGE_BASE = 192300;

// Employee contribution limits (2027, IRS Notice 2026-66). The engine lets one person's pre-tax +
// Roth deferrals share a single cap of two plans (e.g. 401k/403b + 457(b)) plus
// an IRA, with age-based catch-ups.
export const LIMIT_402G = 25500;
export const LIMIT_402G_CATCHUP_50 = 8500;
export const LIMIT_402G_CATCHUP_60_63 = 11750;
export const LIMIT_IRA = 7500;
export const LIMIT_IRA_CATCHUP_50 = 1100;

// Spending after the first death of a married couple, as a share of joint spending
export const DEFAULT_SURVIVOR_EXPENSE_PERCENT = 0.75;

// Historical US CPI Inflation Distribution (1928-2024)
export const HISTORICAL_INFLATION_MEAN = 0.03;
export const HISTORICAL_INFLATION_STD_DEV = 0.04;

// Engine Calibration Constants
export const EQUITY_ARITHMETIC_MEAN = 0.0858;
export const EQUITY_STD_DEV = 0.1651;
export const BOND_ARITHMETIC_MEAN = 0.0453;
export const BOND_STD_DEV = 0.0539;
export const EQUITY_BOND_CORRELATION = 0.08;
export const MEAN_REVERSION_SPEED = 0.20;

export const NQ_DIVIDEND_YIELD_PRE_RET = 0.018;
export const NQ_DIVIDEND_YIELD_IN_RET = 0.022;
export const NQ_INTEREST_YIELD = 0.0415;
export const NQ_REALIZED_CAPGAIN_RATE = 0.015;

export const DEFAULT_INPUTS: UserInputs = {
  // Primary
  currentAge: 55,
  retirementAge: 65,
  lifeExpectancy: 95,

  // Spouse
  spouseCurrentAge: 53,
  spouseRetirementAge: 65,
  spouseLifeExpectancy: 95,

  filingStatus: FilingStatus.MarriedFilingJointly,

  // Assets
  cash: 50000,
  brokerage: 100000,
  preTax: 500000,
  preTaxSpouse: 300000,
  roth: 50000,
  cashReserveYears: 2,

  // Savings (Primary)
  savingPreTax: 25500,
  savingMatch: 6000, // Employer Match
  savingRoth: 7500,
  savingTaxable: 0,

  // Savings (Spouse)
  savingPreTaxSpouse: 10000,
  savingMatchSpouse: 3000, // Employer Match
  savingRothSpouse: 7500,
  savingTaxableSpouse: 0,

  // Income Primary
  salary: 150000,
  socialSecurity: 30000,
  ssStartAge: 67,
  pension: 0,
  pensionStartAge: 65,
  pensionEndAge: 0, // Lifetime
  pensionInflation: 0, // Flat amount by default

  // Income Spouse
  spouseSalary: 80000,
  spouseSocialSecurity: 20000,
  spouseSsStartAge: 67,
  spousePension: 0,
  spousePensionStartAge: 65,
  spousePensionEndAge: 0, // Lifetime
  spousePensionInflation: 0,

  // Expenses
  annualExpenses: 110000,
  survivorExpensePercent: DEFAULT_SURVIVOR_EXPENSE_PERCENT,
  healthcareCosts: 6000, // Per person estimate
  healthcareStartAge: 65,
  spouseHealthcareCosts: 6000, // Per person estimate
  spouseHealthcareStartAge: 65,

  // Healthcare Inflation
  hcInflationPreRetirement: 0.05, // 5% while working
  hcInflationPreMedicare: 0.06, // 6% Early Retirement (ACA)
  hcInflationPostMedicare: 0.045, // 4.5% Medicare

  // Assumptions
  inflation: 0.03,
  ssInflation: 0.025, // COLA default 2.5%
  salaryGrowth: 0.02,

  stockReturnMeanPreRetirement: 0.0858,
  stockReturnMeanInRetirement: 0.0750,
  stockReturnStdDev: 0.1651,
  bondReturnMeanPreRetirement: 0.0453,
  bondReturnMeanInRetirement: 0.0453,
  bondReturnStdDev: 0.0539,
  cashReturn: 0.04,

  spendingStrategy: SpendingStrategy.InflationAdjusted,

  // Advanced Strategies
  assetStrategy: AssetStrategy.Fixed,
  initialEquityPercent: 0.80,
  finalEquityPercent: 0.40,
  glidePathStartAge: 55,
  glidePathEndAge: 85,

  // Roth Conversion Strategy
  rothStrategy: RothConversionStrategy.None,
  rothAmount: 50000,
  rothTargetBracketRate: 0.24, // Fill up to top of 24% bracket by default
  rothStartAge: 60,
  rothEndAge: 72,

  // Tax Assumptions
  stateTaxRate: 0.04,
  standardDeduction: DEFAULT_STD_DEDUCTION_MARRIED,
  federalTaxBrackets: DEFAULT_TAX_BRACKETS_MARRIED,

  enableMonteCarlo: true,
  enableMortality: false,

  events: []
};