
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { DynamicList } from './DynamicList';
import { CashFlowEvent } from '../types';

describe('DynamicList Component', () => {
    const mockEvents: CashFlowEvent[] = [
        { id: '1', name: 'Test Expense', amount: 1000, startAge: 60, endAge: 65, type: 'expense', inflationAdjusted: true },
        { id: '2', name: 'Test Income', amount: 500, startAge: 70, endAge: 75, type: 'income', inflationAdjusted: true }
    ];

    const mockOnUpdate = vi.fn();

    it('renders error style for invalid inputs', () => {
        const invalidEvent: any = {
            id: '3', name: 'Invalid', amount: NaN, startAge: 60, type: 'expense', inflationAdjusted: true
        };
        render(
            <DynamicList
                title="Expenses"
                events={[invalidEvent]}
                type="expense"
                onUpdate={mockOnUpdate}
            />
        );
        // Check for error class: border-red-300
        const input = screen.getByLabelText('Event Amount');
        expect(input).toHaveClass('border-red-300');
    });

    it('renders list of events filtered by type', () => {
        render(
            <DynamicList
                title="Expenses"
                events={mockEvents}
                type="expense"
                onUpdate={mockOnUpdate}
            />
        );

        expect(screen.getByText('Expenses')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Test Expense')).toBeInTheDocument();
        expect(screen.queryByDisplayValue('Test Income')).not.toBeInTheDocument();
    });

    it('updates event name', () => {
        render(
            <DynamicList
                title="Expenses"
                events={mockEvents}
                type="expense"
                onUpdate={mockOnUpdate}
            />
        );

        const nameInput = screen.getByDisplayValue('Test Expense');
        fireEvent.change(nameInput, { target: { value: 'Updated Expense' } });

        // onUpdate called with NEW list
        expect(mockOnUpdate).toHaveBeenCalledWith(expect.arrayContaining([
            expect.objectContaining({ id: '1', name: 'Updated Expense' }),
            expect.objectContaining({ id: '2' })
        ]));
    });

    it('updates event amount', () => {
        render(
            <DynamicList
                title="Expenses"
                events={mockEvents}
                type="expense"
                onUpdate={mockOnUpdate}
            />
        );

        const amountInput = screen.getByDisplayValue('1000');
        fireEvent.change(amountInput, { target: { value: '2000' } });
        expect(mockOnUpdate).toHaveBeenCalled();
        const lastCall = mockOnUpdate.mock.calls[mockOnUpdate.mock.calls.length - 1][0];
        expect(lastCall.find((e: any) => e.id === '1').amount).toBe(2000);
    });

    it('removes an event', () => {
        render(
            <DynamicList
                title="Expenses"
                events={mockEvents}
                type="expense"
                onUpdate={mockOnUpdate}
            />
        );

        const removeButton = screen.getByTitle('Remove'); // or look for Trash icon parent? 
        // Logic check: line 130 says 'title="Remove"'
        fireEvent.click(removeButton);

        // Should contain only event 2
        expect(mockOnUpdate).toHaveBeenCalledWith(expect.arrayContaining([
            expect.objectContaining({ id: '2' })
        ]));
        const lastCall = mockOnUpdate.mock.calls[mockOnUpdate.mock.calls.length - 1][0];
        expect(lastCall).toHaveLength(1);
        expect(lastCall[0].id).toBe('2');
    });

    it('updates inflation rate, start age, and end age', () => {
        render(
            <DynamicList
                title="Expenses"
                events={[mockEvents[0]]}
                type="expense"
                onUpdate={mockOnUpdate}
            />
        );

        const inflationInput = screen.getByLabelText('Inflation Rate');
        fireEvent.change(inflationInput, { target: { value: '5' } });
        expect(mockOnUpdate).toHaveBeenCalledWith(expect.arrayContaining([
            expect.objectContaining({ id: '1', customInflation: 0.05 })
        ]));

        const startAgeInput = screen.getByLabelText('Start Age');
        fireEvent.change(startAgeInput, { target: { value: '62' } });
        expect(mockOnUpdate).toHaveBeenCalledWith(expect.arrayContaining([
            expect.objectContaining({ id: '1', startAge: 62 })
        ]));

        const endAgeInput = screen.getByLabelText('End Age');
        fireEvent.change(endAgeInput, { target: { value: '68' } });
        expect(mockOnUpdate).toHaveBeenCalledWith(expect.arrayContaining([
            expect.objectContaining({ id: '1', endAge: 68 })
        ]));
    });

    it('adds a new event', () => {
        render(
            <DynamicList
                title="Expenses"
                events={mockEvents}
                type="expense"
                onUpdate={mockOnUpdate}
            />
        );

        // "ADD NEW" is the text
        const btn = screen.getByText(/ADD NEW/i);
        fireEvent.click(btn);

        expect(mockOnUpdate).toHaveBeenCalled();
        const lastCall = mockOnUpdate.mock.calls[mockOnUpdate.mock.calls.length - 1][0];
        expect(lastCall).toHaveLength(3); // 2 existing + 1 new
    });
});
