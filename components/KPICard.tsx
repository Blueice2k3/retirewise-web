
import React from 'react';
import { ArrowRight, Minus, TrendingUp, TrendingDown } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtext?: string;
  color?: 'green' | 'red' | 'blue' | 'yellow';
  
  // Comparison props
  scenarioValue?: string | number;
  delta?: number; // Raw numeric difference for logic
  isPercentage?: boolean;
}

export const KPICard: React.FC<KPICardProps> = ({ 
    title, 
    value, 
    subtext, 
    color = 'blue',
    scenarioValue,
    delta,
    isPercentage
}) => {
  const isComparison = scenarioValue !== undefined && scenarioValue !== null;

  // Single Mode Colors (Backgrounds)
  const singleColorClasses = {
    green: 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-100 border-emerald-200 dark:border-emerald-900',
    red: 'bg-rose-50 dark:bg-rose-950/20 text-rose-900 dark:text-rose-100 border-rose-200 dark:border-rose-900',
    blue: 'bg-blue-50 dark:bg-blue-950/20 text-blue-900 dark:text-blue-100 border-blue-200 dark:border-blue-900',
    yellow: 'bg-amber-50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-100 border-amber-200 dark:border-amber-900',
  };

  // Comparison Mode: Always use white/slate background to let the delta colors pop
  const containerClass = isComparison 
    ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
    : singleColorClasses[color];

  const renderDelta = () => {
      if (delta === undefined || delta === null) return null;
      
      const absDelta = Math.abs(delta);
      const isZero = absDelta < 0.001;
      
      if (isZero) return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-medium border border-slate-200 dark:border-slate-700">
             <Minus size={12}/> No Change
          </div>
      );
      
      const isPositive = delta > 0;
      const displayDelta = isPercentage 
        ? `${(absDelta * 100).toFixed(1)}%`
        : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(absDelta);
      
      const deltaColorClass = isPositive 
        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800' 
        : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800';
        
      return (
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${deltaColorClass}`}>
              {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {isPositive ? '+' : '-'}{displayDelta}
          </div>
      );
  };

  if (isComparison) {
      return (
        <div className={`p-5 rounded-xl border shadow-sm flex flex-col h-full ${containerClass}`}>
            <div className="mb-4">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{title}</span>
            </div>
            
            <div className="flex items-end justify-between gap-2 mb-4">
                 <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase mb-0.5">Base Case</span>
                    <span className="text-lg font-bold text-slate-600 dark:text-slate-400">{value}</span>
                 </div>
                 
                 <div className="mb-1.5 text-slate-300 dark:text-slate-600">
                    <ArrowRight size={16} strokeWidth={2.5} />
                 </div>

                 <div className="flex flex-col items-end">
                    <span className="text-[10px] font-bold text-orange-500 dark:text-orange-400 uppercase mb-0.5">Scenario B</span>
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">{scenarioValue}</span>
                 </div>
            </div>
            
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between mt-auto">
                <span className="text-xs text-slate-400 font-medium">Net Impact</span>
                {renderDelta()}
            </div>
        </div>
      );
  }

  // Original Single Layout
  return (
    <div className={`p-5 rounded-xl border shadow-sm flex flex-col justify-between h-full transition-colors duration-200 ${containerClass}`}>
      <div className="flex justify-between items-start">
        <span className="text-xs font-bold opacity-80 uppercase tracking-wider">{title}</span>
      </div>
      
      <div className="mt-3">
        <div className="flex items-baseline gap-x-2">
            <span className="text-3xl font-bold tracking-tight">{value}</span>
        </div>
      </div>
      
      {subtext && <p className="mt-2 text-xs opacity-75 leading-relaxed">{subtext}</p>}
    </div>
  );
};
