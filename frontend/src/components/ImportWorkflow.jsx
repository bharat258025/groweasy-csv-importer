import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, ArrowLeft, FileCheck2, RotateCcw } from 'lucide-react';
import { CsvDropzone } from '@/components/CsvDropzone';
import { CsvPreviewTable } from '@/components/CsvPreviewTable';
import { ImportProgress } from '@/components/ImportProgress';
import { ResultsSummaryCards } from '@/components/ResultsSummaryCards';
import { ImportedRecordsTable } from '@/components/ImportedRecordsTable';
import { SkippedRecordsList } from '@/components/SkippedRecordsList';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useCsvPreview } from '@/hooks/useCsvPreview';
import { useImportStore } from '@/store/importStore';
import { importCsvFile, ImportApiError } from '@/services/importApi';

export function ImportWorkflow() {
  const { isParsing, parseError, parseFile, clearError } = useCsvPreview();
  const {
    stage,
    file,
    csvHeaders,
    csvPreviewRows,
    totalParsedRows,
    result,
    errorMessage,
    setFile,
    setPreview,
    startImporting,
    setResult,
    setError,
    reset,
  } = useImportStore();

  const [resultsTab, setResultsTab] = useState('imported');
  const abortControllerRef = useRef(null);

  const handleFileSelected = useCallback(
    async (selected) => {
      clearError();
      const parsed = await parseFile(selected);
      if (!parsed) {
        toast.error('Could not read that file', { description: 'Check the file and try again.' });
        return;
      }
      setFile(selected);
      setPreview(parsed.headers, parsed.previewRows, parsed.totalRows);
      toast.success('CSV loaded', { description: `${parsed.totalRows.toLocaleString()} rows detected.` });
    },
    [clearError, parseFile, setFile, setPreview]
  );

  const handleConfirmImport = useCallback(async () => {
    if (!file) return;
    startImporting();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const importResult = await importCsvFile(file, controller.signal);
      setResult(importResult);
      if (importResult.summary.failedBatches > 0) {
        toast.warning('Import finished with some issues', {
          description: `${importResult.summary.failedBatches} batch(es) failed after retries.`,
        });
      } else {
        toast.success('Import complete', {
          description: `${importResult.summary.totalImported.toLocaleString()} records imported.`,
        });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        toast.info('Import cancelled');
        reset();
        return;
      }
      const message = err instanceof ImportApiError ? err.message : 'Something went wrong during import.';
      setError(message);
      toast.error('Import failed', { description: message });
    }
  }, [file, startImporting, setResult, setError, reset]);

  const handleCancelImport = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const handleStartOver = useCallback(() => {
    reset();
    setResultsTab('imported');
  }, [reset]);

  if (stage === 'idle') {
    return (
      <div className="space-y-4">
        <CsvDropzone onFileSelected={handleFileSelected} isBusy={isParsing} />
        {parseError && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {parseError}
          </div>
        )}
      </div>
    );
  }

  if (stage === 'preview') {
    return (
      <div className="animate-fade-in space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-success" />
              <div>
                <CardTitle className="text-base">{file?.name}</CardTitle>
                <CardDescription>
                  {totalParsedRows.toLocaleString()} rows detected · showing first {csvPreviewRows.length}
                </CardDescription>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={handleStartOver}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Change file
            </Button>
          </CardHeader>
          <CardContent>
            <CsvPreviewTable headers={csvHeaders} rows={csvPreviewRows} isLoading={isParsing} />
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={handleStartOver}>
            Cancel
          </Button>
          <Button variant="accent" size="lg" onClick={handleConfirmImport}>
            Confirm Import
          </Button>
        </div>
      </div>
    );
  }

  if (stage === 'importing') {
    return (
      <div className="animate-fade-in space-y-6 py-8">
        <ImportProgress totalRows={totalParsedRows} />
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={handleCancelImport}>
            Cancel import
          </Button>
        </div>
      </div>
    );
  }

  if (stage === 'error') {
    return (
      <Card className="animate-fade-in mx-auto max-w-lg border-destructive/30">
        <CardContent className="flex flex-col items-center gap-4 p-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold">Import failed</p>
            <p className="mt-1 text-sm text-muted-foreground">{errorMessage}</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handleStartOver}>
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Start over
            </Button>
            <Button onClick={handleConfirmImport}>Try again</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (stage === 'result' && result) {
    return (
      <div className="animate-fade-in space-y-6">
        <ResultsSummaryCards
          total={result.summary.totalRows}
          imported={result.summary.totalImported}
          skipped={result.summary.totalSkipped}
          failedBatches={result.summary.failedBatches}
        />

        {result.warnings.length > 0 && (
          <div className="space-y-1.5 rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
            {result.warnings.map((w, i) => (
              <p key={i} className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-foreground" />
                {w}
              </p>
            ))}
          </div>
        )}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              <button
                onClick={() => setResultsTab('imported')}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  resultsTab === 'imported' ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Imported ({result.imported.length})
              </button>
              <button
                onClick={() => setResultsTab('skipped')}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  resultsTab === 'skipped' ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Skipped ({result.skipped.length})
              </button>
            </div>
            <Button variant="outline" size="sm" onClick={handleStartOver}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Import another file
            </Button>
          </CardHeader>
          <CardContent>
            {resultsTab === 'imported' ? (
              <ImportedRecordsTable records={result.imported} />
            ) : (
              <SkippedRecordsList records={result.skipped} />
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}
