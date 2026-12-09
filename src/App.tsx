import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Menu,
  RefreshCw,
  LayoutDashboard,
  CalendarCheck,
  CalendarDays,
  Plus,
  Zap,
  X,
  ExternalLink,
} from 'lucide-react';
import {
  DELEGATION_FORM_URL,
  KpiFilter,
  NavView,
  SyncState,
  TaskCategory,
  TaskItem,
} from './types/task';
import {
  enqueuePendingAction,
  fetchRemoteTasks,
  flushPendingQueue,
  generateId,
  getGasUrl,
  loadLocalTasks,
  pushRemoteAction,
  RemotePayload,
  saveLocalTasks,
} from './services/taskStore';
import { formatShortDate, isOverdue, isToday } from './utils/date';
import { Sidebar } from './components/Sidebar';
import { QuickCaptureBar } from './components/QuickCaptureBar';
import { KpiGrid } from './components/KpiGrid';
import { TaskTable } from './components/TaskTable';
import { DailyScheduleView, WeeklyScheduleView } from './components/ScheduleViews';
import { RescheduleModal } from './components/RescheduleModal';
import { TaskDetailModal } from './components/TaskDetailModal';
import { SettingsModal } from './components/SettingsModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const VIEW_META: Record<NavView, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of all captured, scheduled, and pending tasks',
  },
  daily: {
    title: 'Daily Schedule',
    subtitle: "Today's pending tasks and overdue items",
  },
  weekly: {
    title: 'Weekly Schedule',
    subtitle: 'Date-wise task breakdown across the week',
  },
  'Quick Capture': {
    title: 'Quick Capture',
    subtitle: 'Rapidly noted tasks ready for review or scheduling',
  },
  'To-be Schedule': {
    title: 'To-be Schedule',
    subtitle: 'Tasks waiting to be assigned a specific date',
  },
  'Waiting List': {
    title: 'Waiting List',
    subtitle: 'Items blocked on or awaiting external response',
  },
  'Some Day': {
    title: 'Some Day',
    subtitle: 'Ideas and low-urgency tasks for later',
  },
  Delegation: {
    title: 'Delegation',
    subtitle: 'Tasks assigned to team members or vendors',
  },
  completed: {
    title: 'Completed Tasks',
    subtitle: 'Archive of finished tasks with completion timestamps',
  },
};

