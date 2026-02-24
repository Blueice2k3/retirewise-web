
import { FilingStatus, SpendingStrategy, AssetStrategy, UserInputs, RothConversionStrategy } from './types';

// IRS Uniform Lifetime Table for RMDs
export const IRS_UNIFORM_LIFETIME_TABLE: Record<number, number> = {
  72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0,
  79: 21.1, 80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16.0,
  86: 15.2, 87: 14.4, 88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8,
  93: 10.1, 94: 9.5, 95: 8.9, 96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8,
  100: 6.4, 101: 6.0, 102: 5.6, 103: 5.2, 104: 4.9, 105: 4.6, 110: 3.5, 115: 2.9, 120: 2.0
};

// Simplified SSA Period Life Table 2020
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

// Default Tax Constants (2025/TCJA)
export const DEFAULT_TAX_BRACKETS_SINGLE = [
  { floor: 0, rate: 0.10 },
  { floor: 12400, rate: 0.12 },
  { floor: 50400, rate: 0.22 },
  { floor: 105700, rate: 0.24 },
  { floor: 201775, rate: 0.32 },
  { floor: 256225, rate: 0.35 },
  { floor: 640600, rate: 0.37 }
];

export const DEFAULT_TAX_BRACKETS_MARRIED = [
  { floor: 0, rate: 0.10 },
  { floor: 24800, rate: 0.12 },
  { floor: 100800, rate: 0.22 },
  { floor: 211400, rate: 0.24 },
  { floor: 403550, rate: 0.32 },
  { floor: 512450, rate: 0.35 },
  { floor: 768700, rate: 0.37 }
];

export const DEFAULT_STD_DEDUCTION_SINGLE = 16100;
export const DEFAULT_STD_DEDUCTION_MARRIED = 32200;
export const STD_DEDUCTION_CATCHUP_SINGLE = 1950; // Age 65+
export const STD_DEDUCTION_CATCHUP_MARRIED = 1550; // Age 65+ (per person)

export const RMD_START_AGE = 73;

// Base 2025 Capital Gains Brackets (To be inflated)
export const LTCG_0_LIMIT_SINGLE = 47025;
export const LTCG_0_LIMIT_MARRIED = 94050;
export const LTCG_15_LIMIT_SINGLE = 518900;
export const LTCG_15_LIMIT_MARRIED = 583750;

// IRMAA Brackets (2025 Projected)
export const IRMAA_BRACKETS_SINGLE = [
  { threshold: 106000, surcharge: 0 },
  { threshold: 133000, surcharge: 1070 }, // Tier 1
  { threshold: 160000, surcharge: 2690 }, // Tier 2
  { threshold: 191000, surcharge: 4300 }, // Tier 3
  { threshold: 500000, surcharge: 5900 }, // Tier 4
  { threshold: Infinity, surcharge: 6500 } // Tier 5
];

export const IRMAA_BRACKETS_MARRIED = [
  { threshold: 212000, surcharge: 0 },
  { threshold: 266000, surcharge: 1070 * 2 },
  { threshold: 320000, surcharge: 2690 * 2 },
  { threshold: 382000, surcharge: 4300 * 2 },
  { threshold: 750000, surcharge: 5900 * 2 },
  { threshold: Infinity, surcharge: 6500 * 2 }
];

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
  savingPreTax: 24500,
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