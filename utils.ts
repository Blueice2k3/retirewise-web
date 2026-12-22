import { UserInputs } from './types';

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
