export type TaskCategory =
  | 'Quick Capture'
  | 'To-be Schedule'
  | 'Waiting List'
  | 'Some Day'
  | 'Delegation'
  | 'Scheduled';

export const ENTRY_CATEGORIES: Exclude<TaskCategory, 'Scheduled'>[] = [
  'Quick Capture',
  'To-be Schedule',
  'Waiting List',
  'Some Day',
  'Delegation',
];

export type TaskStatus = 'Pending' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface TaskItem {
  id: string;
  sNo: number;
  notedOn: string; // ISO string
  task: string;
  category: TaskCategory;
  scheduledDate: string; // YYYY-MM-DD or ''
  delegatedTo: string;
  priority: TaskPriority;
  status: TaskStatus;
  doneAt: string; // ISO string or ''
  remarks: string;
  updatedAt: string; // ISO string
}

export type NavView =
  | 'dashboard'
  | 'daily'
  | 'weekly'
  | 'Quick Capture'
  | 'To-be Schedule'
  | 'Waiting List'
  | 'Some Day'
  | 'Delegation'
  | 'completed';

export type KpiFilter =
  | 'all'
  | 'today'
  | 'overdue'
  | 'Quick Capture'
  | 'To-be Schedule'
  | 'waiting_delegated'
  | 'done';

export const DELEGATION_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSd6FhljB9oe-MdH5TnOPy3biC1XsMysF1K3rrPBzGKhAlSpMQ/viewform';

export type SyncState = 'local' | 'syncing' | 'synced' | 'error';
