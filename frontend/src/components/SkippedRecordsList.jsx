import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

function SkippedRow({ record }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-lg border border-border bg-card">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">Row {record.source_row_index + 1}</p>
          <p className="truncate text-xs text-muted-foreground">{record.reason}</p>
        </div>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180')} />
      </button>
      {isOpen && (
        <div className="scrollbar-thin max-h-48 overflow-auto border-t border-border px-4 py-3">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
            {Object.entries(record.raw_row).map(([key, value]) => (
              <div key={key} className="flex items-baseline gap-2 text-xs">
                <dt className="shrink-0 font-medium text-muted-foreground">{key || '(blank)'}:</dt>
                <dd className="truncate">{value || '—'}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}

export function SkippedRecordsList({ records }) {
  if (records.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        Nothing was skipped — every row had an email or mobile number.
      </div>
    );
  }

  return (
    <div className="scrollbar-thin flex max-h-[520px] flex-col gap-2 overflow-auto pr-1">
      {records.map((record) => (
        <SkippedRow key={record.source_row_index} record={record} />
      ))}
    </div>
  );
}
