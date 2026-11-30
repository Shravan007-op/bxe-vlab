import React, { useState, useMemo } from 'react';
import { PatchWireCanvas } from '../PatchWireCanvas';
import { VirtualDSO } from '../VirtualDSO';
import { RotaryKnob } from '../RotaryKnob';
import { PatchPin, PatchWire } from '../../types/lab';
import { calculateOpAmp741, OpAmpWaveformResult } from '../../utils/analogPhysics';
import { evaluateOpAmpWiring } from '../../utils/circuitConnectivity';
import { getSavedLabProgress, saveLabProgress } from '../../utils/ctfSecurity';
import { AlertTriangle } from 'lucide-react';

// Pin coordinates aligned 1:1 to /kits/opamp-741-kit.jpeg (16:9)
const OPAMP_PINS: PatchPin[] = [
  { id: 'pin_10k_1', label: '10kΩ L', x: 20.5, y: 22.8, type: 'node', defaultColor: '#f59e0b' },
  { id: 'pin_10k_2', label: '10kΩ R', x: 37.8, y: 22.8, type: 'node', defaultColor: '#f59e0b' },

  { id: 'pin_r1_in', label: '1kΩ-A L', x: 19.6, y: 38.8, type: 'node', defaultColor: '#f59e0b' },
  { id: 'pin_op_2', label: 'Pin 2 (-)', x: 37.8, y: 38.0, type: 'node', defaultColor: '#f59e0b' },
  { id: 'pin_noninv_in', label: 'Aux In', x: 19.1, y: 65.2, type: 'node', defaultColor: '#f59e0b' },
  { id: 'pin_op_3', label: 'Pin 3 (+)', x: 37.9, y: 64.5, type: 'node', defaultColor: '#f4f4f5' },

  { id: 'pin_op_vpos', label: '+Vcc (+12V)', x: 48.2, y: 18.8, type: 'power', defaultColor: '#ef4444' },
  { id: 'pin_op_gnd_top', label: 'GND', x: 58.7, y: 18.4, type: 'ground', defaultColor: '#10b981' },
  { id: 'pin_op_vneg', label: '-Vcc (-12V)', x: 65.8, y: 18.4, type: 'power', defaultColor: '#a1a1aa' },

  { id: 'pin_1k_fb1', label: '1kΩ-B L', x: 44.6, y: 28.0, type: 'node', defaultColor: '#a1a1aa' },
  { id: 'pin_rf_node', label: '1kΩ-B R', x: 59.7, y: 27.6, type: 'node', defaultColor: '#a1a1aa' },
  { id: 'pin_op_6', label: 'Pin 6 (OUT)', x: 60.0, y: 49.0, type: 'output', defaultColor: '#f4f4f5' },

  { id: 'pin_gnd_1', label: 'GND L', x: 17.6, y: 94.2, type: 'ground', defaultColor: '#10b981' },
  { id: 'pin_gnd_2', label: 'GND M', x: 37.3, y: 93.8, type: 'ground', defaultColor: '#10b981' },
  { id: 'pin_gnd_3', label: 'GND R', x: 61.3, y: 92.2, type: 'ground', defaultColor: '#10b981' },

  { id: 'pin_fg_sig', label: 'FG Vin', x: 5.5, y: 50.0, type: 'input', defaultColor: '#ef4444' },
  { id: 'pin_fg_gnd', label: 'FG GND', x: 5.5, y: 78.0, type: 'ground', defaultColor: '#10b981' },
  { id: 'pin_psu_pos', label: '+12V PSU', x: 87.5, y: 18.0, type: 'power', defaultColor: '#ef4444' },
  { id: 'pin_psu_neg', label: '-12V PSU', x: 87.5, y: 33.5, type: 'power', defaultColor: '#a1a1aa' },
  { id: 'pin_dso_ch1', label: 'DSO CH1', x: 87.5, y: 51.0, type: 'input', defaultColor: '#f59e0b' },
  { id: 'pin_dso_ch2', label: 'DSO CH2', x: 87.5, y: 68.5, type: 'output', defaultColor: '#f4f4f5' },
  { id: 'pin_bench_gnd', label: 'PSU/DSO GND', x: 87.5, y: 85.5, type: 'ground', defaultColor: '#10b981' },
];

