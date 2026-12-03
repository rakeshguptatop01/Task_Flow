import React from 'react';
import { TaskCategory, TaskPriority } from '../types/task';

const CATEGORY_STYLES: Record<TaskCategory, string> = {
  'Quick Capture': 'bg-[#f5f5f5] text-[#171717] border-[#ebebeb]',
  'To-be Schedule': 'bg-[#ffefcf] text-[#ab570a] border-[#f5a623]/30',
  'Waiting List': 'bg-[#d8ccf1]/60 text-[#4c2889] border-[#7928ca]/25',
  'Some Day': 'bg-[#fafafa] text-[#4d4d4d] border-[#ebebeb]',
  'Delegation': 'bg-[#d3e5ff]/70 text-[#0761d1] border-[#0070f3]/25',
  'Scheduled': 'bg-[#aaffec]/50 text-[#0e6251] border-[#29bc9b]/35',
};

export const CategoryBadge: React.FC<{
  category: TaskCategory;
  compact?: boolean;
}> = ({ category, compact = false }) => {
  const isLong = category === 'To-be Schedule' || category === 'Quick Capture';
  return (
    <span
      className={`inline-flex items-center rounded-full font-medium border whitespace-nowrap ${
        compact
          ? isLong
            ? 'px-1.5 py-0.5 text-[9px]'
            : 'px-1.5 py-0.5 text-[10px]'
          : 'px-2 py-0.5 text-[11px]'
      } ${CATEGORY_STYLES[category] || CATEGORY_STYLES['Quick Capture']}`}
    >
      {category}
    </span>
  );
};

export const PriorityDot: React.FC<{ priority: TaskPriority }> = ({ priority }) => {
  const color =
    priority === 'High'
      ? 'bg-[#ee0000]'
      : priority === 'Medium'
      ? 'bg-[#f5a623]'
      : 'bg-[#a1a1a1]';
  return (
    <span
      title={`Priority: ${priority}`}
      className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${color}`}
    />
  );
};
