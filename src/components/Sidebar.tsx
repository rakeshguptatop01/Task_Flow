import React from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  CalendarDays,
  Zap,
  Clock,
  Hourglass,
  Sparkles,
  Users,
  CheckCircle2,
  Settings,
  X,
  Download,
  RefreshCw,
} from 'lucide-react';
import { NavView, SyncState, TaskItem } from '../types/task';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  tasks: TaskItem[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenSettings: () => void;
  syncState: SyncState;
  onSyncNow: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  tasks,
  mobileOpen,
  onCloseMobile,
  onOpenSettings,
  syncState,
  onSyncNow,
  canInstallPwa,
  onInstallPwa,
}) => {
  const pendingCount = (cat: string) =>
    tasks.filter((t) => t.status === 'Pending' && t.category === cat).length;

  const totalDone = tasks.filter((t) => t.status === 'Done').length;

  const navGroups: {
    label: string;
    items: { id: NavView; title: string; icon: React.ReactNode; count?: number }[];
  }[] = [
    {
      label: 'Workspace',
      items: [
        { id: 'dashboard', title: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'daily', title: 'Daily Schedule', icon: <CalendarCheck className="w-4 h-4" /> },
        { id: 'weekly', title: 'Weekly Schedule', icon: <CalendarDays className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Categories',
      items: [
        {
          id: 'Quick Capture',
          title: 'Quick Capture',
          icon: <Zap className="w-4 h-4" />,
          count: pendingCount('Quick Capture'),
        },
        {
          id: 'To-be Schedule',
          title: 'To-be Schedule',
          icon: <Clock className="w-4 h-4" />,
          count: pendingCount('To-be Schedule'),
        },
        {
          id: 'Waiting List',
          title: 'Waiting List',
          icon: <Hourglass className="w-4 h-4" />,
          count: pendingCount('Waiting List'),
        },
        {
          id: 'Some Day',
          title: 'Some Day',
          icon: <Sparkles className="w-4 h-4" />,
          count: pendingCount('Some Day'),
        },
        {
          id: 'Delegation',
          title: 'Delegation',
          icon: <Users className="w-4 h-4" />,
          count: pendingCount('Delegation'),
        },
      ],
    },
    {
      label: 'Archive',
      items: [
        {
          id: 'completed',
          title: 'Completed',
          icon: <CheckCircle2 className="w-4 h-4" />,
          count: totalDone,
        },
      ],
    },
  ];

  const handleNav = (id: NavView) => {
    onSelectView(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#fafafa] border-r border-[#ebebeb] w-64 select-none">
      {/* Brand header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-[#ebebeb] bg-white">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[#171717] text-white flex items-center justify-center font-semibold text-xs tracking-tight">
            TF
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-[#171717]">TaskFlow</div>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-[#4d4d4d] hover:bg-[#f5f5f5]"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation items */}
      <div className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#888888] font-mono-tech">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] transition-colors ${
                      isActive
                        ? 'bg-[#171717] text-white font-medium'
                        : 'text-[#4d4d4d] hover:bg-[#f0f0f0] hover:text-[#171717]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      {item.icon}
                      <span className="truncate">{item.title}</span>
                    </span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span
                        className={`text-[11px] font-mono-tech px-1.5 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-[#ebebeb] text-[#4d4d4d]'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer: Install PWA + Sync + Settings */}
      <div className="p-3 border-t border-[#ebebeb] bg-white space-y-2">
        {canInstallPwa && (
          <button
            onClick={onInstallPwa}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-[#0070f3] text-white text-xs font-medium hover:bg-[#0761d1] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Add to Home Screen
          </button>
        )}

        <div className="flex items-center justify-between gap-1">
          <button
            onClick={onSyncNow}
            className="flex-1 flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-[#ebebeb] text-xs text-[#4d4d4d] hover:bg-[#fafafa] transition-colors"
            title="Sync with Google Sheets"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                syncState === 'syncing' ? 'animate-spin text-[#0070f3]' : ''
              }`}
            />
            <span className="truncate">
              {syncState === 'syncing'
                ? 'Syncing...'
                : syncState === 'synced'
                ? 'Sheet Synced'
                : syncState === 'error'
                ? 'Sync Error'
                : 'Local Mode'}
            </span>
          </button>

          <button
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            className="p-1.5 rounded-md border border-[#ebebeb] text-[#4d4d4d] hover:bg-[#fafafa] hover:text-[#171717]"
            title="Sync & App Settings"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
