import React, { useState, useMemo } from 'react';
import { PatchWireCanvas } from '../PatchWireCanvas';
import { VirtualDSO } from '../VirtualDSO';
import { RotaryKnob } from '../RotaryKnob';
import { PatchPin, PatchWire } from '../../types/lab';
import { calculateBjtCeAmplifier, BjtWaveformResult } from '../../utils/analogPhysics';
import { evaluateBjtWiring } from '../../utils/circuitConnectivity';
import { getSavedLabProgress, saveLabProgress } from '../../utils/ctfSecurity';
import { AlertTriangle } from 'lucide-react';

// Pin coordinates aligned 1:1 to /kits/bjt-ce-kit.jpeg (16:9)
const BJT_PINS: PatchPin[] = [
  { id: 'pin_cin', label: 'CIN (Vin)', x: 11.4, y: 53.3, type: 'input', defaultColor: '#ef4444' },
  { id: 'pin_gnd_in', label: 'GND (In)', x: 10.6, y: 89.2, type: 'ground', defaultColor: '#10b981' },
  { id: 'pin_vcc', label: '+VCC (+12V)', x: 67.6, y: 20.4, type: 'power', defaultColor: '#ef4444' },
  { id: 'pin_cout', label: 'COUT (Vo)', x: 67.8, y: 43.3, type: 'output', defaultColor: '#f4f4f5' },
  { id: 'pin_gnd_out', label: 'GND (Out)', x: 68.2, y: 89.4, type: 'ground', defaultColor: '#10b981' },

  { id: 'pin_tp_base', label: 'Base (B)', x: 43.8, y: 53.5, type: 'node', defaultColor: '#f59e0b' },
  { id: 'pin_tp_coll', label: 'Collector (C)', x: 47.4, y: 43.5, type: 'node', defaultColor: '#f4f4f5' },
  { id: 'pin_tp_emit', label: 'Emitter (E)', x: 47.4, y: 63.0, type: 'node', defaultColor: '#10b981' },

  { id: 'pin_fg_sig', label: 'FG 1kHz', x: 4.5, y: 34.0, type: 'input', defaultColor: '#f59e0b' },
  { id: 'pin_fg_gnd', label: 'FG GND', x: 4.5, y: 72.0, type: 'ground', defaultColor: '#10b981' },
  { id: 'pin_vcc_src', label: '+12V PSU', x: 88.0, y: 18.0, type: 'power', defaultColor: '#ef4444' },
  { id: 'pin_dso_ch1', label: 'DSO CH1', x: 88.0, y: 42.0, type: 'input', defaultColor: '#f59e0b' },
  { id: 'pin_dso_ch2', label: 'DSO CH2', x: 88.0, y: 64.0, type: 'output', defaultColor: '#f4f4f5' },
  { id: 'pin_bench_gnd', label: 'BENCH GND', x: 88.0, y: 85.0, type: 'ground', defaultColor: '#10b981' },
];

const PRESET_BJT_WIRES: PatchWire[] = [
  { id: 'bw1', fromPinId: 'pin_vcc_src', toPinId: 'pin_vcc', color: '#ef4444' },
  { id: 'bw2', fromPinId: 'pin_fg_sig', toPinId: 'pin_cin', color: '#f59e0b' },
  { id: 'bw3', fromPinId: 'pin_fg_gnd', toPinId: 'pin_gnd_in', color: '#10b981' },
  { id: 'bw4', fromPinId: 'pin_fg_sig', toPinId: 'pin_dso_ch1', color: '#f59e0b' },
  { id: 'bw5', fromPinId: 'pin_cout', toPinId: 'pin_dso_ch2', color: '#f4f4f5' },
  { id: 'bw6', fromPinId: 'pin_gnd_in', toPinId: 'pin_gnd_out', color: '#10b981' },
  { id: 'bw7', fromPinId: 'pin_gnd_out', toPinId: 'pin_bench_gnd', color: '#10b981' },
];

const FLAT_ZERO_WAVE = new Array(100).fill(0);

