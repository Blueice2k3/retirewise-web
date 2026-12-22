import { describe, it, expect } from 'vitest';
import { validateInputs, formatCurrency, upgradeTaxDefaults } from './utils';
import { DEFAULT_INPUTS, DEFAULT_TAX_BRACKETS_MARRIED, DEFAULT_STD_DEDUCTION_MARRIED, PREVIOUS_TAX_DEFAULTS } from './constants';
import { UserInputs } from './types';

describe('Validation Logic', () => {
    it('returns true for valid inputs', () => {
        expect(validateInputs(DEFAULT_INPUTS)).toBe(true);
    });

    it('returns false for invalid top-level number', () => {
        const inputs = { ...DEFAULT_INPUTS, currentAge: NaN };
        expect(validateInputs(inputs)).toBe(false);
    });

    it('returns false for invalid string in number field', () => {
        // Force type cast to simulate bad state
        const inputs = { ...DEFAULT_INPUTS, salary: "invalid" as any };
        expect(validateInputs(inputs)).toBe(false);
    });

    it('returns false for invalid tax brackets', () => {
        const inputs = {
            ...DEFAULT_INPUTS,
            federalTaxBrackets: [{ floor: NaN, rate: 0.1 }]
        };
        expect(validateInputs(inputs)).toBe(false);
    });

    it('returns false for invalid events', () => {
        const inputs: UserInputs = {
            ...DEFAULT_INPUTS,
            events: [
                { id: '1', name: 'Bad', amount: NaN, startAge: 60, type: 'expense', inflationAdjusted: true }
            ]
        };
        expect(validateInputs(inputs)).toBe(false);
    });

    it('returns false for event with invalid optional fields', () => {
        const inputs: UserInputs = {
            ...DEFAULT_INPUTS,
            events: [
                { id: '1', name: 'Bad', amount: 100, startAge: 60, type: 'expense', inflationAdjusted: true, customInflation: NaN }
            ]
        };
        expect(validateInputs(inputs)).toBe(false);
    });
});

describe('formatCurrency', () => {
    it('never shows negative zero', () => {
        expect(formatCurrency(-0)).toBe('$0');
        expect(formatCurrency(-0.4)).toBe('$0');
        expect(formatCurrency(0.4)).toBe('$0');
    });

    it('formats whole dollars with separators and signs', () => {
        expect(formatCurrency(1234567.6)).toBe('$1,234,568');
        expect(formatCurrency(-2500)).toBe('-$2,500');
    });

    it('shows $0 for values that are not finite', () => {
        expect(formatCurrency(NaN)).toBe('$0');
    });
});

describe('upgradeTaxDefaults', () => {
    const old2026 = PREVIOUS_TAX_DEFAULTS[0].married;
    const rates = [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];
    const saved2026 = {
        ...DEFAULT_INPUTS,
        federalTaxBrackets: old2026.brackets.map((floor, i) => ({ floor, rate: rates[i] })),
        standardDeduction: old2026.standardDeduction
    };

    it('moves untouched 2026 defaults to the current defaults', () => {
        const upgraded = upgradeTaxDefaults(saved2026);
        expect(upgraded.federalTaxBrackets).toEqual(DEFAULT_TAX_BRACKETS_MARRIED);
        expect(upgraded.standardDeduction).toBe(DEFAULT_STD_DEDUCTION_MARRIED);
    });

    it('leaves brackets the user edited alone', () => {
        const edited = { ...saved2026, federalTaxBrackets: saved2026.federalTaxBrackets.map((b, i) => i === 2 ? { ...b, floor: 99999 } : b), standardDeduction: 30000 };
        const result = upgradeTaxDefaults(edited);
        expect(result.federalTaxBrackets[2].floor).toBe(99999);
        expect(result.standardDeduction).toBe(30000);
    });
});