function buildOpAmpPresetWires(
  mode: 'inverting' | 'non-inverting',
  r1Kohm: number,
  rfKohm: number
): PatchWire[] {
  const base: PatchWire[] = [
    { id: 'oa_vp', fromPinId: 'pin_psu_pos', toPinId: 'pin_op_vpos', color: '#ef4444' },
    { id: 'oa_vn', fromPinId: 'pin_psu_neg', toPinId: 'pin_op_vneg', color: '#a1a1aa' },
    { id: 'oa_gnd', fromPinId: 'pin_fg_gnd', toPinId: 'pin_gnd_1', color: '#10b981' },
    { id: 'oa_sup_gnd', fromPinId: 'pin_op_gnd_top', toPinId: 'pin_gnd_3', color: '#10b981' },
    { id: 'oa_bench_gnd', fromPinId: 'pin_gnd_3', toPinId: 'pin_bench_gnd', color: '#10b981' },
    { id: 'oa_ch1', fromPinId: 'pin_fg_sig', toPinId: 'pin_dso_ch1', color: '#f59e0b' },
    { id: 'oa_ch2', fromPinId: 'pin_op_6', toPinId: 'pin_dso_ch2', color: '#f4f4f5' },
  ];

  if (mode === 'inverting') {
    base.push({ id: 'oa_p3_gnd', fromPinId: 'pin_op_3', toPinId: 'pin_gnd_2', color: '#10b981' });
    if (r1Kohm >= 10) {
      base.push(
        { id: 'oa_r1_a', fromPinId: 'pin_fg_sig', toPinId: 'pin_10k_1', color: '#ef4444' },
        { id: 'oa_r1_b', fromPinId: 'pin_10k_2', toPinId: 'pin_op_2', color: '#f59e0b' }
      );
    } else {
      base.push({ id: 'oa_r1_a', fromPinId: 'pin_fg_sig', toPinId: 'pin_r1_in', color: '#ef4444' });
    }
  } else {
    base.push({ id: 'oa_p3_sig', fromPinId: 'pin_fg_sig', toPinId: 'pin_op_3', color: '#ef4444' });
    if (r1Kohm >= 10) {
      base.push(
        { id: 'oa_r1_a', fromPinId: 'pin_gnd_2', toPinId: 'pin_10k_1', color: '#10b981' },
        { id: 'oa_r1_b', fromPinId: 'pin_10k_2', toPinId: 'pin_op_2', color: '#f59e0b' }
      );
    } else {
      base.push({ id: 'oa_r1_a', fromPinId: 'pin_gnd_2', toPinId: 'pin_r1_in', color: '#10b981' });
    }
  }

  if (rfKohm >= 10) {
    base.push(
      { id: 'oa_rf_a', fromPinId: 'pin_op_2', toPinId: 'pin_10k_1', color: '#f59e0b' },
      { id: 'oa_rf_b', fromPinId: 'pin_10k_2', toPinId: 'pin_op_6', color: '#f4f4f5' }
    );
  } else {
    base.push(
      { id: 'oa_rf_a', fromPinId: 'pin_op_2', toPinId: 'pin_1k_fb1', color: '#f59e0b' },
      { id: 'oa_rf_b', fromPinId: 'pin_rf_node', toPinId: 'pin_op_6', color: '#f4f4f5' }
    );
  }

  return base;
}

const FLAT_ZERO_WAVE = new Array(100).fill(0);

