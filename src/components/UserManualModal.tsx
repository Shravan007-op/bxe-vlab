import React, { useEffect, useState } from 'react';
import { BookOpen, X, Cable, Sliders, Activity, HelpCircle } from 'lucide-react';

interface UserManualModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserManualModal: React.FC<UserManualModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'basics' | 'wiring' | 'expts' | 'faq'>('basics');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-200 rounded-xl shadow-[8px_8px_0px_0px_#09090b] dark:shadow-[8px_8px_0px_0px_#3f3f46] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 border-b-2 border-zinc-950 dark:border-zinc-700 flex items-center justify-between bg-zinc-100 dark:bg-[#1c1c1f]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-zinc-950 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-zinc-950 border-2 border-zinc-950 dark:border-zinc-100">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-heading text-base font-bold text-zinc-950 dark:text-zinc-100">
                BXE Virtual Lab User Manual
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 font-mono">
                AISSMS IOIT Pune — Basic Electronics Engineering
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-800 dark:text-zinc-200 bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close user manual"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap border-b-2 border-zinc-950 dark:border-zinc-700 bg-zinc-50 dark:bg-[#121214] px-3 sm:px-4 gap-1">
          {[
            { id: 'basics', label: '1. Getting Started', icon: Sliders },
            { id: 'wiring', label: '2. Patch Cords & Wiring', icon: Cable },
            { id: 'expts', label: '3. Experiments Guide', icon: Activity },
            { id: 'faq', label: '4. Tips & FAQ', icon: HelpCircle },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-mono font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-zinc-950 dark:border-zinc-100 text-zinc-950 dark:text-zinc-100'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-sm text-zinc-800 dark:text-zinc-300">
          {activeTab === 'basics' && (
            <div className="space-y-4">
              <div className="bg-zinc-100 dark:bg-[#1c1c1f] p-4 rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-2">
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-100">Welcome to BXE Virtual Lab</h3>
                <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-400">
                  This virtual laboratory replicates the physical hardware trainer boards used in the Basic Electronics Engineering (BXE) laboratory at AISSMS IOIT, Pune.
                  All circuits are simulated using realistic physical equations (Shockley diode model, transistor gain, op-amp rail saturation, and ripple filtering).
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-200">
                  How the Lab Works:
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1.5">
                    <div className="w-6 h-6 rounded-md bg-zinc-950 dark:bg-zinc-100 flex items-center justify-center font-mono font-bold text-xs text-white dark:text-zinc-950">
                      1
                    </div>
                    <div className="font-bold text-xs text-zinc-950 dark:text-zinc-100">Select Experiment</div>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-normal">
                      Click "Open Lab File" on the home page and choose any of the 6 prescribed experiments.
                    </p>
                  </div>

                  <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1.5">
                    <div className="w-6 h-6 rounded-md bg-zinc-950 dark:bg-zinc-100 flex items-center justify-center font-mono font-bold text-xs text-white dark:text-zinc-950">
                      2
                    </div>
                    <div className="font-bold text-xs text-zinc-950 dark:text-zinc-100">Patch the Circuit</div>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-normal">
                      Click the circular banana-jack sockets on the board photo to connect flexible cords—including multiple cords on shared ground or node sockets.
                    </p>
                  </div>

                  <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1.5">
                    <div className="w-6 h-6 rounded-md bg-zinc-950 dark:bg-zinc-100 flex items-center justify-center font-mono font-bold text-xs text-white dark:text-zinc-950">
                      3
                    </div>
                    <div className="font-bold text-xs text-zinc-950 dark:text-zinc-100">Measure &amp; Observe</div>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-normal">
                      Turn the rotary dials to vary voltage and view live waveforms on the Tektronix-style Virtual DSO.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'wiring' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-100">Patch-Cord &amp; Banana Socket Guide</h3>
                <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-400">
                  Just like in the real laboratory, every circuit starts with <strong>zero cords connected</strong>. You must patch both signal/power paths and common ground return lines before current flows or waveforms appear.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3 p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600">
                  <div className="allow-round w-2.5 h-2.5 bg-red-500 mt-1 shrink-0" />
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-zinc-950 dark:text-zinc-100">Stacking Multiple Wires on One Socket:</div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400">
                      Click a starting banana socket (it glows amber), then click a destination socket. You can click any already-wired socket again to stack additional cords (e.g., common GND buses or DSO probes) without removing earlier cords.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600">
                  <div className="allow-round w-2.5 h-2.5 bg-amber-500 mt-1 shrink-0" />
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-zinc-950 dark:text-zinc-100">Removing a Wire:</div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400">
                      Click directly along the body of any existing patch cord to unplug it. You can also click <strong>Clear (N)</strong> above the board to unplug all wires at once.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600">
                  <div className="allow-round w-2.5 h-2.5 bg-emerald-500 mt-1 shrink-0" />
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-zinc-950 dark:text-zinc-100">Auto Patch Option:</div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400">
                      Click <strong>Auto Patch</strong> to automatically connect the standard circuit configuration including all mandatory ground returns.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'expts' && (
            <div className="space-y-4">
              <div className="space-y-3">
                <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-zinc-950 dark:text-zinc-100">EXP-01: Component ID &amp; 4-Band Resistor</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 border border-zinc-950/30 dark:border-zinc-600">3D Models</span>
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-400">
                    Rotate and inspect realistic 3D models of electronic components (Capacitors, BJTs, Diodes, Relays). Practice decoding 4-band resistor color codes using the formula: R = (Band 1 × 10 + Band 2) × Multiplier ± Tolerance.
                  </p>
                </div>

                <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-zinc-950 dark:text-zinc-100">EXP-03: P-N Junction Diode V-I</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 border border-zinc-950/30 dark:border-zinc-600">1N4007 Silicon</span>
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-400">
                    Toggle between Forward and Reverse Bias. Patch mA/µA, Voltmeter, and common GND return to the diode. Rotate the 0–30V DC knob and click &quot;Note&quot; at multiple voltage steps to plot the dynamic V-I curve.
                  </p>
                </div>

                <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-zinc-950 dark:text-zinc-100">EXP-04: Full-Wave Bridge Rectifier with Filter</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 border border-zinc-950/30 dark:border-zinc-600">C1/C2 Filters</span>
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-400">
                    Wire DSO CH1 to AC ~1, CH2 to DC+ / RL+, and DSO GND to DC- / RL-. Add filter capacitors (100 µF or 1000 µF) in parallel with load RL to observe ripple reduction.
                  </p>
                </div>

                <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-zinc-950 dark:text-zinc-100">EXP-05: BJT Common Emitter Amplifier</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 border border-zinc-950/30 dark:border-zinc-600">Ce Bypassed · Av ≈ 150</span>
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-400">
                    Apply a 1 kHz AC signal to CIN and +12V to VCC, tying FG GND, GND (In), GND (Out), and Bench GND together. Observe high bypassed voltage gain (Av ≈ 150) and 180° phase inversion between CH1 and CH2.
                  </p>
                </div>

                <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-zinc-950 dark:text-zinc-100">EXP-06: IC 741 Operational Amplifier</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 border border-zinc-950/30 dark:border-zinc-600">Inverting / Non-Inverting</span>
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-400">
                    Test both AC signal and DC input modes. Patch ±12V rails, common GND (FG GND, Op-Amp GND, PSU/DSO GND), and 1 kΩ / 10 kΩ resistors to verify closed-loop gain (Av = -Rf/R1 or 1 + Rf/R1).
                  </p>
                </div>

                <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-zinc-950 dark:text-zinc-100">EXP-07/08: Digital Logic &amp; Adders</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 border border-zinc-950/30 dark:border-zinc-600">External Trainer</span>
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-400">
                    Select EXP-07/08 and click Proceed on the landing page to open the interactive Digital IC Simulator (7408, 7432, 7404, 7400, 7402, 7486, Half Adder, Full Adder) at <code>icsimulator.vercel.app</code>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'faq' && (
            <div className="space-y-3">
              <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1">
                <div className="text-xs font-bold text-zinc-950 dark:text-zinc-100">Q: Why are meters and waveforms showing zero?</div>
                <div className="text-xs text-zinc-600 dark:text-zinc-400">
                  Like a physical lab, circuits must be wired properly with patch cords before power flows. Make sure both power/signal lines and all ground return connections are patched.
                </div>
              </div>

              <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1">
                <div className="text-xs font-bold text-zinc-950 dark:text-zinc-100">Q: How do I control the rotary dials?</div>
                <div className="text-xs text-zinc-600 dark:text-zinc-400">
                  You can click and drag the knob around its center, use your mouse scroll wheel over the knob, or click the <strong>-</strong> and <strong>+</strong> fine adjustment buttons below the dial.
                </div>
              </div>

              <div className="p-3 bg-zinc-100 dark:bg-[#1c1c1f] rounded-xl border-2 border-zinc-950 dark:border-zinc-600 space-y-1">
                <div className="text-xs font-bold text-zinc-950 dark:text-zinc-100">Q: Can I change to Light Mode?</div>
                <div className="text-xs text-zinc-600 dark:text-zinc-400">
                  Yes! Click the Sun/Moon toggle icon in the top right header to switch between Dark Bench mode and high-contrast Light Paper mode.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t-2 border-zinc-950 dark:border-zinc-700 bg-zinc-100 dark:bg-[#1c1c1f] flex items-center justify-between">
          <span className="text-[11px] font-mono font-bold text-zinc-600 dark:text-zinc-400">
            AISSMS IOIT Pune // Department of E&amp;TC
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-mono font-bold uppercase rounded-lg bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 border-2 border-zinc-950 dark:border-zinc-100 shadow-[2px_2px_0px_0px_#52525b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
          >
            Got it, close
          </button>
        </div>
      </div>
    </div>
  );
};
