import { Sparkles } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';

export function AppHeader() {
  return (
    <header className="border-b border-border bg-card/60 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="font-display text-base font-bold leading-none">GrowEasy</p>
            <p className="text-xs leading-none text-muted-foreground mt-0.5">AI CSV Importer</p>
          </div>
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}
