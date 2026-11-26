import React, { useState, useMemo } from 'react';
import { PatchWireCanvas } from '../PatchWireCanvas';
import { BjtBoardReplica } from '../BoardReplicas';
import { VirtualDSO } from '../VirtualDSO';
import { RotaryKnob } from '../RotaryKnob';
import { PatchPin, PatchWire } from '../../types/lab';
import { calculateBjtCeAmplifier, BjtWaveformResult } from '../../utils/analogPhysics';
import { evaluateBjtWiring } from '../../utils/circuitConnectivity';
import { getSavedLabProgress, saveLabProgress } from '../../utils/ctfSecurity';
import { AlertTriangle } from 'lucide-react';

// Pin coordinates aligned 1:1 to BjtBoardReplica & /assets/kits/bjt-kit.jpg
const BJT_PINS: PatchPin[] = [
  { id: 'pin_cin', label: 'CIN (Vin)', x: 11.4, y: 53.3, type: 'input', defaultColor: '#ef4444' },
  { id: 'pin_gnd_in', label: 'GND (In)', x: 10.6, y: 89.2, type: 'ground', defaultColor: '#10b981' },
  { id: 'pin_vcc', label: '+VCC (+12V)', x: 67.6, y: 20.4, type: 'power', defaultColor: '#ef4444' },
  { id: 'pin_cout', label: 'COUT (Vo)', x: 67.8, y: 43.3, type: 'output', defaultColor: '#efe6d5' },
  { id: 'pin_gnd_out', label: 'GND (Out)', x: 68.2, y: 89.4, type: 'ground', defaultColor: '#10b981' },

  { id: 'pin_tp_base', label: 'Base (B)', x: 43.8, y: 53.5, type: 'node', defaultColor: '#f59e0b' },
  { id: 'pin_tp_coll', label: 'Collector (C)', x: 47.4, y: 43.5, type: 'node', defaultColor: '#efe6d5' },
  { id: 'pin_tp_emit', label: 'Emitter (E)', x: 47.4, y: 63.0, type: 'node', defaultColor: '#10b981' },

  { id: 'pin_fg_sig', label: 'FG 1kHz', x: 4.5, y: 34.0, type: 'input', defaultColor: '#f59e0b' },
  { id: 'pin_fg_gnd', label: 'FG GND', x: 4.5, y: 72.0, type: 'ground', defaultColor: '#10b981' },
  { id: 'pin_vcc_src', label: '+12V PSU', x: 88.0, y: 20.4, type: 'power', defaultColor: '#ef4444' },
  { id: 'pin_dso_ch1', label: 'DSO CH1', x: 88.0, y: 56.0, type: 'input', defaultColor: '#f59e0b' },
  { id: 'pin_dso_ch2', label: 'DSO CH2', x: 88.0, y: 74.0, type: 'output', defaultColor: '#efe6d5' },
];

const PRESET_BJT_WIRES: PatchWire[] = [
  { id: 'bw1', fromPinId: 'pin_vcc_src', toPinId: 'pin_vcc', color: '#ef4444' },
  { id: 'bw2', fromPinId: 'pin_fg_sig', toPinId: 'pin_cin', color: '#f59e0b' },
  { id: 'bw3', fromPinId: 'pin_fg_gnd', toPinId: 'pin_gnd_in', color: '#10b981' },
  { id: 'bw4', fromPinId: 'pin_fg_sig', toPinId: 'pin_dso_ch1', color: '#f59e0b' },
  { id: 'bw5', fromPinId: 'pin_cout', toPinId: 'pin_dso_ch2', color: '#efe6d5' },
];

const FLAT_ZERO_WAVE = new Array(100).fill(0);

