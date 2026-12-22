import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PortfolioChart, CashFlowChart } from './Charts';
import React from 'react';
import { YearlyResult } from '../types';

// Mock data
const mockData: YearlyResult[] = [
    { age: 60, balancePreTax: 100000, balanceRoth: 50000, balanceBrokerage: 20000, balanceCash: 10000, portfolioEnd: 180000, socialSecurity: 0, pension: 0, salary: 100000, otherIncome: 0, withdrawalCash: 0, withdrawalBrokerage: 0, withdrawalPreTaxExtra: 0, withdrawalRoth: 0, rothConversion: 0, rmd: 0 } as YearlyResult,
    { age: 61, balancePreTax: 110000, balanceRoth: 55000, balanceBrokerage: 22000, balanceCash: 11000, portfolioEnd: 198000, socialSecurity: 0, pension: 0, salary: 100000, otherIncome: 0, withdrawalCash: 0, withdrawalBrokerage: 0, withdrawalPreTaxExtra: 0, withdrawalRoth: 0, rothConversion: 0, rmd: 0 } as YearlyResult,
];

describe('Charts', () => {
    describe('PortfolioChart', () => {
        it('renders without crashing', () => {
            render(<PortfolioChart data={mockData} />);
            expect(screen.getByText('Projected Balances')).toBeInTheDocument();
            // Since we mocked Recharts to return divs with names
            expect(screen.getByText('AreaChart')).toBeInTheDocument();
        });

        it('renders with scenario data', () => {
            render(<PortfolioChart data={mockData} scenarioData={mockData} />);
            expect(screen.getByText('Projected Balances (Base vs Scenario)')).toBeInTheDocument();
        });
    });

    describe('CashFlowChart', () => {
        it('renders without crashing', () => {
            render(<CashFlowChart data={mockData} />);
            expect(screen.getByText('Cash Flow Sources vs Expenses')).toBeInTheDocument();
            expect(screen.getByText('BarChart')).toBeInTheDocument();
        });

        it('renders with scenario data', () => {
            render(<CashFlowChart data={mockData} scenarioData={mockData} />);
            expect(screen.getByText('Cash Flow Sources vs Expenses (Base vs Scenario)')).toBeInTheDocument();
        });
    });
});
