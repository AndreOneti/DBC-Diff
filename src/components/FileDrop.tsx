import { useCallback, useRef, useState } from 'react';
import { FileUp, X, CheckCircle2 } from 'lucide-react';

interface FileDropProps {
  label: string;
  hint: string;
  accent: 'a' | 'b';
  file: File | null;
  onFile: (f: File | null) => void;
  disabled?: boolean;
}

const accents = {
  a: {
    ring: 'hover:border-sky-400/70 hover:bg-sky-400/5',
    chip: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dot: 'bg-sky-400',
  },
  b: {
    ring: 'hover:border-emerald-400/70 hover:bg-emerald-400/5',
    chip: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
};

export function FileDrop({
  label,
  hint,
  accent,
  file,
  onFile,
  disabled,
}: FileDropProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const style = accents[accent];

  const accept = useCallback(
    (f: File | undefined | null) => {
      if (!f) return;
      onFile(f);
    },
    [onFile],
  );

  return (
    <div
      onDragOver={e => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => {
        e.preventDefault();
        setDragging(false);
        if (!disabled) accept(e.dataTransfer.files?.[0]);
      }}
      onClick={() => !disabled && inputRef.current?.click()}
      className={`relative flex min-h-[132px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center transition-all duration-200 ${
        dragging
          ? 'border-white/60 bg-white/10'
          : 'border-white/15 bg-white/[0.03]'
      } ${style.ring} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
    >
      <input
        ref={inputRef}
        type='file'
        accept='.dbc,text/plain'
        className='hidden'
        onChange={e => {
          accept(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {file ? (
        <>
          <CheckCircle2 className='h-7 w-7 text-white/80' />
          <div
            className={`flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium ${style.chip}`}
          >
            <span className={`h-2 w-2 rounded-full ${style.dot}`} />
            <span className='max-w-[220px] truncate text-white'>
              {file.name}
            </span>
            <span className='text-white/50'>
              {(file.size / 1024).toFixed(1)} KB
            </span>
          </div>
          <button
            type='button'
            disabled={disabled}
            onClick={e => {
              e.stopPropagation();
              onFile(null);
            }}
            className='absolute right-2 top-2 rounded-full p-1 text-white/40 transition hover:bg-white/10 hover:text-white'
            aria-label='Remover arquivo'
          >
            <X className='h-4 w-4' />
          </button>
        </>
      ) : (
        <>
          <FileUp className='h-7 w-7 text-white/50' />
          <p className='text-sm font-medium text-white/80'>{label}</p>
          <p className='text-xs text-white/40'>{hint}</p>
        </>
      )}
    </div>
  );
}
