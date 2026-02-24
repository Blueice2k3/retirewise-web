
import {
  UserInputs,
  YearlyResult,
  SimulationSummary,
  FilingStatus,
  SpendingStrategy,
  AssetStrategy,
  TaxBracket,
  RothConversionStrategy
} from '../types';
import {
  IRS_UNIFORM_LIFETIME_TABLE,
  MORTALITY_TABLE,
  IRMAA_BRACKETS_SINGLE,
  IRMAA_BRACKETS_MARRIED,
  RMD_START_AGE,
  STD_DEDUCTION_CATCHUP_SINGLE,
  STD_DEDUCTION_CATCHUP_MARRIED,
  LTCG_0_LIMIT_SINGLE,
  LTCG_0_LIMIT_MARRIED,
  LTCG_15_LIMIT_SINGLE,
  LTCG_15_LIMIT_MARRIED,
  HISTORICAL_INFLATION_MEAN,
  HISTORICAL_INFLATION_STD_DEV,
  EQUITY_ARITHMETIC_MEAN,
  EQUITY_STD_DEV,
  BOND_ARITHMETIC_MEAN,
  BOND_STD_DEV,
  EQUITY_BOND_CORRELATION,
  MEAN_REVERSION_SPEED,
  NQ_DIVIDEND_YIELD_PRE_RET,
  NQ_DIVIDEND_YIELD_IN_RET,
  NQ_INTEREST_YIELD,
  NQ_REALIZED_CAPGAIN_RATE
} from '../constants';

// --- UTILS ---

