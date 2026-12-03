import type { DiffKind } from '@/lib/types';

export const kindStyles: Record<
  DiffKind,
  { label: string; badge: string; row: string; icon: string }
> = {
  added: {
    label: 'Adicionado',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    row: 'border-l-emerald-500/70',
    icon: 'text-emerald-300',
  },
  removed: {
    label: 'Removido',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    row: 'border-l-rose-500/70',
    icon: 'text-rose-300',
  },
  changed: {
    label: 'Modificado',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    row: 'border-l-amber-500/70',
    icon: 'text-amber-300',
  },
  unchanged: {
    label: 'Inalterado',
    badge: 'bg-white/5 text-white/50 border-white/10',
    row: 'border-l-white/10',
    icon: 'text-white/40',
  },
};

export function KindBadge({ kind }: { kind: DiffKind }) {
  const s = kindStyles[kind];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${s.badge}`}
    >
      {s.label}
    </span>
  );
}

export function FieldChangeRow({
  field,
  old,
  new: newVal,
}: {
  field: string;
  old: string;
  new: string;
}) {
  return (
    <div className='flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-lg bg-white/[0.03] px-3 py-1.5 text-sm'>
      <span className='min-w-[110px] font-medium text-white/70'>{field}</span>
      <span className='rounded bg-rose-500/10 px-1.5 py-0.5 font-mono text-xs text-rose-300 line-through decoration-rose-400/60'>
        {old === '' ? '(vazio)' : old}
      </span>
      <span className='text-white/30'>&rarr;</span>
      <span className='rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-xs text-emerald-300'>
        {newVal === '' ? '(vazio)' : newVal}
      </span>
    </div>
  );
}
