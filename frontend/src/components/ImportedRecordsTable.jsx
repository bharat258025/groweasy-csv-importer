import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Badge } from '@/components/ui/badge';

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'mobile_without_country_code', label: 'Mobile' },
  { key: 'company', label: 'Company' },
  { key: 'city', label: 'City' },
  { key: 'crm_status', label: 'Status' },
  { key: 'data_source', label: 'Source' },
  { key: 'created_at', label: 'Created' },
];

function StatusBadge({ status }) {
  if (!status) return <span className="text-muted-foreground/50">—</span>;
  const toneMap = {
    SALE_DONE: 'success',
    GOOD_LEAD_FOLLOW_UP: 'default',
    DID_NOT_CONNECT: 'warning',
    BAD_LEAD: 'destructive',
  };
  return <Badge variant={toneMap[status] ?? 'default'}>{status.replaceAll('_', ' ')}</Badge>;
}

/**
 * Row-virtualized so 1000+ imported records render smoothly without mounting
 * every row in the DOM at once.
 */
export function ImportedRecordsTable({ records }) {
  const parentRef = useRef(null);

  const virtualizer = useVirtualizer({
    count: records.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 44,
    overscan: 12,
  });

  if (records.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        No records were imported.
      </div>
    );
  }

  return (
    <div ref={parentRef} className="scrollbar-thin max-h-[520px] w-full overflow-auto rounded-lg border border-border">
      <table className="w-full min-w-max border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
          <tr>
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                className="whitespace-nowrap border-b border-border px-4 py-3 text-left font-display text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative', display: 'block' }}>
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const record = records[virtualRow.index];
            return (
              <tr
                key={record.source_row_index}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className={virtualRow.index % 2 === 0 ? 'bg-card' : 'bg-muted/30'}
              >
                {COLUMNS.map((col) => (
                  <td key={col.key} className="whitespace-nowrap border-b border-border/60 px-4 py-2.5">
                    {col.key === 'crm_status' ? (
                      <StatusBadge status={record.crm_status} />
                    ) : (
                      <span className="block max-w-[220px] truncate" title={record[col.key] ?? ''}>
                        {record[col.key] || <span className="text-muted-foreground/50">—</span>}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
