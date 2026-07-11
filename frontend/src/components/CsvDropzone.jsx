import { useCallback, useRef, useState } from 'react';
import { UploadCloud, FileSpreadsheet } from 'lucide-react';
import { cn } from '@/lib/utils';

export function CsvDropzone({ onFileSelected, isBusy }) {
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef(null);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setIsDragActive(false);
      const file = e.dataTransfer.files?.[0];
      if (file) onFileSelected(file);
    },
    [onFileSelected]
  );

  const handlePick = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      if (file) onFileSelected(file);
      e.target.value = '';
    },
    [onFileSelected]
  );

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Upload CSV file"
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragActive(true);
      }}
      onDragLeave={() => setIsDragActive(false)}
      onDrop={handleDrop}
      className={cn(
        'group relative flex cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-12 text-center transition-all',
        isDragActive
          ? 'border-primary bg-primary/5 scale-[1.01]'
          : 'border-border bg-muted/40 hover:border-primary/50 hover:bg-muted/60',
        isBusy && 'pointer-events-none opacity-60'
      )}
    >
      <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handlePick} />
      <div
        className={cn(
          'flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform',
          isDragActive && 'scale-110'
        )}
      >
        {isDragActive ? <FileSpreadsheet className="h-8 w-8" /> : <UploadCloud className="h-8 w-8" />}
      </div>
      <div>
        <p className="font-display text-base font-semibold">
          {isDragActive ? 'Drop your CSV here' : 'Drag & drop your CSV file'}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          or <span className="font-medium text-primary underline underline-offset-2">browse</span> from your computer
        </p>
      </div>
      <p className="text-xs text-muted-foreground">Supports .csv files up to 10MB · any column layout</p>
    </div>
  );
}
