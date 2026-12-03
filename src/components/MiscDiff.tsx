import type { DbcDiff } from '@/lib/types';
import { KindBadge, FieldChangeRow } from './DiffShared';

interface Props {
  diff: DbcDiff;
  filter?: unknown;
}

export function MiscDiff({ diff }: Props) {
  const hasValueTables = diff.valueTables.length > 0;
  const hasNodes = diff.nodes.length > 0;
  const hasAttributes = diff.attributes.length > 0;

  if (!hasValueTables && !hasNodes && !hasAttributes) {
    return (
      <p className='rounded-lg border border-white/10 bg-white/[0.03] px-4 py-6 text-center text-sm text-white/40'>
        Nenhuma diferença em tabelas de valores, nós ou atributos globais.
      </p>
    );
  }

  return (
    <div className='space-y-6'>
      {hasNodes && (
        <section className='rounded-xl border border-white/10 bg-white/[0.02] p-4'>
          <h3 className='mb-3 text-sm font-semibold uppercase tracking-wide text-white/60'>
            Nós
          </h3>
          <div className='flex flex-wrap gap-2'>
            {diff.nodes.map(n => (
              <span
                key={n.name}
                className='flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-sm'
              >
                {n.name}
                <KindBadge kind={n.kind} />
              </span>
            ))}
          </div>
        </section>
      )}

      {hasAttributes && (
        <section className='rounded-xl border border-white/10 bg-white/[0.02] p-4'>
          <h3 className='mb-3 text-sm font-semibold uppercase tracking-wide text-white/60'>
            Atributos globais
          </h3>
          <div className='space-y-2'>
            {diff.attributes.map(a => (
              <div key={a.name} className='space-y-1'>
                <div className='flex items-center gap-2'>
                  <span className='font-mono text-sm text-white/85'>
                    {a.name}
                  </span>
                  <KindBadge kind={a.kind} />
                </div>
                {a.changes.map(c => (
                  <FieldChangeRow
                    key={c.field}
                    field={c.field}
                    old={c.old}
                    new={c.new}
                  />
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {hasValueTables && (
        <section className='rounded-xl border border-white/10 bg-white/[0.02] p-4'>
          <h3 className='mb-3 text-sm font-semibold uppercase tracking-wide text-white/60'>
            Tabelas de valores (VAL_)
          </h3>
          <div className='space-y-3'>
            {diff.valueTables.map(vt => (
              <div key={vt.name} className='space-y-1'>
                <div className='flex items-center gap-2'>
                  <span className='font-mono text-sm text-white/85'>
                    {vt.name}
                  </span>
                  <KindBadge kind={vt.kind} />
                </div>
                <div className='ml-4 space-y-1'>
                  {vt.changes.map(c => (
                    <FieldChangeRow
                      key={c.field}
                      field={c.field}
                      old={c.old}
                      new={c.new}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
