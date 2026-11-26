import React from 'react';
import { ExperimentId } from '../types/lab';
import { ArrowLeft, Crosshair, Image as ImageIcon, Moon, Sun } from 'lucide-react';

interface TopBarProps {
  activeExperiment: ExperimentId | null;
  activeExperimentCode?: string;
  onBackToMenu: () => void;
  devPinHelper: boolean;
  onToggleDevPinHelper: () => void;
  hasPhotoRef?: boolean;
  onOpenPhotoRef?: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeExperiment,
  activeExperimentCode,
  onBackToMenu,
  devPinHelper,
  onToggleDevPinHelper,
  hasPhotoRef,
  onOpenPhotoRef,
  theme,
  onToggleTheme,
}) => {
  const showWiringControls =
    activeExperiment !== null && activeExperiment !== 'expt1' && activeExperiment !== 'expt7';

  return (
    <header className="w-full h-12 bg-zinc-50 dark:bg-[#121214] border-b border-zinc-300 dark:border-zinc-800 sticky top-0 z-40">
      <div className="max-w-[1440px] mx-auto h-full px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {activeExperiment && (
            <button
              type="button"
              onClick={onBackToMenu}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold uppercase tracking-wide rounded-lg bg-white hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
              <span>Back to Menu</span>
            </button>
          )}

          <div className="flex items-center gap-2.5 min-w-0 font-mono">
            <span className="text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
              AISSMS IOIT <span className="text-zinc-400 dark:text-zinc-600">/</span> BXE Virtual Lab
            </span>
            {activeExperimentCode && (
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-zinc-900 text-zinc-100 dark:bg-zinc-200 dark:text-zinc-950 border border-zinc-700 dark:border-zinc-300 shrink-0">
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
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-semibold uppercase rounded-lg bg-white hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="View physical lab trainer board reference photo"
            >
              <ImageIcon className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
              <span className="hidden sm:inline">Photo Ref</span>
            </button>
          )}

          {showWiringControls && (
            <button
              type="button"
              onClick={onToggleDevPinHelper}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-semibold uppercase rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                devPinHelper
                  ? 'bg-zinc-900 text-zinc-100 border-zinc-900 dark:bg-zinc-200 dark:text-zinc-950 dark:border-zinc-200'
                  : 'bg-white hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700'
              }`}
              title="Toggle board (x%, y%) pin coordinate helper"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dev Pin Helper</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-white hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 transition-colors cursor-pointer shrink-0"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-zinc-200" />
            ) : (
              <Moon className="w-4 h-4 text-zinc-800" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
