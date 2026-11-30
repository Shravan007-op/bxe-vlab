import React, { useState, useMemo } from 'react';
import { PatchWireCanvas } from '../PatchWireCanvas';
import { VirtualDSO } from '../VirtualDSO';
import { RotaryKnob } from '../RotaryKnob';
import { PatchPin, PatchWire } from '../../types/lab';
import { calculateBridgeRectifier, RectifierWaveformResult } from '../../utils/analogPhysics';
import { evaluateRectifierWiring } from '../../utils/circuitConnectivity';
import { getSavedLabProgress, saveLabProgress } from '../../utils/ctfSecurity';

type FilterPreset = 'none' | 'c1' | 'c2' | 'both';

// Pin coordinates aligned 1:1 to /kits/bridge-rectifier-kit.jpeg (16:9)
const RECTIFIER_PINS: PatchPin[] = [
  { id: 'pin_br_in1', label: 'AC ~1', x: 49.4, y: 45.8, type: 'input', defaultColor: '#f59e0b' },
  { id: 'pin_br_in2', label: 'AC ~2', x: 51.8, y: 78.6, type: 'input', defaultColor: '#f59e0b' },

  { id: 'pin_c1_pos', label: 'C1 (+)', x: 59.8, y: 24.4, type: 'node', defaultColor: '#ef4444' },
  { id: 'pin_c1_neg', label: 'C1 (-)', x: 60.5, y: 42.6, type: 'ground', defaultColor: '#10b981' },
  { id: 'pin_c2_pos', label: 'C2 (+)', x: 68.6, y: 23.0, type: 'node', defaultColor: '#ef4444' },
  { id: 'pin_c2_neg', label: 'C2 (-)', x: 68.6, y: 42.6, type: 'ground', defaultColor: '#10b981' },

  { id: 'pin_dc_pos', label: 'DC+ / RL+', x: 62.5, y: 60.2, type: 'output', defaultColor: '#ef4444' },
  { id: 'pin_dc_neg', label: 'DC- / RL-', x: 62.2, y: 95.0, type: 'ground', defaultColor: '#10b981' },

  { id: 'pin_dso_ch1', label: 'DSO CH1', x: 87.5, y: 36.0, type: 'input', defaultColor: '#f59e0b' },
  { id: 'pin_dso_ch2', label: 'DSO CH2', x: 87.5, y: 58.0, type: 'output', defaultColor: '#f4f4f5' },
  { id: 'pin_dso_gnd', label: 'DSO GND', x: 87.5, y: 78.0, type: 'ground', defaultColor: '#10b981' },
];

function buildPresetRectifierWires(filterPreset: FilterPreset): PatchWire[] {
  const base: PatchWire[] = [
    { id: 'w1', fromPinId: 'pin_br_in1', toPinId: 'pin_dso_ch1', color: '#f59e0b' },
    { id: 'w2', fromPinId: 'pin_dc_pos', toPinId: 'pin_dso_ch2', color: '#f4f4f5' },
    { id: 'w3', fromPinId: 'pin_dc_neg', toPinId: 'pin_dso_gnd', color: '#10b981' },
  ];

  if (filterPreset === 'c1' || filterPreset === 'both') {
    base.push(
      { id: 'wc1_p', fromPinId: 'pin_dc_pos', toPinId: 'pin_c1_pos', color: '#ef4444' },
      { id: 'wc1_n', fromPinId: 'pin_dc_neg', toPinId: 'pin_c1_neg', color: '#a1a1aa' }
    );
  }
  if (filterPreset === 'c2' || filterPreset === 'both') {
    base.push(
      { id: 'wc2_p', fromPinId: 'pin_dc_pos', toPinId: 'pin_c2_pos', color: '#ef4444' },
      { id: 'wc2_n', fromPinId: 'pin_dc_neg', toPinId: 'pin_c2_neg', color: '#a1a1aa' }
    );
  }

  return base;
}

const FLAT_ZERO_WAVE = new Array(100).fill(0);

