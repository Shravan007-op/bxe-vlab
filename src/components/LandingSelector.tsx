import React, { useEffect, useState } from 'react';
import { ExperimentId } from '../types/lab';
import { ChevronRight, FolderClosed, FolderOpen, Zap } from 'lucide-react';

interface CatalogEntry {
  id: ExperimentId;
  code: string;
  title: string;
  shortName: string;
  kitName: string;
  description: string;
}

export const EXPERIMENTS_CATALOG: CatalogEntry[] = [
  {
    id: 'expt1',
    code: 'EXP-01',
    title: 'Expt. 1: Component Identification & 4-Band Resistor Color Code',
    shortName: 'Component ID & 3D 4-Band Resistor',
    kitName: '3D Component Tray',
    description: 'Interactive 3D component identification and 4-band resistor color decoder.',
  },
  {
    id: 'expt3',
    code: 'EXP-03',
    title: 'Expt. 3: V-I Characteristics of Silicon P-N Junction Diode',
    shortName: 'V-I Characteristics of Silicon P-N Junction Diode',
    kitName: 'VHS Electronics Diode Board',
    description: 'Forward/reverse patching, Shockley meters, observation log & conditional V-I plot.',
  },
  {
    id: 'expt4',
    code: 'EXP-04',
    title: 'Expt. 4: Full-Wave Bridge Rectifier with Filter (C)',
    shortName: 'Full-Wave Bridge Rectifier with Filter',
    kitName: 'AISSMS/WCDE/EX/BR/5/1 Kit',
    description: 'D1–D4 bridge, C1 (100 µF) / C2 (1000 µF) filter sockets, RL load & live DSO.',
  },
  {
    id: 'expt5',
    code: 'EXP-05',
    title: 'Expt. 5: Single-Stage BJT Common Emitter Amplifier',
    shortName: 'Single-Stage BJT Common Emitter Amplifier',
    kitName: 'VHS Electronics R.C Coupled Kit',
    description: 'BC547 bypassed common-emitter stage (Av ≈ 150), 180° inversion & live DSO.',
  },
  {
    id: 'expt6',
    code: 'EXP-06',
    title: 'Expt. 6: Inverting & Non-Inverting Amplifier using IC 741',
    shortName: 'Inverting & Non-Inverting Amplifier using IC 741',
    kitName: 'Hi-Tech Electronics Pune-30 PCB',
    description: '1 kΩ / 10 kΩ gain topologies, AC/DC coupling modes, KCL telemetry & live DSO.',
  },
  {
    id: 'expt7',
    code: 'EXP-07/08',
    title: 'Expt. 7 & 8: Digital IC Trainer (Logic Gates & Adders)',
    shortName: 'Digital IC Trainer (Logic Gates & Adders)',
    kitName: '14-Pin DIP TTL Logic Trainer',
    description: '7408/7432/7404/7400/7402/7486 & Half/Full Adder simulation on external trainer.',
  },
];

interface LandingSelectorProps {
  onSelectExperiment: (id: ExperimentId) => void;
}

export const LandingSelector: React.FC<LandingSelectorProps> = ({ onSelectExperiment }) => {
  const [selectedId, setSelectedId] = useState<ExperimentId>('expt1');
  const [isFileOpen, setIsFileOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return true;
    }
    return false;
  });
  const [instantOpen, setInstantOpen] = useState<boolean>(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setIsFileOpen(true);
    }
  }, []);

  const selectedMeta = EXPERIMENTS_CATALOG.find((e) => e.id === selectedId) || EXPERIMENTS_CATALOG[0];

  const handleProceed = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedId === 'expt7') {
      window.location.assign('https://icsimulator.vercel.app/');
      return;
    }
    onSelectExperiment(selectedId);
  };

  return (
    <div className="relative min-h-[calc(100vh-3.25rem)] w-full flex items-center justify-center p-4 pb-10">
      <div className="w-full max-w-[660px] bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-200 rounded-xl shadow-[6px_6px_0px_0px_#09090b] dark:shadow-[6px_6px_0px_0px_#3f3f46] overflow-hidden">
        {/* Binder Spine Header */}
        <div className="px-4 py-3 bg-zinc-100 dark:bg-[#1c1c1f] border-b-2 border-zinc-950 dark:border-zinc-700 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isFileOpen ? (
              <FolderOpen className="w-4 h-4 text-zinc-950 dark:text-zinc-100 shrink-0" />
            ) : (
              <FolderClosed className="w-4 h-4 text-zinc-700 dark:text-zinc-300 shrink-0" />
            )}
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100 truncate">
              BXE Lab File // AISSMS IOIT
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-zinc-950 text-zinc-100 dark:bg-zinc-200 dark:text-zinc-950 font-mono text-[10px] font-bold uppercase shrink-0">
            6 Experiments
          </span>
        </div>

        {!isFileOpen ? (
          <div className="p-6 space-y-5">
            <div className="border-2 border-zinc-950 dark:border-zinc-600 bg-zinc-100 dark:bg-[#09090b] p-5 rounded-xl space-y-2 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#27272a]">
              <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-zinc-600 dark:text-zinc-400">
                Basic Electronics Engineering Lab
              </div>
              <h1 className="font-heading text-xl font-bold text-zinc-950 dark:text-zinc-100 tracking-tight">
                AISSMS IOIT Virtual Electronics Lab
              </h1>
              <p className="text-xs text-zinc-700 dark:text-zinc-400 font-sans leading-relaxed">
                Open the lab file to select an experiment from the dropdown and patch circuits on the hardware trainer boards.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsFileOpen(true)}
                className="px-5 py-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider border-2 border-zinc-950 dark:border-zinc-100 shadow-[3px_3px_0px_0px_#52525b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center gap-2 cursor-pointer"
              >
                <FolderOpen className="w-4 h-4" />
                <span>Open Lab File</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setInstantOpen(true);
                  setIsFileOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-zinc-100 dark:bg-[#1c1c1f] dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-200 border-2 border-zinc-950 dark:border-zinc-500 shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#3f3f46] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-mono text-[11px] font-bold uppercase cursor-pointer transition-all"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Instant Open</span>
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleProceed}
            className={`p-5 space-y-4 ${instantOpen ? '' : 'animate-file-unfold'}`}
          >
            <div className="space-y-1.5">
              <label
                htmlFor="expt-select"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
              >
                Select Experiment
              </label>
              <select
                id="expt-select"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value as ExperimentId)}
                className="w-full px-3 py-2.5 text-xs font-mono font-bold bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-500 rounded-lg text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-200 cursor-pointer shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#27272a]"
              >
                {EXPERIMENTS_CATALOG.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    [{exp.code}] {exp.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="border-2 border-zinc-950 dark:border-zinc-600 bg-zinc-100 dark:bg-[#09090b] rounded-xl divide-y-2 divide-zinc-950/15 dark:divide-zinc-800 overflow-hidden">
              {EXPERIMENTS_CATALOG.map((exp, idx) => {
                const isSelected = exp.id === selectedId;
                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => setSelectedId(exp.id)}
                    style={instantOpen ? undefined : { animationDelay: `${idx * 42}ms` }}
                    className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      instantOpen ? '' : 'animate-stagger-pop'
                    } ${
                      isSelected
                        ? 'bg-zinc-200 dark:bg-[#1c1c1f] text-zinc-950 dark:text-white font-bold'
                        : 'hover:bg-zinc-200/60 dark:hover:bg-zinc-900 text-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-md border-2 shrink-0 ${
                          isSelected
                            ? 'bg-zinc-950 text-zinc-100 border-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100'
                            : 'bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-300 border-zinc-950/40 dark:border-zinc-700'
                        }`}
                      >
                        {exp.code}
                      </span>
                      <span className="text-xs font-semibold truncate">{exp.shortName}</span>
                    </div>
                    <span className="hidden sm:inline font-mono text-[10px] text-zinc-600 dark:text-zinc-400 truncate max-w-[180px]">
                      {exp.kitName}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t-2 border-zinc-950/15 dark:border-zinc-800">
              <div className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 min-w-0 truncate">
                <span className="text-zinc-950 dark:text-zinc-100 font-bold">{selectedMeta.code}:</span>{' '}
                {selectedMeta.description}
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider border-2 border-zinc-950 dark:border-zinc-100 shadow-[3px_3px_0px_0px_#52525b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <span>Proceed</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>

      <p className="absolute bottom-3 right-4 font-mono text-[11px] text-zinc-600 dark:text-zinc-400 select-none">
        made by{' '}
        <a
          href="https://www.linkedin.com/in/ishravan07"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 text-zinc-900 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white transition-colors"
        >
          shravan
        </a>
      </p>
    </div>
  );
};
