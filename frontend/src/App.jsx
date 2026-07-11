import { Toaster } from 'sonner';
import { AppHeader } from '@/components/AppHeader';
import { ImportWorkflow } from '@/components/ImportWorkflow';

export default function App() {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8">
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Import Leads via CSV</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Upload a CSV in any layout — Facebook Lead Ads, Google Ads, a spreadsheet export, anything.
            Our AI figures out the columns and maps them into GrowEasy CRM fields automatically.
          </p>
        </div>
        <ImportWorkflow />
      </main>
      <Toaster richColors position="top-right" />
    </div>
  );
}
