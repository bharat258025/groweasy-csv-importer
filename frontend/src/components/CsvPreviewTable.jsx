import { useMemo } from 'react';
import { useReactTable, getCoreRowModel, flexRender, createColumnHelper } from '@tanstack/react-table';

const columnHelper = createColumnHelper();

export function CsvPreviewTable({ headers, rows, isLoading }) {
  const columns = useMemo(
    () =>
      headers.map((header) =>
        columnHelper.accessor((row) => row[header] ?? '', {
          id: header || `column_${Math.random()}`,
          header: () => header || '(blank header)',
          cell: (info) => {
            const value = info.getValue();
            return value ? (
              <span className="block max-w-[220px] truncate" title={value}>
                {value}
              </span>
            ) : (
              <span className="text-muted-foreground/50">—</span>
            );
          },
        })
      ),
    [headers]
  );

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (isLoading) {
    return (
      <div className="space-y-2 p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-9 w-full animate-pulse rounded-md shimmer-bg" />
        ))}
      </div>
    );
  }

  return (
    <div className="scrollbar-thin max-h-[420px] w-full overflow-auto rounded-lg border border-border">
      <table className="w-full min-w-max border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  className="whitespace-nowrap border-b border-border px-4 py-3 text-left font-display text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row, i) => (
            <tr key={row.id} className={i % 2 === 0 ? 'bg-card' : 'bg-muted/30'}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="whitespace-nowrap border-b border-border/60 px-4 py-2.5">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
