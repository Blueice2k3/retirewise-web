import React, { useState } from 'react';
import { Info, CheckCircle2, XCircle } from 'lucide-react';

interface InputGroupProps {
  label: string;
  name: string;
  value: number | string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  // New props for Comparison Mode
  isCompareMode?: boolean;
  scenarioValue?: number | string;
  onScenarioChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;

  type?: 'number' | 'text' | 'select';
  options?: string[];
  prefix?: string;
  suffix?: string;
  step?: string;
  tooltip?: string;
  disabled?: boolean;
  isPercentage?: boolean;
  disableBase?: boolean;
  disableScenario?: boolean;
}

export const InputGroup: React.FC<InputGroupProps> = ({
  label,
  name,
  value,
  onChange,
  isCompareMode,
  scenarioValue,
  onScenarioChange,
  type = 'number',
  options,
  prefix,
  suffix,
  step = "1",
  tooltip,
  disabled = false,
  isPercentage = false,
  disableBase = false,
  disableScenario = false
}) => {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [localValue, setLocalValue] = useState<string>("");



  const formatNumber = (val: number | string): string => {
    if (val === '' || val === undefined || val === null) return '';
    let num = typeof val === 'string' ? parseFloat(val) : val;
    if (isNaN(num)) return '';

    if (isPercentage) {
      num *= 100;
      // Fix float precision issues (e.g. 7.0000001 -> 7)
      num = Number(num.toPrecision(12));
    }

    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 10 }).format(num);
  };

  const isValid = (val: number | string) => {
    if (val === '' || val === undefined || val === null) return false;
    if (type === 'number') {
      const num = Number(val);
      return !isNaN(num);
    }
    return true;
  };

  // Helper to render the actual input element
  const renderInput = (
    val: number | string,
    handler: ((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void) | undefined,
    isScenario: boolean = false
  ) => {
    const inputId = isScenario ? `${name}_scenario` : name;
    const isFocused = focusedId === inputId;
    const valid = isValid(val);
    const isError = !valid && !isFocused;

    // Determine if this specific input should be disabled
    const isInputDisabled = disabled || (isScenario ? disableScenario : disableBase);

    let displayValue = val;

    if (type === 'number') {
      if (isFocused) {
        // While focused, show localValue to allow "5." or intermediate states
        // If localValue hasn't been set yet (just focused), we derive it
        displayValue = localValue;
      } else {
        // While blurred, show formatted value
        displayValue = formatNumber(val);
      }
    }

    const baseInputClass = "block w-full rounded-md border-0 py-1.5 shadow-sm ring-1 ring-inset focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 transition-all duration-200";

    // Determine style based on state
    let stateClasses = "";
    if (isInputDisabled) {
      stateClasses = "opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-500 ring-slate-300 dark:ring-slate-700";
    } else if (isError) {
      stateClasses = "text-red-900 ring-red-300 placeholder:text-red-300 focus:ring-red-500 bg-red-50 dark:bg-red-900/20 dark:text-red-200 dark:ring-red-800";
    } else if (isScenario) {
      stateClasses = "text-slate-900 dark:text-slate-100 bg-orange-50 dark:bg-orange-950/30 ring-orange-200 dark:ring-orange-900 placeholder:text-orange-300 focus:ring-orange-500";
    } else {
      stateClasses = "text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 ring-slate-300 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-blue-600 dark:focus:ring-blue-500";
    }

    const paddingLeft = prefix ? 'pl-7' : 'pl-3';
    // Add extra padding right for validation icon if valid/invalid, or just suffix
    const paddingRight = ((valid || isError) && !isFocused) ? 'pr-8' : (suffix ? 'pr-8' : 'pr-3');

    if (type === 'select') {
      return (
        <div className="relative">
          <select
            name={name}
            id={inputId}
            value={val}
            onChange={handler}
            disabled={isInputDisabled}
            className={`block w-full rounded-md border-0 py-2 px-3 shadow-sm ring-1 ring-inset focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 ${isScenario ? 'text-slate-900 dark:text-slate-100 bg-orange-50 dark:bg-orange-950/30 ring-orange-200 dark:ring-orange-900 focus:ring-orange-500' : 'text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 ring-slate-300 dark:ring-slate-700 focus:ring-blue-600 dark:focus:ring-blue-500'} ${isInputDisabled ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800' : ''}`}
          >
            {options?.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
      );
    }

    const handleFocus = () => {
      setFocusedId(inputId);
      // Initialize local value
      if (val !== '' && val !== undefined && val !== null) {
        let num = typeof val === 'string' ? parseFloat(val) : val;
        if (isPercentage) {
          num *= 100;
          num = Number(num.toPrecision(12));
        }
        setLocalValue(num.toString());
      } else {
        setLocalValue('');
      }
    };

    const handleBlur = () => {
      setFocusedId(null);
      setLocalValue("");
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (type === 'number') {
        const rawVal = e.target.value.replace(/,/g, ''); // Strip commas
        setLocalValue(e.target.value); // Keep exactly what user types in local state

        let parentVal = rawVal;

        if (isPercentage && rawVal !== '' && !isNaN(parseFloat(rawVal))) {
          const num = parseFloat(rawVal);
          // Convert displayed percentage back to decimal
          parentVal = (num / 100).toString();
        }

        const syntheticEvent = {
          ...e,
          target: {
            ...e.target,
            name: e.target.name,
            value: parentVal,
            type: 'number'
          }
        };
        if (handler) handler(syntheticEvent as unknown as React.ChangeEvent<HTMLInputElement>);
      } else {
        if (handler) handler(e);
      }
    };

    return (
      <div className="relative">
        <input
          type={type === 'number' ? 'text' : type} // Use text to allow commas/formatting
          name={name}
          id={inputId}
          value={displayValue}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          step={step}
          disabled={isInputDisabled}
          className={`${baseInputClass} ${stateClasses} ${paddingLeft} ${paddingRight}`}
        />
        {/* Valid Icon */}
        {valid && !isFocused && !suffix && !isError && (
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 animate-in fade-in zoom-in duration-200">
            <CheckCircle2 size={14} className="text-emerald-500" />
          </div>
        )}
        {/* Invalid Icon */}
        {isError && !suffix && (
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 animate-in fade-in zoom-in duration-200">
            <XCircle size={14} className="text-red-500" />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col space-y-1.5 group/input">
      <div className="flex items-center justify-between">
        <label htmlFor={name} className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-1 w-fit transition-colors ${tooltip ? 'cursor-help text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400 group-focus-within/input:text-blue-600 dark:group-focus-within/input:text-blue-400'}`}>
          {label}
          {tooltip && (
            <div className="relative group/tooltip">
              <Info size={12} className="opacity-70" />
              <div className="absolute bottom-full mb-2 left-0 w-64 bg-slate-900 text-white text-xs p-3 rounded shadow-xl font-normal normal-case tracking-normal hidden group-hover/tooltip:block z-50 pointer-events-none">
                {tooltip}
                <div className="absolute top-full left-4 -mt-1 border-4 border-transparent border-t-slate-900"></div>
              </div>
            </div>
          )}
        </label>
        {isCompareMode && <span className="text-[10px] text-orange-600 dark:text-orange-400 font-bold uppercase">Scenario B</span>}
      </div>

      <div className={`grid gap-2 ${isCompareMode ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {/* Base Input */}
        <div className="relative rounded-md shadow-sm">
          {prefix && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <span className="text-slate-500 dark:text-slate-400 sm:text-sm">{prefix}</span>
            </div>
          )}
          {renderInput(value, onChange, false)}
          {suffix && (
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
              <span className="text-slate-500 dark:text-slate-400 sm:text-sm">{suffix}</span>
            </div>
          )}
        </div>

        {/* Scenario Input */}
        {isCompareMode && onScenarioChange && (
          <div className="relative rounded-md shadow-sm">
            {prefix && (
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <span className="text-slate-500 dark:text-slate-400 sm:text-sm">{prefix}</span>
              </div>
            )}
            {renderInput(scenarioValue !== undefined ? scenarioValue : value, onScenarioChange, true)}
            {suffix && (
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                <span className="text-slate-500 dark:text-slate-400 sm:text-sm">{suffix}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};