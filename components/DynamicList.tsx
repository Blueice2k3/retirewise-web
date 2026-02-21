
import React, { useState } from 'react';
import { Plus, Trash2, Calendar, DollarSign, Percent, XCircle } from 'lucide-react';
import { CashFlowEvent } from '../types';

interface DynamicListProps {
  title: string;
  events: CashFlowEvent[];
  type: 'expense' | 'income';
  onUpdate: (events: CashFlowEvent[]) => void;
}

export const DynamicList: React.FC<DynamicListProps> = ({ title, events, type, onUpdate }) => {
  const filteredEvents = events.filter(e => e.type === type);

  const addEvent = () => {
    const newEvent: CashFlowEvent = {
      id: Math.random().toString(36).substr(2, 9),
      name: type === 'expense' ? 'Major Purchase' : 'Other Income',
      amount: 10000,
      startAge: 65,
      type: type,
      inflationAdjusted: true,
      customInflation: 0.03, // Default to 3%
      endAge: 65 // Default to one-time
    };
    onUpdate([...events, newEvent]);
  };

  const removeEvent = (id: string) => {
    onUpdate(events.filter(e => e.id !== id));
  };

  const updateEvent = (id: string, field: keyof CashFlowEvent, value: any) => {
    onUpdate(events.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const getInputClass = (val: number) => {
      const isValid = !isNaN(val);
      if (isValid) {
          return "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-blue-500 focus:border-blue-500";
      }
      return "border-red-300 bg-red-50 dark:bg-red-900/20 text-red-900 dark:text-red-200 focus:ring-red-500 focus:border-red-500";
  };

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-4">
        <h4 className="font-bold text-sm uppercase text-slate-500 dark:text-slate-400 tracking-wider">{title}</h4>
        <button 
            onClick={addEvent}
            aria-label={`Add new ${type}`}
            className="flex items-center gap-1 text-xs font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors border border-blue-200 dark:border-blue-800"
        >
            <Plus size={12} strokeWidth={3} /> ADD NEW
        </button>
      </div>
      
      <div className="space-y-3">
        {filteredEvents.length === 0 && (
            <div className="p-6 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                <p className="text-sm text-slate-400 dark:text-slate-600 italic">No custom {type}s added.</p>
            </div>
        )}
        {filteredEvents.map(evt => (
          <div key={evt.id} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50 flex flex-wrap gap-4 items-end transition-colors relative">
             {/* Check if any field is invalid to highlight the card? Optional. */}
             <div className="flex-1 min-w-[140px]">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Description</label>
                <input 
                    type="text" 
                    value={evt.name}
                    aria-label="Event Description"
                    onChange={(e) => updateEvent(evt.id, 'name', e.target.value)}
                    className="w-full text-sm border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded focus:ring-blue-500 focus:border-blue-500 px-2 py-1.5 border"
                />
             </div>
             <div className="w-24">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Amount</label>
                <div className="relative">
                    <input 
                        type="number" 
                        value={evt.amount}
                        aria-label="Event Amount"
                        onChange={(e) => updateEvent(evt.id, 'amount', parseFloat(e.target.value))}
                        className={`w-full text-sm rounded px-2 py-1.5 border ${getInputClass(evt.amount)}`}
                    />
                </div>
             </div>
             <div className="w-20">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Infl. Rate</label>
                <div className="relative">
                    <input 
                        type="number"
                        step="0.001" 
                        value={(evt.customInflation !== undefined ? evt.customInflation * 100 : 3)}
                        aria-label="Inflation Rate"
                        onChange={(e) => updateEvent(evt.id, 'customInflation', parseFloat(e.target.value) / 100)}
                        className={`w-full text-sm rounded pl-2 pr-5 py-1.5 border ${getInputClass(evt.customInflation ?? 0.03)}`}
                    />
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
                        <Percent size={10} className="text-slate-400" />
                    </div>
                </div>
             </div>
             <div className="w-16">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Start</label>
                <input 
                    type="number" 
                    value={evt.startAge}
                    aria-label="Start Age"
                    onChange={(e) => updateEvent(evt.id, 'startAge', parseFloat(e.target.value))}
                    className={`w-full text-sm rounded px-2 py-1.5 border ${getInputClass(evt.startAge)}`}
                />
             </div>
             <div className="w-16">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">End</label>
                <input 
                    type="number" 
                    value={evt.endAge || evt.startAge}
                    aria-label="End Age"
                    onChange={(e) => updateEvent(evt.id, 'endAge', parseFloat(e.target.value))}
                    className={`w-full text-sm rounded px-2 py-1.5 border ${getInputClass(evt.endAge || evt.startAge)}`}
                />
             </div>
             
             <button 
                onClick={() => removeEvent(evt.id)}
                className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                title="Remove"
                aria-label="Remove event"
             >
                <Trash2 size={16} />
             </button>
          </div>
        ))}
      </div>
    </div>
  );
};