export const Expt4BridgeRectifier: React.FC = () => {
  const [wires, setWires] = useState<PatchWire[]>([]);
  const [filterPreset, setFilterPreset] = useState<FilterPreset>('none');
  const [inputVrms, setInputVrms] = useState<number>(12);

  const wiringStatus = useMemo(() => evaluateRectifierWiring(wires), [wires]);
  const presetWires = useMemo(() => buildPresetRectifierWires(filterPreset), [filterPreset]);
  const activeCapUf = wiringStatus.activeFilterUf ?? 0;

  const simResult: RectifierWaveformResult = calculateBridgeRectifier(
    inputVrms,
    activeCapUf,
    1000,
    50,
    100
  );

  const handleSelectFilterPreset = (nextPreset: FilterPreset) => {
    setFilterPreset(nextPreset);
    if (wires.length > 0) {
      const capPinIds = new Set(['pin_c1_pos', 'pin_c1_neg', 'pin_c2_pos', 'pin_c2_neg']);
      const withoutCapWires = wires.filter(
        (w) => !capPinIds.has(w.fromPinId) && !capPinIds.has(w.toPinId)
      );
      const addedCapWires: PatchWire[] = [];
      if (nextPreset === 'c1' || nextPreset === 'both') {
        addedCapWires.push(
          { id: 'wc1_p', fromPinId: 'pin_dc_pos', toPinId: 'pin_c1_pos', color: '#ef4444' },
          { id: 'wc1_n', fromPinId: 'pin_dc_neg', toPinId: 'pin_c1_neg', color: '#a1a1aa' }
        );
      }
      if (nextPreset === 'c2' || nextPreset === 'both') {
        addedCapWires.push(
          { id: 'wc2_p', fromPinId: 'pin_dc_pos', toPinId: 'pin_c2_pos', color: '#ef4444' },
          { id: 'wc2_n', fromPinId: 'pin_dc_neg', toPinId: 'pin_c2_neg', color: '#a1a1aa' }
        );
      }
      setWires([...withoutCapWires, ...addedCapWires]);
    }
  };

  const ch1Active = Boolean(wiringStatus.ch1Connected);
  const ch2Active = Boolean(wiringStatus.ch2Connected);

  return (
    <div className="space-y-3 font-sans text-xs text-zinc-950 dark:text-zinc-100">
      {/* Header */}
      <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
        <div className="min-w-0">
          <h2 className="text-xs font-mono font-extrabold uppercase tracking-wider text-zinc-950 dark:text-zinc-100 flex flex-wrap items-center gap-2">
            <span>Full-Wave Bridge Rectifier with Filter (C)</span>
            <span className="text-[10px] font-mono bg-zinc-200 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-200 px-2 py-0.5 rounded-md border border-zinc-950 dark:border-zinc-500 font-bold">
              AISSMS/WCDE/EX/BR/5/1
            </span>
          </h2>
          <p className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mt-0.5">
            Patch DSO CH1/CH2/GND &amp; FILTERS (C1 = 100 µF / C2 = 1000 µF) across DC(+/-) to observe ~1.4V two-diode drop &amp; 100 Hz ripple
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-zinc-100 dark:bg-[#09090b] p-1 rounded-lg border-2 border-zinc-950 dark:border-zinc-600">
          <span className="text-zinc-600 dark:text-zinc-400 text-[10px] font-mono px-1.5 font-extrabold uppercase">Filters:</span>
          {(
            [
              { id: 'none', label: '0 µF' },
              { id: 'c1', label: 'C1 (100µF)' },
              { id: 'c2', label: 'C2 (1000µF)' },
              { id: 'both', label: 'C1+C2 (1100µF)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectFilterPreset(opt.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                filterPreset === opt.id
                  ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 shadow-[2px_2px_0px_0px_#52525b]'
                  : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hardware Kit Photo + Rotary AC Control */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-9">
          <PatchWireCanvas
            boardKey="rectifier-kit"
            boardTitle="BRIDGE RECTIFIER WITH FILTER (C) // AISSMS/WCDE/EX/BR/5/1"
            boardImageUrl="/kits/bridge-rectifier-kit.jpeg"
            pins={RECTIFIER_PINS}
            wires={wires}
            onWiresChange={setWires}
            presetWires={presetWires}
            connectionStatus={wiringStatus}
          >
            {/* Right DSO Probe Panel Plate */}
            <div className="absolute left-[78.2%] right-0 inset-y-0 bg-[#121214]/95 border-l-2 border-zinc-700 pointer-events-none">
              <div className="absolute top-[14%] inset-x-0 text-center text-[9px] font-mono font-extrabold tracking-wider text-zinc-100 uppercase">
                DSO PROBES
              </div>
              <div className="absolute top-[41.5%] inset-x-0 text-center text-[9px] font-mono font-bold text-amber-300">
                DSO CH1 (AC)
              </div>
              <div className="absolute top-[63.5%] inset-x-0 text-center text-[9px] font-mono font-bold text-zinc-100">
                DSO CH2 (DC)
              </div>
              <div className="absolute top-[83.5%] inset-x-0 text-center text-[9px] font-mono font-extrabold text-emerald-400">
                DSO GND
              </div>
            </div>
          </PatchWireCanvas>
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl p-3 flex flex-col justify-between gap-2.5 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-zinc-950 dark:text-zinc-100 border-b-2 border-zinc-200 dark:border-zinc-800 pb-1.5">
              AC Supply &amp; Filter Status
            </div>
            <RotaryKnob
              label="AC Secondary (Vrms)"
              value={inputVrms}
              min={6}
              max={24}
              step={1}
              unit="V"
              precision={0}
              subLabel="50 Hz Step-Down Secondary"
              onChange={setInputVrms}
            />
            <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-700 text-[11px] font-mono space-y-1">
              <div className="font-extrabold uppercase text-zinc-950 dark:text-zinc-100">Wired Filter Cap:</div>
              <div className="font-bold text-zinc-950 dark:text-zinc-200 tabular-nums">
                {activeCapUf === 0
                  ? '0 µF (Unfiltered 100 Hz)'
                  : `${activeCapUf} µF (${wiringStatus.c1Connected ? 'C1' : ''}${wiringStatus.c1Connected && wiringStatus.c2Connected ? ' + ' : ''}${wiringStatus.c2Connected ? 'C2' : ''})`}
              </div>
              <ul className="list-disc list-inside text-zinc-600 dark:text-zinc-400 space-y-0.5 pt-1 text-[10px]">
                <li>AC ~1 → DSO CH1</li>
                <li>DC+ / RL+ → DSO CH2</li>
                <li>DC- / RL- → DSO GND</li>
                <li>Filter: DC(+/-) → C1 / C2(+/-)</li>
              </ul>
            </div>
          </div>

          <div
            className={`text-[10px] font-mono font-bold border-t-2 border-zinc-200 dark:border-zinc-800 pt-2 ${
              wiringStatus.isReady
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {wiringStatus.isReady
              ? 'DSO probes & GND active — adjust Vrms or C1/C2 to inspect ripple.'
              : 'Output stays 0V until DSO probes & GND are wired.'}
          </div>
        </div>
      </div>

      {/* Virtual DSO Display */}
      <VirtualDSO
        title="Tektronix TDS-2002 DSO // Full-Wave Bridge Rectifier"
        ch1Waveform={ch1Active ? simResult.inputWaveform : FLAT_ZERO_WAVE}
        ch2Waveform={ch2Active ? simResult.outputWaveform : FLAT_ZERO_WAVE}
        ch1Label={`CH1: AC (${inputVrms}Vrms)`}
        ch2Label={`CH2: DC (${activeCapUf > 0 ? `${activeCapUf}µF` : 'No Cap'})`}
        ch1Connected={ch1Active}
        ch2Connected={ch2Active}
        baseFrequencyHz={50}
        initialCh1VoltsPerDiv={5.0}
        initialCh2VoltsPerDiv={5.0}
        initialTimePerDivMs={2.0}
        verificationMode="rectifier"
        verificationProps={{
          expectedCh1Vpp: wiringStatus.isReady ? Number((simResult.peakInputV * 2).toFixed(2)) : undefined,
          expectedCh2Vpp: wiringStatus.isReady ? simResult.dsoOutputVpp : undefined,
          expectedFreq: wiringStatus.isReady ? simResult.outputFrequencyHz : undefined,
          onVerified: (score) => {
            const progress = getSavedLabProgress();
            progress['expt4'] = {
              completed: true,
              score,
              verifiedDate: new Date().toISOString(),
            };
            saveLabProgress(progress);
          },
        }}
      />

      {/* Physics Telemetry Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-white dark:bg-[#141416] p-2.5 border-2 border-zinc-950 dark:border-zinc-500 rounded-xl text-xs font-mono shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">Peak AC Input (Vm):</span>
          <span className="text-zinc-950 dark:text-zinc-100 font-extrabold tabular-nums text-sm">
            {ch1Active ? `${simResult.peakInputV} V` : 'UNWIRED'}
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">Peak Rectified Out:</span>
          <span className="text-zinc-950 dark:text-zinc-100 font-extrabold tabular-nums text-sm">
            {ch2Active ? `${simResult.peakOutputV} V` : 'UNWIRED'}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">Vm - 2·Vd (~1.4V)</span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">DC Vdc &amp; IL (1 kΩ):</span>
          <span className="text-emerald-700 dark:text-emerald-300 font-extrabold tabular-nums text-sm">
            {ch2Active ? `${simResult.dcVoltageV}V · ${simResult.loadCurrentMa}mA` : '---'}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">
            {ch2Active ? 'IL = Vdc / RL' : 'Wire CH2 & GND'}
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">Ripple Vr(pp):</span>
          <span className="text-amber-700 dark:text-amber-400 font-extrabold tabular-nums text-sm">
            {ch2Active ? `${simResult.rippleVoltageVpp} V` : '---'}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">
            {ch2Active ? `r=${simResult.rippleFactor} · C=${activeCapUf}µF` : 'Wire CH2 & GND'}
          </span>
        </div>
      </div>
    </div>
  );
};
