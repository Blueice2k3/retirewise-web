
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    Calculator,
    Settings,
    TrendingUp,
    DollarSign,
    Briefcase,
    PieChart,
    Play,
    RotateCcw,
    Users,
    CalendarCheck,
    SplitSquareHorizontal,
    TableProperties,
    ArrowRightLeft,
    Info,
    ChevronDown,
    ChevronRight,
    Sun,
    Moon,
    Menu,
    X,
    Download,
    Upload,
    ChevronRight as ChevronRightIcon,
    AlertTriangle,
    Trash2,
    BookOpen
} from 'lucide-react';
import { UserInputs, SimulationSummary, SpendingStrategy, FilingStatus, AssetStrategy, CashFlowEvent, TaxBracket, RothConversionStrategy } from './types';
import { DEFAULT_INPUTS, DEFAULT_TAX_BRACKETS_SINGLE, DEFAULT_TAX_BRACKETS_MARRIED, DEFAULT_STD_DEDUCTION_SINGLE, DEFAULT_STD_DEDUCTION_MARRIED, TAX_BASE_YEAR, TAX_BASE_YEAR_SOURCE } from './constants';
import { validateInputs, formatCurrency, upgradeTaxDefaults } from './utils';
import { runSimulation } from './services/engine';
import { InputGroup } from './components/InputGroup';
import { KPICard } from './components/KPICard';
import { DynamicList } from './components/DynamicList';
import { PortfolioChart, CashFlowChart } from './components/Charts';
import { HowToGuide } from './components/HowToGuide';
import { HoverTip } from './components/HoverTip';

const SectionCard: React.FC<{
    title: string;
    icon: React.ReactNode;
    children: React.ReactNode;
    colorClass: string;
    defaultExpanded?: boolean;
    className?: string;
}> = ({ title, icon, children, colorClass, defaultExpanded = true, className = "" }) => {
    const [isExpanded, setIsExpanded] = useState(defaultExpanded);

    return (
        <div className={`bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 transition-all duration-200 ${className}`}>
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                aria-expanded={isExpanded}
                className="w-full flex items-center justify-between p-6 focus:outline-none group"
            >
                <div className={`flex items-center gap-3 ${colorClass}`}>
                    {icon}
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{title}</h3>
                </div>
                <div className="text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300">
                    {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                </div>
            </button>

            {isExpanded && (
                <div className="px-6 pb-6 pt-0 animate-in slide-in-from-top-2 duration-200">
                    <div className="h-px bg-gradient-to-r from-transparent via-slate-200 dark:via-slate-700 to-transparent mb-6"></div>
                    {children}
                </div>
            )}
        </div>
    );
};

const ResultsSkeleton: React.FC = () => (
    <div className="animate-pulse space-y-8 max-w-7xl mx-auto p-4 md:p-10">
        <div className="flex flex-col gap-2">
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-48"></div>
            <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-64"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
            ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
            <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
        </div>
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
    </div>
);

const TaxBracketRow: React.FC<{
    bracket: TaxBracket;
    index: number;
    updateBracket: (index: number, field: keyof TaxBracket, val: number, isScenario: boolean) => void;
    isScenario: boolean;
}> = ({ bracket, index, updateBracket, isScenario }) => {
    const [floorFocused, setFloorFocused] = useState(false);
    const formatNumber = (val: number) => {
        if (val === undefined || val === null) return '';
        return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(val);
    };
    const handleFloorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value.replace(/,/g, '');
        if (raw === '') { updateBracket(index, 'floor', 0, isScenario); return; }
        const val = parseFloat(raw);
        if (!isNaN(val)) updateBracket(index, 'floor', val, isScenario);
    };
    const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val)) updateBracket(index, 'rate', val / 100, isScenario);
        else if (e.target.value === '') updateBracket(index, 'rate', 0, isScenario);
    };
    const displayRate = (bracket.rate * 100).toFixed(2).replace(/\.00$/, '');

    const isFloorValid = !isNaN(bracket.floor);
    const isRateValid = !isNaN(bracket.rate);

    const floorClass = !isFloorValid
        ? "text-red-900 ring-red-300 placeholder:text-red-300 focus:ring-red-500 bg-red-50 dark:bg-red-900/20 dark:text-red-200 dark:ring-red-800"
        : (isScenario ? 'text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 ring-slate-300 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-orange-500' : 'text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 ring-slate-300 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-blue-600');

    const rateClass = !isRateValid
        ? "text-red-900 ring-red-300 placeholder:text-red-300 focus:ring-red-500 bg-red-50 dark:bg-red-900/20 dark:text-red-200 dark:ring-red-800"
        : (isScenario ? 'text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 ring-slate-300 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-orange-500' : 'text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 ring-slate-300 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-blue-600');

    return (
        <div className="flex gap-2">
            <div className="relative rounded-md shadow-sm w-1/2">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2">
                    <span className="text-slate-400 text-xs">$</span>
                </div>
                <input
                    type="text"
                    aria-label={`Tax bracket floor ${index + 1}`}
                    value={floorFocused ? bracket.floor : formatNumber(bracket.floor)}
                    onChange={handleFloorChange}
                    onFocus={() => setFloorFocused(true)}
                    onBlur={() => setFloorFocused(false)}
                    className={`block w-full rounded-md border-0 py-1 pl-6 ring-1 ring-inset sm:text-sm sm:leading-6 ${floorClass}`}
                />
            </div>
            <div className="relative rounded-md shadow-sm w-1/2">
                <input
                    type="number"
                    step="0.1"
                    aria-label={`Tax bracket rate ${index + 1}`}
                    value={displayRate}
                    onChange={handleRateChange}
                    className={`block w-full rounded-md border-0 py-1 pl-2 ring-1 ring-inset sm:text-sm sm:leading-6 ${rateClass}`}
                />
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                    <span className="text-slate-400 text-xs">%</span>
                </div>
            </div>
        </div>
    );
};

const STORAGE_KEY = 'retirewise_inputs';
const DARK_MODE_KEY = 'retirewise_darkmode';

