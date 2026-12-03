export function toLocalDateISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Normalizes any date string (YYYY-MM-DD, ISO, or JS Date.toString() from Google Sheets)
 * into local YYYY-MM-DD.
 */
export function normalizeDateISO(raw: string): string {
  if (!raw) return '';
  const trimmed = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return '';
  return toLocalDateISO(parsed);
}

export function todayISO(): string {
  return toLocalDateISO(new Date());
}

export function addDaysISO(days: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  return toLocalDateISO(d);
}

export function nextWeekISO(): string {
  const d = new Date();
  const day = d.getDay();
  const diffToNextMon = day === 0 ? 1 : 8 - day;
  d.setDate(d.getDate() + diffToNextMon);
  return toLocalDateISO(d);
}

export function nextMonthISO(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return toLocalDateISO(d);
}

export function getWeekDates(offsetWeeks = 0): { dateISO: string; label: string; dayName: string; isToday: boolean }[] {
  const now = new Date();
  const day = now.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMon + offsetWeeks * 7);

  const today = todayISO();
  const days = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const iso = toLocalDateISO(cur);
    days.push({
      dateISO: iso,
      dayName: cur.toLocaleDateString('en-US', { weekday: 'short' }),
      label: cur.toLocaleDateString('en-US', { day: '2-digit', month: 'short' }),
      isToday: iso === today,
    });
  }
  return days;
}

export function formatNotedTimestamp(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const datePart = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

export function formatShortDate(dateInput: string): string {
  const iso = normalizeDateISO(dateInput);
  if (!iso) return 'Unscheduled';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function isOverdue(scheduledDate: string, status: string): boolean {
  const iso = normalizeDateISO(scheduledDate);
  if (!iso || status === 'Done') return false;
  return iso < todayISO();
}

export function isToday(scheduledDate: string): boolean {
  return normalizeDateISO(scheduledDate) === todayISO();
}
