import { TaskItem } from '../types/task';
import { addDaysISO, normalizeDateISO, todayISO } from '../utils/date';

const TASKS_STORAGE_KEY = 'taskflow_tasks_v1';
const GAS_URL_STORAGE_KEY = 'taskflow_gas_url';

export const DEFAULT_GAS_URL =
  'https://script.google.com/macros/s/AKfycbyzOKokEUY-yPVMKCiilrdpkR6NdK0TAPkHwC36hvdu_F1eONFhY8EmVgYmaUC0fMM2/exec';

export function getGasUrl(): string {
  const saved = localStorage.getItem(GAS_URL_STORAGE_KEY);
  if (saved !== null && saved.trim() !== '') return saved.trim();
  const envUrl = (import.meta.env.VITE_GAS_API_URL as string | undefined)?.trim();
  return envUrl || DEFAULT_GAS_URL;
}

export function setGasUrl(url: string): void {
  localStorage.setItem(GAS_URL_STORAGE_KEY, url.trim());
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

function seedDemoTasks(): TaskItem[] {
  const now = new Date().toISOString();
  const today = todayISO();
  return [
    {
      id: 'demo-101',
      sNo: 1,
      notedOn: now,
      task: 'Review Q4 client proposal & send updated pricing',
      category: 'Scheduled',
      scheduledDate: today,
      delegatedTo: '',
      priority: 'High',
      status: 'Pending',
      doneAt: '',
      remarks: 'Check final discount tier before sending',
      updatedAt: now,
    },
    {
      id: 'demo-102',
      sNo: 2,
      notedOn: now,
      task: 'Call vendor for acrylic signage sample delivery',
      category: 'Quick Capture',
      scheduledDate: '',
      delegatedTo: '',
      priority: 'Medium',
      status: 'Pending',
      doneAt: '',
      remarks: '',
      updatedAt: now,
    },
    {
      id: 'demo-103',
      sNo: 3,
      notedOn: now,
      task: 'Finalize weekly team sprint schedule',
      category: 'To-be Schedule',
      scheduledDate: '',
      delegatedTo: '',
      priority: 'Medium',
      status: 'Pending',
      doneAt: '',
      remarks: 'Need 30 mins slot',
      updatedAt: now,
    },
    {
      id: 'demo-104',
      sNo: 4,
      notedOn: now,
      task: 'Approval on invoice #2048 from accounts',
      category: 'Waiting List',
      scheduledDate: '',
      delegatedTo: 'Accounts Team',
      priority: 'High',
      status: 'Pending',
      doneAt: '',
      remarks: 'Followed up yesterday',
      updatedAt: now,
    },
    {
      id: 'demo-105',
      sNo: 5,
      notedOn: now,
      task: 'Prepare monthly tax summary sheet',
      category: 'Delegation',
      scheduledDate: addDaysISO(2),
      delegatedTo: 'Rahul',
      priority: 'Medium',
      status: 'Pending',
      doneAt: '',
      remarks: '',
      updatedAt: now,
    },
    {
      id: 'demo-106',
      sNo: 6,
      notedOn: now,
      task: 'Explore automated WhatsApp status alerts',
      category: 'Some Day',
      scheduledDate: '',
      delegatedTo: '',
      priority: 'Low',
      status: 'Pending',
      doneAt: '',
      remarks: '',
      updatedAt: now,
    },
  ];
}

export function loadLocalTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) {
      if (getGasUrl()) return [];
      const seeded = seedDemoTasks();
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as TaskItem[];
  } catch {
    return [];
  }
}

export function saveLocalTasks(tasks: TaskItem[]): void {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchRemoteTasks(gasUrl: string): Promise<TaskItem[]> {
  const res = await fetch(`${gasUrl}?action=list&_t=${Date.now()}`, {
    method: 'GET',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to fetch tasks');
  return ((data.tasks || []) as TaskItem[]).map((t) => ({
    ...t,
    scheduledDate: normalizeDateISO(t.scheduledDate),
  }));
}

export type RemotePayload =
  | { action: 'create' | 'update' | 'reschedule'; task: TaskItem }
  | { action: 'delete'; id: string }
  | { action: 'setup' };

const QUEUE_STORAGE_KEY = 'taskflow_pending_queue_v1';

export function loadPendingQueue(): RemotePayload[] {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RemotePayload[]) : [];
  } catch {
    return [];
  }
}

export function savePendingQueue(queue: RemotePayload[]): void {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // ignore storage quota errors
  }
}

export function enqueuePendingAction(payload: RemotePayload): void {
  const queue = loadPendingQueue();
  queue.push(payload);
  savePendingQueue(queue);
}

export async function flushPendingQueue(gasUrl: string): Promise<number> {
  const queue = loadPendingQueue();
  if (queue.length === 0) return 0;

  const remaining: RemotePayload[] = [];
  for (let i = 0; i < queue.length; i++) {
    try {
      await pushRemoteAction(gasUrl, queue[i]);
    } catch {
      remaining.push(...queue.slice(i));
      break;
    }
  }
  savePendingQueue(remaining);
  return remaining.length;
}

export async function pushRemoteAction(
  gasUrl: string,
  payload: RemotePayload
): Promise<void> {
  const res = await fetch(gasUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Remote sync failed');
}
