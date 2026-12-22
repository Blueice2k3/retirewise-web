import { describe, it, expect } from 'vitest';
import { validateInputs, formatCurrency } from './utils';
import { DEFAULT_INPUTS } from './constants';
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
