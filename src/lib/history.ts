export interface HistoryEntry {
  id: string;
  file_a_name: string;
  file_b_name: string;
  summary: Record<string, number>;
  created_at: string;
}

const STORAGE_KEY = 'dbc-diff-history';
const MAX_ENTRIES = 8;

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function addHistoryEntry(
  entry: Omit<HistoryEntry, 'id' | 'created_at'>,
): HistoryEntry[] {
  const full: HistoryEntry = {
    ...entry,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  const next = [full, ...loadHistory()].slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage full or unavailable: history is non-critical
  }
  return next;
}

export function clearHistory(): HistoryEntry[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return [];
}
