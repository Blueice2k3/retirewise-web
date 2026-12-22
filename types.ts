
export enum FilingStatus {
  Single = 'Single',
  MarriedFilingJointly = 'Married Filing Jointly'
}

export enum SpendingStrategy {
  InflationAdjusted = 'Inflation Adjusted',
  Guardrails = 'Guardrails'
}

export enum AssetStrategy {
  Fixed = 'Fixed Allocation',
  GlidePath = 'Glide Path'
}

export enum RothConversionStrategy {
  None = 'None',
  AnnualAmount = 'Annual Amount',
  FillBracket = 'Fill Tax Bracket'
}

export interface CashFlowEvent {
  id: string;
  name: string;
  amount: number;
  startAge: number;
  endAge?: number; // If recurring
  type: 'expense' | 'income';
  isTaxable?: boolean; // For income
  inflationAdjusted: boolean;
  customInflation?: number; // Specific inflation rate for this event
}

export interface TaxBracket {
  floor: number;
  rate: number;
}

export interface UserInputs {
  // Personal - Primary
  currentAge: number;
  retirementAge: number;
  lifeExpectancy: number; // Used if mortality disabled

  // Personal - Spouse
  spouseCurrentAge: number;
  spouseRetirementAge: number;
  spouseLifeExpectancy: number;

  filingStatus: FilingStatus;

  // Assets (Current)
  cash: number;
  brokerage: number; // NQ
  preTax: number;   // Primary 401k/IRA
  preTaxSpouse: number; // Spouse 401k/IRA
  roth: number;
  cashReserveYears: number;

  // Savings (Annual)
  savingPreTax: number;
  savingMatch: number; // Employer Match (Primary)
  savingRoth: number;
  savingTaxable: number;

  // Savings (Spouse Annual)
  savingPreTaxSpouse: number;
  savingMatchSpouse: number; // Employer Match (Spouse)
  savingRothSpouse: number;
  savingTaxableSpouse: number;

  // Income - Primary
  salary: number;
  socialSecurity: number;
  ssStartAge: number;
  pension: number;
  pensionStartAge: number;
  pensionEndAge: number; // 0 for lifetime
  pensionInflation: number; // COLA

  // Income - Spouse
  spouseSalary: number;
  spouseSocialSecurity: number;
  spouseSsStartAge: number;
  spousePension: number;
  spousePensionStartAge: number;
  spousePensionEndAge: number; // 0 for lifetime
  spousePensionInflation: number; // COLA

  // Expenses
  annualExpenses: number;
  survivorExpensePercent?: number; // Share of joint spending after the first death (default 0.75)
  healthcareCosts: number; // Primary
  healthcareStartAge: number; // Primary
  spouseHealthcareCosts: number; // Spouse
  spouseHealthcareStartAge: number; // Spouse

  // Healthcare Inflation Specifics
  hcInflationPreRetirement: number;
  hcInflationPreMedicare: number; // Retired but < 65
  hcInflationPostMedicare: number; // 65+

  // Economic Assumptions
  inflation: number;
  ssInflation: number; // COLA
  salaryGrowth: number;

  // Investment Returns (Now specific to Equities vs Bonds for Glide Path)
  stockReturnMeanPreRetirement: number;
  stockReturnMeanInRetirement: number;
  stockReturnStdDev: number;
  bondReturnMeanPreRetirement: number;
  bondReturnMeanInRetirement: number;
  bondReturnStdDev: number;
  cashReturn: number; // New user input

  // Strategy
  spendingStrategy: SpendingStrategy;

  // Advanced Strategies
  assetStrategy: AssetStrategy;
  initialEquityPercent: number; // 0-1
  finalEquityPercent: number;   // 0-1
  glidePathStartAge: number;
  glidePathEndAge: number;

  // Roth Conversion Strategy
  rothStrategy: RothConversionStrategy;
  rothAmount: number;         // For AnnualAmount
  rothTargetBracketRate: number; // For FillBracket (e.g. 0.22)
  rothStartAge: number;
  rothEndAge: number;

  // Tax Assumptions
  stateTaxRate: number; // 0-1
  standardDeduction: number;
  federalTaxBrackets: TaxBracket[];

  enableMonteCarlo: boolean;
  enableMortality: boolean; // Use actuarial tables for death age in MC

  // Events
  events: CashFlowEvent[];
}

export interface YearlyResult {
  year: number;
  age: number;
  portfolioStart: number;
  portfolioEnd: number;
  marketReturn: number;
  equityAllocation: number;

  // Incomes (Aggregated)
  salary: number;
  socialSecurity: number;
  pension: number;
  otherIncome: number;
  rmd: number;
  rothConversion: number;
  totalIncome: number; // New: Salary + SS + Pension + Other (Gross)

  // Expenses
  expenses: number;
  extraExpenses: number; // From events
  taxes: number;
  healthcare: number;
  irmaa: number;

  // Withdrawals
  withdrawalCash: number;
  withdrawalBrokerage: number;
  withdrawalPreTax: number; // Total pre-tax (includes RMD)
  withdrawalPreTaxExtra: number; // Additional beyond RMD
  withdrawalRoth: number;

  // Savings
  totalSavings: number; // PreTax + Roth + Taxable + Matches + Surplus Reinvested
  totalPlannedSavings: number; // PreTax + Roth + Taxable inputs ONLY (No Match)

  // Balances
  balanceCash: number;
  balanceBrokerage: number;
  balancePreTax: number;
  balanceRoth: number;

  // Meta
  isRetired: boolean;
  guardrailAction?: string;
  solverWarning?: boolean; // Withdrawal solver didn't settle within 50 passes
}

export interface SimulationSummary {
  baseCase: YearlyResult[];
  successRate: number; // 0-1
  medianLegacy: number;
  worstCaseLegacy: number; // 10th percentile legacy
  cvar: number; // Average legacy of the worst 5% of trials (conditional value at risk)
  failedTrials?: number; // Trials where the portfolio ran out while someone was alive
  medianDepletionAge?: number; // Median age (yours) when failing trials ran out; undefined if none failed
}