export const Expt5BjtAmplifier: React.FC = () => {
  const [wires, setWires] = useState<PatchWire[]>([]);
  const [inputMvPeak, setInputMvPeak] = useState<number>(30);
  const [supplyVcc, setSupplyVcc] = useState<number>(12);
  const [bypassCap, setBypassCap] = useState<boolean>(false);

  const wiringStatus = useMemo(() => evaluateBjtWiring(wires), [wires]);

  const simResult: BjtWaveformResult = calculateBjtCeAmplifier(
    inputMvPeak,
    4.7,
    470,
    bypassCap,
    supplyVcc,
    100
  );

  const ch1Active = Boolean(wiringStatus.ch1Connected);
  const ch2Active = Boolean(wiringStatus.ch2Connected);

  return (
    <div className="space-y-3 font-sans text-xs text-[#0f1f17] dark:text-[#efe6d5]">
      {/* Header */}
      <div className="bg-[#fcf9f2] dark:bg-[#162b20] border border-[#c8bca4] dark:border-[#2f523f] rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-sm">
        <div className="min-w-0">
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-[#0f1f17] dark:text-[#efe6d5] flex flex-wrap items-center gap-2">
            <span>Single-Stage BJT Common Emitter Amplifier</span>
            <span className="text-[10px] font-mono bg-[#ebe2ce] dark:bg-[#1d382a] text-[#0f1f17] dark:text-[#e2d4b7] px-2 py-0.5 rounded-md border border-[#c8bca4] dark:border-[#2f523f] font-bold">
              EXP-05
            </span>
          </h2>
          <p className="text-[11px] font-mono text-[#335141] dark:text-[#c8bca4] mt-0.5">
            VHS Electronics R.C Coupled Stage // Patch CIN, COUT, +VCC, GND, and DSO probes (180° inversion)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ch2Active && (simResult.isClippingTop || simResult.isClippingBottom) && (
            <div className="animate-drawer-reveal flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/40 text-[10px] font-mono font-bold uppercase">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Overdrive Clipping Active</span>
            </div>
          )}

          <div className="flex items-center gap-1 bg-[#f5efe2] dark:bg-[#0f1f17] p-1 rounded-lg border border-[#c8bca4] dark:border-[#2f523f]">
            <span className="text-[#335141] dark:text-[#c8bca4] text-[10px] font-mono px-1.5 font-bold uppercase">Ce Cap:</span>
            <button
              type="button"
              onClick={() => setBypassCap(false)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                !bypassCap
                  ? 'bg-[#162b20] text-[#efe6d5] dark:bg-[#e2d4b7] dark:text-[#0f1f17]'
                  : 'text-[#335141] dark:text-[#c8bca4] hover:text-[#0f1f17] dark:hover:text-[#efe6d5]'
              }`}
            >
              Unbypassed
            </button>
            <button
              type="button"
              onClick={() => setBypassCap(true)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                bypassCap
                  ? 'bg-[#162b20] text-[#efe6d5] dark:bg-[#e2d4b7] dark:text-[#0f1f17]'
                  : 'text-[#335141] dark:text-[#c8bca4] hover:text-[#0f1f17] dark:hover:text-[#efe6d5]'
              }`}
            >
              Bypassed (High Av)
            </button>
          </div>
        </div>
      </div>

      {/* SVG Board Replica + Bench Knobs */}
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
            <div className="absolute left-0 w-[7.2%] inset-y-0 bg-[#162b20]/95 border-r border-[#2f523f] pointer-events-none">
              <div className="absolute top-[18%] inset-x-0 text-center text-[8px] font-mono font-bold text-[#e2d4b7] uppercase">
                FG
              </div>
              <div className="absolute top-[39%] inset-x-0 text-center text-[8px] font-mono font-semibold text-[#f59e0b]">
                1kHz
              </div>
              <div className="absolute top-[77%] inset-x-0 text-center text-[8px] font-mono font-semibold text-emerald-300">
                GND
              </div>
            </div>

            {/* Right PSU & DSO Plate */}
            <div className="absolute left-[76.5%] right-0 inset-y-0 bg-[#162b20]/95 border-l border-[#2f523f] pointer-events-none">
              <div className="absolute top-[10%] inset-x-0 text-center text-[9px] font-mono font-bold tracking-wider text-[#e2d4b7] uppercase">
                BENCH I/O
              </div>
              <div className="absolute top-[25.5%] inset-x-0 text-center text-[9px] font-mono font-semibold text-rose-300">
                +12V PSU
              </div>
              <div className="absolute top-[61.5%] inset-x-0 text-center text-[9px] font-mono font-semibold text-[#f59e0b]">
                DSO CH1
              </div>
              <div className="absolute top-[79.5%] inset-x-0 text-center text-[9px] font-mono font-semibold text-[#efe6d5]">
                DSO CH2
              </div>
            </div>
          </PatchWireCanvas>
        </div>

        <div className="lg:col-span-3 bg-[#fcf9f2] dark:bg-[#162b20] border border-[#c8bca4] dark:border-[#2f523f] rounded-xl p-3 flex flex-col justify-between gap-2.5 shadow-sm">
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0f1f17] dark:text-[#efe6d5] border-b border-[#d4c8ae] dark:border-[#2f523f] pb-1.5">
              Signal Gen &amp; DC Supply
            </div>
            <RotaryKnob
              label="FG Input Vin (Peak)"
              value={inputMvPeak}
              min={5}
              max={250}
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
              subLabel="Collector Bias Rail"
              onChange={setSupplyVcc}
            />
            <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#0f1f17] border border-[#c8bca4] dark:border-[#2f523f] text-[10px] font-mono space-y-1">
              <div className="font-bold uppercase text-[#0f1f17] dark:text-[#efe6d5]">Required Patch Links:</div>
              <ul className="list-disc list-inside text-[#335141] dark:text-[#c8bca4] space-y-0.5">
                <li>+12V PSU → +VCC (+12V)</li>
                <li>FG GND → GND (In / Out)</li>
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 bg-[#fcf9f2] dark:bg-[#162b20] p-2.5 border border-[#c8bca4] dark:border-[#2f523f] rounded-xl text-xs font-mono shadow-sm">
        <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#1d382a] border border-[#c8bca4] dark:border-[#2f523f]">
          <span className="text-[10px] text-[#335141] dark:text-[#c8bca4] uppercase font-bold block">Input Signal (Vin,pp):</span>
          <span className="text-[#0f1f17] dark:text-[#efe6d5] font-bold tabular-nums text-sm">
            {ch1Active ? `${(simResult.inputVpp * 1000).toFixed(0)} mVpp` : 'UNWIRED'}
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#1d382a] border border-[#c8bca4] dark:border-[#2f523f]">
          <span className="text-[10px] text-[#335141] dark:text-[#c8bca4] uppercase font-bold block">Output &amp; Load IL:</span>
          <span className="text-[#0f1f17] dark:text-[#efe6d5] font-bold tabular-nums text-sm">
            {ch2Active ? `${simResult.outputVpp}Vpp · ${simResult.loadCurrentMaRms}mA` : 'UNWIRED'}
          </span>
          <span className="text-[9px] text-[#5c7263] dark:text-[#c8bca4]/80 block">
            {ch2Active ? `IL(pk)=${simResult.loadCurrentMaPeak}mA @ ${simResult.loadResistanceKohm}kΩ` : 'Patch COUT → CH2'}
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#1d382a] border border-[#c8bca4] dark:border-[#2f523f]">
          <span className="text-[10px] text-[#335141] dark:text-[#c8bca4] uppercase font-bold block">Voltage Gain (Av):</span>
          <span className="text-emerald-700 dark:text-emerald-300 font-bold tabular-nums text-sm">
            {ch2Active ? simResult.gainAv : '---'}
          </span>
          <span className="text-[9px] text-[#5c7263] dark:text-[#c8bca4]/80 block">
            Th: ~{simResult.theoreticalGain} ({bypassCap ? 'Ce Bypassed' : 'Unbypassed'})
          </span>
        </div>
        <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#1d382a] border border-[#c8bca4] dark:border-[#2f523f]">
          <span className="text-[10px] text-[#335141] dark:text-[#c8bca4] uppercase font-bold block">Phase &amp; Q-Point:</span>
          <span className="text-amber-700 dark:text-[#f59e0b] font-bold text-sm">
            {ch2Active ? '180° Inverted' : '---'}
          </span>
          <span className="text-[9px] text-[#5c7263] dark:text-[#c8bca4]/80 block">
            {ch2Active ? `VCEQ=${simResult.operatingPointVceq}V · ICQ=${simResult.icqMa}mA` : 'Connect circuit'}
          </span>
        </div>
      </div>
    </div>
  );
};
