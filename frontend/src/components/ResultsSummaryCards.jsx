import { CheckCircle2, ListChecks, XCircle, Layers } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

function StatCard({ icon, label, value, tone }) {
  const toneClasses = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    destructive: 'bg-destructive/10 text-destructive',
    muted: 'bg-muted text-muted-foreground',
  };

  return (
    <Card className="animate-slide-up">
      <CardContent className="flex items-center gap-4 p-5">
        <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', toneClasses[tone])}>
          {icon}
        </div>
        <div>
          <p className="text-2xl font-display font-bold leading-none">{value.toLocaleString()}</p>
          <p className="mt-1 text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function ResultsSummaryCards({ total, imported, skipped, failedBatches }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <StatCard icon={<Layers className="h-5 w-5" />} label="Total rows processed" value={total} tone="primary" />
      <StatCard icon={<CheckCircle2 className="h-5 w-5" />} label="Imported" value={imported} tone="success" />
      <StatCard icon={<XCircle className="h-5 w-5" />} label="Skipped" value={skipped} tone="destructive" />
      <StatCard icon={<ListChecks className="h-5 w-5" />} label="Failed batches" value={failedBatches} tone="muted" />
    </div>
  );
}
