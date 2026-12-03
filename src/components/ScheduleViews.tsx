import React, { useState } from 'react';
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  AlertTriangle,
  Pencil,
  CheckCircle2,
  RotateCcw,
  MessageSquare,
} from 'lucide-react';
import { ENTRY_CATEGORIES, TaskCategory, TaskItem } from '../types/task';
import {
  formatShortDate,
  getWeekDates,
  isOverdue,
  isToday,
  todayISO,
} from '../utils/date';
import { CategoryBadge } from './CategoryBadge';

interface DailyScheduleProps {
  tasks: TaskItem[];
  onToggleDone: (task: TaskItem) => void;
  onReschedule: (task: TaskItem) => void;
  onEdit: (task: TaskItem) => void;
}

export const DailyScheduleView: React.FC<DailyScheduleProps> = ({
  tasks,
  onToggleDone,
  onReschedule,
  onEdit,
}) => {
  const today = todayISO();
  const overdueTasks = tasks.filter((t) => isOverdue(t.scheduledDate, t.status));
  const todayPending = tasks.filter(
    (t) => t.status === 'Pending' && isToday(t.scheduledDate)
  );
  const todayDone = tasks.filter(
    (t) => t.status === 'Done' && isToday(t.scheduledDate)
  );

  const renderTaskRow = (item: TaskItem, badge?: React.ReactNode) => {
    const isDone = item.status === 'Done';
    return (
      <div
        key={item.id}
        className={`p-3.5 space-y-2 hover:bg-[#fafafa] transition-colors ${
          isDone ? 'opacity-60' : ''
        }`}
      >
        <div className="min-w-0">
          <p
            onClick={() => onEdit(item)}
            className={`text-sm font-medium cursor-pointer leading-snug break-words [overflow-wrap:anywhere] ${
              isDone ? 'line-through text-[#888888]' : 'text-[#171717]'
            }`}
          >
            {item.task}
          </p>
          {item.remarks && (
            <div className="mt-1.5 flex items-start gap-1.5 bg-[#fafafa] border border-[#ebebeb] rounded-md px-2 py-1 text-[11px] text-[#4d4d4d] min-w-0">
              <MessageSquare className="w-3 h-3 text-[#888888] shrink-0 mt-0.5" />
              <span className="break-words [overflow-wrap:anywhere] min-w-0 flex-1">{item.remarks}</span>
            </div>
          )}
        </div>

        {badge && <div className="flex items-center gap-1">{badge}</div>}

        <div className="flex items-center justify-between gap-1">
          <div className="min-w-0">
            <CategoryBadge category={item.category} compact />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onToggleDone(item)}
              className={`inline-flex items-center gap-0.5 px-2 py-1 rounded-md border text-[10px] font-medium whitespace-nowrap ${
                isDone
                  ? 'border-[#ebebeb] bg-[#fafafa] text-[#4d4d4d]'
                  : 'border-[#29bc9b]/40 bg-[#aaffec]/35 text-[#0e6251]'
              }`}
            >
              {isDone ? (
                <>
                  <RotateCcw className="w-3 h-3" />
                  Undo
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3 h-3" />
                  Done
                </>
              )}
            </button>
            <button
              onClick={() => onReschedule(item)}
              className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md border border-[#ebebeb] bg-white text-[10px] font-medium text-[#171717] hover:border-[#171717] whitespace-nowrap"
              title="Reschedule"
            >
              <CalendarClock className="w-3 h-3 text-[#0070f3]" />
              <span>Reschedule</span>
            </button>
            <button
              onClick={() => onEdit(item)}
              className="p-1 rounded-md border border-[#ebebeb] bg-white text-[#4d4d4d] hover:text-[#171717]"
              title="Edit / Add Remarks"
            >
              <Pencil className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Overdue Section */}
      {overdueTasks.length > 0 && (
        <div className="bg-white border border-[#ee0000]/30 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-[#f7d4d6]/40 border-b border-[#ee0000]/20 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#c50000] text-xs font-semibold uppercase tracking-wider font-mono-tech">
              <AlertTriangle className="w-4 h-4" />
              Overdue ({overdueTasks.length})
            </div>
          </div>
          <div className="divide-y divide-[#ebebeb]">
            {overdueTasks.map((t) =>
              renderTaskRow(
                t,
                <span className="text-[10px] font-mono-tech px-1.5 py-0.5 rounded bg-[#f7d4d6] text-[#c50000]">
                  Due {formatShortDate(t.scheduledDate)}
                </span>
              )
            )}
          </div>
        </div>
      )}

      {/* Today's Pending */}
      <div className="bg-white border border-[#ebebeb] rounded-xl overflow-hidden">
        <div className="px-4 py-3 bg-[#fafafa] border-b border-[#ebebeb] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#171717]">
              Today&apos;s Pending Tasks
            </h2>
            <p className="text-xs font-mono-tech text-[#888888]">{formatShortDate(today)}</p>
          </div>
          <span className="text-xs font-mono-tech px-2 py-0.5 rounded-full bg-[#d3e5ff] text-[#0761d1] font-medium">
            {todayPending.length} pending
          </span>
        </div>
        {todayPending.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#888888]">
            All clear for today! Schedule tasks from Quick Capture or To-be Schedule.
          </div>
        ) : (
          <div className="divide-y divide-[#ebebeb]">
            {todayPending.map((t) => renderTaskRow(t))}
          </div>
        )}
      </div>

      {/* Today's Completed */}
      {todayDone.length > 0 && (
        <div className="bg-white border border-[#ebebeb] rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-[#fafafa] border-b border-[#ebebeb] text-xs font-semibold text-[#4d4d4d]">
            Completed Today ({todayDone.length})
          </div>
          <div className="divide-y divide-[#ebebeb]">
            {todayDone.map((t) => renderTaskRow(t))}
          </div>
        </div>
      )}
    </div>
  );
};

