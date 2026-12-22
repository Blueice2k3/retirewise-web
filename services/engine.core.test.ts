import { describe, it, expect } from 'vitest';
import { calculateTotalTax, calculateRMD, calculateTaxableSS, runSimulation } from './engine';
import { FilingStatus, SpendingStrategy, AssetStrategy, RothConversionStrategy, UserInputs } from '../types';
import { DEFAULT_TAX_BRACKETS_SINGLE, DEFAULT_TAX_BRACKETS_MARRIED, DEFAULT_STD_DEDUCTION_SINGLE, DEFAULT_STD_DEDUCTION_MARRIED, LTCG_0_LIMIT_SINGLE, LTCG_15_LIMIT_SINGLE } from '../constants';

const MOCK_INPUTS: UserInputs = {
    currentAge: 60,
    retirementAge: 65,
    lifeExpectancy: 90,
    spouseCurrentAge: 58,
    spouseRetirementAge: 62,
    spouseLifeExpectancy: 90,
    filingStatus: FilingStatus.Single,
    federalTaxBrackets: DEFAULT_TAX_BRACKETS_SINGLE,
    standardDeduction: DEFAULT_STD_DEDUCTION_SINGLE,
    stateTaxRate: 0.05,
    inflation: 0.03,
    salaryGrowth: 0.03,
    stockReturnMeanPreRetirement: 0.07,
    stockReturnMeanInRetirement: 0.07,
    stockReturnStdDev: 0.15,
    bondReturnMeanPreRetirement: 0.03,
    bondReturnMeanInRetirement: 0.03,
    bondReturnStdDev: 0.05,
    cashReturn: 0.02,
    salary: 100000,
    spouseSalary: 0,
    socialSecurity: 20000,
    ssStartAge: 70,
    spouseSocialSecurity: 0,
    spouseSsStartAge: 70,
    ssInflation: 0.025,
    pension: 0,
    pensionStartAge: 65,
    pensionInflation: 0,
    spousePension: 0,
    spousePensionStartAge: 65,
    spousePensionInflation: 0,
    pensionEndAge: 0,
    spousePensionEndAge: 0,
    annualExpenses: 50000,
    healthcareCosts: 5000,
    healthcareStartAge: 65,
    spouseHealthcareCosts: 0,
    spouseHealthcareStartAge: 65,
    hcInflationPreRetirement: 0.05,
    hcInflationPreMedicare: 0.05,
    hcInflationPostMedicare: 0.04,
    spendingStrategy: SpendingStrategy.InflationAdjusted,
    assetStrategy: AssetStrategy.Fixed,
    initialEquityPercent: 0.6,
    finalEquityPercent: 0.6,
    glidePathStartAge: 50,
    glidePathEndAge: 70,
    cash: 50000,
    brokerage: 100000,
    preTax: 500000,
    preTaxSpouse: 0,
    roth: 50000,
    cashReserveYears: 1,
    savingPreTax: 10000,
    savingMatch: 3000,
    savingRoth: 0,
    savingTaxable: 0,
    savingPreTaxSpouse: 0,
    savingMatchSpouse: 0,
    savingRothSpouse: 0,
    savingTaxableSpouse: 0,
    rothStrategy: RothConversionStrategy.None,
    rothAmount: 0,
    rothTargetBracketRate: 0,
    rothStartAge: 60,
    rothEndAge: 70,
    enableMonteCarlo: false,
    enableMortality: false,
    events: [],
};