export const Expt6OpAmp741: React.FC = () => {
  const [wires, setWires] = useState<PatchWire[]>([]);
  const [mode, setMode] = useState<'inverting' | 'non-inverting'>('inverting');
  const [inputType, setInputType] = useState<'AC' | 'DC'>('AC');
  const [rfKohm, setRfKohm] = useState<number>(10);
  const [r1Kohm, setR1Kohm] = useState<number>(1);
  const [inputVPeak, setInputVPeak] = useState<number>(0.5);
  const [dcInputV, setDcInputV] = useState<number>(0.5);

  const wiringStatus = useMemo(() => evaluateOpAmpWiring(wires, mode), [wires, mode]);

  const effectiveR1Kohm = wiringStatus.detectedR1Kohm ?? r1Kohm;
  const effectiveRfKohm = wiringStatus.detectedRfKohm ?? rfKohm;

  const presetWires = useMemo(
    () => buildOpAmpPresetWires(mode, r1Kohm, rfKohm),
    [mode, r1Kohm, rfKohm]
  );

  const handleApplyPairing = (nextR1: number, nextRf: number) => {
    setR1Kohm(nextR1);
    setRfKohm(nextRf);
    if (wires.length > 0) {
      setWires(buildOpAmpPresetWires(mode, nextR1, nextRf));
    }
  };

  const simResult: OpAmpWaveformResult = calculateOpAmp741(
    mode,
    inputType === 'DC' ? dcInputV : inputVPeak,
    effectiveRfKohm,
    effectiveR1Kohm,
    12,
    100,
    inputType
  );

  const ch1Active = Boolean(wiringStatus.ch1Connected);
  const ch2Active = Boolean(wiringStatus.ch2Connected);

  return (
    <div className="space-y-3 font-sans text-xs text-zinc-950 dark:text-zinc-100">
      {/* Compact Header */}
      <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
        <div className="min-w-0">
          <h2 className="text-sm font-mono font-extrabold uppercase tracking-tight text-zinc-950 dark:text-zinc-100 flex flex-wrap items-center gap-2">
            <span>Inverting &amp; Non-Inverting Amplifier using IC 741</span>
            <span className="text-[10px] font-mono bg-zinc-200 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-200 px-2 py-0.5 rounded-md border border-zinc-950 dark:border-zinc-500 font-bold">
              EXP-06
            </span>
          </h2>
          <p className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mt-0.5">
            Hi-Tech Electronics Pune-30 Kit // Patch 1 kΩ / 10 kΩ R1 &amp; Rf loops, ±12V rails, GND bus, AC/DC source, and DSO probes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ch2Active && simResult.isSaturated && (
            <div className="animate-drawer-reveal flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-800 dark:text-rose-300 border-2 border-rose-600 text-[10px] font-mono font-extrabold uppercase">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Saturated (±{simResult.saturationRailV}V)</span>
            </div>
          )}

          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-[#09090b] p-1 rounded-lg border-2 border-zinc-950 dark:border-zinc-600">
            <button
              type="button"
              onClick={() => {
                setMode('inverting');
                if (wires.length > 0) setWires(buildOpAmpPresetWires('inverting', r1Kohm, rfKohm));
              }}
              className={`px-3 py-1 rounded-md text-[11px] font-mono font-bold uppercase transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'inverting'
                  ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 shadow-[2px_2px_0px_0px_#52525b]'
                  : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
              }`}
            >
              Inverting
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('non-inverting');
                if (wires.length > 0) setWires(buildOpAmpPresetWires('non-inverting', r1Kohm, rfKohm));
              }}
              className={`px-3 py-1 rounded-md text-[11px] font-mono font-bold uppercase transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'non-inverting'
                  ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 shadow-[2px_2px_0px_0px_#52525b]'
                  : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
              }`}
            >
              Non-Inverting
            </button>
          </div>
        </div>
      </div>

      {/* Hardware IC 741 Kit Photo + Side Plates + Added 10 kΩ Resistor + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-9">
          <PatchWireCanvas
            boardKey="opamp-kit"
            boardTitle="HI-TECH ELECTRONICS PUNE-30 // IC 741 OP-AMP TRAINER"
            boardImageUrl="/kits/opamp-741-kit.jpeg"
            pins={OPAMP_PINS}
            wires={wires}
            onWiresChange={setWires}
            presetWires={presetWires}
            connectionStatus={wiringStatus}
          >
            {/* Left Source Margin Plate */}
            <div className="absolute left-0 top-0 bottom-0 w-[8.0%] bg-[#121214]/95 border-r-2 border-zinc-700 pointer-events-none">
              <div className="absolute top-[12%] inset-x-0 text-center text-[9px] font-mono font-extrabold text-zinc-100 tracking-wider uppercase">
                SRC
              </div>
              <div className="absolute top-[55.5%] inset-x-0 text-center text-[9px] font-mono font-bold text-rose-300">
                FG Vin
              </div>
              <div className="absolute top-[83.5%] inset-x-0 text-center text-[9px] font-mono font-extrabold text-emerald-400">
                FG GND
              </div>
              <div className="absolute bottom-2 inset-x-0 text-center text-[8px] font-mono text-zinc-400">
                {inputType === 'DC' ? 'DC SRC' : '1kHz'}
              </div>
            </div>

            {/* Right Bench PSU / DSO / Common Ground Margin Plate */}
            <div className="absolute left-[79.5%] right-0 top-0 bottom-0 bg-[#121214]/95 border-l-2 border-zinc-700 pointer-events-none">
              <div className="absolute top-[6%] inset-x-0 text-center text-[9px] font-mono font-extrabold text-zinc-100 tracking-wider uppercase">
                BENCH I/O
              </div>
              <div className="absolute top-[23.5%] inset-x-0 text-center text-[9px] font-mono font-bold text-rose-300">
                +12V PSU
              </div>
              <div className="absolute top-[39%] inset-x-0 text-center text-[9px] font-mono font-bold text-zinc-300">
                -12V PSU
              </div>
              <div className="absolute top-[56.5%] inset-x-0 text-center text-[9px] font-mono font-bold text-amber-300">
                DSO CH1
              </div>
              <div className="absolute top-[74%] inset-x-0 text-center text-[9px] font-mono font-bold text-zinc-100">
                DSO CH2
              </div>
              <div className="absolute top-[91%] inset-x-0 text-center text-[8px] font-mono font-extrabold text-emerald-400">
                PSU/DSO GND
              </div>
            </div>

            {/* Added 10 kΩ (Brown-Black-Orange-Gold) Axial Resistor spanning pin_10k_1 -> pin_10k_2 */}
            <div
              style={{ left: '20.5%', top: '22.8%', width: '17.3%' }}
              className="absolute -translate-y-1/2 pointer-events-none z-15 flex flex-col items-center"
            >
              <svg viewBox="0 0 180 40" className="w-full h-7 drop-shadow-md">
                <line x1="0" y1="20" x2="42" y2="20" stroke="#f4f4f5" strokeWidth="3.5" />
                <line x1="138" y1="20" x2="180" y2="20" stroke="#f4f4f5" strokeWidth="3.5" />
                <rect x="40" y="7" width="100" height="26" rx="8" fill="#d6b48c" stroke="#5c4730" strokeWidth="1.5" />
                {/* Brown (1), Black (0), Orange (x1k), Gold (±5%) */}
                <rect x="54" y="7" width="10" height="26" fill="#78350f" />
                <rect x="74" y="7" width="10" height="26" fill="#18181b" />
                <rect x="94" y="7" width="10" height="26" fill="#ea580c" />
                <rect x="118" y="7" width="8" height="26" fill="#eab308" />
              </svg>
              <span className="-mt-1 px-1.5 py-0.5 rounded bg-zinc-950/95 border border-zinc-600 text-[9px] font-mono font-bold text-zinc-100 whitespace-nowrap">
                10 kΩ (Added)
              </span>
            </div>
          </PatchWireCanvas>
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl p-3.5 flex flex-col justify-between gap-2.5 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-zinc-950 dark:text-zinc-100 border-b-2 border-zinc-200 dark:border-zinc-800 pb-1.5">
              Source &amp; Resistor Loop
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 font-extrabold uppercase block">
                Input Source Coupling:
              </span>
              <div className="grid grid-cols-2 gap-1 bg-zinc-100 dark:bg-[#09090b] p-1 rounded-lg border-2 border-zinc-950 dark:border-zinc-600">
                <button
                  type="button"
                  onClick={() => setInputType('AC')}
                  className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold uppercase transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    inputType === 'AC'
                      ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 shadow-[2px_2px_0px_0px_#52525b]'
                      : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                  }`}
                >
                  AC Signal
                </button>
                <button
                  type="button"
                  onClick={() => setInputType('DC')}
                  className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold uppercase transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    inputType === 'DC'
                      ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 shadow-[2px_2px_0px_0px_#52525b]'
                      : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                  }`}
                >
                  DC Input
                </button>
              </div>
            </div>

            {inputType === 'AC' ? (
              <RotaryKnob
                label="AC Input Vin (Peak)"
                value={inputVPeak}
                min={0.1}
                max={3.0}
                step={0.1}
                unit="V"
                precision={1}
                subLabel={`Vpp = ${(inputVPeak * 2).toFixed(1)} V (1 kHz)`}
                onChange={setInputVPeak}
              />
            ) : (
              <RotaryKnob
                label="DC Input Vin (Level)"
                value={dcInputV}
                min={-3.0}
                max={3.0}
                step={0.1}
                unit="V"
                precision={1}
                subLabel={`DC Bias (${dcInputV >= 0 ? '+' : ''}${dcInputV.toFixed(1)} V)`}
                onChange={setDcInputV}
              />
            )}

            <div className="space-y-1">
              <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 font-extrabold uppercase block">
                Kit Pairing (R1 / Rf):
              </span>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { r1: 1, rf: 10, label: '1k/10k' },
                  { r1: 10, rf: 1, label: '10k/1k' },
                  { r1: 1, rf: 1, label: '1k/1k' },
                ].map((pair) => {
                  const active = effectiveR1Kohm === pair.r1 && effectiveRfKohm === pair.rf;
                  return (
                    <button
                      key={pair.label}
                      type="button"
                      onClick={() => handleApplyPairing(pair.r1, pair.rf)}
                      className={`px-1.5 py-1.5 rounded-md text-[10px] font-mono font-bold border-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 border-zinc-950 dark:border-zinc-100 shadow-[2px_2px_0px_0px_#52525b]'
                          : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-[#1c1c1f] dark:hover:bg-zinc-800 text-zinc-950 dark:text-zinc-100 border-zinc-950 dark:border-zinc-600'
                      }`}
                    >
                      {pair.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label htmlFor="opamp-r1" className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 font-extrabold uppercase block mb-0.5">
                  R1 (Input)
                </label>
                <select
                  id="opamp-r1"
                  value={effectiveR1Kohm}
                  onChange={(e) => handleApplyPairing(parseFloat(e.target.value), effectiveRfKohm)}
                  className="w-full rounded-lg bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-600 px-2 py-1.5 text-xs text-zinc-950 dark:text-zinc-100 font-bold font-mono focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-zinc-300"
                >
                  <option value={1}>1 kΩ</option>
                  <option value={10}>10 kΩ</option>
                </select>
              </div>

              <div>
                <label htmlFor="opamp-rf" className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 font-extrabold uppercase block mb-0.5">
                  Rf (Feedback)
                </label>
                <select
                  id="opamp-rf"
                  value={effectiveRfKohm}
                  onChange={(e) => handleApplyPairing(effectiveR1Kohm, parseFloat(e.target.value))}
                  className="w-full rounded-lg bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-600 px-2 py-1.5 text-xs text-zinc-950 dark:text-zinc-100 font-bold font-mono focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-zinc-300"
                >
                  <option value={1}>1 kΩ</option>
                  <option value={10}>10 kΩ</option>
                </select>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-700 text-[10px] font-mono space-y-1">
              <div className="font-extrabold text-zinc-950 dark:text-zinc-100 tabular-nums">
                R1={effectiveR1Kohm}kΩ · Rf={effectiveRfKohm}kΩ · Av={simResult.theoreticalGain}
              </div>
              <ul className="list-disc list-inside text-zinc-600 dark:text-zinc-400 space-y-0.5">
                <li>±12V PSU → +Vcc/-Vcc; GND → GND Bus → PSU/DSO GND</li>
                {mode === 'inverting' ? (
                  <>
                    <li>R1: FG Vin → 1k/10k → Pin 2 (-)</li>
                    <li>Pin 3 (+) → GND Bus</li>
                  </>
                ) : (
                  <>
                    <li>FG Vin → Pin 3 (+)</li>
                    <li>R1: GND → 1k/10k → Pin 2 (-)</li>
                  </>
                )}
                <li>Rf: Pin 2 (-) → 10k/1k → Pin 6</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Virtual DSO Display */}
      <VirtualDSO
        title={`Tektronix TDS-2002 DSO // IC 741 (${inputType} Mode)`}
        ch1Waveform={ch1Active ? simResult.inputWaveform : FLAT_ZERO_WAVE}
        ch2Waveform={ch2Active ? simResult.outputWaveform : FLAT_ZERO_WAVE}
        ch1Label={inputType === 'DC' ? 'CH1: DC Vin' : 'CH1: Vin'}
        ch2Label={inputType === 'DC' ? 'CH2: DC Vout' : `CH2: Vout (${simResult.phaseShiftDeg}°)`}
        ch1Connected={ch1Active}
        ch2Connected={ch2Active}
        signalMode={inputType}
        baseFrequencyHz={1000}
        initialCh1VoltsPerDiv={1.0}
        initialCh2VoltsPerDiv={5.0}
        verificationMode="opamp"
        verificationProps={{
          expectedCh1Vpp: wiringStatus.isReady && inputType === 'AC' ? simResult.inputVpp : undefined,
          expectedCh2Vpp: wiringStatus.isReady && inputType === 'AC' ? simResult.outputVpp : undefined,
          expectedCh1Dc: wiringStatus.isReady && inputType === 'DC' ? simResult.dcInputV : undefined,
          expectedCh2Dc: wiringStatus.isReady && inputType === 'DC' ? simResult.dcOutputV : undefined,
          expectedGain: wiringStatus.isReady ? simResult.actualGain : undefined,
          onVerified: (score) => {
            const progress = getSavedLabProgress();
            progress['expt6'] = {
              completed: true,
              score,
              verifiedDate: new Date().toISOString(),
            };
            saveLabProgress(progress);
          },
        }}
      />

      {/* Dense Physics & KCL Telemetry Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2 bg-white dark:bg-[#141416] p-3 border-2 border-zinc-950 dark:border-zinc-500 rounded-xl text-xs font-mono shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">
            {inputType === 'DC' ? 'Vin → Vout (DC):' : 'Vin → Vout (Vpp):'}
          </span>
          <span className="text-zinc-950 dark:text-zinc-100 font-extrabold tabular-nums text-sm">
            {inputType === 'DC'
              ? `${ch1Active ? `${simResult.dcInputV >= 0 ? '+' : ''}${simResult.dcInputV.toFixed(2)}V` : 'NC'} → ${ch2Active ? `${simResult.dcOutputV >= 0 ? '+' : ''}${simResult.dcOutputV.toFixed(2)}V` : '---'}`
              : `${ch1Active ? `${simResult.inputVpp}V` : 'NC'} → ${ch2Active ? `${simResult.outputVpp}V` : '---'}`}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">
            {inputType === 'DC'
              ? `Polarity: ${ch2Active ? (mode === 'inverting' ? 'Inverted' : 'Same') : '---'}`
              : `Phase: ${ch2Active ? `${simResult.phaseShiftDeg}°` : '---'}`}
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">Th. / Practical Av:</span>
          <span className="text-emerald-700 dark:text-emerald-300 font-extrabold tabular-nums text-sm">
            {ch2Active ? `${simResult.theoreticalGain} / ${simResult.actualGain}` : '---'}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">
            {mode === 'inverting' ? `-Rf/R1 = -${effectiveRfKohm}/${effectiveR1Kohm}` : `1+Rf/R1 = 1+${effectiveRfKohm}/${effectiveR1Kohm}`}
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">Input Iin:</span>
          <span className="text-zinc-950 dark:text-zinc-100 font-extrabold tabular-nums text-sm">
            {!ch2Active
              ? 'UNWIRED'
              : mode === 'inverting'
              ? `${simResult.inputCurrentMaPeak.toFixed(3)} mA`
              : '~0.08 µA'}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">
            {mode === 'inverting' ? 'Pin 2 Virtual GND' : 'Pin 3 High-Z'}
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">
            {mode === 'inverting' ? 'Feedback If:' : 'Divider Idiv:'}
          </span>
          <span className="text-amber-700 dark:text-amber-400 font-extrabold tabular-nums text-sm">
            {ch2Active ? `${simResult.feedbackCurrentMaPeak.toFixed(3)} mA` : '---'}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">
            {!ch2Active
              ? 'Patch feedback, GND & CH2'
              : mode === 'inverting'
              ? inputType === 'DC'
                ? 'Steady DC'
                : `RMS: ${simResult.feedbackCurrentMaRms.toFixed(3)}mA`
              : 'Vout/(R1+Rf)'}
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-700">
          <span className="text-[10px] text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">Region:</span>
          <span
            className={`font-extrabold text-sm ${
              !ch2Active
                ? 'text-zinc-500 dark:text-zinc-400'
                : simResult.isSaturated
                ? 'text-rose-700 dark:text-rose-300'
                : 'text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {!ch2Active ? 'UNWIRED' : simResult.isSaturated ? 'Saturated' : 'Linear Active'}
          </span>
          <span className="text-[9px] text-zinc-500 dark:text-zinc-400 block">
            Rails: ±{simResult.saturationRailV}V
          </span>
        </div>
      </div>
    </div>
  );
};
