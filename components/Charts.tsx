
import React from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, Line
} from 'recharts';
import { YearlyResult } from '../types';

interface ChartsProps {
  data: YearlyResult[];
  scenarioData?: YearlyResult[]; // Optional comparison data
  isDarkMode?: boolean;
}

const formatCurrency = (val: number) => {
  if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
  if (val >= 1000) return `$${(val / 1000).toFixed(0)}k`;
  return `$${val}`;
};

export const PortfolioChart: React.FC<ChartsProps> = ({ data, scenarioData, isDarkMode = false }) => {
  // Merge data for display if comparison exists
  const displayData = data.map((d, i) => {
      if (!scenarioData || !scenarioData[i]) return d;
      return {
          ...d,
          scenarioTotal: scenarioData[i].portfolioEnd
      };
  });

  const gridColor = isDarkMode ? "#334155" : "#e2e8f0";
  const textColor = isDarkMode ? "#94a3b8" : "#64748b";
  const tooltipBg = isDarkMode ? "#1e293b" : "#ffffff";
  const tooltipBorder = isDarkMode ? "#334155" : "#e2e8f0";

  return (
    <div className="h-96 w-full bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 transition-colors duration-200">
      <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4">
        {scenarioData ? "Projected Balances (Base vs Scenario)" : "Projected Balances"}
      </h3>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={displayData} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
          <defs>
            <linearGradient id="colorPreTax" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorBrokerage" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorRoth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorCash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
          <XAxis dataKey="age" stroke={textColor} fontSize={12} tickLine={false} axisLine={false} />
          <YAxis stroke={textColor} fontSize={12} tickFormatter={formatCurrency} tickLine={false} axisLine={false} />
          <Tooltip 
            wrapperStyle={{ zIndex: 1000 }}
            formatter={(value: number, name: string) => [
                new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value),
                name === 'scenarioTotal' ? 'Scenario B Total' : name
            ]}
            contentStyle={{ 
              backgroundColor: tooltipBg, 
              borderRadius: '8px', 
              border: `1px solid ${tooltipBorder}`,
              color: isDarkMode ? '#f1f5f9' : '#1e293b',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
            }}
          />
          <Legend 
            iconType="circle" 
            wrapperStyle={{ fontSize: '12px', paddingTop: '20px', color: textColor }}
          />
          <Area type="monotone" dataKey="balancePreTax" stackId="1" stroke="#6366f1" fill="url(#colorPreTax)" name="Pre-Tax (Base)" />
          <Area type="monotone" dataKey="balanceBrokerage" stackId="1" stroke="#3b82f6" fill="url(#colorBrokerage)" name="Brokerage (Base)" />
          <Area type="monotone" dataKey="balanceRoth" stackId="1" stroke="#10b981" fill="url(#colorRoth)" name="Roth (Base)" />
          <Area type="monotone" dataKey="balanceCash" stackId="1" stroke="#f59e0b" fill="url(#colorCash)" name="Cash (Base)" />
          
          {scenarioData && (
               <Line 
                    type="monotone" 
                    dataKey="scenarioTotal" 
                    stroke="#f97316" 
                    strokeWidth={3} 
                    strokeDasharray="5 5" 
                    dot={false}
                    name="Scenario B Total" 
               />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export const CashFlowChart: React.FC<ChartsProps> = ({ data, scenarioData, isDarkMode = false }) => {
    // Transform data for Cash Flow (Income Sources vs Expenses)
    const cfData = data.filter((_, i) => i % 1 === 0).map((d, i) => {
        if (!scenarioData || !scenarioData[i]) return d;
        // Calculate scenario expenses to plot as line
        return {
            ...d,
            scenarioExpenses: scenarioData[i].expenses + scenarioData[i].healthcare + scenarioData[i].irmaa
        };
    });
  
    const gridColor = isDarkMode ? "#334155" : "#e2e8f0";
    const textColor = isDarkMode ? "#94a3b8" : "#64748b";
    const tooltipBg = isDarkMode ? "#1e293b" : "#ffffff";
    const tooltipBorder = isDarkMode ? "#334155" : "#e2e8f0";

    return (
      <div className="h-96 w-full bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 transition-colors duration-200">
        <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-4">
            {scenarioData ? "Cash Flow Sources vs Expenses (Base vs Scenario)" : "Cash Flow Sources vs Expenses"}
        </h3>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={cfData} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
            <XAxis dataKey="age" stroke={textColor} fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke={textColor} fontSize={12} tickFormatter={formatCurrency} tickLine={false} axisLine={false} />
            <Tooltip 
              wrapperStyle={{ zIndex: 1000 }}
              formatter={(value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)}
              contentStyle={{ 
                backgroundColor: tooltipBg, 
                borderRadius: '8px', 
                border: `1px solid ${tooltipBorder}`,
                color: isDarkMode ? '#f1f5f9' : '#1e293b',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
              }}
            />
            <Legend 
                iconType="circle" 
                wrapperStyle={{ fontSize: '11px', paddingTop: '20px', color: textColor }} 
            />
            
            {/* Guaranteed Income Stack */}
            <Bar dataKey="socialSecurity" stackId="a" fill="#8b5cf6" name="Social Security" />
            <Bar dataKey="pension" stackId="a" fill="#a78bfa" name="Pension" />
            <Bar dataKey="salary" stackId="a" fill="#c4b5fd" name="Work Income" />
            <Bar dataKey="otherIncome" stackId="a" fill="#14b8a6" name="Other Income" />
            
            {/* Withdrawal Sources Stack */}
            <Bar dataKey="withdrawalCash" stackId="a" fill="#f59e0b" name="From Cash" />
            <Bar dataKey="withdrawalBrokerage" stackId="a" fill="#3b82f6" name="From Brokerage" />
            <Bar dataKey="rmd" stackId="a" fill="#4f46e5" name="RMD (Pre-Tax)" />
            <Bar dataKey="withdrawalPreTaxExtra" stackId="a" fill="#6366f1" name="From Pre-Tax (Extra)" />
            <Bar dataKey="withdrawalRoth" stackId="a" fill="#10b981" name="From Roth" />

            {/* Roth Conversion Stack - Display on top of income */}
            <Bar dataKey="rothConversion" stackId="a" fill="#f43f5e" name="Roth Conversion" />
            
            {scenarioData && (
                <Line 
                    type="monotone"
                    dataKey="scenarioExpenses"
                    stroke="#ea580c"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                    name="Scenario B Expenses"
                />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };
