import React, { useEffect, useState } from 'react';
import { ExperimentId } from './types/lab';
import { TopBar } from './components/TopBar';
import { LandingSelector, EXPERIMENTS_CATALOG } from './components/LandingSelector';
import { UserManualModal } from './components/UserManualModal';
import { Expt1ComponentResistor } from './components/experiments/Expt1ComponentResistor';
import { Expt3DiodeVI } from './components/experiments/Expt3DiodeVI';
import { Expt4BridgeRectifier } from './components/experiments/Expt4BridgeRectifier';
import { Expt5BjtAmplifier } from './components/experiments/Expt5BjtAmplifier';
import { Expt6OpAmp741 } from './components/experiments/Expt6OpAmp741';
import { initCtfEnvironment } from './utils/ctfSecurity';

export const EXTERNAL_DIGITAL_SIM_URL = 'https://icsimulator.vercel.app/';

export function App() {
  const [activeExperiment, setActiveExperiment] = useState<ExperimentId | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const exptParam = params.get('expt') as ExperimentId | null;
      const validIds: ExperimentId[] = ['expt1', 'expt3', 'expt4', 'expt5', 'expt6', 'expt7'];
      if (exptParam && validIds.includes(exptParam)) {
        return exptParam;
      }
    }
    return null;
  });

  const [isUserManualOpen, setIsUserManualOpen] = useState(false);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('bxe_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('bxe_theme', theme);
  }, [theme]);

  useEffect(() => {
    initCtfEnvironment();
  }, []);

  const handleReturnToHomepage = () => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('expt')) {
        url.searchParams.delete('expt');
        window.history.replaceState(null, '', url.pathname + url.search);
      }
    }
    setActiveExperiment(null);
  };

  useEffect(() => {
    if (activeExperiment !== 'expt7') return;

    let restoredFromHistory = false;
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        restoredFromHistory = true;
      }
    };
    window.addEventListener('pageshow', handlePageShow);

    const timer = window.setTimeout(() => {
      if (!restoredFromHistory) {
        window.location.assign(EXTERNAL_DIGITAL_SIM_URL);
      }
    }, 1500);

    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.clearTimeout(timer);
    };
  }, [activeExperiment]);

  const handleSelectExperiment = (id: ExperimentId) => {
    setActiveExperiment(id);
  };

  const activeMeta = activeExperiment
    ? EXPERIMENTS_CATALOG.find((e) => e.id === activeExperiment)
    : undefined;

  const renderExperiment = () => {
    switch (activeExperiment) {
      case 'expt1':
        return <Expt1ComponentResistor />;
      case 'expt3':
        return <Expt3DiodeVI />;
      case 'expt4':
        return <Expt4BridgeRectifier />;
      case 'expt5':
        return <Expt5BjtAmplifier />;
      case 'expt6':
        return <Expt6OpAmp741 />;
      case 'expt7':
        return (
          <div className="max-w-lg mx-auto my-12 bg-white dark:bg-[#141416] border border-zinc-300 dark:border-zinc-800 rounded-xl p-6 text-center space-y-4 shadow-sm">
            <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              EXP-07/08 // External Digital IC Trainer
            </div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Redirecting to Digital IC Simulator...
            </h2>
            <p className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
              Opening {EXTERNAL_DIGITAL_SIM_URL} — click Return to Homepage to cancel.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <a
                href={EXTERNAL_DIGITAL_SIM_URL}
                className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Open Simulator
              </a>
              <button
                type="button"
                onClick={handleReturnToHomepage}
                className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-mono text-xs font-semibold uppercase cursor-pointer"
              >
                Return to Homepage
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-100 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100">
      <TopBar
        activeExperiment={activeExperiment}
        activeExperimentCode={activeMeta?.code}
        onBackToMenu={handleReturnToHomepage}
        onOpenUserManual={() => setIsUserManualOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      <main className="flex-1">
        {!activeExperiment ? (
          <LandingSelector onSelectExperiment={handleSelectExperiment} />
        ) : (
          <div key={activeExperiment} className="animate-bench-enter max-w-[1440px] mx-auto p-3 md:p-5">
            {renderExperiment()}
          </div>
        )}
      </main>

      <UserManualModal isOpen={isUserManualOpen} onClose={() => setIsUserManualOpen(false)} />
    </div>
  );
}

export default App;
