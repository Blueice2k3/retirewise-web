import React from 'react';
import { Info } from 'lucide-react';

interface HoverTipProps {
  text: string;
  size?: number;
  /** Where the tip opens relative to the icon. */
  placement?: 'above' | 'below';
  /** Which edge of the tip lines up with the icon. */
  align?: 'left' | 'right';
  className?: string;
}

/** An info icon that shows a short explanation on hover or keyboard focus. */
export const HoverTip: React.FC<HoverTipProps> = ({ text, size = 14, placement = 'above', align = 'left', className = 'text-slate-400' }) => (
  <span className="relative inline-flex group/tip" tabIndex={0} aria-label={text}>
    <Info size={size} className={className} aria-hidden="true" />
    <span
      role="tooltip"
      className={`absolute ${placement === 'above' ? 'bottom-full mb-2' : 'top-full mt-2'} ${align === 'left' ? 'left-0' : 'right-0'} w-64 bg-slate-900 text-white text-xs text-left p-3 rounded shadow-xl font-normal normal-case tracking-normal whitespace-normal hidden group-hover/tip:block group-focus/tip:block z-50 pointer-events-none`}
    >
      {text}
    </span>
  </span>
);
