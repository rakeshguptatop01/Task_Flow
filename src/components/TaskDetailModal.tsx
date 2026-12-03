import React, { useEffect, useRef, useState } from 'react';
import { X, Trash2, Calendar, ExternalLink, ChevronDown, Check } from 'lucide-react';
import {
  DELEGATION_FORM_URL,
  ENTRY_CATEGORIES,
  TaskCategory,
  TaskItem,
  TaskPriority,
} from '../types/task';
import { formatNotedTimestamp, todayISO } from '../utils/date';

interface TaskDetailModalProps {
  task: TaskItem | null;
  onClose: () => void;
  onSave: (updated: TaskItem) => void;
  onDelete: (task: TaskItem) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  task,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState(task?.task || '');
  const [category, setCategory] = useState<TaskCategory>(
    task?.category || 'Quick Capture'
  );
  const [scheduledDate, setScheduledDate] = useState(task?.scheduledDate || '');
  const [showSchedulePicker, setShowSchedulePicker] = useState(
    Boolean(task?.scheduledDate)
  );
  const [delegatedTo, setDelegatedTo] = useState(task?.delegatedTo || '');
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority || 'Medium'
  );
  const [remarks, setRemarks] = useState(task?.remarks || '');
  const [catOpen, setCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) {
        setCatOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  if (!task) return null;

  const isDelegationOrWaiting =
    category === 'Delegation' || category === 'Waiting List';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    onSave({
      ...task,
      task: title.trim(),
      category,
      scheduledDate: showSchedulePicker ? scheduledDate : '',
      delegatedTo: isDelegationOrWaiting ? delegatedTo.trim() : '',
      priority,
      remarks: remarks.trim(),
      updatedAt: now,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-xl border border-[#ebebeb] shadow-xl p-5 space-y-4 max-h-[90vh] overflow-y-auto overscroll-contain"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#171717]">Edit Task</h3>
            <p className="text-[11px] font-mono-tech text-[#888888]">
              Noted: {formatNotedTimestamp(task.notedOn)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#888888] hover:text-[#171717] hover:bg-[#f5f5f5]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4d4d4d] mb-1">
            Task Description
          </label>
          <textarea
            rows={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#171717]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="relative" ref={catRef}>
            <label className="block text-xs font-medium text-[#4d4d4d] mb-1">
              Category
            </label>
            <button
              type="button"
              onClick={() => setCatOpen((o) => !o)}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium bg-[#fafafa] hover:bg-[#f0f0f0] border border-[#ebebeb] rounded-full text-[#171717] transition-colors"
            >
              <span className="truncate">{category}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#888888] shrink-0 transition-transform ${
                  catOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {catOpen && (
              <div className="absolute left-0 mt-1.5 w-full min-w-[175px] bg-white border border-[#ebebeb] rounded-2xl shadow-xl p-1.5 z-50">
                {ENTRY_CATEGORIES.map((c) => {
                  const selected = category === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setCategory(c);
                        setCatOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                        selected
                          ? 'bg-[#171717] text-white'
                          : 'text-[#4d4d4d] hover:bg-[#f5f5f5] hover:text-[#171717]'
                      }`}
                    >
                      <span>{c}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4d4d4d] mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full px-3 py-2 text-xs font-medium bg-[#fafafa] border border-[#ebebeb] rounded-full focus:outline-none focus:border-[#171717]"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>

        {/* Context-aware: Only show Delegated / Waiting On for Delegation or Waiting List */}
        {isDelegationOrWaiting && (
          <div className="p-3 rounded-lg bg-[#fafafa] border border-[#ebebeb] space-y-2.5">
            <div>
              <label className="block text-xs font-medium text-[#4d4d4d] mb-1">
                {category === 'Delegation' ? 'Delegate To (Person)' : 'Waiting On'}
              </label>
              <input
                type="text"
                value={delegatedTo}
                onChange={(e) => setDelegatedTo(e.target.value)}
                placeholder="Enter person or team name..."
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#171717]"
              />
            </div>

            {category === 'Delegation' && (
              <a
                href={DELEGATION_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#d3e5ff]/60 border border-[#0070f3]/30 text-[#0761d1] text-xs font-medium hover:bg-[#d3e5ff] transition-colors"
              >
                <span>Open Delegation Google Form</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Context-aware: Scheduled Date (expanded only if scheduled or user clicks to assign) */}
        {showSchedulePicker ? (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-[#4d4d4d]">
                Scheduled Date
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowSchedulePicker(false);
                  setScheduledDate('');
                }}
                className="text-[11px] text-[#888888] hover:text-[#171717]"
              >
                Remove date
              </button>
            </div>
            <input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-mono-tech bg-white border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#171717]"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setShowSchedulePicker(true);
              if (!scheduledDate) setScheduledDate(todayISO());
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0070f3] hover:underline"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>+ Assign a scheduled date</span>
          </button>
        )}

        <div>
          <label className="block text-xs font-medium text-[#4d4d4d] mb-1">
            Remarks / Notes
          </label>
          <textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Add follow-up notes or remarks..."
            className="w-full px-3 py-2 text-sm border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#171717]"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#ebebeb]">
          <button
            type="button"
            onClick={() => {
              onDelete(task);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#c50000] hover:bg-[#f7d4d6]/50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#ebebeb] text-xs font-medium text-[#4d4d4d] hover:bg-[#fafafa]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#171717] text-white text-xs font-medium hover:bg-[#333333]"
            >
              Save Changes
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
