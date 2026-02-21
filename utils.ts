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
