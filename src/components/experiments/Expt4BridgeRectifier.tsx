import React, { useState, useMemo } from 'react';
import { PatchWireCanvas } from '../PatchWireCanvas';
import { RectifierBoardReplica } from '../BoardReplicas';
import { VirtualDSO } from '../VirtualDSO';
import { RotaryKnob } from '../RotaryKnob';
import { PatchPin, PatchWire } from '../../types/lab';
import { calculateBridgeRectifier, RectifierWaveformResult } from '../../utils/analogPhysics';
import { evaluateRectifierWiring } from '../../utils/circuitConnectivity';
import { getSavedLabProgress, saveLabProgress } from '../../utils/ctfSecurity';

type FilterPreset = 'none' | 'c1' | 'c2' | 'both';

// Pin coordinates aligned 1:1 to RectifierBoardReplica & /assets/kits/rectifier-kit.jpg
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
  { id: 'pin_dso_ch2', label: 'DSO CH2', x: 87.5, y: 58.0, type: 'output', defaultColor: '#efe6d5' },
  { id: 'pin_dso_gnd', label: 'DSO GND', x: 87.5, y: 78.0, type: 'ground', defaultColor: '#10b981' },
];

function buildPresetRectifierWires(filterPreset: FilterPreset): PatchWire[] {
  const base: PatchWire[] = [
    { id: 'w1', fromPinId: 'pin_br_in1', toPinId: 'pin_dso_ch1', color: '#f59e0b' },
    { id: 'w2', fromPinId: 'pin_dc_pos', toPinId: 'pin_dso_ch2', color: '#efe6d5' },
    { id: 'w3', fromPinId: 'pin_dc_neg', toPinId: 'pin_dso_gnd', color: '#10b981' },
  ];

  if (filterPreset === 'c1' || filterPreset === 'both') {
    base.push(
      { id: 'wc1_p', fromPinId: 'pin_dc_pos', toPinId: 'pin_c1_pos', color: '#ef4444' },
      { id: 'wc1_n', fromPinId: 'pin_dc_neg', toPinId: 'pin_c1_neg', color: '#c8bca4' }
    );
  }
  if (filterPreset === 'c2' || filterPreset === 'both') {
    base.push(
      { id: 'wc2_p', fromPinId: 'pin_dc_pos', toPinId: 'pin_c2_pos', color: '#ef4444' },
      { id: 'wc2_n', fromPinId: 'pin_dc_neg', toPinId: 'pin_c2_neg', color: '#c8bca4' }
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
          { id: 'wc1_n', fromPinId: 'pin_dc_neg', toPinId: 'pin_c1_neg', color: '#c8bca4' }
        );
      }
      if (nextPreset === 'c2' || nextPreset === 'both') {
        addedCapWires.push(
          { id: 'wc2_p', fromPinId: 'pin_dc_pos', toPinId: 'pin_c2_pos', color: '#ef4444' },
          { id: 'wc2_n', fromPinId: 'pin_dc_neg', toPinId: 'pin_c2_neg', color: '#c8bca4' }
        );
      }
      setWires([...withoutCapWires, ...addedCapWires]);
    }
  };

  const ch1Active = Boolean(wiringStatus.ch1Connected);
  const ch2Active = Boolean(wiringStatus.ch2Connected);

  return (
    <div className="space-y-3 font-sans text-xs text-[#0f1f17] dark:text-[#efe6d5]">
      {/* Header */}
      <div className="bg-[#fcf9f2] dark:bg-[#162b20] border border-[#c8bca4] dark:border-[#2f523f] rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-sm">
        <div className="min-w-0">
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-[#0f1f17] dark:text-[#efe6d5] flex flex-wrap items-center gap-2">
            <span>Full-Wave Bridge Rectifier with Filter (C)</span>
            <span className="text-[10px] font-mono bg-[#ebe2ce] dark:bg-[#1d382a] text-[#0f1f17] dark:text-[#e2d4b7] px-2 py-0.5 rounded-md border border-[#c8bca4] dark:border-[#2f523f] font-bold">
              AISSMS/WCDE/EX/BR/5/1
            </span>
          </h2>
          <p className="text-[11px] font-mono text-[#335141] dark:text-[#c8bca4] mt-0.5">
            Patch DSO CH1/CH2/GND &amp; FILTERS (C1 = 100 µF / C2 = 1000 µF) across DC(+/-) to observe ~1.4V two-diode drop &amp; 100 Hz ripple
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#f5efe2] dark:bg-[#0f1f17] p-1 rounded-lg border border-[#c8bca4] dark:border-[#2f523f]">
          <span className="text-[#335141] dark:text-[#c8bca4] text-[10px] font-mono px-1.5 font-bold uppercase">Filters:</span>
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
              className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filterPreset === opt.id
                  ? 'bg-[#162b20] text-[#efe6d5] dark:bg-[#e2d4b7] dark:text-[#0f1f17]'
                  : 'text-[#335141] dark:text-[#c8bca4] hover:text-[#0f1f17] dark:hover:text-[#efe6d5]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Board Replica + Rotary AC Control */}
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
            <div className="absolute left-[78.2%] right-0 inset-y-0 bg-[#162b20]/95 border-l border-[#2f523f] pointer-events-none">
              <div className="absolute top-[14%] inset-x-0 text-center text-[9px] font-mono font-bold tracking-wider text-[#e2d4b7] uppercase">
                DSO PROBES
              </div>
              <div className="absolute top-[41.5%] inset-x-0 text-center text-[9px] font-mono font-semibold text-[#f59e0b]">
                DSO CH1 (AC)
              </div>
              <div className="absolute top-[63.5%] inset-x-0 text-center text-[9px] font-mono font-semibold text-[#efe6d5]">
                DSO CH2 (DC)
              </div>
              <div className="absolute top-[83.5%] inset-x-0 text-center text-[9px] font-mono font-semibold text-emerald-300">
                DSO GND
              </div>
            </div>
          </PatchWireCanvas>
        </div>

        <div className="lg:col-span-3 bg-[#fcf9f2] dark:bg-[#162b20] border border-[#c8bca4] dark:border-[#2f523f] rounded-xl p-3 flex flex-col justify-between gap-2.5 shadow-sm">
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0f1f17] dark:text-[#efe6d5] border-b border-[#d4c8ae] dark:border-[#2f523f] pb-1.5">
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
            <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#0f1f17] border border-[#c8bca4] dark:border-[#2f523f] text-[11px] font-mono space-y-1">
              <div className="font-bold uppercase text-[#0f1f17] dark:text-[#efe6d5]">Wired Filter Cap:</div>
              <div className="font-bold text-[#162b20] dark:text-[#e2d4b7] tabular-nums">
                {activeCapUf === 0
                  ? '0 µF (Unfiltered 100 Hz)'
                  : `${activeCapUf} µF (${wiringStatus.c1Connected ? 'C1' : ''}${wiringStatus.c1Connected && wiringStatus.c2Connected ? ' + ' : ''}${wiringStatus.c2Connected ? 'C2' : ''})`}
              </div>
              <ul className="list-disc list-inside text-[#335141] dark:text-[#c8bca4] space-y-0.5 pt-1 text-[10px]">
                <li>AC ~1 → DSO CH1</li>
                <li>DC+ / RL+ → DSO CH2</li>
                <li>DC- / RL- → DSO GND</li>
                <li>Filter: DC(+/-) → C1 / C2(+/-)</li>
              </ul>
            </div>
          </div>

          <div
            className={`text-[10px] font-mono border-t border-[#d4c8ae] dark:border-[#2f523f] pt-2 ${
              wiringStatus.isReady
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-[#5c7263] dark:text-[#c8bca4]'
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-[#fcf9f2] dark:bg-[#162b20] p-2.5 border border-[#c8bca4] dark:border-[#2f523f] rounded-xl text-xs font-mono shadow-sm">
        <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#1d382a] border border-[#c8bca4] dark:border-[#2f523f]">
          <span className="text-[10px] text-[#335141] dark:text-[#c8bca4] uppercase font-bold block">Peak AC Input (Vm):</span>
          <span className="text-[#0f1f17] dark:text-[#efe6d5] font-bold tabular-nums text-sm">
            {ch1Active ? `${simResult.peakInputV} V` : 'UNWIRED'}
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#1d382a] border border-[#c8bca4] dark:border-[#2f523f]">
          <span className="text-[10px] text-[#335141] dark:text-[#c8bca4] uppercase font-bold block">Peak Rectified Out:</span>
          <span className="text-[#0f1f17] dark:text-[#efe6d5] font-bold tabular-nums text-sm">
            {ch2Active ? `${simResult.peakOutputV} V` : 'UNWIRED'}
          </span>
          <span className="text-[9px] text-[#5c7263] dark:text-[#c8bca4]/80 block">Vm - 2·Vd (~1.4V)</span>
        </div>
        <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#1d382a] border border-[#c8bca4] dark:border-[#2f523f]">
          <span className="text-[10px] text-[#335141] dark:text-[#c8bca4] uppercase font-bold block">DC Vdc &amp; IL (1 kΩ):</span>
          <span className="text-emerald-700 dark:text-emerald-300 font-bold tabular-nums text-sm">
            {ch2Active ? `${simResult.dcVoltageV}V · ${simResult.loadCurrentMa}mA` : '---'}
          </span>
          <span className="text-[9px] text-[#5c7263] dark:text-[#c8bca4]/80 block">
            {ch2Active ? 'IL = Vdc / RL' : 'Wire CH2 & GND'}
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#1d382a] border border-[#c8bca4] dark:border-[#2f523f]">
          <span className="text-[10px] text-[#335141] dark:text-[#c8bca4] uppercase font-bold block">Ripple Vr(pp):</span>
          <span className="text-amber-700 dark:text-[#f59e0b] font-bold tabular-nums text-sm">
            {ch2Active ? `${simResult.rippleVoltageVpp} V` : '---'}
          </span>
          <span className="text-[9px] text-[#5c7263] dark:text-[#c8bca4]/80 block">
            {ch2Active ? `r=${simResult.rippleFactor} · C=${activeCapUf}µF` : 'Wire CH2 & GND'}
          </span>
        </div>
      </div>
    </div>
  );
};
