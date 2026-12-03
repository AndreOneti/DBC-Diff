import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, MessageSquare } from 'lucide-react';
import type { MessageDiff, DiffKind } from '@/lib/types';
import { KindBadge, FieldChangeRow, kindStyles } from './DiffShared';
import { Search } from 'lucide-react';

interface Props {
  messages: MessageDiff[];
  filter: DiffKind | 'all';
}

export function MessageDiffList({ messages, filter }: Props) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter(m => {
      if (filter !== 'all' && m.kind !== filter) return false;
      if (!q) return true;
      if (m.name.toLowerCase().includes(q) || String(m.id).includes(q))
        return true;
      return m.signals.some(s => s.name.toLowerCase().includes(q));
    });
  }, [messages, filter, query]);

  const defaultOpen = (m: MessageDiff) => m.kind !== 'unchanged';

  const isOpen = (m: MessageDiff) => {
    const key = `${m.id}-${m.name}`;
    if (expanded.has(key)) return true;
    if (expanded.has(`closed:${key}`)) return false;
    return defaultOpen(m);
  };

  return (
    <div className='space-y-3'>
      <div className='relative'>
        <Search className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30' />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder='Buscar mensagem ou sinal...'
          className='w-full rounded-lg border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-white/30'
        />
      </div>

      {filtered.length === 0 && (
        <p className='rounded-lg border border-white/10 bg-white/[0.03] px-4 py-6 text-center text-sm text-white/40'>
          Nenhuma mensagem corresponde ao filtro atual.
        </p>
      )}

      <div className='space-y-2'>
        {filtered.map(m => {
          const key = `${m.id}-${m.name}`;
          const open = isOpen(m);
          const changedSignals = m.signals.filter(
            s => s.kind !== 'unchanged',
          ).length;
          return (
            <div
              key={key}
              className={`overflow-hidden rounded-xl border border-white/10 border-l-4 bg-white/[0.02] transition-colors ${kindStyles[m.kind].row}`}
            >
              <button
                onClick={() =>
                  setExpanded(prev => {
                    const next = new Set(prev);
                    if (open) next.add(`closed:${key}`);
                    else {
                      next.delete(`closed:${key}`);
                      next.add(key);
                    }
                    return next;
                  })
                }
                className='flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.04]'
              >
                {open ? (
                  <ChevronDown className='h-4 w-4 shrink-0 text-white/40' />
                ) : (
                  <ChevronRight className='h-4 w-4 shrink-0 text-white/40' />
                )}
                <span className='font-mono text-sm font-semibold text-white'>
                  {m.name}
                </span>
                <span className='font-mono text-xs text-white/40'>
                  ID 0x{m.id.toString(16).toUpperCase()} ({m.id})
                </span>
                <span className='ml-auto flex items-center gap-2'>
                  {changedSignals > 0 && (
                    <span className='flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-white/60'>
                      <MessageSquare className='h-3 w-3' />
                      {changedSignals} sinal(is)
                    </span>
                  )}
                  <KindBadge kind={m.kind} />
                </span>
              </button>

              {open && (
                <div className='space-y-3 border-t border-white/5 px-4 py-3'>
                  {m.changes.map(c => (
                    <FieldChangeRow
                      key={c.field}
                      field={c.field}
                      old={c.old}
                      new={c.new}
                    />
                  ))}

                  {m.signals.length > 0 && (
                    <div className='space-y-1.5'>
                      <p className='text-xs font-semibold uppercase tracking-wide text-white/40'>
                        Sinais
                      </p>
                      {m.signals.map(s => (
                        <div key={s.name} className='space-y-1'>
                          <div className='flex items-center gap-2 pl-2'>
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                s.kind === 'added'
                                  ? 'bg-emerald-400'
                                  : s.kind === 'removed'
                                    ? 'bg-rose-400'
                                    : s.kind === 'changed'
                                      ? 'bg-amber-400'
                                      : 'bg-white/20'
                              }`}
                            />
                            <span className='font-mono text-sm text-white/85'>
                              {s.name}
                            </span>
                            {s.kind !== 'unchanged' && (
                              <KindBadge kind={s.kind} />
                            )}
                          </div>
                          {open && s.changes.length > 0 && (
                            <div className='ml-6 space-y-1'>
                              {s.changes.map(c => (
                                <FieldChangeRow
                                  key={c.field}
                                  field={c.field}
                                  old={c.old}
                                  new={c.new}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
