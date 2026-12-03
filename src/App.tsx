import { FileUp, GitCompareArrows, History, Trash2, AlertTriangle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { parseDbc } from '@/lib/dbcParser';
import { diffDbc } from '@/lib/dbcDiff';
import type { DbcDiff } from '@/lib/types';
import { loadHistory, addHistoryEntry, clearHistory, type HistoryEntry } from '@/lib/history';
import { FileDrop } from '@/components/FileDrop';
import { MessageDiffList } from '@/components/MessageDiffList';
import { MiscDiff } from '@/components/MiscDiff';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'added' | 'removed' | 'changed';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Tudo' },
  { key: 'added', label: 'Adicionados' },
  { key: 'removed', label: 'Removidos' },
  { key: 'changed', label: 'Modificados' },
];

export function App() {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [textA, setTextA] = useState<string | null>(null);
  const [textB, setTextB] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [diff, setDiff] = useState<DbcDiff | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [tab, setTab] = useState<'messages' | 'misc'>('messages');
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  const readFiles = useCallback(async () => {
    if (!fileA || !fileB) return;
    setError(null);
    try {
      const [ta, tb] = await Promise.all([fileA.text(), fileB.text()]);
      setTextA(ta);
      setTextB(tb);
    } catch {
      setError('Não foi possível ler os arquivos. Verifique se são arquivos de texto válidos (.dbc).');
      setTextA(null);
      setTextB(null);
    }
  }, [fileA, fileB]);

  useEffect(() => {
    readFiles();
  }, [readFiles]);

  useEffect(() => {
    if (!textA || !textB || !fileA || !fileB) {
      setDiff(null);
      return;
    }
    try {
      const parsedA = parseDbc(textA);
      const parsedB = parseDbc(textB);
      if (parsedA.messages.length === 0 && parsedB.messages.length === 0) {
        setError('Nenhuma mensagem BO_ encontrada. Os arquivos parecem não ser DBCs válidos.');
        setDiff(null);
        return;
      }
      setError(null);
      setDiff(diffDbc(parsedA, parsedB));
    } catch (e) {
      setError(`Erro ao interpretar os DBCs: ${e instanceof Error ? e.message : String(e)}`);
      setDiff(null);
    }
  }, [textA, textB, fileA, fileB]);

  useEffect(() => {
    if (!diff || !fileA || !fileB) return;
    const total =
      diff.summary.messagesAdded +
      diff.summary.messagesRemoved +
      diff.summary.messagesChanged +
      diff.summary.signalsAdded +
      diff.summary.signalsRemoved +
      diff.summary.signalsChanged;
    if (total === 0) return;
    setHistory(
      addHistoryEntry({
        file_a_name: fileA.name,
        file_b_name: fileB.name,
        summary: { ...diff.summary },
      }),
    );
  }, [diff, fileA, fileB]);

  const resetHistory = () => setHistory(clearHistory());

  const hasFiles = !!(textA && textB);
  const totalDifferences = diff
    ? diff.summary.messagesAdded +
      diff.summary.messagesRemoved +
      diff.summary.messagesChanged +
      diff.summary.signalsAdded +
      diff.summary.signalsRemoved +
      diff.summary.signalsChanged
    : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-emerald-500">
            <GitCompareArrows className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">DBC Diff</h1>
            <p className="text-xs text-white/50">Compare dois arquivos DBC lado a lado</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <section className="grid gap-4 sm:grid-cols-2">
          <FileDrop
            label="Arquivo A (referência)"
            hint="Arraste o DBC antigo aqui ou clique para escolher"
            accent="a"
            file={fileA}
            onFile={setFileA}
          />
          <FileDrop
            label="Arquivo B (comparado)"
            hint="Arraste o DBC novo aqui ou clique para escolher"
            accent="b"
            file={fileB}
            onFile={setFileB}
          />
        </section>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {hasFiles && diff && (
          <>
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard value={diff.summary.messagesAdded} label="Mensagens adicionadas" tone="emerald" />
              <StatCard value={diff.summary.messagesRemoved} label="Mensagens removidas" tone="rose" />
              <StatCard value={diff.summary.messagesChanged} label="Mensagens modificadas" tone="amber" />
              <StatCard value={totalDifferences} label="Total de diferenças" tone="sky" />
            </section>

            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <StatCard value={diff.summary.signalsAdded} label="Sinais adicionados" tone="emerald" small />
              <StatCard value={diff.summary.signalsRemoved} label="Sinais removidos" tone="rose" small />
              <StatCard value={diff.summary.signalsChanged} label="Sinais modificados" tone="amber" small />
            </section>

            <section className="flex flex-wrap items-center gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-sm font-medium transition',
                    filter === f.key
                      ? 'border-white/40 bg-white/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-white/60 hover:bg-white/[0.07] hover:text-white',
                  )}
                >
                  {f.label}
                </button>
              ))}
              <div className="ml-auto flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5">
                {(
                  [
                    ['messages', 'Mensagens'],
                    ['misc', 'Outros'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-sm font-medium transition',
                      tab === key ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            {tab === 'messages' ? (
              <MessageDiffList messages={diff.messages} filter={filter} />
            ) : (
              <MiscDiff diff={diff} filter={filter} />
            )}
          </>
        )}

        {!hasFiles && history.length > 0 && (
          <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="mb-3 flex items-center gap-2">
              <History className="h-4 w-4 text-white/50" />
              <h2 className="text-sm font-semibold text-white/80">Comparações recentes</h2>
              <button
                onClick={resetHistory}
                className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 text-xs text-white/40 transition hover:bg-rose-500/10 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpar
              </button>
            </div>
            <ul className="divide-y divide-white/5">
              {history.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <FileUp className="h-3.5 w-3.5 text-white/30" />
                  <span className="font-mono text-white/70">{h.file_a_name}</span>
                  <span className="text-white/30">vs</span>
                  <span className="font-mono text-white/70">{h.file_b_name}</span>
                  <span className="ml-auto text-xs text-white/40">
                    {h.summary?.messagesAdded ?? 0} add · {h.summary?.messagesRemoved ?? 0} rem ·{' '}
                    {h.summary?.messagesChanged ?? 0} mod ·{' '}
                    {new Date(h.created_at).toLocaleString('pt-BR')}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

const tones = {
  emerald: 'text-emerald-300',
  rose: 'text-rose-300',
  amber: 'text-amber-300',
  sky: 'text-sky-300',
};

function StatCard({
  value,
  label,
  tone,
  small,
}: {
  value: number;
  label: string;
  tone: keyof typeof tones;
  small?: boolean;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <p className={cn('font-bold tabular-nums', small ? 'text-xl' : 'text-2xl', tones[tone])}>
        {value}
      </p>
      <p className="text-xs text-white/50">{label}</p>
    </div>
  );
}