function createSeededRNG(seed: number) {
  return function () {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

function randomNormal(mean: number, stdDev: number, rng: () => number): number {
  const u = 1 - rng();
  const v = rng();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return z * stdDev + mean;
}

function lognormalReturn(arithmeticMean: number, stdDev: number, z: number): number {
  const sigmaLog = Math.sqrt(Math.log(1 + Math.pow(stdDev / (1 + arithmeticMean), 2)));
  const muLog = Math.log(1 + arithmeticMean) - 0.5 * sigmaLog * sigmaLog;
  return Math.exp(muLog + sigmaLog * z) - 1;
}

function getBracketCeiling(rate: number, brackets: TaxBracket[]): number {
  const idx = brackets.findIndex(b => Math.abs(b.rate - rate) < 0.001);
  if (idx === -1) return Infinity;
  if (idx === brackets.length - 1) return Infinity;
  return brackets[idx + 1].floor - 1;
}

function calculateIRMAA(magi: number, filingStatus: FilingStatus, inflationFactor: number): number {
  const isMarried = filingStatus === FilingStatus.MarriedFilingJointly;
  const brackets = isMarried ? IRMAA_BRACKETS_MARRIED : IRMAA_BRACKETS_SINGLE;
  for (const bracket of brackets) {
    // Inflate thresholds to prevent bracket creep
    if (magi <= bracket.threshold * inflationFactor) return bracket.surcharge;
  }
  return brackets[brackets.length - 1].surcharge;
}

// Helper to calculate Taxable Social Security independently
export function calculateTaxableSS(ssBenefit: number, otherIncome: number, filingStatus: FilingStatus): number {
  if (ssBenefit <= 0) return 0;
  const isMarried = filingStatus === FilingStatus.MarriedFilingJointly;
  const provisionalIncome = otherIncome + (0.5 * ssBenefit);

  const t1 = isMarried ? 32000 : 25000;
  const t2 = isMarried ? 44000 : 34000;

  let taxable = 0;
  if (provisionalIncome > t2) {
    taxable = 0.85 * (provisionalIncome - t2) + 0.5 * (t2 - t1);
  } else if (provisionalIncome > t1) {
    taxable = 0.5 * (provisionalIncome - t1);
  }
  return Math.min(taxable, 0.85 * ssBenefit);
}

export function calculateTotalTax(
  ordinaryIncome: number,
  longTermCapGains: number,
  ssBenefit: number,
  filingStatus: FilingStatus,
  stateTaxRate: number,
  federalBrackets: TaxBracket[],
  standardDeduction: number,
  ltcg0Limit: number,
  ltcg15Limit: number,
  netInvestmentIncome: number
): number {
  const isMarried = filingStatus === FilingStatus.MarriedFilingJointly;

  // Calculate Taxable SS locally for tax purposes
  // Note: ordinaryIncome passed here should NOT include SS yet
  const taxableSS = calculateTaxableSS(ssBenefit, ordinaryIncome, filingStatus);

  const grossOrdinary = ordinaryIncome + taxableSS;
  const taxableOrdinary = Math.max(0, grossOrdinary - standardDeduction);

  // Logic Fix: Allow unused standard deduction to reduce LTCG
  const unusedDeduction = Math.max(0, standardDeduction - grossOrdinary);

  let fedOrdTax = 0;
  for (let i = 0; i < federalBrackets.length; i++) {
    const floor = federalBrackets[i].floor;
    const rate = federalBrackets[i].rate;
    const nextFloor = federalBrackets[i + 1] ? federalBrackets[i + 1].floor : Infinity;
    if (taxableOrdinary > floor) {
      const inBracket = Math.min(taxableOrdinary, nextFloor) - floor;
      fedOrdTax += inBracket * rate;
    }
  }

  // Capital Gains sit ON TOP of Ordinary Income
  let stackStart = taxableOrdinary;

  // Apply spillover of standard deduction to LTCG
  const taxableLTCG = Math.max(0, longTermCapGains - unusedDeduction);
  let stackEnd = stackStart + taxableLTCG;

  let fedLtcgTax = 0;

  if (stackStart < ltcg0Limit) {
    const amount = Math.min(stackEnd, ltcg0Limit) - stackStart;
    stackStart += amount;
  }
  if (stackStart < ltcg15Limit && stackStart < stackEnd) {
    const amount = Math.min(stackEnd, ltcg15Limit) - stackStart;
    fedLtcgTax += amount * 0.15;
    stackStart += amount;
  }
  if (stackStart < stackEnd) {
    fedLtcgTax += (stackEnd - stackStart) * 0.20;
  }

  const niitThreshold = isMarried ? 250000 : 200000;
  // NIIT MAGI uses AGI (includes Taxable SS + Gross LTCG)
  const niitMagi = ordinaryIncome + taxableSS + longTermCapGains;
  let niit = 0;
  if (niitMagi > niitThreshold) {
    niit = Math.min(niitMagi - niitThreshold, netInvestmentIncome) * 0.038;
  }

  const stateTax = Math.max(0, (taxableOrdinary + taxableLTCG) * stateTaxRate);
  return fedOrdTax + fedLtcgTax + niit + stateTax;
}

export function calculateRMD(prevYearBalance: number, age: number): number {
  if (age < RMD_START_AGE || prevYearBalance <= 0) return 0;
  const divisor = IRS_UNIFORM_LIFETIME_TABLE[age] || 2.0;
  return prevYearBalance / divisor;
}

function runSingleSimulation(
  inputs: UserInputs,
  useRandomReturns: boolean,
  trialSeed: number
): YearlyResult[] {
  const rng = createSeededRNG(trialSeed);
  const results: YearlyResult[] = [];
  const hasSpouse = inputs.filingStatus === FilingStatus.MarriedFilingJointly;

  let simEndAge = inputs.lifeExpectancy;
  let simSpouseEndAge = hasSpouse ? inputs.spouseLifeExpectancy : 0;

  if (useRandomReturns && inputs.enableMortality) {
    const getDeathAge = (curr: number) => {
      for (let a = curr; a <= 115; a++) {
        if (rng() < (MORTALITY_TABLE[a] || 0.5)) return a;
      }
      return 115;
    };
    simEndAge = getDeathAge(inputs.currentAge);
    if (hasSpouse) simSpouseEndAge = getDeathAge(inputs.spouseCurrentAge);
  }

  const maxEndAge = hasSpouse ? Math.max(simEndAge, (simSpouseEndAge - inputs.spouseCurrentAge) + inputs.currentAge) : simEndAge;
  const yearsToSimulate = maxEndAge - inputs.currentAge;

  // Portfolio State
  let age = inputs.currentAge, spouseAge = inputs.spouseCurrentAge;
  let bCash = inputs.cash, bBrokerage = inputs.brokerage, bPreTax = inputs.preTax, bPreTaxSpouse = hasSpouse ? inputs.preTaxSpouse : 0, bRoth = inputs.roth;

  // Basis Tracking
  let brokerageBasis = inputs.brokerage;

  // Guardrails State
  let initialWithdrawalRate = 0;
  let hasSetInitialWR = false;
  let lastRealSpending = inputs.annualExpenses;

  // IRMAA History
  const INIT_STOCK_DIV_YIELD = NQ_DIVIDEND_YIELD_PRE_RET;
  const INIT_BOND_INTEREST_YIELD = NQ_INTEREST_YIELD;
  const initEquityAlloc = inputs.initialEquityPercent;
  const initBlendedYield = (initEquityAlloc * INIT_STOCK_DIV_YIELD) + ((1 - initEquityAlloc) * INIT_BOND_INTEREST_YIELD);
  const initialInvIncome = inputs.brokerage * initBlendedYield;

  let prevEquityReturn = EQUITY_ARITHMETIC_MEAN;
  let prevBondReturn = BOND_ARITHMETIC_MEAN;

  const initialMagi = inputs.salary + (hasSpouse ? inputs.spouseSalary : 0) + initialInvIncome;
  let magiHistory: number[] = [];
  magiHistory.push(initialMagi, initialMagi);

  // State for Healthcare Inflation
  let currentHcCostPrimary = inputs.healthcareCosts;
  let currentHcCostSpouse = hasSpouse ? inputs.spouseHealthcareCosts : 0;

  // Cumulative inflation tracking for MC trials (random per-year)
  let cumulativeInflation = 1.0;
  let yearInflation = inputs.inflation; // Current year's rate (used by guardrails)

  for (let yr = 0; yr <= yearsToSimulate; yr++) {
    const isAlive = age <= simEndAge, isSpouseAlive = hasSpouse && (spouseAge <= simSpouseEndAge);
    if (!isAlive && !isSpouseAlive) break;
    const isRetired = age >= inputs.retirementAge, isSpouseRetired = hasSpouse ? spouseAge >= inputs.spouseRetirementAge : true;
    const householdRetired = (isAlive ? isRetired : true) && (isSpouseAlive ? isSpouseRetired : true);

    // Asset Allocation
    let equityAlloc = inputs.initialEquityPercent;
    if (inputs.assetStrategy === AssetStrategy.GlidePath) {
      if (age >= inputs.glidePathEndAge) equityAlloc = inputs.finalEquityPercent;
      else if (age >= inputs.glidePathStartAge) {
        const range = inputs.glidePathEndAge - inputs.glidePathStartAge;
        equityAlloc = inputs.initialEquityPercent - (((age - inputs.glidePathStartAge) / range) * (inputs.initialEquityPercent - inputs.finalEquityPercent));
      }
    }

    const equityMean = householdRetired ? inputs.stockReturnMeanInRetirement : inputs.stockReturnMeanPreRetirement;
    const bondMean = householdRetired ? inputs.bondReturnMeanInRetirement : inputs.bondReturnMeanPreRetirement;

    let mktReturn = 0;
    if (useRandomReturns) {
      const z1 = randomNormal(0, 1, rng);
      const z2 = randomNormal(0, 1, rng);
      const rho = EQUITY_BOND_CORRELATION;
      const zEquity = z1;
      const zBond = rho * z1 + Math.sqrt(1 - rho * rho) * z2;

      const adjustedEquityMu = equityMean + MEAN_REVERSION_SPEED * (equityMean - prevEquityReturn);
      const adjustedBondMu = bondMean + MEAN_REVERSION_SPEED * (bondMean - prevBondReturn);

      const equityReturn = lognormalReturn(adjustedEquityMu, inputs.stockReturnStdDev, zEquity);
      const bondReturn = lognormalReturn(adjustedBondMu, inputs.bondReturnStdDev, zBond);

      prevEquityReturn = equityReturn;
      prevBondReturn = bondReturn;

      mktReturn = (equityAlloc * equityReturn) + ((1 - equityAlloc) * bondReturn);
    } else {
      mktReturn = (equityAlloc * equityMean) + ((1 - equityAlloc) * bondMean);
    }

    // Inflation: sample from historical distribution in MC trials, fixed in base case
    if (yr > 0) {
      yearInflation = useRandomReturns
        ? Math.max(-0.05, Math.min(0.15, randomNormal(HISTORICAL_INFLATION_MEAN, HISTORICAL_INFLATION_STD_DEV, rng)))
        : inputs.inflation;
      cumulativeInflation *= (1 + yearInflation);
    }
    const inflationFactor = cumulativeInflation;
    const salaryFactor = Math.pow(1 + inputs.salaryGrowth, yr);

    // Standard Deduction with Age Catch-up
    let stdDeductionAdjusted = inputs.standardDeduction * inflationFactor;
    if (isAlive && age >= 65) stdDeductionAdjusted += (hasSpouse ? STD_DEDUCTION_CATCHUP_MARRIED : STD_DEDUCTION_CATCHUP_SINGLE) * inflationFactor;
    if (isSpouseAlive && spouseAge >= 65) stdDeductionAdjusted += STD_DEDUCTION_CATCHUP_MARRIED * inflationFactor;

    // LTCG Inflation
    const ltcg0Limit = (hasSpouse ? LTCG_0_LIMIT_MARRIED : LTCG_0_LIMIT_SINGLE) * inflationFactor;
    const ltcg15Limit = (hasSpouse ? LTCG_15_LIMIT_MARRIED : LTCG_15_LIMIT_SINGLE) * inflationFactor;

    // Inflate Tax Brackets
    const adjustedTaxBrackets = inputs.federalTaxBrackets.map(b => ({
      floor: b.floor * inflationFactor,
      rate: b.rate
    }));

    // IRS Contribution Limits (2026 Base)
    const LIMIT_401K = 24500 * inflationFactor;
    const LIMIT_IRA = 7500 * inflationFactor;
    const LIMIT_CATCHUP_401K_BASE = 8000 * inflationFactor;
    const LIMIT_CATCHUP_401K_SPECIAL = 11250 * inflationFactor; // Ages 60-63
    const LIMIT_CATCHUP_IRA = 1100 * inflationFactor;

    const get401kCatchUp = (age: number) => {
      if (age < 50) return 0;
      if (age >= 60 && age <= 63) return LIMIT_CATCHUP_401K_SPECIAL;
      return LIMIT_CATCHUP_401K_BASE;
    };

    // IRA Catch-up is flat 50+
    const getIraCatchUp = (age: number) => age >= 50 ? LIMIT_CATCHUP_IRA : 0;

    // Relaxed Limits: Allow filling both 401k and IRA buckets in either category since UI groups them
    // SUPPORT 457(b): We essentially double the 401k limit to allow users with both plans to max out both.
    // This allows up to ~$56k (2026) in pre-tax/Roth work contributions + IRA.
    const combinedLimit = (LIMIT_401K * 2) + LIMIT_IRA;
    const combinedCatchUp = (age: number) => (get401kCatchUp(age) * 2) + getIraCatchUp(age);

    const maxPreTax = combinedLimit + combinedCatchUp(age);
    const maxRoth = combinedLimit + combinedCatchUp(age);

    const maxPreTaxSpouse = combinedLimit + combinedCatchUp(spouseAge);
    const maxRothSpouse = combinedLimit + combinedCatchUp(spouseAge);

    // --- 0. FICA Tax Calculation (On Earned Income) ---
    // Note: 401k contributions are subject to FICA, so Gross Salary is correct base.
    const wageGrowthFactor = Math.pow(1 + Math.max(0.035, inputs.salaryGrowth), yr);
    const ssWageBase = 176100 * wageGrowthFactor;

    const calcFica = (wage: number) => {
      if (wage <= 0) return 0;
      const ssTax = Math.min(wage, ssWageBase) * 0.062;
      const medTax = wage * 0.0145;
      return ssTax + medTax;
    };

    const s1 = (isAlive && !isRetired) ? inputs.salary * salaryFactor : 0;
    const s2 = (isSpouseAlive && !isSpouseRetired) ? inputs.spouseSalary * salaryFactor : 0;
    const ficaTax = calcFica(s1) + calcFica(s2);

    // --- 1. RMD Calculation (Prior Year Balance) ---
    // Correctly capturing balance BEFORE current year market growth
    const priorYearPreTax = bPreTax;
    const priorYearPreTaxSpouse = bPreTaxSpouse;

    const rmd1 = isAlive ? calculateRMD(priorYearPreTax, age) : 0;
    const rmd2 = isSpouseAlive ? calculateRMD(priorYearPreTaxSpouse, spouseAge) : 0;
    const totalRMD = rmd1 + rmd2;

    // --- 2. Apply Market Growth ---
    bCash *= (1 + inputs.cashReturn);

    // Brokerage: Split into Qualified Dividends (Stocks) vs Ordinary Interest (Bonds)
    const STOCK_DIV_YIELD = householdRetired ? NQ_DIVIDEND_YIELD_IN_RET : NQ_DIVIDEND_YIELD_PRE_RET;
    const BOND_INTEREST_YIELD = NQ_INTEREST_YIELD;

    const qualYield = equityAlloc * STOCK_DIV_YIELD;
    const ordYield = (1 - equityAlloc) * BOND_INTEREST_YIELD;

    const annualRealizedCapGains = bBrokerage * equityAlloc * NQ_REALIZED_CAPGAIN_RATE;

    // Price Return is the remainder of the total market return after yield and realized gains
    const priceReturn = mktReturn - (qualYield + ordYield + (equityAlloc * NQ_REALIZED_CAPGAIN_RATE));

    // Calculate Income components on beginning balance
    const qualDivIncome = bBrokerage * qualYield;
    const ordInterestIncome = bBrokerage * ordYield;

    // Apply Price Appreciation
    bBrokerage *= (1 + priceReturn);

    // Reinvest Income
    const totalInvIncome = qualDivIncome + ordInterestIncome;
    bBrokerage += totalInvIncome;
    brokerageBasis += totalInvIncome + annualRealizedCapGains;

    // Retirement Accounts (Total Return)
    bPreTax *= (1 + mktReturn);
    bPreTaxSpouse *= (1 + mktReturn);
    bRoth *= (1 + mktReturn);

    // --- 3. Incomes ---
    const totalSalary = s1 + s2;
    // Inflate from SS Start Age
    const ss1 = (isAlive && age >= inputs.ssStartAge) ? inputs.socialSecurity * Math.pow(1 + inputs.ssInflation, yr) : 0;
    const ss2 = (isSpouseAlive && spouseAge >= inputs.spouseSsStartAge) ? inputs.spouseSocialSecurity * Math.pow(1 + inputs.ssInflation, yr) : 0;
    const totalSS = ss1 + ss2;

    // Pension with specific inflation (Use yr for "Today's Dollars")
    let pen1 = 0;
    if (isAlive && age >= inputs.pensionStartAge && (inputs.pensionEndAge === 0 || age <= inputs.pensionEndAge)) {
      pen1 = inputs.pension * Math.pow(1 + inputs.pensionInflation, yr);
    }

    let pen2 = 0;
    if (isSpouseAlive && spouseAge >= inputs.spousePensionStartAge && (inputs.spousePensionEndAge === 0 || spouseAge <= inputs.spousePensionEndAge)) {
      pen2 = inputs.spousePension * Math.pow(1 + inputs.spousePensionInflation, yr);
    }
    const totalPension = pen1 + pen2;

    let otherInc = 0;
    inputs.events.forEach(evt => {
      if (evt.type === 'income' && age >= evt.startAge && (!evt.endAge || age <= evt.endAge)) {
        const rate = evt.customInflation !== undefined ? evt.customInflation : inputs.inflation;
        otherInc += evt.inflationAdjusted ? evt.amount * Math.pow(1 + rate, yr) : evt.amount;
      }
    });

    const totalIncome = totalSalary + totalSS + totalPension + otherInc;

    // --- 4. Expenses ---
    let expenses = inputs.annualExpenses * inflationFactor;
    let guardrailMsg = "";

    if (inputs.spendingStrategy === SpendingStrategy.Guardrails && householdRetired) {
      const currentPortfolio = bCash + bBrokerage + bPreTax + bPreTaxSpouse + bRoth;
      if (!hasSetInitialWR && currentPortfolio > 0) {
        initialWithdrawalRate = expenses / currentPortfolio;
        hasSetInitialWR = true;
      }

      if (hasSetInitialWR && yr > 0) {
        let proposedSpending = lastRealSpending * (1 + yearInflation);
        const currentWR = proposedSpending / currentPortfolio;

        if (currentWR > initialWithdrawalRate * 1.2) {
          proposedSpending = proposedSpending * 0.9;
          guardrailMsg = "Cut 10%";
        } else if (currentWR < initialWithdrawalRate * 0.8) {
          proposedSpending = proposedSpending * 1.1;
          guardrailMsg = "Raise 10%";
        }
        expenses = proposedSpending;
      }
      lastRealSpending = expenses;
    }

    let extraExp = 0;
    inputs.events.forEach(evt => {
      if (evt.type === 'expense' && age >= evt.startAge && (!evt.endAge || age <= evt.endAge)) {
        const rate = evt.customInflation !== undefined ? evt.customInflation : inputs.inflation;
        extraExp += evt.inflationAdjusted ? evt.amount * Math.pow(1 + rate, yr) : evt.amount;
      }
    });
    expenses += extraExp;

    // Healthcare Inflation Calculation
    const getHcRate = (currentAge: number, retirementAge: number) => {
      if (currentAge >= 65) return inputs.hcInflationPostMedicare;
      if (currentAge >= retirementAge) return inputs.hcInflationPreMedicare;
      return inputs.hcInflationPreRetirement;
    };

    let hcCost = 0;

    if (isAlive) {
      const rate = getHcRate(age, inputs.retirementAge);
      if (yr > 0) currentHcCostPrimary *= (1 + rate);
      if (age >= inputs.healthcareStartAge) hcCost += currentHcCostPrimary;
    }

    if (isSpouseAlive) {
      const rate = getHcRate(spouseAge, inputs.spouseRetirementAge);
      if (yr > 0) currentHcCostSpouse *= (1 + rate);
      if (spouseAge >= inputs.spouseHealthcareStartAge) hcCost += currentHcCostSpouse;
    }

    // Fix Lookback Indexing: Use yr directly (array grows annually)
    const lookbackIndex = yr;
    const lookbackMagi = magiHistory[lookbackIndex] || magiHistory[0];
    const effFiling = (!isAlive || !isSpouseAlive) ? FilingStatus.Single : inputs.filingStatus;

    // Inflate IRMAA Brackets
    const irmaaCost = ((isAlive && age >= 65) ? calculateIRMAA(lookbackMagi, effFiling, inflationFactor) : 0) + ((isSpouseAlive && spouseAge >= 65) ? calculateIRMAA(lookbackMagi, effFiling, inflationFactor) : 0);
    const totalExpenses = expenses + hcCost + irmaaCost;

    // Roth Conversions (Prior to withdrawals)
    let conversionAmount = 0;
    if (inputs.rothStrategy !== RothConversionStrategy.None && age >= inputs.rothStartAge && (inputs.rothEndAge === 0 || age <= inputs.rothEndAge)) {

      const availableForConversion = Math.max(0, (bPreTax + bPreTaxSpouse) - totalRMD);

      if (inputs.rothStrategy === RothConversionStrategy.AnnualAmount) {
        conversionAmount = inputs.rothAmount * inflationFactor;
      } else if (inputs.rothStrategy === RothConversionStrategy.FillBracket) {
        const taxableBeforeConversion = Math.max(0, (totalSalary + totalPension + totalRMD + otherInc + qualDivIncome + ordInterestIncome) - stdDeductionAdjusted);
        const targetTaxableIncome = getBracketCeiling(inputs.rothTargetBracketRate, adjustedTaxBrackets);
        conversionAmount = Math.max(0, targetTaxableIncome - taxableBeforeConversion);
      }

      conversionAmount = Math.min(conversionAmount, availableForConversion);

      const ratio = bPreTax / (bPreTax + bPreTaxSpouse || 1);
      bPreTax -= conversionAmount * ratio; bPreTaxSpouse -= conversionAmount * (1 - ratio); bRoth += conversionAmount;
    }

    // Savings Logic
    const canSave1 = isAlive && !isRetired;
    const canSave2 = isSpouseAlive && !isSpouseRetired;

    const sPre1 = canSave1 ? Math.min(inputs.savingPreTax * salaryFactor, maxPreTax) : 0;
    const sMatch1 = canSave1 ? inputs.savingMatch * salaryFactor : 0;
    const sRoth1 = canSave1 ? Math.min(inputs.savingRoth * salaryFactor, maxRoth) : 0;
    const sTax1 = canSave1 ? inputs.savingTaxable * salaryFactor : 0;

    const sPre2 = canSave2 ? Math.min(inputs.savingPreTaxSpouse * salaryFactor, maxPreTaxSpouse) : 0;
    const sMatch2 = canSave2 ? inputs.savingMatchSpouse * salaryFactor : 0;
    const sRoth2 = canSave2 ? Math.min(inputs.savingRothSpouse * salaryFactor, maxRothSpouse) : 0;
    const sTax2 = canSave2 ? inputs.savingTaxableSpouse * salaryFactor : 0;

    const totalPreTaxSave = sPre1 + sPre2;
    const totalMatchSave = sMatch1 + sMatch2;
    const totalRothSave = sRoth1 + sRoth2;
    const totalTaxableSave = sTax1 + sTax2;

    bPreTax += sPre1 + sMatch1;
    bPreTaxSpouse += sPre2 + sMatch2;

    bRoth += totalRothSave;
    bBrokerage += totalTaxableSave;
    brokerageBasis += totalTaxableSave;

    const totalPlannedSavings = totalPreTaxSave + totalRothSave + totalTaxableSave;

    // --- WITHDRAWAL SOLVER ---

    let wCash = 0, wBrokerage = 0, wPreTax = totalRMD, wRoth = 0;

    // Inflows (excluding conversion)
    const baseInflows = totalSalary + totalSS + totalPension + otherInc - totalPreTaxSave;

    // Taxable Income Components (Includes conversion for tax calc)
    const baseOrdIncome = totalSalary + totalPension + otherInc + conversionAmount + ordInterestIncome - totalPreTaxSave;

    const reserveTarget = (inputs.annualExpenses * inputs.cashReserveYears) * inflationFactor;

    if (bBrokerage > wBrokerage) {
      let nqOrdTaxFraction = adjustedTaxBrackets[0]?.rate || 0.10;
      for (const b of adjustedTaxBrackets) {
        if (baseOrdIncome > b.floor) nqOrdTaxFraction = b.rate;
      }
      let nqCapGainsTaxFraction = 0;
      if (baseOrdIncome > ltcg15Limit) nqCapGainsTaxFraction = 0.20;
      else if (baseOrdIncome > ltcg0Limit) nqCapGainsTaxFraction = 0.15;

      const nqTaxPreCommit = ordInterestIncome * nqOrdTaxFraction + qualDivIncome * nqCapGainsTaxFraction;
      wBrokerage += Math.min(nqTaxPreCommit, bBrokerage - wBrokerage);
    }

    let iterations = 0;
    let finalTax = 0;
    let currLtcg = 0;

    while (iterations < 50) {
      // Derive Ltcg (Withdrawals + Qualified Dividends)
      const currentBasisRatio = bBrokerage > 0 ? brokerageBasis / bBrokerage : 1;
      const ltcgFromWithdrawal = wBrokerage * (1 - currentBasisRatio);
      currLtcg = ltcgFromWithdrawal + qualDivIncome + annualRealizedCapGains;

      const currentTaxableIncome = baseOrdIncome + wPreTax;

      finalTax = calculateTotalTax(
        currentTaxableIncome,
        currLtcg,
        totalSS,
        effFiling,
        inputs.stateTaxRate,
        adjustedTaxBrackets,
        stdDeductionAdjusted,
        ltcg0Limit,
        ltcg15Limit,
        currLtcg + ordInterestIncome // Net Investment Income
      ) + ficaTax;

      const totalIn = baseInflows + wCash + wBrokerage + wPreTax + wRoth;
      const totalOut = totalExpenses + finalTax + totalRothSave + totalTaxableSave;

      const deficit = totalOut - totalIn;

      if (Math.abs(deficit) < 1.0) break; // Converged

      if (deficit > 0) {
        let remaining = deficit;

        // 1. Available Cash (Above Reserve)
        const currentCashRem = bCash - wCash;
        const excessCash = Math.max(0, currentCashRem - reserveTarget);

        if (excessCash > 0) {
          const take = Math.min(excessCash, remaining);
          wCash += take; remaining -= take;
        }

        // 2. Brokerage
        if (remaining > 0.5) {
          const availBrok = bBrokerage - wBrokerage;
          if (availBrok > 0) {
            let estimatedMarginalRate = 0.15;
            const projectedTotal = currentTaxableIncome;
            if (projectedTotal > ltcg15Limit) estimatedMarginalRate = 0.238;
            else if (projectedTotal < ltcg0Limit) estimatedMarginalRate = 0.0;

            const taxDrag = estimatedMarginalRate * (1 - currentBasisRatio);
            const safeDrag = Math.min(0.5, taxDrag);

            const needed = remaining / (1 - safeDrag);
            const take = Math.min(availBrok, needed);
            wBrokerage += take;
            // Reduce remaining by NET proceeds
            remaining -= take * (1 - safeDrag);
          }
        }

        // 3. PreTax (Above RMD)
        if (remaining > 0.5 && (bBrokerage - wBrokerage) < 1.0) {
          const availPre = (bPreTax + bPreTaxSpouse) - wPreTax;
          if (availPre > 0) {
            // Heuristic: assume ~24% marginal tax
            const needed = remaining / 0.76;
            const take = Math.min(availPre, needed);
            wPreTax += take;
            // Reduce remaining by NET proceeds (fix applied)
            remaining = Math.max(0, remaining - (take * 0.76));
          }
        }

        // 4. Roth
        if (remaining > 0.5) {
          const availRoth = bRoth - wRoth;
          if (availRoth > 0) {
            const take = Math.min(availRoth, remaining);
            wRoth += take;
            remaining -= take;
          }
        }

        // 5. Reserve Cash (Emergency)
        if (remaining > 0.5) {
          const availReserve = (bCash - wCash);
          if (availReserve > 0) {
            const take = Math.min(availReserve, remaining);
            wCash += take; remaining -= take;
          }
        }

      } else {
        // Surplus logic
        let surplus = -deficit;

        if (wRoth > 0) {
          const back = Math.min(wRoth, surplus);
          wRoth -= back; surplus -= back;
        }
        if (surplus > 0 && wPreTax > totalRMD) {
          const marginal = 0.22;
          const reduceBy = surplus / (1 - marginal);
          const available = wPreTax - totalRMD;
          const back = Math.min(available, reduceBy);
          wPreTax -= back; surplus = 0;
        }
        if (surplus > 0 && wBrokerage > 0) {
          const back = Math.min(wBrokerage, surplus);
          wBrokerage -= back; surplus = 0;
        }
        if (surplus > 0 && wCash > 0) {
          const back = Math.min(wCash, surplus);
          wCash -= back; surplus -= back;
        }

        if (surplus > 0.5) break;
      }
      iterations++;
    }

    // Apply Changes
    bCash -= wCash;

    // Explicit Basis Adjustment
    if (wBrokerage > 0) {
      const basisRatioStart = bBrokerage > 0 ? brokerageBasis / bBrokerage : 1;
      const basisWithdrawn = wBrokerage * basisRatioStart;
      brokerageBasis = Math.max(0, brokerageBasis - basisWithdrawn);
    }
    bBrokerage -= wBrokerage;

    const ptRatio = bPreTax / (bPreTax + bPreTaxSpouse || 1);
    bPreTax -= wPreTax * ptRatio;
    bPreTaxSpouse -= wPreTax * (1 - ptRatio);

    bRoth -= wRoth;

    // Handle Surplus Reinvestment
    const finalIn = baseInflows + wCash + wBrokerage + wPreTax + wRoth;
    const finalOut = totalExpenses + finalTax + totalRothSave + totalTaxableSave;
    const netSurplus = Math.max(0, finalIn - finalOut);
    if (netSurplus > 1.0) {
      bBrokerage += netSurplus;
      brokerageBasis += netSurplus;
    }

    const totalSavings = totalPlannedSavings + totalMatchSave + (netSurplus > 0 ? netSurplus : 0);

    // IRMAA Lookback - Use correct AGI (Taxable SS, not Gross SS)
    const currentTaxableSS = calculateTaxableSS(totalSS, baseOrdIncome, effFiling);
    // MAGI for IRMAA = AGI + Tax Exempt Interest (assumed 0 here)
    const irmaaMagi = baseOrdIncome + currentTaxableSS + currLtcg;
    magiHistory.push(irmaaMagi);

    results.push({
      year: new Date().getFullYear() + yr, age, portfolioStart: 0, portfolioEnd: bCash + bBrokerage + bPreTax + bPreTaxSpouse + bRoth,
      marketReturn: mktReturn, equityAllocation: equityAlloc, salary: totalSalary, socialSecurity: totalSS, pension: totalPension, otherIncome: otherInc,
      rmd: totalRMD, rothConversion: conversionAmount, expenses, extraExpenses: extraExp, taxes: finalTax, healthcare: hcCost, irmaa: irmaaCost,
      withdrawalCash: wCash, withdrawalBrokerage: wBrokerage, withdrawalPreTax: wPreTax, withdrawalPreTaxExtra: Math.max(0, wPreTax - totalRMD), withdrawalRoth: wRoth,
      balanceCash: bCash, balanceBrokerage: bBrokerage, balancePreTax: bPreTax + bPreTaxSpouse, balanceRoth: bRoth,
      totalIncome, totalSavings, totalPlannedSavings,
      isRetired: householdRetired, guardrailAction: guardrailMsg
    });
    age++; spouseAge++;
  }
  return results;
}

export function runSimulation(inputs: UserInputs, seed: number = Date.now()): SimulationSummary {
  const baseCase = runSingleSimulation(inputs, false, seed);
  if (!inputs.enableMonteCarlo) {
    const end = baseCase[baseCase.length - 1]?.portfolioEnd || 0;
    return { baseCase, successRate: end > 0 ? 1 : 0, medianLegacy: end, worstCaseLegacy: end, cvar: end };
  }
  const SIMS = 1000, legacies: number[] = [];
  let success = 0;
  for (let i = 0; i < SIMS; i++) {
    const res = runSingleSimulation(inputs, true, (seed + (i * 99991)) | 0);
    const end = res[res.length - 1]?.portfolioEnd || 0;
    legacies.push(end); if (end > 1) success++;
  }
  legacies.sort((a, b) => a - b);
  return {
    baseCase, successRate: success / SIMS,
    medianLegacy: legacies[Math.floor(SIMS * 0.5)] || 0,
    worstCaseLegacy: legacies[Math.floor(SIMS * 0.1)] || 0,
    cvar: legacies[Math.floor(SIMS * 0.05)] || 0
  };
}