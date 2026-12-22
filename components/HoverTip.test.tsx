import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { HoverTip } from './HoverTip';

describe('HoverTip', () => {
    it('renders its text as a tooltip and as an accessible label', () => {
        render(<HoverTip text="Leftover money is reinvested." />);
        expect(screen.getByRole('tooltip')).toHaveTextContent('Leftover money is reinvested.');
        expect(screen.getByLabelText('Leftover money is reinvested.')).toBeInTheDocument();
    });

    it('can open below and line up on the right', () => {
        render(<HoverTip text="Below" placement="below" align="right" />);
        const tip = screen.getByRole('tooltip');
        expect(tip.className).toContain('top-full');
        expect(tip.className).toContain('right-0');
    });
});
