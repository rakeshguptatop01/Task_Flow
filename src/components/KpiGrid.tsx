import React from 'react';
import {
  CalendarCheck,
  AlertTriangle,
  Zap,
  Clock,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { KpiFilter, TaskItem } from '../types/task';
import { isOverdue, isToday } from '../utils/date';

interface KpiGridProps {
  tasks: TaskItem[];
  activeFilter: KpiFilter;
  onSelectFilter: (filter: KpiFilter) => void;
}

export const KpiGrid: React.FC<KpiGridProps> = ({
  tasks,
  activeFilter,
  onSelectFilter,
}) => {
  const pending = tasks.filter((t) => t.status === 'Pending');
  const todayCount = pending.filter((t) => isToday(t.scheduledDate)).length;
  const overdueCount = pending.filter((t) => isOverdue(t.scheduledDate, t.status)).length;
  const quickCount = pending.filter((t) => t.category === 'Quick Capture').length;
  const toBeScheduledCount = pending.filter(
    (t) => t.category === 'To-be Schedule' && !t.scheduledDate
  ).length;
  const waitingDelegatedCount = pending.filter(
    (t) => t.category === 'Waiting List' || t.category === 'Delegation'
  ).length;
  const doneCount = tasks.filter((t) => t.status === 'Done').length;

  const cards: {
    id: KpiFilter;
    label: string;
    count: number;
    accentBorder: string;
    iconBg: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'today',
      label: 'Today Pending',
      count: todayCount,
      accentBorder: 'border-t-[#0070f3]',
      iconBg: 'bg-[#d3e5ff]/60 text-[#0070f3]',
      icon: <CalendarCheck className="w-4 h-4" />,
    },
    {
      id: 'overdue',
      label: 'Overdue',
      count: overdueCount,
      accentBorder: 'border-t-[#ee0000]',
      iconBg: 'bg-[#f7d4d6]/70 text-[#c50000]',
      icon: <AlertTriangle className="w-4 h-4" />,
    },
    {
      id: 'Quick Capture',
      label: 'Quick Capture',
      count: quickCount,
      accentBorder: 'border-t-[#171717]',
      iconBg: 'bg-[#f5f5f5] text-[#171717]',
      icon: <Zap className="w-4 h-4" />,
    },
    {
      id: 'To-be Schedule',
      label: 'To-be Schedule',
      count: toBeScheduledCount,
      accentBorder: 'border-t-[#f5a623]',
      iconBg: 'bg-[#ffefcf] text-[#ab570a]',
      icon: <Clock className="w-4 h-4" />,
    },
    {
      id: 'waiting_delegated',
      label: 'Waiting / Delegated',
      count: waitingDelegatedCount,
      accentBorder: 'border-t-[#7928ca]',
      iconBg: 'bg-[#d8ccf1]/70 text-[#4c2889]',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'done',
      label: 'Completed',
      count: doneCount,
      accentBorder: 'border-t-[#29bc9b]',
      iconBg: 'bg-[#aaffec]/60 text-[#0e6251]',
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3">
      {cards.map((card) => {
        const isSelected = activeFilter === card.id;
        return (
          <button
            key={card.id}
            onClick={() => onSelectFilter(isSelected ? 'all' : card.id)}
            className={`text-left bg-white rounded-lg border border-[#ebebeb] border-t-2 ${
              card.accentBorder
            } p-3 sm:p-3.5 transition-all hover:shadow-sm active:scale-[0.99] ${
              isSelected ? 'ring-2 ring-[#171717] ring-offset-1' : ''
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className={`w-7 h-7 rounded-md flex items-center justify-center ${card.iconBg}`}>
                {card.icon}
              </div>
              {isSelected && (
                <span className="text-[10px] font-mono-tech uppercase px-1.5 py-0.5 rounded bg-[#171717] text-white">
                  Active
                </span>
              )}
            </div>
            <div className="text-2xl font-semibold tracking-tight text-[#171717] leading-none mb-1">
              {card.count}
            </div>
            <div className="text-xs text-[#4d4d4d] truncate">{card.label}</div>
          </button>
        );
      })}
    </div>
  );
};
