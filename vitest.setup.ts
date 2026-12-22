
import { vi } from 'vitest';
import React from 'react';
import '@testing-library/jest-dom';

// Mock Recharts globally
// Mock Recharts globally
vi.mock('recharts', () => {
    const ResponsiveContainer = ({ children }: { children: any }) => React.createElement('div', { className: 'recharts-responsive-container' }, children);
    return {
        ResponsiveContainer,
        AreaChart: () => React.createElement('div', null, 'AreaChart'),
        Area: () => React.createElement('div', null, 'Area'),
        XAxis: () => React.createElement('div', null, 'XAxis'),
        YAxis: () => React.createElement('div', null, 'YAxis'),
        CartesianGrid: () => React.createElement('div', null, 'CartesianGrid'),
        Tooltip: () => React.createElement('div', null, 'Tooltip'),
        Legend: () => React.createElement('div', null, 'Legend'),
        BarChart: () => React.createElement('div', null, 'BarChart'),
        Bar: () => React.createElement('div', null, 'Bar'),
        LineChart: () => React.createElement('div', null, 'LineChart'),
        Line: () => React.createElement('div', null, 'Line'),
        ComposedChart: () => React.createElement('div', null, 'ComposedChart'),
    };
});

Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(), // deprecated
        removeListener: vi.fn(), // deprecated
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
    })),
});