interface WeeklyScheduleProps {
  tasks: TaskItem[];
  onToggleDone: (task: TaskItem) => void;
  onReschedule: (task: TaskItem) => void;
  onEdit: (task: TaskItem) => void;
  onQuickAddForDate: (
    dateISO: string,
    taskText: string,
    category?: TaskCategory
  ) => void;
}

export const WeeklyScheduleView: React.FC<WeeklyScheduleProps> = ({
  tasks,
  onToggleDone,
  onReschedule,
  onEdit,
  onQuickAddForDate,
}) => {
  const [weekOffset, setWeekOffset] = useState(0);
  const [addingForDate, setAddingForDate] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [draftCategory, setDraftCategory] = useState<Exclude<TaskCategory, 'Scheduled'>>(
    'Quick Capture'
  );

  const weekDays = getWeekDates(weekOffset);

  const handleAdd = (e: React.FormEvent, dateISO: string) => {
    e.preventDefault();
    if (!draftText.trim()) return;
    onQuickAddForDate(dateISO, draftText.trim(), draftCategory);
    setDraftText('');
    setAddingForDate(null);
  };

  return (
    <div className="space-y-4">
      {/* Week Switcher */}
      <div className="bg-white border border-[#ebebeb] rounded-xl px-4 py-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[#171717]">Weekly Schedule</h2>
          <p className="text-xs font-mono-tech text-[#888888]">
            {weekDays[0].label} — {weekDays[6].label}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setWeekOffset((w) => w - 1)}
            className="p-1.5 rounded-lg border border-[#ebebeb] hover:bg-[#fafafa]"
            aria-label="Previous week"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setWeekOffset(0)}
            className="px-2.5 py-1 rounded-lg border border-[#ebebeb] text-xs font-medium hover:bg-[#fafafa]"
          >
            This Week
          </button>
          <button
            onClick={() => setWeekOffset((w) => w + 1)}
            className="p-1.5 rounded-lg border border-[#ebebeb] hover:bg-[#fafafa]"
            aria-label="Next week"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Date-wise Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {weekDays.map((day) => {
          const dayTasks = tasks.filter((t) => t.scheduledDate === day.dateISO);
          const pendingCount = dayTasks.filter((t) => t.status === 'Pending').length;
          const isAdding = addingForDate === day.dateISO;

          return (
            <div
              key={day.dateISO}
              className={`bg-white rounded-xl border flex flex-col overflow-hidden ${
                day.isToday ? 'border-[#0070f3] ring-1 ring-[#0070f3]/20' : 'border-[#ebebeb]'
              }`}
            >
              <div
                className={`px-3.5 py-2.5 border-b flex items-center justify-between ${
                  day.isToday
                    ? 'bg-[#d3e5ff]/40 border-[#0070f3]/20'
                    : 'bg-[#fafafa] border-[#ebebeb]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#171717]">
                    {day.dayName}
                  </span>
                  <span className="text-xs font-mono-tech text-[#4d4d4d]">
                    {day.label}
                  </span>
                  {day.isToday && (
                    <span className="text-[10px] font-mono-tech uppercase px-1.5 py-0.5 rounded bg-[#0070f3] text-white">
                      Today
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono-tech text-[#888888]">
                    {pendingCount} due
                  </span>
                  <button
                    onClick={() => {
                      setAddingForDate(isAdding ? null : day.dateISO);
                      setDraftText('');
                    }}
                    className={`p-1 rounded-md border transition-colors ${
                      isAdding
                        ? 'bg-[#171717] text-white border-[#171717]'
                        : 'border-transparent hover:bg-white hover:border-[#ebebeb] text-[#4d4d4d]'
                    }`}
                    title={isAdding ? 'Close' : 'Add task to this day'}
                    aria-label={isAdding ? 'Close inline add' : 'Add task to this day'}
                  >
                    {isAdding ? (
                      <X className="w-3.5 h-3.5" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {isAdding && (
                <form
                  onSubmit={(e) => handleAdd(e, day.dateISO)}
                  className="p-2.5 border-b border-[#ebebeb] bg-[#fafafa] space-y-1.5"
                >
                  <div className="flex gap-1.5">
                    <input
                      autoFocus
                      type="text"
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      placeholder={`Task for ${day.dayName}...`}
                      className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border border-[#ebebeb] bg-white focus:outline-none focus:border-[#171717]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-[#171717] text-white text-xs font-medium"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-[#888888]">Category:</span>
                    <select
                      value={draftCategory}
                      onChange={(e) =>
                        setDraftCategory(
                          e.target.value as Exclude<TaskCategory, 'Scheduled'>
                        )
                      }
                      className="text-[11px] font-medium bg-white border border-[#ebebeb] rounded-md px-2 py-0.5 text-[#171717] focus:outline-none"
                    >
                      {ENTRY_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </form>
              )}

              <div className="flex-1 divide-y divide-[#ebebeb]">
                {dayTasks.length === 0 ? (
                  <div className="py-6 px-3 text-center text-xs text-[#888888]">
                    No tasks scheduled
                  </div>
                ) : (
                  dayTasks.map((item) => {
                    const isDone = item.status === 'Done';
                    return (
                      <div
                        key={item.id}
                        className={`p-3 space-y-2 ${isDone ? 'opacity-55' : ''}`}
                      >
                        <div className="min-w-0">
                          <p
                            onClick={() => onEdit(item)}
                            className={`text-[13px] font-medium cursor-pointer leading-snug break-words [overflow-wrap:anywhere] ${
                              isDone ? 'line-through text-[#888888]' : 'text-[#171717]'
                            }`}
                          >
                            {item.task}
                          </p>
                          {item.remarks && (
                            <div className="mt-1 flex items-start gap-1 bg-[#fafafa] border border-[#ebebeb] rounded px-1.5 py-0.5 text-[10px] text-[#4d4d4d] min-w-0">
                              <MessageSquare className="w-2.5 h-2.5 text-[#888888] shrink-0 mt-0.5" />
                              <span className="break-words [overflow-wrap:anywhere] min-w-0 flex-1">{item.remarks}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <CategoryBadge category={item.category} compact />

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => onToggleDone(item)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-medium ${
                                isDone
                                  ? 'border-[#ebebeb] bg-[#fafafa] text-[#4d4d4d]'
                                  : 'border-[#29bc9b]/40 bg-[#aaffec]/35 text-[#0e6251]'
                              }`}
                              title={isDone ? 'Undo' : 'Mark Done'}
                            >
                              {isDone ? (
                                <RotateCcw className="w-2.5 h-2.5" />
                              ) : (
                                <CheckCircle2 className="w-2.5 h-2.5" />
                              )}
                              <span>{isDone ? 'Undo' : 'Done'}</span>
                            </button>
                            <button
                              onClick={() => onReschedule(item)}
                              className="p-1.5 rounded-md border border-[#ebebeb] text-[#4d4d4d] hover:text-[#0070f3] hover:border-[#0070f3]/40"
                              title="Reschedule"
                            >
                              <CalendarClock className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => onEdit(item)}
                              className="p-1.5 rounded-md border border-[#ebebeb] text-[#4d4d4d] hover:text-[#171717]"
                              title="Edit / Add Remarks"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
