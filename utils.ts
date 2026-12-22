import { UserInputs, FilingStatus } from './types';
import {
    PREVIOUS_TAX_DEFAULTS, DEFAULT_TAX_BRACKETS_SINGLE, DEFAULT_TAX_BRACKETS_MARRIED,
    DEFAULT_STD_DEDUCTION_SINGLE, DEFAULT_STD_DEDUCTION_MARRIED
} from './constants';

export const validateInputs = (data: UserInputs): boolean => {
    const isValidNum = (v: any) => typeof v === 'number' && !isNaN(v);

    // Check all top-level keys that are typically numbers
    for (const key of Object.keys(data) as (keyof UserInputs)[]) {
        // Skip non-numeric fields
        if (['events', 'federalTaxBrackets', 'filingStatus', 'spendingStrategy', 'assetStrategy', 'rothStrategy', 'enableMonteCarlo', 'enableMortality'].includes(key)) continue;

        if (!isValidNum(data[key])) return false;
    }

    // Check brackets
    for (const b of data.federalTaxBrackets) {
        if (!isValidNum(b.floor) || !isValidNum(b.rate)) return false;
    }

    // Check events
    for (const e of data.events) {
        if (!isValidNum(e.amount) || !isValidNum(e.startAge)) return false;
        if (e.customInflation !== undefined && !isValidNum(e.customInflation)) return false;
        if (e.endAge !== undefined && !isValidNum(e.endAge)) return false;
    }

    return true;
};

// Whole-dollar USD formatting. Rounds first and drops the sign of anything
// that rounds to zero, so tiny negatives never show as "-$0".
const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const formatCurrency = (value: number): string => {
    if (!Number.isFinite(value)) return USD.format(0);
    const rounded = Math.round(value);
    return USD.format(rounded === 0 ? 0 : rounded);
};

// Moves saved inputs that still hold an earlier year's untouched default
// brackets (and standard deduction) to the current year's defaults. Anything
// the user edited is left alone.
export const upgradeTaxDefaults = (data: UserInputs): UserInputs => {
    const isMarried = data.filingStatus === FilingStatus.MarriedFilingJointly;
    const floors = (data.federalTaxBrackets || []).map(b => b.floor);
    const standardRates = [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];
    const ratesUntouched = (data.federalTaxBrackets || []).length === standardRates.length &&
        data.federalTaxBrackets.every((b, i) => b.rate === standardRates[i]);
    let result = data;
    for (const prev of PREVIOUS_TAX_DEFAULTS) {
        const table = isMarried ? prev.married : prev.single;
        const bracketsMatch = ratesUntouched && floors.length === table.brackets.length && floors.every((f, i) => f === table.brackets[i]);
        if (bracketsMatch) {
            result = { ...result, federalTaxBrackets: (isMarried ? DEFAULT_TAX_BRACKETS_MARRIED : DEFAULT_TAX_BRACKETS_SINGLE).map(b => ({ ...b })) };
        }
        if (data.standardDeduction === table.standardDeduction) {
            result = { ...result, standardDeduction: isMarried ? DEFAULT_STD_DEDUCTION_MARRIED : DEFAULT_STD_DEDUCTION_SINGLE };
        }
    }
    return result;
};
