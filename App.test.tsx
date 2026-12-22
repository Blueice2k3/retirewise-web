import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import React from 'react';
import { DEFAULT_INPUTS, DEFAULT_TAX_BRACKETS_SINGLE } from './constants';

beforeEach(() => {
    // Clear localStorage mock
    const store: Record<string, string> = {};
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem');
    getItemSpy.mockImplementation((key) => store[key] || null);

    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    setItemSpy.mockImplementation((key, value) => { store[key] = value + ''; });
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('App Component', () => {
    // Increase timeout for this suite
    vi.setConfig({ testTimeout: 20000 });

    it('renders the header', () => {
        render(<App />);
        expect(screen.getAllByText(/RetireWise/i)[0]).toBeInTheDocument();
    });

    it('notes which tax year the default brackets are for', () => {
        render(<App />);
        expect(screen.getByText(/Defaults are the 2027 federal brackets/i)).toBeInTheDocument();
    });

    it('clears saved data after confirmation and resets to the sample inputs', () => {
        const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
        const removeSpy = vi.spyOn(Storage.prototype, 'removeItem');
        render(<App />);
        const ageInput = screen.getByLabelText(/Your Age/i) as HTMLInputElement;
        fireEvent.change(ageInput, { target: { value: '60' } });
        fireEvent.click(screen.getByLabelText('Clear my data'));
        expect(confirmSpy).toHaveBeenCalled();
        expect(removeSpy).toHaveBeenCalledWith('retirewise_inputs');
        expect(removeSpy).toHaveBeenCalledWith('retirewise_darkmode');
        expect((screen.getByLabelText(/Your Age/i) as HTMLInputElement).value).toBe(String(DEFAULT_INPUTS.currentAge));
    });

    it('keeps data when the visitor cancels the clear', () => {
        vi.spyOn(window, 'confirm').mockReturnValue(false);
        const removeSpy = vi.spyOn(Storage.prototype, 'removeItem');
        render(<App />);
        fireEvent.click(screen.getByLabelText('Clear my data'));
        expect(removeSpy).not.toHaveBeenCalled();
    });

    it('renders configuration inputs', () => {
        render(<App />);
        expect(screen.getByText(/Personal Details/i)).toBeInTheDocument();
    });

    it('can update an input field', () => {
        render(<App />);
        const ageInput = screen.getByLabelText(/Your Age/i) as HTMLInputElement;
        fireEvent.change(ageInput, { target: { value: '60' } });
        expect(ageInput.value).toBe('60');
    });

    it('runs simulation and switches to dashboard', async () => {
        render(<App />);

        // Disable Monte Carlo for speed
        const mcCheckbox = screen.getByLabelText(/Enable Monte Carlo/i) as HTMLInputElement;
        if (mcCheckbox.checked) {
            fireEvent.click(mcCheckbox);
        }

        // Find button AFTER interaction to avoid stale reference
        const runButtons = screen.getAllByText(/Run Simulation/i);
        const runButton = runButtons[0];
        fireEvent.click(runButton);

        // Wait for real timeout (800ms + buffer)
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 1500));
        });

        // Expect to see Dashboard tab content
        await waitFor(() => {
            expect(screen.getAllByText(/Probability of Success/i)[0]).toBeInTheDocument();
            expect(screen.getAllByText(/Median Legacy/i)[0]).toBeInTheDocument();
        });
    }, 20000); // Explicit timeout

    it('toggles spouse inputs when married status is selected', () => {
        render(<App />);
        const filingSelect = screen.getByLabelText(/Filing Status/i) as HTMLSelectElement;

        // Switch to Single
        fireEvent.change(filingSelect, { target: { value: 'Single' } });
        expect(screen.queryByLabelText(/Spouse Age/i)).not.toBeInTheDocument();

        // Switch back
        fireEvent.change(filingSelect, { target: { value: 'Married Filing Jointly' } });
        expect(screen.getByLabelText(/Spouse Age/i)).toBeInTheDocument();
    });

    it('can add a custom expense event', async () => {
        render(<App />);
        const addBtn = screen.getByLabelText(/Add new expense/i);
        fireEvent.click(addBtn);

        await waitFor(() => {
            const nameInput = screen.getByDisplayValue('Major Purchase');
            expect(nameInput).toBeInTheDocument();
            fireEvent.change(nameInput, { target: { value: 'New Test Expense' } });
            expect(nameInput).toHaveValue('New Test Expense');
        });
    });

    it('enables comparison mode and shows scenario inputs', () => {
        render(<App />);
        const compareBtn = screen.getByText(/Enable Scenario Compare/i);
        fireEvent.click(compareBtn);

        expect(screen.getByText('Compare Mode Active')).toBeInTheDocument();
        expect(screen.getAllByText(/Scenario B/i).length).toBeGreaterThan(0);
    });

    it('runs simulation for both scenarios in comparison mode', async () => {
        render(<App />);
        // Enable comparison
        fireEvent.click(screen.getByText(/Enable Scenario Compare/i));

        // Disable Monte Carlo
        const mcCheckbox = screen.getByLabelText(/Enable Monte Carlo/i) as HTMLInputElement;
        if (mcCheckbox.checked) {
            fireEvent.click(mcCheckbox);
        }

        // Re-query button
        const runButton = screen.getAllByText(/Run Simulation/i)[0];
        fireEvent.click(runButton);

        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 1500));
        });

        await waitFor(() => {
            expect(screen.getByText(/Scenario B Active/i)).toBeInTheDocument();
        });
    }, 20000); // Explicit timeout

    // --- NEW TESTS ---

    it('shows validation error for invalid inputs', async () => {
        render(<App />);
        const ageInput = screen.getByLabelText(/Your Age/i) as HTMLInputElement;

        // Set invalid value (NaN) via empty string or text
        fireEvent.change(ageInput, { target: { value: '' } }); // parseFloat('') -> NaN

        const runButton = screen.getAllByText(/Run Simulation/i)[0];
        fireEvent.click(runButton);

        await waitFor(() => {
            expect(screen.getByText(/Please fix invalid configuration inputs/i)).toBeInTheDocument();
        });

        // Close modal
        fireEvent.click(screen.getByText(/Dismiss/i));
        await waitFor(() => {
            expect(screen.queryByText(/Please fix invalid configuration inputs/i)).not.toBeInTheDocument();
        });
    });

    it('imports configuration from file', async () => {
        const { container } = render(<App />);

        const file = new File([JSON.stringify(DEFAULT_INPUTS)], 'config.json', { type: 'application/json' });
        const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;

        if (!fileInput) throw new Error('File input not found');

        // Mock FileReader
        const originalFileReader = window.FileReader;
        window.FileReader = class MockFileReader {
            onload: any;
            readAsText(blob: any) {
                setTimeout(() => {
                    this.onload({ target: { result: JSON.stringify({ ...DEFAULT_INPUTS, currentAge: 99 }) } });
                }, 100);
            }
        } as any;

        fireEvent.change(fileInput, { target: { files: [file] } });

        await waitFor(() => {
            const ageInput = screen.getByLabelText(/Your Age/i) as HTMLInputElement;
            expect(ageInput.value).toBe('99');
        });

        window.FileReader = originalFileReader;
    });

    it('exports configuration to file', () => {
        render(<App />);

        // Mock URL.createObjectURL
        const createObjectURLMock = vi.fn();
        global.URL.createObjectURL = createObjectURLMock;

        // Mock appendChild to avoid error
        const appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => document.createElement('div'));
        const removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => document.createElement('div'));

        // Mock anchor click and avoid recursion in createElement
        const originalCreateElement = document.createElement.bind(document);
        const clickMock = vi.fn();

        const createElementSpy = vi.spyOn(document, 'createElement').mockImplementation((tagName, options) => {
            if (tagName === 'a') {
                return {
                    setAttribute: vi.fn(),
                    click: clickMock,
                    remove: vi.fn(),
                    style: {},
                    tagName: 'A'
                } as any;
            }
            return originalCreateElement(tagName, options);
        });

        const exportConfigBtn = screen.getAllByText('Export')[0];

        fireEvent.click(exportConfigBtn);

        expect(clickMock).toHaveBeenCalled();

        appendChildSpy.mockRestore();
        removeChildSpy.mockRestore();
        createElementSpy.mockRestore();
    });

    it('initializes dark mode from localStorage', () => {
        // Set localStorage before render
        const spy = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('true');
        render(<App />);
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        spy.mockRestore();
    });

    it('toggles scenario B filing status in compare mode', async () => {
        render(<App />);
        fireEvent.click(screen.getByText(/Enable Scenario Compare/i));

        await waitFor(() => {
            expect(screen.getByText('Compare Mode Active')).toBeInTheDocument();
            expect(screen.getAllByText('Scenario B').length).toBeGreaterThan(0);
        });

        // Find Scenario B inputs
        const selects = screen.getAllByRole('combobox');
        expect(selects.length).toBeGreaterThanOrEqual(2);
        const scenarioBSelect = selects[1];

        // Default is Married (53), verify Spouse Age exists in Scenario B
        // Label only points to first input, so we search by value
        const initialSpouseInputs = screen.getAllByDisplayValue('53');
        expect(initialSpouseInputs.length).toBeGreaterThanOrEqual(2);

        // Change B to Single
        fireEvent.change(scenarioBSelect, { target: { value: 'Single' } });

        // Verify B's spouse age input is disabled
        // Re-query inputs
        await waitFor(() => {
            const spouseInputs = screen.getAllByDisplayValue('53');
            // Scenario input should be disabled because isScenarioMarried is false
            // But verify we found the scenario input.
            // Loop through inputs, one should be disabled
            const disabledInputs = spouseInputs.filter(input => input.hasAttribute('disabled'));
            expect(disabledInputs.length).toBeGreaterThan(0);
        });
    });

    it('shows validation error for imported invalid configuration', async () => {
        render(<App />);

        const invalidConfig = {
            ...DEFAULT_INPUTS, // Use DEFAULT_INPUTS for base
            currentAge: 999, // Visible change to wait for
            federalTaxBrackets: [{ floor: "invalid", rate: 0.1 }]
        };
        const file = new File([JSON.stringify(invalidConfig)], 'invalid.json', { type: 'application/json' });

        const fileInput = document.querySelector('input[type="file"]');
        expect(fileInput).not.toBeNull();

        if (fileInput) {
            fireEvent.change(fileInput, { target: { files: [file] } });
        }

        // Wait for import to process by checking for the updated age
        await waitFor(() => {
            expect(screen.getByDisplayValue('999')).toBeInTheDocument();
        });

        const runBtn = screen.getAllByText(/Run Simulation/i)[0];
        fireEvent.click(runBtn);

        await waitFor(() => {
            expect(screen.getByText(/Please fix invalid configuration inputs/i)).toBeInTheDocument();
        });
    });



    it('toggles dark mode via sidebar', () => {
        render(<App />);
        const toggleBtn = screen.getByLabelText('Toggle Dark Mode');
        fireEvent.click(toggleBtn);
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        fireEvent.click(toggleBtn);
        expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    it('opens the How to use guide from the sidebar and goes back to Configuration', () => {
        render(<App />);
        fireEvent.click(screen.getByRole('button', { name: /How to use/i }));
        expect(screen.getByRole('heading', { name: /How to use RetireWise/i })).toBeInTheDocument();
        expect(screen.getByText(/not financial, tax or legal advice/i)).toBeInTheDocument();
        expect(screen.queryByText(/Defaults are the 2027 federal brackets/i)).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /Start entering my plan/i }));
        expect(screen.getByText(/Defaults are the 2027 federal brackets/i)).toBeInTheDocument();
    });

    it('explains the mortality tables option', () => {
        render(<App />);
        expect(screen.getByText(/random age of death/i)).toBeInTheDocument();
    });
});
