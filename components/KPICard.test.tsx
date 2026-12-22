import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { KPICard } from './KPICard';
import React from 'react';

describe('KPICard', () => {
    describe('Single Mode', () => {
        it('renders title and value', () => {
            render(<KPICard title="Net Worth" value="$1,000,000" />);
            expect(screen.getByText('Net Worth')).toBeInTheDocument();
            expect(screen.getByText('$1,000,000')).toBeInTheDocument();
        });

        it('renders subtext when provided', () => {
            render(<KPICard title="Test" value="100" subtext="vs last year" />);
            expect(screen.getByText('vs last year')).toBeInTheDocument();
        });

        it('applies color classes', () => {
            const { container } = render(<KPICard title="Test" value="100" color="red" />);
            // Check if one of the red classes is present
            expect(container.firstChild).toHaveClass('bg-rose-50');
        });
    });

    describe('Comparison Mode', () => {
        it('renders base and scenario values', () => {
            render(<KPICard title="Total Savings" value="$500k" scenarioValue="$600k" />);
            expect(screen.getByText('Base Case')).toBeInTheDocument();
            expect(screen.getByText('Scenario B')).toBeInTheDocument();
            expect(screen.getByText('$500k')).toBeInTheDocument();
            expect(screen.getByText('$600k')).toBeInTheDocument();
        });

        it('renders positive delta correctly', () => {
            render(<KPICard title="Delta Test" value="100" scenarioValue="200" delta={100} />);
            expect(screen.getByText('+$100')).toBeInTheDocument();
            // Verify green color for positive
            expect(screen.getByText('+$100').closest('div')).toHaveClass('bg-emerald-100');
        });

        it('renders negative delta correctly', () => {
            render(<KPICard title="Delta Test" value="200" scenarioValue="100" delta={-100} />);
            expect(screen.getByText('-$100')).toBeInTheDocument();
            // Verify red color for negative
            expect(screen.getByText('-$100').closest('div')).toHaveClass('bg-rose-100');
        });

        it('renders zero delta correctly', () => {
            render(<KPICard title="Delta Test" value="100" scenarioValue="100" delta={0} />);
            expect(screen.getByText('No Change')).toBeInTheDocument();
        });

        it('formats percentage delta', () => {
            render(<KPICard title="Success Rate" value="90%" scenarioValue="95%" delta={0.05} isPercentage={true} />);
            // 0.05 * 100 = 5.0%
            expect(screen.getByText('+5.0%')).toBeInTheDocument();
        });
    });
});
