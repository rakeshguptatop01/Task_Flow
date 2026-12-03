import React, { useState } from 'react';
import { X, Calendar, ArrowRight } from 'lucide-react';
import { TaskItem } from '../types/task';
import {
  addDaysISO,
  formatShortDate,
  nextMonthISO,
  nextWeekISO,
  todayISO,
} from '../utils/date';

interface RescheduleModalProps {
  task: TaskItem | null;
  onClose: () => void;
  onConfirm: (task: TaskItem, newDateISO: string, remarks: string) => void;
}

export const RescheduleModal: React.FC<RescheduleModalProps> = ({
  task,
  onClose,
  onConfirm,
}) => {
  const [selectedDate, setSelectedDate] = useState(
    task?.scheduledDate || todayISO()
  );
  const [remarks, setRemarks] = useState(task?.remarks || '');

  if (!task) return null;

  const presets = [
    { label: 'Today', sub: formatShortDate(todayISO()), value: todayISO() },
    { label: 'Tomorrow', sub: formatShortDate(addDaysISO(1)), value: addDaysISO(1) },
    { label: 'Next Week', sub: formatShortDate(nextWeekISO()), value: nextWeekISO() },
    { label: 'Next Month', sub: formatShortDate(nextMonthISO()), value: nextMonthISO() },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-xl border border-[#ebebeb] shadow-xl p-5 space-y-4 max-h-[90vh] overflow-y-auto overscroll-contain">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#171717]">
              Reschedule Task
            </h3>
            <p className="text-xs text-[#4d4d4d] mt-0.5 line-clamp-2">{task.task}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-[#888888] hover:text-[#171717] hover:bg-[#f5f5f5]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="grid grid-cols-2 gap-2">
          {presets.map((p) => {
            const active = selectedDate === p.value;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => setSelectedDate(p.value)}
                className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                  active
                    ? 'border-[#171717] bg-[#171717] text-white'
                    : 'border-[#ebebeb] bg-[#fafafa] text-[#171717] hover:border-[#a1a1a1]'
                }`}
              >
                <div className="text-xs font-semibold">{p.label}</div>
                <div
                  className={`text-[11px] font-mono-tech mt-0.5 ${
                    active ? 'text-white/75' : 'text-[#888888]'
                  }`}
                >
                  {p.sub}
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Date Picker */}
        <div>
          <label className="block text-xs font-medium text-[#4d4d4d] mb-1">
            Or pick any custom date
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm font-mono-tech bg-white border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#171717]"
            />
          </div>
        </div>

        {/* Optional Remarks */}
        <div>
          <label className="block text-xs font-medium text-[#4d4d4d] mb-1">
            Remarks (optional)
          </label>
          <input
            type="text"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Reason or note for rescheduling..."
            className="w-full px-3 py-2 text-sm bg-white border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#171717]"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#ebebeb] text-xs font-medium text-[#4d4d4d] hover:bg-[#fafafa]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(task, selectedDate, remarks)}
            disabled={!selectedDate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#171717] text-white text-xs font-medium hover:bg-[#333333] disabled:opacity-40"
          >
            <span>Assign Date</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