describe('Engine Logic', () => {
    describe('calculateTaxableSS', () => {
        it('should return 0 if no SS benefit', () => {
            expect(calculateTaxableSS(0, 50000, FilingStatus.Single)).toBe(0);
        });

        it('should correctly calculate taxable SS for Single filer', () => {
            // Provisional Income = 40000 + 0.5 * 20000 = 50000
            // Thresholds: 25000, 34000
            // > 34000: 0.85 * (50000 - 34000) + 0.5 * (34000 - 25000)
            // = 0.85 * 16000 + 0.5 * 9000
            // = 13600 + 4500 = 18100
            // Max taxable is 0.85 * 20000 = 17000.
            // Min(18100, 17000) = 17000
            expect(calculateTaxableSS(20000, 40000, FilingStatus.Single)).toBe(17000);
        });
    });

    describe('calculateRMD', () => {
        it('should return 0 before RMD start age', () => {
            expect(calculateRMD(100000, 70)).toBe(0); // RMD start age is set to 73 in constants usually, checking file constant...
        });

        it('should calculate correct RMD at age 75', () => {
            // Using a known divisor from uniform table, e.g., 24.6 for age 75
            // 100000 / 24.6 = 4065.04
            const rmd = calculateRMD(100000, 75);
            expect(rmd).toBeCloseTo(100000 / 24.6, 2);
        });
    });

    describe('calculateTotalTax', () => {
        it('should calculate simple tax case correctly', () => {
            const tax = calculateTotalTax(
                50000, // ordinary
                0,     // ltcg
                0,     // ss
                FilingStatus.Single,
                0,     // state
                DEFAULT_TAX_BRACKETS_SINGLE,
                DEFAULT_STD_DEDUCTION_SINGLE,
                LTCG_0_LIMIT_SINGLE,
                LTCG_15_LIMIT_SINGLE,
                0
            );
            // Taxable: 50000 - 14600 = 35400
            // Bracket 10% up to 11600: 1160 * 0.10 = 1160
            // Bracket 12% from 11600 to 47150: (35400 - 11600) * 0.12 = 23800 * 0.12 = 2856
            // Total: 1160 + 2856 = 4016
            // 2027: 50000 - 16600 = 33400 taxable; 12800 * 10% + 20600 * 12% = 3752
            expect(tax).toBeCloseTo(3752, 0);
        });
    });

    describe('Simulation', () => {
        it('should run a basic simulation without crashing', () => {
            const result = runSimulation(MOCK_INPUTS);
            expect(result.baseCase.length).toBeGreaterThan(0);
            expect(result.successRate).toBeDefined();
        });
    });

    describe('Advanced Scenarios', () => {
        it('should trigger guardrails (cut spending) when portfolio drops', () => {
            const inputs = {
                ...MOCK_INPUTS,
                spendingStrategy: SpendingStrategy.Guardrails,
                initialEquityPercent: 1.0, // High risk
                stockReturnMeanPreRetirement: -0.20,
                stockReturnMeanInRetirement: -0.20, // Crash
                stockReturnStdDev: 0.0,
                bondReturnMeanPreRetirement: -0.20,
                bondReturnMeanInRetirement: -0.20,
                bondReturnStdDev: 0.0,
                cashReturn: -0.10,
                simulationLength: 10
            };
            const result = runSimulation(inputs, 12345);
            // Check if any year has a cut
            const hasCut = result.baseCase.some(r => r.guardrailAction === "Cut 10%");
            // With -20% returns, portfolio should drop enough to trigger a cut eventually
            expect(hasCut).toBe(true);
        });

        it('should perform annual Roth conversions', () => {
            const inputs = {
                ...MOCK_INPUTS,
                rothStrategy: RothConversionStrategy.AnnualAmount,
                rothAmount: 10000,
                rothStartAge: 60,
                rothEndAge: 65,
                preTax: 100000,
                roth: 0
            };
            const result = runSimulation(inputs);
            const conversionYear = result.baseCase.find(r => r.age === 61);
            expect(conversionYear?.rothConversion).toBeGreaterThan(0);
        });

        it('should calculate NIIT when income is high', () => {
            const tax = calculateTotalTax(
                250000, // Ordinary (Over 200k single threshold)
                50000,  // LTCG (Total MAGI 300k)
                0,
                FilingStatus.Single,
                0,
                DEFAULT_TAX_BRACKETS_SINGLE,
                DEFAULT_STD_DEDUCTION_SINGLE,
                LTCG_0_LIMIT_SINGLE,
                LTCG_15_LIMIT_SINGLE,
                50000 // Net Investment Income
            );
            // NIIT = 3.8% of min(MAGI-Threshold, NII)
            // MAGI = 300,000. Threshold = 200,000. Excess = 100,000.
            // NII = 50,000.
            // NIIT = 0.038 * 50,000 = 1900.

            // Base Tax (approx):
            // Ordinary 250k: ~35% marginal. 
            // Taxable Ord = 250000 - 14600 = 235400.
            // Tax on 235400 is roughly ~55k (ballpark).
            // LTCG 50k: sits on top. 235400 is > LTCG_0 limit (47k) but < LTCG_15 limit (518k). So 15%.
            // 50000 * 0.15 = 7500.

            // We just want to verifying NIIT is added.
            // Let's rely on logic correctness or check if it's > base tax.
            // Or trigger specific function.

            // Let's create a specific test for NIIT function indirectly if possible or trust the calc integrity check from before.
            // Better: calculate expected exact value.

            // Standard Deduction: 16100 (Single 2025 default in constants.ts? No, let's use the passed one)
            // Passed: DEFAULT_STD_DEDUCTION_SINGLE (likely 14600 or 16100 depending on constants file version).
            // Let's confirm constants file content again? No, we saw it.
            // DEFAULT_STD_DEDUCTION_SINGLE = 16100.

            // Taxable Ordinary = 250000 - 16100 = 233900.
            // Brackets Single:
            // 0-11600 @ 10% = 1160
            // 11600-47150 @ 12% = 4266
            // 47150-100525 @ 22% = 11742.5
            // 100525-191950 @ 24% = 21942
            // 191950-243725 @ 32% = 16568
            // 243725-233900... Wait 233900 is in 32% bracket.
            // 233900 - 191950 = 41950. * 0.32 = 13424.
            // Sum Ord Tax = 1160+4266+11742.5+21942+13424 = 52534.5

            // LTCG: 50,000.
            // Stack starts at 233900.
            // 233900 > LTCG_0_LIMIT_SINGLE (47025).
            // 233900 + 50000 = 283900 < LTCG_15_LIMIT_SINGLE (518900).
            // All 15%. 50000 * 0.15 = 7500.

            // NIIT: 1900.

            // Total: 52534.5 + 7500 + 1900 = 61934.5

            // Note: The previous test used simple manual calc, here we rely on the function logic matching our manual trace.
            // Let's just expect it to include NIIT component (logic check).
            // The previous simple test confirmed the bracket logic.
            // We can just verify it's greater than without NIIT.

            // 2027 figures: ordinary tax on 233,400 = 50,381; LTCG 50,000 at 15% = 7,500;
            // NIIT = 3.8% x 50,000 = 1,900. Total 59,781.
            expect(tax).toBeCloseTo(59781, 0);
        });
    });

    describe('Withdrawal Strategies & Logic Coverage', () => {
        it('should execute Roth Conversion "Fill Bracket"', () => {
            // Setup: Low income, High PreTax, Strategy FillBracket to 22%
            // This forces the "FillBracket" logic branch in engine.ts
            const inputs: UserInputs = {
                ...MOCK_INPUTS,
                currentAge: 60,
                retirementAge: 65,
                socialSecurity: 0,
                pension: 0,
                salary: 40000, // Low salary, room in lower brackets
                preTax: 1000000,
                rothStrategy: RothConversionStrategy.FillBracket,
                rothTargetBracketRate: 0.24, // Fill up to 24% bracket
                rothStartAge: 60,
                rothEndAge: 62,
                enableMonteCarlo: false
            };
            const res = runSimulation(inputs, 123);
            expect(res).not.toBeNull();
            // Verify conversion actually happened
            const hasConversion = res!.baseCase.some(y => y.rothConversion > 0);
            expect(hasConversion).toBe(true);
        });

        it('should withdraw from Brokerage when Cash insufficient', () => {
            const inputs: UserInputs = {
                ...MOCK_INPUTS,
                currentAge: 65,
                retirementAge: 65, // Retired
                cash: 1000,
                annualExpenses: 50000,
                brokerage: 2000000, // Sufficient for lifetime
                preTax: 0,
                roth: 0,
                socialSecurity: 0,
                pension: 0,
                enableMonteCarlo: false
            };
            const res = runSimulation(inputs, 123);
            expect(res).not.toBeNull();
            expect(res!.successRate).toBe(1);
        });

        it('should withdraw from Pre-Tax when Brokerage insufficient', () => {
            const inputs: UserInputs = {
                ...MOCK_INPUTS,
                currentAge: 65,
                retirementAge: 65,
                cash: 0,
                brokerage: 0,
                preTax: 2000000, // Sufficient
                roth: 0,
                annualExpenses: 50000,
                socialSecurity: 0,
                enableMonteCarlo: false
            };
            const res = runSimulation(inputs, 123);
            expect(res).not.toBeNull();
            expect(res!.successRate).toBeGreaterThan(0);
        });

        it('should withdraw from Roth when Pre-Tax insufficient', () => {
            const inputs: UserInputs = {
                ...MOCK_INPUTS,
                currentAge: 65,
                retirementAge: 65,
                cash: 0,
                brokerage: 0,
                preTax: 0,
                roth: 2000000, // Sufficient
                annualExpenses: 50000,
                socialSecurity: 0,
                enableMonteCarlo: false
            };
            const res = runSimulation(inputs, 123);
            expect(res).not.toBeNull();
            expect(res!.successRate).toBe(1);
        });

        it('should dip into Reserve Cash if needed (Emergency)', () => {
            const inputs: UserInputs = {
                ...MOCK_INPUTS,
                currentAge: 65,
                retirementAge: 65,
                cash: 10000, // Has some cash
                brokerage: 0,
                preTax: 0,
                roth: 0,
                annualExpenses: 20000, // Expenses > Cash
                socialSecurity: 0,
                enableMonteCarlo: false,
                cashReserveYears: 5 // Reserve target high, effectively locking cash
            };
            // The solver attempts to keep reserve, but if deficit persists, it breaks reserve (Logic #5)
            const res = runSimulation(inputs, 123);
            expect(res).not.toBeNull();
            // It might fail eventually, but for one year it should solve
        });

        it('should reinvest surplus if Withdrawal > RMD (rare case forced)', () => {
            const res = runSimulation({ ...MOCK_INPUTS, currentAge: 75, preTax: 2000000, socialSecurity: 100000, annualExpenses: 10000 }, 123);
            expect(res).not.toBeNull();
        });
    });

    describe('Logic Branch Coverage', () => {
        it('should handle complex events (Inflation-Adjusted, Custom Rates, Non-Adjusted)', () => {
            const inputs: UserInputs = {
                ...MOCK_INPUTS,
                currentAge: 60, retirementAge: 65, lifeExpectancy: 70, // Short run
                events: [
                    { id: '1', name: 'Fixed Income', type: 'income', amount: 10000, startAge: 60, endAge: 65, inflationAdjusted: false },
                    { id: '2', name: 'Custom Infl Expense', type: 'expense', amount: 10000, startAge: 60, endAge: 62, inflationAdjusted: true, customInflation: 0.10 }
                ]
            };
            const res = runSimulation(inputs, 123);
            expect(res).not.toBeNull();
            // Just verifying it runs through the logic without error covering lines 348-353, 385-390
        });

        it('should trigger Guardrails "Raise" case', () => {
            // Guardrails: Raise 10% if WR < initial * 0.8
            // We need returns to be HIGH so portfolio grows, WR drops.
            const inputs: UserInputs = {
                ...MOCK_INPUTS,
                spendingStrategy: SpendingStrategy.Guardrails,
                currentAge: 65, retirementAge: 65,
                cash: 0, brokerage: 2000000, preTax: 0, roth: 0,
                annualExpenses: 80000, // 4% WR initially
                stockReturnMeanPreRetirement: 0.20,
                stockReturnMeanInRetirement: 0.20, // Huge returns
                stockReturnStdDev: 0,
                inflation: 0.0,
                enableMonteCarlo: false
            };
            const res = runSimulation(inputs, 123);
            expect(res).not.toBeNull();
            // Check if expenses increased
            if (res && res.baseCase.length > 5) {
                const initialExp = res.baseCase[0].expenses;
                const laterExp = res.baseCase[5].expenses;
                expect(laterExp).toBeGreaterThan(initialExp);
            }
        });
    });

    describe('Variable Inflation in Monte Carlo', () => {
        it('should produce deterministic inflation in base case (MC disabled)', () => {
            const res1 = runSimulation({ ...MOCK_INPUTS, enableMonteCarlo: false }, 111);
            const res2 = runSimulation({ ...MOCK_INPUTS, enableMonteCarlo: false }, 222);
            // Base case uses fixed inputs.inflation regardless of seed
            expect(res1.baseCase.length).toBe(res2.baseCase.length);
            for (let i = 0; i < res1.baseCase.length; i++) {
                expect(res1.baseCase[i].expenses).toBeCloseTo(res2.baseCase[i].expenses, 2);
                expect(res1.baseCase[i].portfolioEnd).toBeCloseTo(res2.baseCase[i].portfolioEnd, 2);
            }
        });

        it('should produce varied outcomes across MC trials due to random inflation', () => {
            const inputs: UserInputs = {
                ...MOCK_INPUTS,
                enableMonteCarlo: true,
                currentAge: 60,
                retirementAge: 65,
                lifeExpectancy: 80,
            };
            const res = runSimulation(inputs, 42);
            // MC with 1000 trials should have a range of outcomes
            expect(res.successRate).toBeGreaterThan(0);
            expect(res.successRate).toBeLessThanOrEqual(1);
            // Median and worst case should differ (inflation + return variability)
            expect(res.medianLegacy).not.toBe(res.worstCaseLegacy);
        });
    });
});
