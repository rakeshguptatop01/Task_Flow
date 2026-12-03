import React, { useEffect, useRef, useState } from 'react';
import { Plus, Calendar, ChevronDown, Check } from 'lucide-react';
import { ENTRY_CATEGORIES, TaskCategory } from '../types/task';
import { todayISO } from '../utils/date';

interface QuickCaptureBarProps {
  defaultCategory?: TaskCategory;
  defaultScheduleToday?: boolean;
  onAddTask: (payload: {
    task: string;
    category: TaskCategory;
    scheduledDate?: string;
  }) => void;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

const CATEGORY_DOT: Record<Exclude<TaskCategory, 'Scheduled'>, string> = {
  'Quick Capture': 'bg-[#171717]',
  'To-be Schedule': 'bg-[#f5a623]',
  'Waiting List': 'bg-[#7928ca]',
  'Some Day': 'bg-[#888888]',
  'Delegation': 'bg-[#0070f3]',
};

export const QuickCaptureBar: React.FC<QuickCaptureBarProps> = ({
  defaultCategory = 'Quick Capture',
  defaultScheduleToday = false,
  onAddTask,
  inputRef,
}) => {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<Exclude<TaskCategory, 'Scheduled'>>(
    defaultCategory === 'Scheduled' ? 'Quick Capture' : defaultCategory
  );
  const [scheduleToday, setScheduleToday] = useState(defaultScheduleToday);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const localTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    resizeTextarea(localTextareaRef.current);
  }, []);

  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(44, Math.min(el.scrollHeight, 120))}px`;
  };

  const submitTask = () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const effectiveCategory: TaskCategory =
      scheduleToday &&
      (category === 'Quick Capture' || category === 'To-be Schedule')
        ? 'Scheduled'
        : category;

    onAddTask({
      task: trimmed,
      category: effectiveCategory,
      scheduledDate: scheduleToday ? todayISO() : '',
    });

    setText('');
    setScheduleToday(defaultScheduleToday);
    if (localTextareaRef.current) {
      localTextareaRef.current.style.height = '44px';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitTask();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#ebebeb] rounded-xl p-2 sm:p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus-within:border-[#171717] transition-colors"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="flex-1 flex items-start gap-2 min-w-0">
          <span className="mt-0.5 w-6 h-6 rounded-full bg-[#f5f5f5] text-[#171717] flex items-center justify-center shrink-0">
            <Plus className="w-3.5 h-3.5" />
          </span>
          <textarea
            ref={(el) => {
              localTextareaRef.current = el;
              if (inputRef) inputRef.current = el;
            }}
            rows={2}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              resizeTextarea(e.target);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submitTask();
              }
            }}
            placeholder="Type a task, select category, and press Enter..."
            className="w-full min-h-[44px] resize-none overflow-y-auto bg-transparent text-[13px] sm:text-sm text-[#171717] placeholder:text-[#888888] focus:outline-none py-1 leading-snug break-words"
          />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-1 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-[#ebebeb] w-full sm:w-auto min-w-0">
          <div className="flex items-center gap-1 min-w-0">
            {/* Custom Smooth Curved Category Dropdown */}
            <div className="relative min-w-0" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                className="inline-flex items-center gap-1 text-[11px] font-medium bg-[#fafafa] hover:bg-[#f0f0f0] border border-[#ebebeb] rounded-full px-2.5 py-1.5 text-[#171717] transition-colors whitespace-nowrap"
                aria-expanded={dropdownOpen}
                aria-label="Select task category"
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${CATEGORY_DOT[category]}`} />
                <span>{category}</span>
                <ChevronDown
                  className={`w-3 h-3 text-[#888888] shrink-0 transition-transform ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute left-0 mt-1.5 w-48 bg-white border border-[#ebebeb] rounded-2xl shadow-xl p-1.5 z-40">
                  {ENTRY_CATEGORIES.map((cat) => {
                    const isSelected = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setCategory(cat);
                          setDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                          isSelected
                            ? 'bg-[#171717] text-white'
                            : 'text-[#4d4d4d] hover:bg-[#f5f5f5] hover:text-[#171717]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isSelected ? 'bg-white' : CATEGORY_DOT[cat]
                            }`}
                          />
                          {cat}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setScheduleToday((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                scheduleToday
                  ? 'bg-[#0070f3] text-white border-[#0070f3]'
                  : 'bg-white text-[#4d4d4d] border-[#ebebeb] hover:bg-[#fafafa]'
              }`}
              title="Schedule for Today"
            >
              <Calendar className="w-3 h-3" />
              <span>Today</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={!text.trim()}
            className="px-3 py-1.5 rounded-full bg-[#171717] text-white text-[11px] font-medium hover:bg-[#333333] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            Add
          </button>
        </div>
      </div>
    </form>
  );
};