const App: React.FC = () => {
    const [inputs, setInputs] = useState<UserInputs>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                // Safely merge saved inputs with potentially new keys from defaults
                return upgradeTaxDefaults({ ...DEFAULT_INPUTS, ...parsed, events: parsed.events || [] });
            }
        } catch (e) { console.error(e); }
        return DEFAULT_INPUTS;
    });

    const [isDarkMode, setIsDarkMode] = useState(() => {
        const saved = localStorage.getItem(DARK_MODE_KEY);
        if (saved !== null) return JSON.parse(saved);
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    });

    const [isCompareMode, setIsCompareMode] = useState(false);
    const [scenarioInputs, setScenarioInputs] = useState<UserInputs>(inputs);
    const [results, setResults] = useState<SimulationSummary | null>(null);
    const [scenarioResults, setScenarioResults] = useState<SimulationSummary | null>(null);
    const [activeTab, setActiveTab] = useState<'inputs' | 'results' | 'guide'>('inputs');
    const [isSimulating, setIsSimulating] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    // After "Clear my data", nothing is written back until the visitor changes something
    const clearedInputsRef = useRef<UserInputs | null>(null);

    useEffect(() => {
        if (isDarkMode) document.documentElement.classList.add('dark');
        else document.documentElement.classList.remove('dark');
    }, [isDarkMode]);

    const toggleDarkMode = () => {
        const next = !isDarkMode;
        setIsDarkMode(next);
        localStorage.setItem(DARK_MODE_KEY, JSON.stringify(next));
    };

    useEffect(() => { if (!isCompareMode) setScenarioInputs(inputs); }, [inputs, isCompareMode]);
    useEffect(() => {
        if (inputs === clearedInputsRef.current) return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(inputs));
    }, [inputs]);

    // Erases everything this page keeps in the visitor's browser and starts over
    const handleClearData = () => {
        const ok = window.confirm("Erase the plan and settings saved in this browser and start over with the sample inputs? This can't be undone.");
        if (!ok) return;
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(DARK_MODE_KEY);
        const fresh = { ...DEFAULT_INPUTS, events: [] };
        clearedInputsRef.current = fresh;
        setInputs(fresh);
        setScenarioInputs(fresh);
        setIsCompareMode(false);
        setResults(null);
        setScenarioResults(null);
        setValidationError(null);
        setActiveTab('inputs');
        setIsDarkMode(window.matchMedia('(prefers-color-scheme: dark)').matches);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        if (name === 'filingStatus') {
            const newStatus = value as FilingStatus;
            const newBrackets = newStatus === FilingStatus.Single ? DEFAULT_TAX_BRACKETS_SINGLE : DEFAULT_TAX_BRACKETS_MARRIED;
            const newDeduction = newStatus === FilingStatus.Single ? DEFAULT_STD_DEDUCTION_SINGLE : DEFAULT_STD_DEDUCTION_MARRIED;
            setInputs(prev => ({ ...prev, filingStatus: newStatus, federalTaxBrackets: newBrackets, standardDeduction: newDeduction }));
            return;
        }
        setInputs(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) : value }));
    };

    const handleScenarioInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        if (name === 'filingStatus') {
            const newStatus = value as FilingStatus;
            const newBrackets = newStatus === FilingStatus.Single ? DEFAULT_TAX_BRACKETS_SINGLE : DEFAULT_TAX_BRACKETS_MARRIED;
            const newDeduction = newStatus === FilingStatus.Single ? DEFAULT_STD_DEDUCTION_SINGLE : DEFAULT_STD_DEDUCTION_MARRIED;
            setScenarioInputs(prev => ({ ...prev, filingStatus: newStatus, federalTaxBrackets: newBrackets, standardDeduction: newDeduction }));
            return;
        }
        setScenarioInputs(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) : value }));
    };

    const updateTaxBracket = (index: number, field: keyof TaxBracket, val: number, isScenario: boolean) => {
        const setter = isScenario ? setScenarioInputs : setInputs;
        setter(prev => {
            const newBrackets = [...prev.federalTaxBrackets];
            newBrackets[index] = { ...newBrackets[index], [field]: val };
            return { ...prev, federalTaxBrackets: newBrackets };
        });
    };

    const handleEventsUpdate = (newEvents: CashFlowEvent[]) => {
        setInputs(prev => ({ ...prev, events: newEvents }));
        if (!isCompareMode) setScenarioInputs(prev => ({ ...prev, events: newEvents }));
    };



    const handleRunSimulation = () => {
        if (!validateInputs(inputs)) {
            setValidationError("Please fix invalid configuration inputs (marked in red) before running the simulation.");
            return;
        }
        if (isCompareMode && !validateInputs(scenarioInputs)) {
            setValidationError("Please fix invalid inputs in Scenario B (marked in red) before running the simulation.");
            return;
        }

        setIsSimulating(true);
        setActiveTab('results');
        // Using a timeout to allow the UI to update and show the skeleton loader
        setTimeout(() => {
            try {
                const seed = Date.now();
                const res = runSimulation(inputs, seed);
                setResults(res);
                if (isCompareMode) {
                    setScenarioResults(runSimulation(scenarioInputs, seed));
                } else {
                    setScenarioResults(null);
                }

                if (window.innerWidth < 768) setIsSidebarOpen(false); // Close mobile menu
            } catch (error) {
                console.error('Simulation error', error);
                alert("Simulation failed. Check inputs.");
            }
            finally { setIsSimulating(false); }
        }, 800); // Increased timeout slightly to show off the skeleton loading state for UX
    };

    const handleExportConfig = () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(inputs, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", "retirewise_config.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    };

    const handleExportResults = () => {
        if (!results) return;

        // CSV Header
        const headers = [
            "Year", "Age",
            "Spending", "Healthcare", "Taxes", "IRMAA",
            "Salary", "Social Security", "Pension", "Other Income",
            "Withdrawal Cash", "Withdrawal Brokerage", "RMD", "Withdrawal Pre-Tax Extra", "Withdrawal Roth",
            "Balance Cash", "Balance Brokerage", "Balance Pre-Tax", "Balance Roth", "Total Portfolio"
        ];

        const rows = results.baseCase.map(row => [
            row.year,
            row.age,
            row.expenses,
            row.healthcare,
            row.taxes,
            row.irmaa,
            row.salary,
            row.socialSecurity,
            row.pension,
            row.otherIncome,
            row.withdrawalCash,
            row.withdrawalBrokerage,
            row.rmd,
            row.withdrawalPreTaxExtra,
            row.withdrawalRoth,
            row.balanceCash,
            row.balanceBrokerage,
            row.balancePreTax,
            row.balanceRoth,
            row.portfolioEnd
        ].join(","));

        const csvContent = [headers.join(","), ...rows].join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", "retirewise_results.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleImportConfig = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const content = e.target?.result as string;
                const parsed = JSON.parse(content);

                // Basic validation - check for a few key properties to ensure it's likely a config file
                if (typeof parsed !== 'object' || parsed === null || !('currentAge' in parsed) || !('cash' in parsed)) {
                    throw new Error("Invalid configuration file format. Missing key fields.");
                }

                // Merge with defaults to ensure completeness if file is from older version
                // We ensure arrays like events are arrays
                const newInputs: UserInputs = upgradeTaxDefaults({
                    ...DEFAULT_INPUTS,
                    ...parsed,
                    events: Array.isArray(parsed.events) ? parsed.events : []
                });

                setInputs(newInputs);
                setScenarioInputs(newInputs); // Reset comparison state on import
                setResults(null); // Clear old results
                setScenarioResults(null);
                setActiveTab('inputs'); // Switch to inputs to show new data

                if (window.innerWidth < 768) setIsSidebarOpen(false);

            } catch (error) {
                alert("Failed to import configuration: " + (error instanceof Error ? error.message : "Unknown error"));
            }
        };
        reader.readAsText(file);
        event.target.value = ''; // Reset input to allow re-selection of same file
    };

    const isMarried = inputs.filingStatus === FilingStatus.MarriedFilingJointly;
    const isScenarioMarried = isCompareMode && scenarioInputs.filingStatus === FilingStatus.MarriedFilingJointly;
    const currency = { format: formatCurrency };

    const successColor = useMemo(() => {
        if (!results) return 'blue';
        if (results.successRate >= 0.9) return 'green';
        if (results.successRate >= 0.75) return 'yellow';
        return 'red';
    }, [results]);

    const commonInputProps = (name: keyof UserInputs) => ({
        name, value: inputs[name] as any, onChange: handleInputChange,
        isCompareMode, scenarioValue: scenarioInputs[name] as any, onScenarioChange: handleScenarioInputChange
    });

    const responsiveGridClass = `grid gap-4 ${isCompareMode ? 'grid-cols-1' : 'grid-cols-2'}`;

    const renderTaxBrackets = (currentInputs: UserInputs, isScenario: boolean) => (
        <div className="space-y-2 mt-2">
            <div className="flex text-xs font-semibold text-slate-500 uppercase">
                <div className="w-1/2">Floor ($)</div><div className="w-1/2 pl-2">Rate (%)</div>
            </div>
            {currentInputs.federalTaxBrackets.map((bracket, idx) => (
                <TaxBracketRow key={idx} bracket={bracket} index={idx} updateBracket={updateTaxBracket} isScenario={isScenario} />
            ))}
        </div>
    );

    // Helper for Savings Rates
    const getSavingsRates = (res: SimulationSummary | null) => {
        if (!res || res.baseCase.length === 0) return { gross: 0, net: 0 };
        const start = res.baseCase[0];
        // Total Income is now provided by engine
        const grossIncome = start.totalIncome || 1; // Prevent div/0
        const plannedSavings = start.totalPlannedSavings || 0;
        const taxes = start.taxes || 0;

        const grossRate = plannedSavings / grossIncome;
        // Net Income = Gross - Taxes
        const netIncome = Math.max(1, grossIncome - taxes);
        const netRate = plannedSavings / netIncome;

        return { gross: grossRate, net: netRate };
    };

    const baseRates = useMemo(() => getSavingsRates(results), [results]);
    const scenarioRates = useMemo(() => getSavingsRates(scenarioResults), [scenarioResults]);

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col md:flex-row transition-colors duration-200">

            {/* Mobile Header */}
            <div className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center z-50 sticky top-0 shadow-md">
                <div className="flex items-center gap-2">
                    <TrendingUp className="text-blue-400" />
                    <h1 className="font-bold text-lg">RetireWise</h1>
                </div>
                <button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="p-2 rounded-lg hover:bg-slate-800"
                    aria-label="Toggle Menu"
                >
                    {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
            </div>

            {/* Sidebar Navigation */}
            <aside className={`fixed inset-y-0 left-0 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 w-64 bg-slate-900 text-white flex-shrink-0 flex flex-col transition-transform duration-300 ease-in-out z-40 border-r border-slate-800`}>
                <div className="p-6 border-b border-slate-800 hidden md:flex items-center gap-2">
                    <TrendingUp className="text-blue-400" />
                    <h1 className="font-bold text-xl tracking-tight">RetireWise</h1>
                </div>

                <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                    <button onClick={() => { setActiveTab('inputs'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'inputs' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800'}`}>
                        <Settings size={18} /><span className="font-medium">Configuration</span>
                    </button>
                    <button onClick={() => { if (!results) handleRunSimulation(); setActiveTab('results'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'results' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800'}`}>
                        <PieChart size={18} /><span className="font-medium">Dashboard</span>
                    </button>
                    <button onClick={() => { setActiveTab('guide'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'guide' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800'}`}>
                        <BookOpen size={18} /><span className="font-medium">How to use</span>
                    </button>

                    <div className="mt-8 pt-6 border-t border-slate-800">
                        <div className="flex items-center justify-between px-2 mb-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                            <span>Settings</span>
                        </div>
                        <button
                            onClick={toggleDarkMode}
                            aria-label="Toggle Dark Mode"
                            className="w-full flex items-center justify-between px-4 py-2 rounded-lg text-slate-400 hover:bg-slate-800 transition-colors"
                        >
                            <span className="flex items-center gap-3 text-sm"><span className="w-5">{isDarkMode ? <Moon size={16} /> : <Sun size={16} />}</span> Dark Mode</span>
                            <div className={`w-8 h-4 rounded-full relative transition-colors ${isDarkMode ? 'bg-blue-600' : 'bg-slate-600'}`}>
                                <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${isDarkMode ? 'left-4.5' : 'left-0.5'}`}></div>
                            </div>
                        </button>

                        <div className="flex gap-2 mt-1">
                            <button onClick={handleImportConfig} className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 transition-colors text-sm border border-slate-700 hover:border-slate-600">
                                <Upload size={16} /> Import
                            </button>
                            <button onClick={handleExportConfig} className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 transition-colors text-sm border border-slate-700 hover:border-slate-600">
                                <Download size={16} /> Export
                            </button>
                        </div>
                        <button
                            onClick={handleClearData}
                            aria-label="Clear my data"
                            className="w-full mt-2 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-rose-300 transition-colors text-sm border border-slate-700 hover:border-rose-800"
                        >
                            <Trash2 size={16} /> Clear my data
                        </button>
                        <p className="mt-2 px-1 text-[11px] leading-snug text-slate-500">Your inputs are saved only in this browser and never sent anywhere.</p>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            className="hidden"
                            accept=".json"
                        />
                    </div>
                </nav>

                <div className="p-4 border-t border-slate-800 bg-slate-900 z-10">
                    <button onClick={handleRunSimulation} disabled={isSimulating} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-900/20 hover:shadow-emerald-900/40 active:scale-95 disabled:opacity-75 disabled:cursor-not-allowed">
                        {isSimulating ? <RotateCcw className="animate-spin" size={20} /> : <Play size={20} fill="currentColor" />}
                        {isSimulating ? "Processing..." : "Run Simulation"}
                    </button>
                </div>
            </aside>

            {/* Overlay for mobile sidebar */}
            {isSidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setIsSidebarOpen(false)}></div>}

            <main className="flex-1 overflow-y-auto h-[calc(100vh-64px)] md:h-screen relative">
                {activeTab === 'inputs' && (
                    <div className="max-w-6xl mx-auto p-4 md:p-10 space-y-8 animate-fade-in pb-20">
                        {/* Header Section */}
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
                            <div>
                                <h2 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Configuration</h2>
                                <p className="text-slate-500 dark:text-slate-400 mt-2">Fine-tune your retirement parameters and compare scenarios.</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <button onClick={() => setIsCompareMode(!isCompareMode)} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium border transition-all ${isCompareMode ? 'bg-orange-100 border-orange-300 text-orange-800 dark:bg-orange-900/30 dark:border-orange-700 dark:text-orange-200' : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}>
                                    <SplitSquareHorizontal size={18} />{isCompareMode ? "Compare Mode Active" : "Enable Scenario Compare"}
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                            {/* PERSONAL DETAILS */}
                            <SectionCard title="Personal Details" icon={<Users size={20} />} colorClass="text-blue-500">
                                <div className="space-y-4">
                                    <InputGroup label="Filing Status" type="select" options={[FilingStatus.Single, FilingStatus.MarriedFilingJointly]} {...commonInputProps('filingStatus')} />
                                    <InputGroup label="Your Age" {...commonInputProps('currentAge')} />
                                    <InputGroup label="Retirement Age" {...commonInputProps('retirementAge')} />
                                    <InputGroup label="Life Expectancy" {...commonInputProps('lifeExpectancy')} />
                                    {(isMarried || isScenarioMarried) && (
                                        <div className="mt-4 pt-4 border-t border-dashed border-slate-200 dark:border-slate-700">
                                            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-3">Spouse Details</h4>
                                            <div className="space-y-4">
                                                <InputGroup label="Spouse Age" {...commonInputProps('spouseCurrentAge')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                                <InputGroup label="Retirement Age" {...commonInputProps('spouseRetirementAge')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                                <InputGroup label="Life Expectancy" {...commonInputProps('spouseLifeExpectancy')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-2 mt-4 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                                        <input
                                            id="enableMortality"
                                            type="checkbox"
                                            checked={inputs.enableMortality}
                                            onChange={(e) => setInputs(prev => ({ ...prev, enableMortality: e.target.checked }))}
                                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <label htmlFor="enableMortality" className="text-sm font-medium text-gray-900 dark:text-slate-200 cursor-pointer flex items-center gap-1">
                                            Use Mortality Tables (MC Only)
                                        </label>
                                        <HoverTip text="With Monte Carlo on, each trial draws a random age of death for you (and your spouse) from actuarial tables, so plans end at different ages. When off, every trial runs to the life expectancy you entered." />
                                    </div>
                                </div>
                            </SectionCard>

                            {/* ASSETS */}
                            <SectionCard title="Current Assets" icon={<DollarSign size={20} />} colorClass="text-emerald-500">
                                <div className="space-y-4">
                                    <InputGroup label="Cash / Equivalents" prefix="$" {...commonInputProps('cash')} />
                                    <InputGroup label="Brokerage (Taxable)" prefix="$" {...commonInputProps('brokerage')} />
                                    <InputGroup label="Your Pre-Tax (401k)" prefix="$" {...commonInputProps('preTax')} />
                                    {(isMarried || isScenarioMarried) && (
                                        <InputGroup label="Spouse Pre-Tax (401k)" prefix="$" {...commonInputProps('preTaxSpouse')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                    )}
                                    <InputGroup label="Roth IRA (Combined)" prefix="$" {...commonInputProps('roth')} />
                                    <InputGroup label="Cash Reserve (Yrs)" {...commonInputProps('cashReserveYears')} step="0.5" />
                                </div>
                            </SectionCard>

                            {/* INCOME & SAVINGS */}
                            <SectionCard title="Income & Savings" icon={<Briefcase size={20} />} colorClass="text-indigo-500">
                                <div className="space-y-4">
                                    <InputGroup label="Your Salary" prefix="$" {...commonInputProps('salary')} />
                                    {(isMarried || isScenarioMarried) && <InputGroup label="Spouse Salary" prefix="$" {...commonInputProps('spouseSalary')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />}

                                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                                        <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-3">Annual Savings (You)</h4>
                                        <div className="space-y-4">
                                            <InputGroup label="Pre-Tax (401k/IRA)" prefix="$" {...commonInputProps('savingPreTax')} />
                                            <InputGroup label="Employer Match" prefix="$" {...commonInputProps('savingMatch')} tooltip="Tax-deferred (Pre-Tax). Included in balances but excluded from savings rate KPI." />
                                            <InputGroup label="Roth (401k/IRA)" prefix="$" {...commonInputProps('savingRoth')} />
                                            <InputGroup label="Taxable (Brokerage)" prefix="$" {...commonInputProps('savingTaxable')} />
                                        </div>
                                    </div>

                                    {(isMarried || isScenarioMarried) && (
                                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4 rounded-lg -mx-2">
                                            <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-3">Annual Savings (Spouse)</h4>
                                            <div className="space-y-4">
                                                <InputGroup label="Pre-Tax (401k/IRA)" prefix="$" {...commonInputProps('savingPreTaxSpouse')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                                <InputGroup label="Employer Match" prefix="$" {...commonInputProps('savingMatchSpouse')} tooltip="Tax-deferred (Pre-Tax). Included in balances but excluded from savings rate KPI." disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                                <InputGroup label="Roth (401k/IRA)" prefix="$" {...commonInputProps('savingRothSpouse')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                                <InputGroup label="Taxable (Brokerage)" prefix="$" {...commonInputProps('savingTaxableSpouse')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                            </div>
                                        </div>
                                    )}

                                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                                        <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-3">Social Security & Pension</h4>
                                        <div className={responsiveGridClass}>
                                            <InputGroup label="Your SS Amount" prefix="$" {...commonInputProps('socialSecurity')} />
                                            <InputGroup label="SS Start Age" {...commonInputProps('ssStartAge')} />
                                        </div>
                                        {(isMarried || isScenarioMarried) && (
                                            <div className={responsiveGridClass + " mt-4"}>
                                                <InputGroup label="Spouse SS" prefix="$" {...commonInputProps('spouseSocialSecurity')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                                <InputGroup label="Start Age" {...commonInputProps('spouseSsStartAge')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                            </div>
                                        )}

                                        <h5 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mt-4 mb-2">Pensions</h5>
                                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
                                            <div className="grid grid-cols-2 gap-2">
                                                <InputGroup label="Your Pension" prefix="$" {...commonInputProps('pension')} />
                                                <InputGroup isPercentage label="Inflation %" suffix="%" step="0.001" {...commonInputProps('pensionInflation')} />
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <InputGroup label="Start Age" {...commonInputProps('pensionStartAge')} />
                                                <InputGroup label="End (0=Life)" {...commonInputProps('pensionEndAge')} />
                                            </div>
                                        </div>

                                        {(isMarried || isScenarioMarried) && (
                                            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3 mt-2">
                                                <div className="grid grid-cols-2 gap-2">
                                                    <InputGroup label="Spouse Pension" prefix="$" {...commonInputProps('spousePension')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                                    <InputGroup isPercentage label="Inflation %" suffix="%" step="0.001" {...commonInputProps('spousePensionInflation')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <InputGroup label="Start Age" {...commonInputProps('spousePensionStartAge')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                                    <InputGroup label="End (0=Life)" {...commonInputProps('spousePensionEndAge')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </SectionCard>

                            {/* EXPENSES & STRATEGY */}
                            <SectionCard title="Expenses & Strategy" icon={<Calculator size={20} />} colorClass="text-rose-500">
                                <div className="space-y-4">
                                    <InputGroup label="Annual Expenses" prefix="$" {...commonInputProps('annualExpenses')} />
                                    {(isMarried || isScenarioMarried) && (
                                        <InputGroup isPercentage label="Survivor Spending %" suffix="%" step="0.01" {...commonInputProps('survivorExpensePercent')} disableBase={!isMarried} disableScenario={!isScenarioMarried} tooltip="Share of your joint spending the survivor needs after the first death. 75% is a common estimate." />
                                    )}

                                    <div className={responsiveGridClass}>
                                        <InputGroup label="Healthcare (You)" prefix="$" {...commonInputProps('healthcareCosts')} />
                                        <InputGroup label="Start Age (You)" {...commonInputProps('healthcareStartAge')} />
                                    </div>

                                    {(isMarried || isScenarioMarried) && (
                                        <div className={responsiveGridClass}>
                                            <InputGroup label="Healthcare (Spouse)" prefix="$" {...commonInputProps('spouseHealthcareCosts')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                            <InputGroup label="Start Age (Spouse)" {...commonInputProps('spouseHealthcareStartAge')} disableBase={!isMarried} disableScenario={!isScenarioMarried} />
                                        </div>
                                    )}

                                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800 mt-2 space-y-2">
                                        <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Healthcare Inflation Rates</h4>
                                        <InputGroup isPercentage label="Pre-Retirement %" suffix="%" step="0.001" {...commonInputProps('hcInflationPreRetirement')} tooltip="Rate while you are still working." />
                                        <InputGroup isPercentage label="Pre-Medicare (Ret) %" suffix="%" step="0.001" {...commonInputProps('hcInflationPreMedicare')} tooltip="Rate after retiring but before age 65 (ACA/Private)." />
                                        <InputGroup isPercentage label="Post-Medicare %" suffix="%" step="0.001" {...commonInputProps('hcInflationPostMedicare')} tooltip="Rate for age 65+ (Medicare)." />
                                    </div>

                                    <InputGroup label="Spending Strategy" type="select" options={[SpendingStrategy.InflationAdjusted, SpendingStrategy.Guardrails]} {...commonInputProps('spendingStrategy')} />

                                    <div className="flex items-center gap-2 mt-4 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                                        <input
                                            id="enableMonteCarlo"
                                            type="checkbox"
                                            checked={inputs.enableMonteCarlo}
                                            onChange={(e) => setInputs(prev => ({ ...prev, enableMonteCarlo: e.target.checked }))}
                                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <label htmlFor="enableMonteCarlo" className="text-sm font-medium text-gray-900 dark:text-slate-200 cursor-pointer">
                                            Enable Monte Carlo (1,000 runs)
                                        </label>
                                    </div>
                                </div>
                            </SectionCard>

                            {/* MARKET ASSUMPTIONS & ALLOCATION */}
                            <div className="md:col-span-2">
                                <SectionCard title="Market & Allocation" icon={<TrendingUp size={20} />} colorClass="text-amber-500">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-5">
                                            <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2">Assumptions</h4>
                                            <div className={responsiveGridClass}>
                                                <InputGroup isPercentage label="Inflation" suffix="%" step="0.001" {...commonInputProps('inflation')} />
                                                <InputGroup isPercentage label="SS COLA" suffix="%" step="0.001" {...commonInputProps('ssInflation')} />
                                                <InputGroup isPercentage label="Salary Growth" suffix="%" step="0.001" {...commonInputProps('salaryGrowth')} />
                                            </div>
                                            <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
                                                <h5 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Pre-Retirement Returns</h5>
                                                <div className={responsiveGridClass}>
                                                    <InputGroup isPercentage label="Stocks Mean" suffix="%" step="0.001" {...commonInputProps('stockReturnMeanPreRetirement')} />
                                                    <InputGroup isPercentage label="Bonds Mean" suffix="%" step="0.001" {...commonInputProps('bondReturnMeanPreRetirement')} />
                                                </div>
                                            </div>
                                            <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
                                                <h5 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">In-Retirement Returns</h5>
                                                <div className={responsiveGridClass}>
                                                    <InputGroup isPercentage label="Stocks Mean" suffix="%" step="0.001" {...commonInputProps('stockReturnMeanInRetirement')} />
                                                    <InputGroup isPercentage label="Bonds Mean" suffix="%" step="0.001" {...commonInputProps('bondReturnMeanInRetirement')} />
                                                </div>
                                            </div>
                                            <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
                                                <h5 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Volatility & Cash</h5>
                                                <div className={responsiveGridClass}>
                                                    <InputGroup isPercentage label="Stocks StdDev" suffix="%" step="0.001" {...commonInputProps('stockReturnStdDev')} />
                                                    <InputGroup isPercentage label="Bonds StdDev" suffix="%" step="0.001" {...commonInputProps('bondReturnStdDev')} />
                                                </div>
                                                <div className={responsiveGridClass + " mt-4"}>
                                                    <InputGroup isPercentage label="Cash Return" suffix="%" step="0.001" {...commonInputProps('cashReturn')} />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="space-y-5 md:border-l md:border-slate-100 md:dark:border-slate-800 md:pl-8">
                                            <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2">Allocation Strategy</h4>
                                            <InputGroup label="Asset Strategy" type="select" options={[AssetStrategy.Fixed, AssetStrategy.GlidePath]} {...commonInputProps('assetStrategy')} />

                                            {inputs.assetStrategy === AssetStrategy.GlidePath || (isCompareMode && scenarioInputs.assetStrategy === AssetStrategy.GlidePath) ? (
                                                <div className="space-y-4 bg-amber-50 dark:bg-amber-900/10 p-4 rounded-lg border border-amber-100 dark:border-amber-900/30">
                                                    <div className={responsiveGridClass}>
                                                        <InputGroup isPercentage label="Initial Equity %" suffix="%" step="0.05" {...commonInputProps('initialEquityPercent')} disableBase={inputs.assetStrategy !== AssetStrategy.GlidePath} disableScenario={scenarioInputs.assetStrategy !== AssetStrategy.GlidePath} />
                                                        <InputGroup isPercentage label="Final Equity %" suffix="%" step="0.05" {...commonInputProps('finalEquityPercent')} disableBase={inputs.assetStrategy !== AssetStrategy.GlidePath} disableScenario={scenarioInputs.assetStrategy !== AssetStrategy.GlidePath} />
                                                    </div>
                                                    <div className={responsiveGridClass}>
                                                        <InputGroup label="Glide Start Age" {...commonInputProps('glidePathStartAge')} disableBase={inputs.assetStrategy !== AssetStrategy.GlidePath} disableScenario={scenarioInputs.assetStrategy !== AssetStrategy.GlidePath} />
                                                        <InputGroup label="Glide End Age" {...commonInputProps('glidePathEndAge')} disableBase={inputs.assetStrategy !== AssetStrategy.GlidePath} disableScenario={scenarioInputs.assetStrategy !== AssetStrategy.GlidePath} />
                                                    </div>
                                                </div>
                                            ) : null}

                                            {inputs.assetStrategy === AssetStrategy.Fixed || (isCompareMode && scenarioInputs.assetStrategy === AssetStrategy.Fixed) ? (
                                                <InputGroup isPercentage label="Fixed Equity %" suffix="%" step="0.05" {...commonInputProps('initialEquityPercent')} disableBase={inputs.assetStrategy !== AssetStrategy.Fixed} disableScenario={scenarioInputs.assetStrategy !== AssetStrategy.Fixed} />
                                            ) : null}
                                        </div>
                                    </div>
                                </SectionCard>
                            </div>

                            {/* ROTH CONVERSION STRATEGY */}
                            <SectionCard title="Roth Strategy" icon={<ArrowRightLeft size={20} />} colorClass="text-purple-500">
                                <div className="space-y-4">
                                    <InputGroup label="Conversion Mode" type="select" options={[RothConversionStrategy.None, RothConversionStrategy.AnnualAmount, RothConversionStrategy.FillBracket]} {...commonInputProps('rothStrategy')} />
                                    {inputs.rothStrategy === RothConversionStrategy.AnnualAmount || (isCompareMode && scenarioInputs.rothStrategy === RothConversionStrategy.AnnualAmount) ? (
                                        <InputGroup label="Annual Conversion" prefix="$" {...commonInputProps('rothAmount')} disableBase={inputs.rothStrategy !== RothConversionStrategy.AnnualAmount} disableScenario={scenarioInputs.rothStrategy !== RothConversionStrategy.AnnualAmount} />
                                    ) : null}

                                    {inputs.rothStrategy === RothConversionStrategy.FillBracket || (isCompareMode && scenarioInputs.rothStrategy === RothConversionStrategy.FillBracket) ? (
                                        <div className="flex flex-col space-y-1.5">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Fill Bracket Up To</label>
                                                {isCompareMode && <span className="text-[10px] text-orange-600 dark:text-orange-400 font-bold uppercase">Scenario B</span>}
                                            </div>
                                            <div className={`grid gap-2 ${isCompareMode ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                                {/* Base Select */}
                                                <div className="relative">
                                                    <select
                                                        name="rothTargetBracketRate"
                                                        value={inputs.rothTargetBracketRate}
                                                        onChange={handleInputChange}
                                                        disabled={inputs.rothStrategy !== RothConversionStrategy.FillBracket}
                                                        className={`block w-full rounded-md border-0 py-2 px-3 shadow-sm ring-1 ring-inset focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 ${inputs.rothStrategy !== RothConversionStrategy.FillBracket ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800' : 'bg-white dark:bg-slate-800 ring-slate-300 dark:ring-slate-700 focus:ring-blue-600'}`}
                                                    >
                                                        {inputs.federalTaxBrackets.map(b => (
                                                            <option key={b.rate} value={b.rate}>Top of {(b.rate * 100).toFixed(0)}% Bracket</option>
                                                        ))}
                                                    </select>
                                                </div>

                                                {/* Scenario Select */}
                                                {isCompareMode && (
                                                    <div className="relative">
                                                        <select
                                                            name="rothTargetBracketRate"
                                                            value={scenarioInputs.rothTargetBracketRate}
                                                            onChange={handleScenarioInputChange}
                                                            disabled={scenarioInputs.rothStrategy !== RothConversionStrategy.FillBracket}
                                                            className={`block w-full rounded-md border-0 py-2 px-3 shadow-sm ring-1 ring-inset focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 ${scenarioInputs.rothStrategy !== RothConversionStrategy.FillBracket ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800' : 'bg-orange-50 dark:bg-orange-950/30 ring-orange-200 dark:ring-orange-900 focus:ring-orange-500'}`}
                                                        >
                                                            {scenarioInputs.federalTaxBrackets.map(b => (
                                                                <option key={b.rate} value={b.rate}>Top of {(b.rate * 100).toFixed(0)}% Bracket</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ) : null}
                                    <div className={responsiveGridClass}>
                                        <InputGroup label="Start Age" {...commonInputProps('rothStartAge')} />
                                        <InputGroup label="End Age" {...commonInputProps('rothEndAge')} />
                                    </div>
                                </div>
                            </SectionCard>

                            {/* CASH FLOW EVENTS */}
                            <div className="md:col-span-2 lg:col-span-3">
                                <SectionCard title="One-Time / Recurring Events" icon={<CalendarCheck size={20} />} colorClass="text-fuchsia-500">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <DynamicList title="Custom Expenses" type="expense" events={inputs.events} onUpdate={handleEventsUpdate} />
                                        <DynamicList title="Custom Incomes" type="income" events={inputs.events} onUpdate={handleEventsUpdate} />
                                    </div>
                                </SectionCard>
                            </div>

                            {/* TAX ASSUMPTIONS */}
                            <div className="md:col-span-2 lg:col-span-3">
                                <SectionCard title="Tax Detail" icon={<TableProperties size={20} />} colorClass="text-slate-500">
                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                        <div>
                                            <InputGroup isPercentage label="State Tax Rate" suffix="%" step="0.001" {...commonInputProps('stateTaxRate')} />
                                            <div className="mt-4">
                                                <InputGroup label="Standard Deduction" prefix="$" {...commonInputProps('standardDeduction')} />
                                            </div>
                                        </div>
                                        <div className="lg:col-span-2">
                                            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase block mb-1">Ordinary Income Brackets</label>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                                                Defaults are the {TAX_BASE_YEAR} federal brackets ({TAX_BASE_YEAR_SOURCE}). The simulation raises them with inflation each year after {TAX_BASE_YEAR}.
                                            </p>
                                            <div className={responsiveGridClass}>
                                                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                                                    <h5 className="font-bold text-xs text-slate-400 dark:text-slate-500 uppercase mb-2">Base Case</h5>
                                                    {renderTaxBrackets(inputs, false)}
                                                </div>
                                                {isCompareMode && (
                                                    <div className="p-4 bg-orange-50 dark:bg-orange-900/10 rounded-lg border border-orange-200 dark:border-orange-900/30">
                                                        <h5 className="font-bold text-xs text-orange-400 dark:text-orange-300 uppercase mb-2">Scenario B</h5>
                                                        {renderTaxBrackets(scenarioInputs, true)}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </SectionCard>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'guide' && <HowToGuide onStart={() => setActiveTab('inputs')} />}

                {activeTab === 'results' && isSimulating && <ResultsSkeleton />}

                {activeTab === 'results' && results && !isSimulating && (
                    <div className="max-w-7xl mx-auto p-4 md:p-10 space-y-8 animate-fade-in pb-20">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
                            <div>
                                {/* Breadcrumb-ish indicator */}
                                <div className="flex items-center gap-2 text-sm mb-2 text-slate-400">
                                    <span className="cursor-pointer hover:text-blue-500" onClick={() => setActiveTab('inputs')}>Configuration</span>
                                    <ChevronRightIcon size={14} />
                                    <span className="font-bold text-slate-900 dark:text-slate-100">Results</span>
                                </div>
                                <h2 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Dashboard {isCompareMode && "(Comparison)"}</h2>
                                <p className="text-slate-500 dark:text-slate-400 mt-1">Projection analysis based on current inputs.</p>
                            </div>
                            {isCompareMode && <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200 border border-orange-200 dark:border-orange-800">Scenario B Active</span>}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <KPICard title="Probability of Success" value={`${(results.successRate * 100).toFixed(1)}%`} subtext={results.medianDepletionAge ? `Plans that fail run out around age ${results.medianDepletionAge}` : "Chance money lasts through plan"} color={successColor} isPercentage={true} scenarioValue={scenarioResults ? `${(scenarioResults.successRate * 100).toFixed(1)}%` : undefined} delta={scenarioResults ? scenarioResults.successRate - results.successRate : undefined} />
                            <KPICard title="Median Legacy" value={currency.format(results.medianLegacy)} subtext="Estimated estate value" color="blue" scenarioValue={scenarioResults ? currency.format(scenarioResults.medianLegacy) : undefined} delta={scenarioResults ? scenarioResults.medianLegacy - results.medianLegacy : undefined} />
                            <KPICard title="Worst 5% (Average)" value={currency.format(results.cvar)} subtext="Average legacy of the worst 5% of trials" color={results.cvar < 0 ? 'red' : 'yellow'} scenarioValue={scenarioResults ? currency.format(scenarioResults.cvar) : undefined} delta={scenarioResults ? scenarioResults.cvar - results.cvar : undefined} />
                            <KPICard title="Ending Balance (Base)" value={currency.format(results.baseCase[results.baseCase.length - 1].portfolioEnd)} subtext="Avg market return outcome" color="green" scenarioValue={scenarioResults ? currency.format(scenarioResults.baseCase[scenarioResults.baseCase.length - 1].portfolioEnd) : undefined} delta={scenarioResults ? scenarioResults.baseCase[scenarioResults.baseCase.length - 1].portfolioEnd - results.baseCase[results.baseCase.length - 1].portfolioEnd : undefined} />
                        </div>

                        {/* SAVINGS RATE ANALYSIS */}
                        <div className="mt-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Current Year Savings Analysis (Year 1)</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <KPICard
                                    title="Gross Savings Rate"
                                    value={`${(baseRates.gross * 100).toFixed(1)}%`}
                                    subtext="Personal Contributions / Gross Income"
                                    color="blue"
                                    scenarioValue={isCompareMode ? `${(scenarioRates.gross * 100).toFixed(1)}%` : undefined}
                                    delta={isCompareMode ? scenarioRates.gross - baseRates.gross : undefined}
                                    isPercentage={true}
                                />
                                <KPICard
                                    title="Net Savings Rate"
                                    value={`${(baseRates.net * 100).toFixed(1)}%`}
                                    subtext="Personal Contributions / (Gross - Taxes)"
                                    color="green"
                                    scenarioValue={isCompareMode ? `${(scenarioRates.net * 100).toFixed(1)}%` : undefined}
                                    delta={isCompareMode ? scenarioRates.net - baseRates.net : undefined}
                                    isPercentage={true}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <PortfolioChart data={results.baseCase} scenarioData={scenarioResults?.baseCase} isDarkMode={isDarkMode} />
                            <CashFlowChart data={results.baseCase} scenarioData={scenarioResults?.baseCase} isDarkMode={isDarkMode} />
                        </div>

                        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:justify-between md:items-center gap-2">
                                <div>
                                    <h3 className="font-bold text-slate-900 dark:text-white">Yearly Cash Flow Detail (Base Case)</h3>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 italic">Accounting Identity: Inflows = Outflows + Savings</div>
                                </div>
                                <button onClick={handleExportResults} className="text-xs flex items-center gap-1 text-blue-500 hover:text-blue-400">
                                    <Download size={14} /> Export CSV
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-800">
                                        <tr>
                                            <th className="px-4 py-3 text-left font-semibold text-slate-600 dark:text-slate-400 sticky left-0 bg-slate-50 dark:bg-slate-800">Year</th>
                                            <th className="px-4 py-3 text-left font-semibold text-slate-600 dark:text-slate-400">Age</th>
                                            <th className="px-4 py-3 text-right font-semibold text-slate-600 dark:text-slate-400">Spending</th>
                                            <th className="px-4 py-3 text-right font-semibold text-slate-600 dark:text-slate-400">Incomes</th>
                                            <th className="px-4 py-3 text-right font-semibold text-slate-600 dark:text-slate-400">Portfolio WDs</th>
                                            <th className="px-4 py-3 text-right font-semibold text-slate-600 dark:text-slate-400">Taxes & IRMAA</th>
                                            <th className="px-4 py-3 text-right font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/50 font-bold group">
                                                <div className="flex items-center justify-end gap-1">
                                                    Saved / Reinvested
                                                    <HoverTip size={12} placement="below" align="right" text="Money left over that year after spending, taxes and IRMAA, from income plus withdrawals. It goes back into your portfolio." />
                                                </div>
                                            </th>
                                            <th className="px-4 py-3 text-right font-semibold text-slate-600 dark:text-slate-400">Ending Balance</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                        {results.baseCase.map((row, idx) => {
                                            const spending = row.expenses + row.healthcare;
                                            const totalIncomes = row.salary + row.socialSecurity + row.pension + row.otherIncome;
                                            const totalWithdrawals = row.withdrawalCash + row.withdrawalBrokerage + row.withdrawalPreTax + row.withdrawalRoth;
                                            const totalTaxes = row.taxes + row.irmaa;
                                            const savings = Math.max(0, (totalIncomes + totalWithdrawals) - (spending + totalTaxes));

                                            const rowClass = idx % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50 dark:bg-slate-900/50';

                                            return (
                                                <tr key={row.year} className={`${rowClass} hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors group`}>
                                                    <td className="px-4 py-3 text-slate-900 dark:text-slate-200 sticky left-0 bg-inherit font-medium">{row.year}</td>
                                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{row.age}</td>
                                                    <td className="px-4 py-3 text-right text-rose-600 dark:text-rose-400 font-medium">{currency.format(spending)}</td>
                                                    <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">{currency.format(totalIncomes)}</td>
                                                    <td className="px-4 py-3 text-right text-indigo-600 dark:text-indigo-400 font-medium">{currency.format(totalWithdrawals)}</td>
                                                    <td className="px-4 py-3 text-right text-slate-500 dark:text-slate-400">{currency.format(totalTaxes)}</td>
                                                    <td
                                                        className={`px-4 py-3 text-right font-bold bg-slate-100/50 dark:bg-slate-800/30 relative cursor-help ${savings > 1 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-300 dark:text-slate-700'}`}
                                                    >
                                                        {savings > 1 ? currency.format(savings) : '—'}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">{currency.format(row.portfolioEnd)}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'results' && !results && !isSimulating && (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 dark:text-slate-600 p-8 text-center">
                        <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-full mb-4">
                            <PieChart size={48} className="opacity-50" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300 mb-2">No Results Yet</h3>
                        <p className="max-w-md">Configure your retirement plan details in the sidebar and click "Run Simulation" to see the projection.</p>
                    </div>
                )}
            </main>

            {validationError && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200" role="alert">
                        <div className="flex items-start gap-4">
                            <div className="bg-red-100 dark:bg-red-900/30 p-3 rounded-full text-red-600 dark:text-red-400 shrink-0">
                                <AlertTriangle size={24} strokeWidth={2} />
                            </div>
                            <div className="flex-1 pt-1">
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Input Error</h3>
                                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                                    {validationError}
                                </p>
                            </div>
                            <button
                                onClick={() => setValidationError(null)}
                                className="text-slate-400 hover:text-slate-500 dark:hover:text-slate-300 transition-colors"
                                aria-label="Close alert"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="mt-6 flex justify-end">
                            <button
                                onClick={() => setValidationError(null)}
                                className="px-5 py-2.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold rounded-lg hover:opacity-90 transition-opacity text-sm shadow-sm"
                            >
                                Dismiss
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default App;
