import React from 'react';
import { BookOpen, Settings, Play, PieChart, SplitSquareHorizontal, Download, AlertTriangle } from 'lucide-react';

const Step: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
    <h3 className="flex items-center gap-3 font-bold text-lg text-slate-900 dark:text-white mb-3">
      <span className="text-blue-600 dark:text-blue-400">{icon}</span>{title}
    </h3>
    <div className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 space-y-2">{children}</div>
  </section>
);

export const HowToGuide: React.FC<{ onStart: () => void }> = ({ onStart }) => (
  <div className="max-w-3xl mx-auto p-4 md:p-10 space-y-6 animate-fade-in pb-20">
    <div>
      <h2 className="flex items-center gap-3 text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
        <BookOpen size={28} className="text-blue-600 dark:text-blue-400" /> How to use RetireWise
      </h2>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        RetireWise projects your savings year by year, from today through retirement, and tests how often your plan lasts.
      </p>
    </div>

    <Step icon={<Settings size={20} />} title="1. Enter your plan">
      <p>Open <strong>Configuration</strong> and work through the cards, from Personal Details down to Tax Detail. Click a card's title to open or close it.</p>
      <p>Blue labels with an info icon show a short tip when you hover over them. Wherever you don't have your own number yet, you can leave the sample value in place.</p>
    </Step>

    <Step icon={<Play size={20} />} title="2. Run the simulation">
      <p>Press <strong>Run Simulation</strong> at the bottom of the sidebar. With <strong>Enable Monte Carlo</strong> ticked (under Expenses &amp; Strategy), it runs 1,000 trials with random market returns. Without it, it runs a single projection at your average returns.</p>
      <p>Run it again whenever you change an input.</p>
    </Step>

    <Step icon={<PieChart size={20} />} title="3. Read the dashboard">
      <ul className="list-disc pl-5 space-y-1">
        <li><strong>Probability of Success:</strong> the share of trials in which your money lasts for the whole plan.</li>
        <li><strong>Median Legacy:</strong> the ending balance of the middle trial.</li>
        <li><strong>Worst 5% (Average):</strong> the average ending balance of the worst 5% of trials.</li>
        <li><strong>Ending Balance (Base):</strong> the ending balance if markets earn exactly your average returns.</li>
      </ul>
      <p>The charts show your portfolio and yearly cash flow over time, and the table at the bottom gives every year's spending, income, withdrawals, taxes and balance.</p>
    </Step>

    <Step icon={<SplitSquareHorizontal size={20} />} title="4. Compare two scenarios">
      <p>Press <strong>Enable Scenario Compare</strong> at the top of Configuration. Each input then gets a second box, marked Scenario B, where you can try a different choice, like retiring two years later. The dashboard shows both plans and the difference between them.</p>
    </Step>

    <Step icon={<Download size={20} />} title="5. Save, move or clear your plan">
      <p>Your inputs save automatically in this browser and are never sent anywhere.</p>
      <p><strong>Export</strong> downloads them as a file, and <strong>Import</strong> loads that file back, on this device or another one. <strong>Clear my data</strong> erases what this browser saved and puts the sample plan back.</p>
    </Step>

    <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-900/20 p-4 text-sm text-amber-900 dark:text-amber-200">
      <AlertTriangle size={18} className="flex-shrink-0 mt-0.5" />
      <p>RetireWise is a planning tool, not financial, tax or legal advice. Its results are estimates based on your inputs and simplified tax rules, so check major decisions with a qualified professional.</p>
    </div>

    <button onClick={onStart} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-5 rounded-lg transition-colors">
      Start entering my plan
    </button>
  </div>
);