export const Expt5BjtAmplifier: React.FC = () => {
  const [wires, setWires] = useState<PatchWire[]>([]);
  const [inputMvPeak, setInputMvPeak] = useState<number>(15);
  const [supplyVcc, setSupplyVcc] = useState<number>(12);

  const wiringStatus = useMemo(() => evaluateBjtWiring(wires), [wires]);

  // Ce Bypassed High-Gain Configuration calibrated to Av = 150.0 at +12V VCC
  const simResult: BjtWaveformResult = calculateBjtCeAmplifier(
    inputMvPeak,
    4.7,
    220,
    true,
    supplyVcc,
    100
  );

  const ch1Active = Boolean(wiringStatus.ch1Connected);
  const ch2Active = Boolean(wiringStatus.ch2Connected);

  return (
    <div className="space-y-3 font-sans text-xs text-zinc-950 dark:text-zinc-100">
      {/* Header */}
      <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
        <div className="min-w-0">
          <h2 className="text-xs font-mono font-extrabold uppercase tracking-wider text-zinc-950 dark:text-zinc-100 flex flex-wrap items-center gap-2">
            <span>Single-Stage BJT Common Emitter Amplifier</span>
            <span className="text-[10px] font-mono bg-zinc-200 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-200 px-2 py-0.5 rounded-md border border-zinc-950 dark:border-zinc-500 font-bold">
              EXP-05
            </span>
          </h2>
          <p className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mt-0.5">
            VHS Electronics R.C Coupled Stage (Ce Bypassed · Av ≈ 150) // Patch CIN, COUT, +VCC, GND return, and DSO probes (180° inversion)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ch2Active && (simResult.isClippingTop || simResult.isClippingBottom) && (
            <div className="animate-drawer-reveal flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-800 dark:text-rose-300 border-2 border-rose-600 text-[10px] font-mono font-extrabold uppercase">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Overdrive Clipping Active</span>
            </div>
          )}

          <div className="px-2.5 py-1 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-950 text-[11px] font-mono font-extrabold uppercase border-2 border-zinc-950 dark:border-zinc-100 shadow-[2px_2px_0px_0px_#52525b]">
            Ce Bypassed · High Gain (Av ≈ {simResult.theoreticalGain})
          </div>
        </div>
      </div>

      {/* Hardware Kit Photo + Bench Knobs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-9">
          <PatchWireCanvas
            boardKey="bjt-kit"
            boardTitle="VHS ELECTRONICS R.C COUPLED BJT CE AMPLIFIER"
            boardImageUrl="/kits/bjt-ce-kit.jpeg"
            pins={BJT_PINS}
            wires={wires}
            onWiresChange={setWires}
            presetWires={PRESET_BJT_WIRES}
            connectionStatus={wiringStatus}
          >
            {/* Left Signal Generator Plate */}
            <div className="absolute left-0 w-[7.2%] inset-y-0 bg-[#121214]/95 border-r-2 border-zinc-700 pointer-events-none">
              <div className="absolute top-[18%] inset-x-0 text-center text-[8px] font-mono font-extrabold text-zinc-100 uppercase">
                FG
              </div>
              <div className="absolute top-[39%] inset-x-0 text-center text-[8px] font-mono font-bold text-amber-300">
                1kHz
              </div>
              <div className="absolute top-[77%] inset-x-0 text-center text-[8px] font-mono font-extrabold text-emerald-400">
                GND
              </div>
            </div>

            {/* Right PSU, DSO & Common Bench Ground Plate */}
            <div className="absolute left-[76.5%] right-0 inset-y-0 bg-[#121214]/95 border-l-2 border-zinc-700 pointer-events-none">
              <div className="absolute top-[7%] inset-x-0 text-center text-[9px] font-mono font-extrabold tracking-wider text-zinc-100 uppercase">
                BENCH I/O
              </div>
              <div className="absolute top-[23%] inset-x-0 text-center text-[9px] font-mono font-bold text-rose-300">
                +12V PSU
              </div>
              <div className="absolute top-[47%] inset-x-0 text-center text-[9px] font-mono font-bold text-amber-300">
                DSO CH1
              </div>
              <div className="absolute top-[69%] inset-x-0 text-center text-[9px] font-mono font-bold text-zinc-100">
                DSO CH2
              </div>
              <div className="absolute top-[90%] inset-x-0 text-center text-[9px] font-mono font-extrabold text-emerald-400">
                BENCH GND
              </div>
            </div>
          </PatchWireCanvas>
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl p-3 flex flex-col justify-between gap-2.5 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-zinc-950 dark:text-zinc-100 border-b-2 border-zinc-200 dark:border-zinc-800 pb-1.5">
              Signal Gen &amp; DC Supply
            </div>
            <RotaryKnob
              label="FG Input Vin (Peak)"
              value={inputMvPeak}
              min={5}
              max={100}
              step={5}
              unit="mV"
              precision={0}
              subLabel={`Vpp = ${(inputMvPeak * 2).toFixed(0)} mV (1 kHz)`}
              onChange={setInputMvPeak}
            />
            <RotaryKnob
              label="DC Supply (+VCC)"
              value={supplyVcc}
              min={6}
              max={15}
              step={1}
              unit="V"
              precision={0}
              subLabel="Collector Bias Rail (12V → Av 150)"
              onChange={setSupplyVcc}
            />
            <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-700 text-[10px] font-mono space-y-1">
              <div className="font-extrabold uppercase text-zinc-950 dark:text-zinc-100">Required Patch Links:</div>
              <ul className="list-disc list-inside text-zinc-600 dark:text-zinc-400 space-y-0.5">
                <li>+12V PSU → +VCC (+12V)</li>
                <li>FG GND → GND (In) → GND (Out) → BENCH GND</li>
                <li>FG 1kHz → CIN (Vin)</li>
                <li>DSO CH1 → FG/CIN, CH2 → COUT</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Virtual DSO Display */}
      <VirtualDSO
        title="Tektronix TDS-2002 DSO // BJT Common Emitter Amplifier"
        ch1Waveform={ch1Active ? simResult.inputWaveform.map((mv) => mv / 1000) : FLAT_ZERO_WAVE}
        ch2Waveform={ch2Active ? simResult.outputWaveform : FLAT_ZERO_WAVE}
        ch1Label="CH1: Vin"
        ch2Label="CH2: Vout (180°)"
        ch1Connected={ch1Active}
        ch2Connected={ch2Active}
        baseFrequencyHz={1000}
        initialCh1VoltsPerDiv={0.05}
        initialCh2VoltsPerDiv={1.0}
        initialTimePerDivMs={0.5}
        verificationMode="bjt"
        verificationProps={{
          expectedCh1Vpp: wiringStatus.isReady ? simResult.inputVpp : undefined,
          expectedCh2Vpp: wiringStatus.isReady ? simResult.outputVpp : undefined,
          expectedGain: wiringStatus.isReady ? simResult.gainAv : undefined,
          onVerified: (score) => {
            const progress = getSavedLabProgress();
            progress['expt5'] = {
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
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">Input Signal (Vin,pp):</span>
          <span className="text-zinc-950 dark:text-zinc-100 font-extrabold tabular-nums text-sm">
            {ch1Active ? `${(simResult.inputVpp * 1000).toFixed(0)} mVpp` : 'UNWIRED'}
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">Output &amp; Load IL:</span>
          <span className="text-zinc-950 dark:text-zinc-100 font-extrabold tabular-nums text-sm">
            {ch2Active ? `${simResult.outputVpp}Vpp · ${simResult.loadCurrentMaRms}mA` : 'UNWIRED'}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">
            {ch2Active ? `IL(pk)=${simResult.loadCurrentMaPeak}mA @ ${simResult.loadResistanceKohm}kΩ` : 'Patch COUT & GND'}
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">Voltage Gain (Av):</span>
          <span className="text-emerald-700 dark:text-emerald-300 font-extrabold tabular-nums text-sm">
            {ch2Active ? simResult.gainAv : '---'}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">
            Th: ~{simResult.theoreticalGain} (Ce Bypassed)
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">Phase &amp; Q-Point:</span>
          <span className="text-amber-700 dark:text-amber-400 font-extrabold text-sm">
            {ch2Active ? '180° Inverted' : '---'}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">
            {ch2Active ? `VCEQ=${simResult.operatingPointVceq}V · ICQ=${simResult.icqMa}mA` : 'Connect circuit + GND'}
          </span>
        </div>
      </div>
    </div>
  );
};