export function App() {
  const [tasks, setTasks] = useState<TaskItem[]>(() => loadLocalTasks());
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [kpiFilter, setKpiFilter] = useState<KpiFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState<TaskItem | null>(null);
  const [editTarget, setEditTarget] = useState<TaskItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [syncState, setSyncState] = useState<SyncState>(() =>
    getGasUrl() ? 'synced' : 'local'
  );
  const [toast, setToast] = useState<string | null>(null);

  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );

  const captureInputRef = useRef<HTMLTextAreaElement | null>(null);
  const syncInFlightRef = useRef(false);
  const pendingPushesRef = useRef(0);
  const lastSyncAtRef = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  // Persist locally on every state change
  useEffect(() => {
    saveLocalTasks(tasks);
  }, [tasks]);

  // Lock background scroll when any modal or mobile drawer is open
  useEffect(() => {
    const hasOverlay =
      !!rescheduleTarget || !!editTarget || settingsOpen || mobileMenuOpen;
    if (hasOverlay) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [rescheduleTarget, editTarget, settingsOpen, mobileMenuOpen]);

  // PWA Add-to-Home-Screen prompt listener
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
      showToast('App added to Home Screen');
    }
  };

  // Sync from Google Sheets (flushes any offline queued actions first)
  const syncFromSheets = useCallback(
    async (silentOrEvent?: boolean | unknown) => {
      const silent = silentOrEvent === true;
      const url = getGasUrl();
      if (!url) {
        setSyncState('local');
        return;
      }
      if (syncInFlightRef.current) return;
      if (silent && pendingPushesRef.current > 0) return;

      syncInFlightRef.current = true;
      if (!silent) setSyncState('syncing');
      try {
        const remaining = await flushPendingQueue(url);
        if (remaining > 0) {
          setSyncState('error');
          return;
        }
        // Re-check after await in case user triggered a local optimistic write
        if (silent && pendingPushesRef.current > 0) return;

        const remote = await fetchRemoteTasks(url);
        if (silent && pendingPushesRef.current > 0) return;

        setTasks(remote);
        lastSyncAtRef.current = Date.now();
        setSyncState('synced');
      } catch {
        setSyncState('error');
        if (!silent) {
          showToast('Offline — changes saved locally and will auto-sync');
        }
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (getGasUrl()) {
      syncFromSheets();
    }
  }, [syncFromSheets]);

  // Active-only two-way auto-sync: polls while visible & active, pauses completely when hidden/idle/offline
  useEffect(() => {
    const POLL_INTERVAL_MS = 20_000;
    const IDLE_TIMEOUT_MS = 2 * 60 * 1000;
    const MIN_RESUME_GAP_MS = 4_000;

    let lastActivityAt = Date.now();
    let wasIdle = false;
    let timerId: number | null = null;

    const isVisibleAndOnline = () =>
      document.visibilityState === 'visible' && navigator.onLine && !!getGasUrl();

    const isIdle = () => Date.now() - lastActivityAt >= IDLE_TIMEOUT_MS;

    const stopPolling = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    const startPolling = () => {
      if (timerId !== null || !isVisibleAndOnline() || isIdle()) return;
      timerId = window.setInterval(() => {
        if (!isVisibleAndOnline() || isIdle()) {
          if (isIdle()) wasIdle = true;
          stopPolling();
          return;
        }
        syncFromSheets(true);
      }, POLL_INTERVAL_MS);
    };

    const syncIfStale = () => {
      if (!isVisibleAndOnline()) return;
      if (Date.now() - lastSyncAtRef.current >= MIN_RESUME_GAP_MS) {
        syncFromSheets(true);
      }
      startPolling();
    };

    const onActivity = () => {
      lastActivityAt = Date.now();
      if (wasIdle) {
        wasIdle = false;
        syncIfStale();
      } else {
        startPolling();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        lastActivityAt = Date.now();
        wasIdle = false;
        syncIfStale();
      } else {
        stopPolling();
      }
    };

    const onFocus = () => {
      lastActivityAt = Date.now();
      wasIdle = false;
      syncIfStale();
    };

    const onOnline = () => {
      lastActivityAt = Date.now();
      wasIdle = false;
      if (getGasUrl()) {
        syncFromSheets();
        startPolling();
      }
    };

    const onOffline = () => {
      stopPolling();
    };

    startPolling();

    const activityEvents: (keyof WindowEventMap)[] = [
      'pointerdown',
      'keydown',
      'touchstart',
      'scroll',
    ];
    activityEvents.forEach((evt) =>
      window.addEventListener(evt, onActivity, { passive: true })
    );
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      stopPolling();
      activityEvents.forEach((evt) => window.removeEventListener(evt, onActivity));
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncFromSheets]);

  const backgroundPush = useCallback((payload: RemotePayload) => {
    const url = getGasUrl();
    if (!url) return;
    pendingPushesRef.current += 1;
    setSyncState('syncing');
    pushRemoteAction(url, payload)
      .then(() => {
        lastSyncAtRef.current = Date.now();
        setSyncState('synced');
      })
      .catch(() => {
        enqueuePendingAction(payload);
        setSyncState('error');
      })
      .finally(() => {
        pendingPushesRef.current = Math.max(0, pendingPushesRef.current - 1);
      });
  }, []);

  // Instant Optimistic Actions
  const handleAddTask = ({
    task,
    category,
    scheduledDate = '',
  }: {
    task: string;
    category: TaskCategory;
    scheduledDate?: string;
  }) => {
    const now = new Date().toISOString();
    const effectiveCategory: TaskCategory =
      scheduledDate && category === 'To-be Schedule' ? 'Scheduled' : category;
    const newTask: TaskItem = {
      id: generateId(),
      sNo: tasks.length + 1,
      notedOn: now,
      task,
      category: effectiveCategory,
      scheduledDate,
      delegatedTo: '',
      priority: 'Medium',
      status: 'Pending',
      doneAt: '',
      remarks: '',
      updatedAt: now,
    };

    setTasks((prev) => [newTask, ...prev]);
    backgroundPush({ action: 'create', task: newTask });
    showToast(
      scheduledDate
        ? `Scheduled for ${formatShortDate(scheduledDate)}`
        : `Saved to ${category}`
    );
  };

  const handleToggleDone = (item: TaskItem) => {
    const now = new Date().toISOString();
    const nextStatus = item.status === 'Done' ? 'Pending' : 'Done';
    const updated: TaskItem = {
      ...item,
      status: nextStatus,
      doneAt: nextStatus === 'Done' ? now : '',
      updatedAt: now,
    };
    setTasks((prev) => prev.map((t) => (t.id === item.id ? updated : t)));
    backgroundPush({ action: 'update', task: updated });
    showToast(nextStatus === 'Done' ? 'Marked Done' : 'Reopened task');
  };

  const handleRescheduleConfirm = (
    item: TaskItem,
    newDateISO: string,
    remarks: string
  ) => {
    const now = new Date().toISOString();
    const updated: TaskItem = {
      ...item,
      category: item.category === 'To-be Schedule' ? 'Scheduled' : item.category,
      scheduledDate: newDateISO,
      remarks: remarks.trim(),
      status: 'Pending',
      doneAt: '',
      updatedAt: now,
    };
    setTasks((prev) => prev.map((t) => (t.id === item.id ? updated : t)));
    setRescheduleTarget(null);
    backgroundPush({ action: 'reschedule', task: updated });
    showToast(`Rescheduled to ${formatShortDate(newDateISO)}`);
  };

  const handleSaveTask = (updated: TaskItem) => {
    const nextTask: TaskItem = {
      ...updated,
      category:
        updated.scheduledDate && updated.category === 'To-be Schedule'
          ? 'Scheduled'
          : updated.category,
    };
    setTasks((prev) => prev.map((t) => (t.id === nextTask.id ? nextTask : t)));
    setEditTarget(null);
    backgroundPush({ action: 'update', task: nextTask });
    showToast('Task updated');
  };

  const handleDeleteTask = (item: TaskItem) => {
    setTasks((prev) => prev.filter((t) => t.id !== item.id));
    backgroundPush({ action: 'delete', id: item.id });
    showToast('Task deleted');
  };

  // Filtered tasks for Table Views
  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return tasks
      .filter((t) => {
        if (activeView === 'completed') {
          if (t.status !== 'Done') return false;
        } else if (
          activeView === 'Quick Capture' ||
          activeView === 'To-be Schedule' ||
          activeView === 'Waiting List' ||
          activeView === 'Some Day' ||
          activeView === 'Delegation'
        ) {
          if (t.category !== activeView || t.status === 'Done') return false;
        } else if (activeView === 'dashboard') {
          if (kpiFilter === 'all' && t.status === 'Done') return false;
          if (kpiFilter === 'today' && !(t.status === 'Pending' && isToday(t.scheduledDate)))
            return false;
          if (kpiFilter === 'overdue' && !isOverdue(t.scheduledDate, t.status))
            return false;
          if (
            kpiFilter === 'Quick Capture' &&
            !(t.status === 'Pending' && t.category === 'Quick Capture')
          )
            return false;
          if (
            kpiFilter === 'To-be Schedule' &&
            !(
              t.status === 'Pending' &&
              t.category === 'To-be Schedule' &&
              !t.scheduledDate
            )
          )
            return false;
          if (
            kpiFilter === 'waiting_delegated' &&
            !(
              t.status === 'Pending' &&
              (t.category === 'Waiting List' || t.category === 'Delegation')
            )
          )
            return false;
          if (kpiFilter === 'done' && t.status !== 'Done') return false;
        }

        if (q) {
          const hay = `${t.task} ${t.category} ${t.remarks} ${t.delegatedTo}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.notedOn).getTime() - new Date(a.notedOn).getTime());
  }, [tasks, activeView, kpiFilter, searchQuery]);

  const defaultCaptureCategory: TaskCategory =
    activeView === 'Quick Capture' ||
    activeView === 'To-be Schedule' ||
    activeView === 'Waiting List' ||
    activeView === 'Some Day' ||
    activeView === 'Delegation'
      ? activeView
      : 'Quick Capture';

  const hasActiveFilter = kpiFilter !== 'all' || searchQuery.trim() !== '';
  const meta = VIEW_META[activeView];

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#171717] flex">
      {/* Left Sidebar (Persistent Desktop + Mobile Drawer) */}
      <Sidebar
        activeView={activeView}
        onSelectView={(v) => {
          setActiveView(v);
          setKpiFilter('all');
        }}
        tasks={tasks}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
        syncState={syncState}
        onSyncNow={syncFromSheets}
        canInstallPwa={!!installPrompt}
        onInstallPwa={handleInstallPwa}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-6">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#ebebeb] rounded-b-2xl px-3.5 sm:px-6 h-14 flex items-center justify-between gap-2 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1 rounded-lg text-[#171717] hover:bg-[#f5f5f5] shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[15px] sm:text-lg font-semibold tracking-tight text-[#171717] whitespace-nowrap">
                {meta.title}
              </h1>
              <p className="hidden sm:block text-xs text-[#888888] truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {hasActiveFilter && activeView === 'dashboard' && (
              <button
                onClick={() => {
                  setKpiFilter('all');
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#ebebeb] bg-white text-[11px] sm:text-xs font-medium text-[#171717] hover:bg-[#fafafa] transition-colors whitespace-nowrap"
              >
                <X className="w-3 h-3" />
                <span>Clear</span>
                <span className="hidden sm:inline">Filter</span>
              </button>
            )}

            {activeView === 'Delegation' && (
              <a
                href={DELEGATION_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#171717] text-white text-[11px] sm:text-xs font-medium hover:bg-[#333333] transition-colors whitespace-nowrap"
              >
                <span className="sm:hidden">Form</span>
                <span className="hidden sm:inline">Delegation Form</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}

            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono-tech border ${
                syncState === 'synced'
                  ? 'bg-[#aaffec]/40 text-[#0e6251] border-[#29bc9b]/30'
                  : syncState === 'syncing'
                  ? 'bg-[#d3e5ff]/60 text-[#0761d1] border-[#0070f3]/25'
                  : syncState === 'error'
                  ? 'bg-[#f7d4d6] text-[#c50000] border-[#ee0000]/25'
                  : 'bg-[#f5f5f5] text-[#4d4d4d] border-[#ebebeb]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  syncState === 'synced'
                    ? 'bg-[#29bc9b]'
                    : syncState === 'syncing'
                    ? 'bg-[#0070f3] animate-pulse'
                    : syncState === 'error'
                    ? 'bg-[#ee0000]'
                    : 'bg-[#888888]'
                }`}
              />
              {syncState === 'synced'
                ? 'Live Sync'
                : syncState === 'syncing'
                ? 'Syncing'
                : syncState === 'error'
                ? 'Sync Error'
                : 'Local Mode'}
            </span>

            <button
              onClick={syncFromSheets}
              className="p-2 rounded-md border border-[#ebebeb] bg-white text-[#4d4d4d] hover:text-[#171717] hover:border-[#171717] transition-colors"
              title="Refresh"
              aria-label="Refresh tasks"
            >
              <RefreshCw
                className={`w-4 h-4 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5">
          {/* Always-on Instant Quick Capture */}
          <QuickCaptureBar
            key={`${defaultCaptureCategory}-${activeView === 'daily'}`}
            defaultCategory={defaultCaptureCategory}
            defaultScheduleToday={activeView === 'daily'}
            onAddTask={handleAddTask}
            inputRef={captureInputRef}
          />

          {/* Dashboard KPIs */}
          {activeView === 'dashboard' && (
            <KpiGrid
              tasks={tasks}
              activeFilter={kpiFilter}
              onSelectFilter={setKpiFilter}
            />
          )}

          {/* View Switcher */}
          {activeView === 'daily' ? (
            <DailyScheduleView
              tasks={tasks}
              onToggleDone={handleToggleDone}
              onReschedule={setRescheduleTarget}
              onEdit={setEditTarget}
            />
          ) : activeView === 'weekly' ? (
            <WeeklyScheduleView
              tasks={tasks}
              onToggleDone={handleToggleDone}
              onReschedule={setRescheduleTarget}
              onEdit={setEditTarget}
              onQuickAddForDate={(dateISO, text, category = 'Quick Capture') =>
                handleAddTask({
                  task: text,
                  category,
                  scheduledDate: dateISO,
                })
              }
            />
          ) : (
            <TaskTable
              title={activeView === 'dashboard' ? 'Active Tasks' : meta.title}
              showDelegateFormLink={activeView === 'dashboard'}
              tasks={filteredTasks}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onToggleDone={handleToggleDone}
              onReschedule={setRescheduleTarget}
              onEdit={setEditTarget}
              onDelete={handleDeleteTask}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#ebebeb] h-16 px-2 flex items-center justify-around">
        <button
          onClick={() => setActiveView('dashboard')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-md ${
            activeView === 'dashboard' ? 'text-[#171717] font-semibold' : 'text-[#888888]'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px]">Home</span>
        </button>

        <button
          onClick={() => setActiveView('daily')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-md ${
            activeView === 'daily' ? 'text-[#171717] font-semibold' : 'text-[#888888]'
          }`}
        >
          <CalendarCheck className="w-5 h-5" />
          <span className="text-[10px]">Daily</span>
        </button>

        <button
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setTimeout(() => captureInputRef.current?.focus(), 180);
          }}
          className="w-11 h-11 -mt-4 rounded-full bg-[#171717] text-white shadow-lg flex items-center justify-center active:scale-95 transition-transform"
          aria-label="Quick Capture"
        >
          <Plus className="w-5 h-5" />
        </button>

        <button
          onClick={() => setActiveView('weekly')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-md ${
            activeView === 'weekly' ? 'text-[#171717] font-semibold' : 'text-[#888888]'
          }`}
        >
          <CalendarDays className="w-5 h-5" />
          <span className="text-[10px]">Weekly</span>
        </button>

        <button
          onClick={() => setActiveView('Quick Capture')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-md ${
            activeView === 'Quick Capture' ? 'text-[#171717] font-semibold' : 'text-[#888888]'
          }`}
        >
          <Zap className="w-5 h-5" />
          <span className="text-[10px]">Capture</span>
        </button>
      </nav>

      {/* Modals */}
      <RescheduleModal
        key={rescheduleTarget?.id || 'none'}
        task={rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        onConfirm={handleRescheduleConfirm}
      />

      <TaskDetailModal
        key={editTarget?.id || 'none-edit'}
        task={editTarget}
        onClose={() => setEditTarget(null)}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        canInstallPwa={!!installPrompt}
        onInstallPwa={handleInstallPwa}
      />

      {/* Instant Feedback Toast */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 bg-[#171717] text-white text-xs font-medium px-3.5 py-2 rounded-lg shadow-lg border border-white/10">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
