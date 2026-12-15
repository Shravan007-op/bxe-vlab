import React from 'react';
import { ExperimentId } from '../types/lab';
import { ArrowLeft, BookOpen, Image as ImageIcon, Moon, Sun } from 'lucide-react';

interface TopBarProps {
  activeExperiment: ExperimentId | null;
  activeExperimentCode?: string;
  onBackToMenu: () => void;
  onOpenUserManual: () => void;
  hasPhotoRef?: boolean;
  onOpenPhotoRef?: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: (origin?: { x: number; y: number }) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeExperiment,
  activeExperimentCode,
  onBackToMenu,
  onOpenUserManual,
  hasPhotoRef,
  onOpenPhotoRef,
  theme,
  onToggleTheme,
}) => {
  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onToggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <header className="w-full h-13 bg-white dark:bg-[#121214] border-b-2 border-zinc-950 dark:border-zinc-700 sticky top-0 z-40">
      <div className="max-w-[1440px] mx-auto h-full px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {activeExperiment && (
            <button
              type="button"
              onClick={onBackToMenu}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wide rounded-lg bg-white hover:bg-zinc-100 dark:bg-[#1c1c1f] dark:hover:bg-zinc-800 text-zinc-950 dark:text-zinc-100 border-2 border-zinc-950 dark:border-zinc-400 shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#3f3f46] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-200" />
              <span>Back to Menu</span>
            </button>
          )}

          <div className="flex items-center gap-2.5 min-w-0 font-mono">
            <span className="text-sm font-bold tracking-tight text-zinc-950 dark:text-zinc-100 truncate">
              AISSMS IOIT <span className="text-zinc-400 dark:text-zinc-600">/</span> BXE Virtual Lab
            </span>
            {activeExperimentCode && (
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-zinc-950 text-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 border-2 border-zinc-950 dark:border-zinc-100 shrink-0">
                {activeExperimentCode}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasPhotoRef && onOpenPhotoRef && (
            <button
              type="button"
              onClick={onOpenPhotoRef}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-bold uppercase rounded-lg bg-white hover:bg-zinc-100 dark:bg-[#1c1c1f] dark:hover:bg-zinc-800 text-zinc-950 dark:text-zinc-100 border-2 border-zinc-950 dark:border-zinc-400 shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#3f3f46] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer whitespace-nowrap shrink-0"
              title="View physical lab trainer board reference photo"
            >
              <ImageIcon className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-200" />
              <span className="hidden sm:inline">Photo Ref</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenUserManual}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-bold uppercase rounded-lg bg-white hover:bg-zinc-100 dark:bg-[#1c1c1f] dark:hover:bg-zinc-800 text-zinc-950 dark:text-zinc-100 border-2 border-zinc-950 dark:border-zinc-400 shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#3f3f46] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="Open detailed user manual & lab instructions"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">User Manual</span>
          </button>

          <button
            type="button"
            onClick={handleThemeClick}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-white hover:bg-zinc-100 dark:bg-[#1c1c1f] dark:hover:bg-zinc-800 text-zinc-950 dark:text-zinc-100 border-2 border-zinc-950 dark:border-zinc-400 shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#3f3f46] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer shrink-0"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-zinc-200" />
            ) : (
              <Moon className="w-4 h-4 text-zinc-900" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
