import React from 'react';
import {
  CalendarClock,
  Pencil,
  Trash2,
  Search,
  MessageSquare,
  User,
  CheckCircle2,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import { DELEGATION_FORM_URL, TaskItem } from '../types/task';
import { formatNotedTimestamp, formatShortDate, isOverdue } from '../utils/date';
import { CategoryBadge, PriorityDot } from './CategoryBadge';

interface TaskTableProps {
  title: string;
  subtitle?: string;
  showDelegateFormLink?: boolean;
  tasks: TaskItem[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onToggleDone: (task: TaskItem) => void;
  onReschedule: (task: TaskItem) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (task: TaskItem) => void;
}

export const TaskTable: React.FC<TaskTableProps> = ({
  title,
  subtitle,
  showDelegateFormLink = false,
  tasks,
  searchQuery,
  onSearchChange,
  onToggleDone,
  onReschedule,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="bg-white border border-[#ebebeb] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* Table Header Bar */}
      <div className="px-4 py-3 border-b border-[#ebebeb] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#171717]">{title}</h2>
              <span className="text-[11px] font-mono-tech px-1.5 py-0.5 rounded bg-[#f5f5f5] text-[#4d4d4d]">
                {tasks.length}
              </span>
            </div>
            {subtitle && <p className="text-xs text-[#888888] mt-0.5">{subtitle}</p>}
          </div>

          {showDelegateFormLink && (
            <a
              href={DELEGATION_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#0070f3]/30 bg-[#d3e5ff]/50 text-[#0761d1] text-[11px] font-medium hover:bg-[#d3e5ff] transition-colors whitespace-nowrap"
            >
              <span>Delegate Form</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#888888] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tasks..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#fafafa] border border-[#ebebeb] rounded-lg text-[#171717] placeholder:text-[#888888] focus:outline-none focus:bg-white focus:border-[#171717]"
            />
          </div>
        </div>
      </div>

      {/* Empty State */}
      {tasks.length === 0 ? (
        <div className="py-12 px-4 text-center">
          <p className="text-sm font-medium text-[#4d4d4d]">No tasks found</p>
          <p className="text-xs text-[#888888] mt-1">
            Use the quick capture bar above to add a task in one keystroke.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="bg-[#fafafa] border-b border-[#ebebeb] text-[11px] font-mono-tech uppercase tracking-wider text-[#888888]">
                  <th className="py-2.5 pl-4 pr-3">Task &amp; Remarks</th>
                  <th className="py-2.5 px-2 w-[112px] whitespace-nowrap">Noted</th>
                  <th className="py-2.5 px-2 w-[112px] whitespace-nowrap">Category</th>
                  <th className="py-2.5 px-2 w-[104px] whitespace-nowrap">Scheduled</th>
                  <th className="py-2.5 pl-2 pr-4 w-[235px] text-center whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebebeb]">
                {tasks.map((item) => {
                  const isDone = item.status === 'Done';
                  const overdue = isOverdue(item.scheduledDate, item.status);
                  return (
                    <tr
                      key={item.id}
                      className={`group transition-colors hover:bg-[#fafafa] ${
                        isDone ? 'opacity-60' : ''
                      }`}
                    >
                      <td className="py-3 pl-4 pr-3 align-top min-w-0">
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="flex items-center h-5 shrink-0">
                            <PriorityDot priority={item.priority} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              onClick={() => onEdit(item)}
                              className={`text-sm leading-5 font-medium cursor-pointer hover:underline break-words [overflow-wrap:anywhere] ${
                                isDone ? 'line-through text-[#888888]' : 'text-[#171717]'
                              }`}
                            >
                              {item.task}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              {item.delegatedTo && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-[#0761d1]">
                                  <User className="w-3 h-3" />
                                  {item.delegatedTo}
                                </span>
                              )}
                              {item.category === 'Delegation' && !isDone && (
                                <a
                                  href={DELEGATION_FORM_URL}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#0070f3]/30 bg-[#d3e5ff]/50 text-[#0761d1] text-[10px] font-medium hover:bg-[#d3e5ff]"
                                  title="Open Delegation Form"
                                >
                                  <span>Form</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                            </div>
                            {item.remarks && (
                              <div className="mt-1.5 flex items-start gap-1.5 bg-[#fafafa] border border-[#ebebeb] rounded-md px-2 py-1 text-[11px] text-[#4d4d4d] max-w-full min-w-0">
                                <MessageSquare className="w-3 h-3 text-[#888888] shrink-0 mt-0.5" />
                                <span className="break-words [overflow-wrap:anywhere] min-w-0 flex-1">
                                  {item.remarks}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-2 align-top whitespace-nowrap">
                        <span className="text-[11px] font-mono-tech text-[#888888]">
                          {formatNotedTimestamp(item.notedOn)}
                        </span>
                      </td>

                      <td className="py-3 px-2 align-top whitespace-nowrap">
                        <CategoryBadge category={item.category} compact />
                      </td>

                      <td className="py-3 px-2 align-top whitespace-nowrap">
                        {item.scheduledDate ? (
                          <span
                            className={`text-[11px] font-mono-tech px-1.5 py-0.5 rounded ${
                              overdue
                                ? 'bg-[#f7d4d6] text-[#c50000] font-medium'
                                : 'bg-[#f5f5f5] text-[#171717]'
                            }`}
                          >
                            {formatShortDate(item.scheduledDate)}
                          </span>
                        ) : (
                          <span className="text-xs text-[#888888]">—</span>
                        )}
                      </td>

                      <td className="py-3 pl-2 pr-4 align-top text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1">
                          <button
                            onClick={() => onToggleDone(item)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                              isDone
                                ? 'border-[#ebebeb] bg-[#fafafa] text-[#4d4d4d] hover:text-[#171717]'
                                : 'border-[#29bc9b]/40 bg-[#aaffec]/30 text-[#0e6251] hover:bg-[#aaffec]/60'
                            }`}
                            title={
                              isDone
                                ? 'Reopen task'
                                : item.category === 'Delegation'
                                ? 'Mark as Delegated'
                                : 'Mark Done'
                            }
                          >
                            {isDone ? (
                              <>
                                <RotateCcw className="w-3 h-3" />
                                <span>Undo</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Done</span>
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => onReschedule(item)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#ebebeb] bg-white text-[11px] font-medium text-[#171717] hover:border-[#171717] transition-colors"
                            title="Reschedule"
                          >
                            <CalendarClock className="w-3 h-3 text-[#0070f3]" />
                            <span>Reschedule</span>
                          </button>
                          <button
                            onClick={() => onEdit(item)}
                            className="p-1.5 rounded-md border border-[#ebebeb] bg-white text-[#4d4d4d] hover:text-[#171717] hover:border-[#171717]"
                            title="Edit / Remarks"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => onDelete(item)}
                            className="p-1.5 rounded-md border border-[#ebebeb] bg-white text-[#4d4d4d] hover:text-[#ee0000] hover:border-[#ee0000]/40"
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (Compact & Thumb-Friendly) */}
          <div className="md:hidden divide-y divide-[#ebebeb]">
            {tasks.map((item) => {
              const isDone = item.status === 'Done';
              const overdue = isOverdue(item.scheduledDate, item.status);
              return (
                <div
                  key={item.id}
                  className={`p-3.5 space-y-2 overflow-hidden ${isDone ? 'opacity-60 bg-[#fafafa]' : 'bg-white'}`}
                >
                  <div className="min-w-0 w-full" onClick={() => onEdit(item)}>
                    <div className="flex items-start gap-2 min-w-0 w-full">
                      <span className="flex items-center h-[18px] shrink-0">
                        <PriorityDot priority={item.priority} />
                      </span>
                      <p
                        className={`flex-1 min-w-0 text-[13px] font-medium leading-snug break-words [overflow-wrap:anywhere] ${
                          isDone ? 'line-through text-[#888888]' : 'text-[#171717]'
                        }`}
                      >
                        {item.task}
                      </p>
                    </div>

                    {item.remarks && (
                      <div className="mt-1.5 flex items-start gap-1.5 bg-[#fafafa] border border-[#ebebeb] rounded-md px-2 py-1 text-[11px] text-[#4d4d4d] w-full min-w-0">
                        <MessageSquare className="w-3 h-3 text-[#888888] shrink-0 mt-0.5" />
                        <span className="break-words [overflow-wrap:anywhere] min-w-0 flex-1">
                          {item.remarks}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Metadata + Single-Row Actions */}
                  <div className="flex flex-col gap-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-1 min-w-0">
                      <CategoryBadge category={item.category} compact />
                      <span className="text-[9.5px] font-mono-tech text-[#888888] whitespace-nowrap">
                        {formatNotedTimestamp(item.notedOn)}
                      </span>
                      {item.scheduledDate && (
                        <span
                          className={`text-[9.5px] font-mono-tech px-1.5 py-0.5 rounded whitespace-nowrap ${
                            overdue
                              ? 'bg-[#f7d4d6] text-[#c50000] font-medium'
                              : 'bg-[#f5f5f5] text-[#171717]'
                          }`}
                        >
                          {formatShortDate(item.scheduledDate)}
                        </span>
                      )}
                      {item.category === 'Delegation' && !isDone && (
                        <a
                          href={DELEGATION_FORM_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full border border-[#0070f3]/30 bg-[#d3e5ff]/50 text-[#0761d1] text-[9.5px] font-medium whitespace-nowrap"
                        >
                          <span>Form</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-1 flex-nowrap">
                      <button
                        onClick={() => onToggleDone(item)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium whitespace-nowrap ${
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
                            {item.category === 'Delegation' ? 'Delegated' : 'Done'}
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => onReschedule(item)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#ebebeb] bg-[#fafafa] text-[11px] font-medium text-[#171717]"
                      >
                        <CalendarClock className="w-3 h-3 text-[#0070f3]" />
                        Reschedule
                      </button>
                      <button
                        onClick={() => onEdit(item)}
                        className="p-1.5 rounded-md border border-[#ebebeb] bg-[#fafafa] text-[#4d4d4d]"
                        aria-label="Edit / Remarks"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => onDelete(item)}
                        className="p-1.5 rounded-md border border-[#ebebeb] bg-[#fafafa] text-[#4d4d4d]"
                        aria-label="Delete task"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
