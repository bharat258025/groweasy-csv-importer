import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';

const STAGE_MESSAGES = [
  'Uploading your file…',
  'Parsing CSV rows…',
  'Understanding your column layout…',
  'Extracting CRM fields with AI…',
  'Validating extracted records…',
  'Almost done…',
];

/**
 * We don't have real per-batch progress streamed from the backend (the spec
 * calls for a single POST /api/import that returns the full result), so this
 * animates a smooth, believable progress bar that eases toward - but never
 * quite reaches - 100% until the actual response arrives.
 */
export function ImportProgress({ totalRows }) {
  const [progress, setProgress] = useState(4);
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const progressTimer = setInterval(() => {
      setProgress((p) => (p < 92 ? p + (92 - p) * 0.06 + 0.4 : p));
    }, 350);

    const stageTimer = setInterval(() => {
      setStageIndex((i) => Math.min(i + 1, STAGE_MESSAGES.length - 1));
    }, 1600);

    return () => {
      clearInterval(progressTimer);
      clearInterval(stageTimer);
    };
  }, []);

  return (
    <Card className="animate-fade-in mx-auto max-w-lg">
      <CardContent className="flex flex-col items-center gap-6 p-10 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Sparkles className="h-7 w-7 animate-pulse text-primary" />
        </div>
        <div>
          <p className="font-display text-lg font-semibold">{STAGE_MESSAGES[stageIndex]}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Processing {totalRows.toLocaleString()} row{totalRows === 1 ? '' : 's'} in batches — this can take a
            little while for large files.
          </p>
        </div>
        <div className="w-full">
          <Progress value={progress} />
          <p className="mt-2 text-right text-xs text-muted-foreground">{Math.round(progress)}%</p>
        </div>
      </CardContent>
    </Card>
  );
}
