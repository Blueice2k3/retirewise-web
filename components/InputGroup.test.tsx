import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { InputGroup } from './InputGroup';
import React from 'react';

describe('InputGroup Component', () => {
    const mockOnChange = vi.fn();

    it('handles focus and blur states', () => {
        render(
            <InputGroup
                label="Test Input"
                name="test"
                value={100}
                onChange={mockOnChange}
            />
        );

        const input = screen.getByRole('textbox');

        // Focus
        fireEvent.focus(input);
        // On focus, should show localValue (raw 100)
        expect(input).toHaveValue('100');

        // Blur
        fireEvent.blur(input);
        // On blur, should show formatted value
        expect(input).toHaveValue('100');
    });

    it('handles percentage inputs', () => {
        render(
            <InputGroup
                label="Tax Rate"
                name="tax"
                value={0.24}
                onChange={mockOnChange}
                isPercentage={true}
            />
        );

        const input = screen.getByRole('textbox');
        expect(input).toHaveValue('24');

        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: '25' } });

        expect(mockOnChange).toHaveBeenCalledWith(expect.objectContaining({
            target: expect.objectContaining({ value: '0.25' })
        }));
    });

    it('handles non-numeric inputs', () => {
        render(
            <InputGroup
                label="Text Input"
                name="textVal"
                value="Hello"
                onChange={mockOnChange}
                type="text"
            />
        );

        const input = screen.getByRole('textbox');
        expect(input).toHaveValue('Hello');

        fireEvent.change(input, { target: { value: 'World' } });
        expect(mockOnChange).toHaveBeenCalled();
    });

    it('handles empty value focus', () => {
        render(
            <InputGroup
                label="Empty"
                name="empty"
                value={undefined as any}
                onChange={mockOnChange}
            />
        );
        const input = screen.getByRole('textbox');
        fireEvent.focus(input);
        expect(input).toHaveValue('');
    });
});
