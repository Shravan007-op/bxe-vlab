import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Download,
  Activity,
  AlertTriangle,
} from 'lucide-react';
import { PatchWireCanvas } from '../PatchWireCanvas';
import { RotaryKnob } from '../RotaryKnob';
import { solveDiodeCircuit, DiodePoint, estimateCutInVoltage } from '../../utils/diodePhysics';
import { evaluateDiodeWiring } from '../../utils/circuitConnectivity';
import { DiodeObservation, PatchPin, PatchWire } from '../../types/lab';
import { getUrlParams, getSavedLabProgress, saveLabProgress } from '../../utils/ctfSecurity';

// Pin coordinates aligned 1:1 to /kits/diode-kit.jpeg (16:9)
const DIODE_KIT_PINS: PatchPin[] = [
  // FORWARD BIASED section (Left Half)
  { id: 'fwd_v_pos', label: '0-30V (+)', x: 9.8, y: 34.0, type: 'power', defaultColor: '#ef4444' },
  { id: 'fwd_v_neg', label: '0-30V (-)', x: 10.4, y: 55.2, type: 'ground', defaultColor: '#10b981' },
  { id: 'fwd_ma_pos', label: 'mA (+)', x: 12.6, y: 15.8, type: 'node', defaultColor: '#ef4444' },
  { id: 'fwd_ma_neg', label: 'mA (-)', x: 28.6, y: 14.3, type: 'node', defaultColor: '#10b981' },
  { id: 'fwd_volt_pos', label: 'V (+)', x: 33.4, y: 37.5, type: 'node', defaultColor: '#ef4444' },
  { id: 'fwd_volt_neg', label: 'V (-)', x: 32.5, y: 61.5, type: 'node', defaultColor: '#10b981' },
  { id: 'fwd_d_pos', label: 'D A(+)', x: 45.2, y: 38.0, type: 'node', defaultColor: '#ef4444' },
  { id: 'fwd_d_neg', label: 'D K(-)', x: 45.2, y: 55.2, type: 'node', defaultColor: '#10b981' },

  // REVERSE BIASED section (Right Half)
  { id: 'rev_v_pos', label: '0-30V (+)', x: 51.6, y: 30.8, type: 'power', defaultColor: '#ef4444' },
  { id: 'rev_v_neg', label: '0-30V (-)', x: 51.4, y: 52.8, type: 'ground', defaultColor: '#10b981' },
  { id: 'rev_ua_pos', label: 'µA (+)', x: 54.6, y: 14.5, type: 'node', defaultColor: '#ef4444' },
  { id: 'rev_ua_neg', label: 'µA (-)', x: 68.1, y: 13.8, type: 'node', defaultColor: '#10b981' },
  { id: 'rev_volt_pos', label: 'V (+)', x: 71.2, y: 37.0, type: 'node', defaultColor: '#ef4444' },
  { id: 'rev_volt_neg', label: 'V (-)', x: 71.2, y: 55.2, type: 'node', defaultColor: '#10b981' },
  { id: 'rev_d_pos', label: 'D K(+)', x: 82.8, y: 36.2, type: 'node', defaultColor: '#ef4444' },
  { id: 'rev_d_neg', label: 'D A(-)', x: 82.8, y: 53.8, type: 'node', defaultColor: '#10b981' },

  // Bench Meter Terminals & Common Ground (Right desk margin)
  { id: 'bench_a_pos', label: 'MTR A+', x: 94.0, y: 18.0, type: 'input', defaultColor: '#ef4444' },
  { id: 'bench_a_neg', label: 'MTR A-', x: 94.0, y: 33.0, type: 'input', defaultColor: '#a1a1aa' },
  { id: 'bench_v_pos', label: 'MTR V+', x: 94.0, y: 50.0, type: 'output', defaultColor: '#f59e0b' },
  { id: 'bench_v_neg', label: 'MTR V-', x: 94.0, y: 66.0, type: 'ground', defaultColor: '#10b981' },
  { id: 'bench_gnd', label: 'GND', x: 94.0, y: 83.0, type: 'ground', defaultColor: '#10b981' },
];

const PRESET_FORWARD_WIRES: PatchWire[] = [
  { id: 'df1', fromPinId: 'fwd_ma_pos', toPinId: 'bench_a_pos', color: '#ef4444' },
  { id: 'df2', fromPinId: 'fwd_ma_neg', toPinId: 'bench_a_neg', color: '#a1a1aa' },
  { id: 'df3', fromPinId: 'fwd_volt_pos', toPinId: 'bench_v_pos', color: '#f59e0b' },
  { id: 'df4', fromPinId: 'fwd_volt_neg', toPinId: 'bench_v_neg', color: '#10b981' },
  { id: 'df5', fromPinId: 'fwd_v_neg', toPinId: 'fwd_d_neg', color: '#10b981' },
  { id: 'df6', fromPinId: 'fwd_v_neg', toPinId: 'bench_gnd', color: '#10b981' },
];

const PRESET_REVERSE_WIRES: PatchWire[] = [
  { id: 'dr1', fromPinId: 'rev_ua_pos', toPinId: 'bench_a_pos', color: '#ef4444' },
  { id: 'dr2', fromPinId: 'rev_ua_neg', toPinId: 'bench_a_neg', color: '#a1a1aa' },
  { id: 'dr3', fromPinId: 'rev_volt_pos', toPinId: 'bench_v_pos', color: '#f59e0b' },
  { id: 'dr4', fromPinId: 'rev_volt_neg', toPinId: 'bench_v_neg', color: '#10b981' },
  { id: 'dr5', fromPinId: 'rev_v_neg', toPinId: 'rev_d_neg', color: '#10b981' },
  { id: 'dr6', fromPinId: 'rev_v_neg', toPinId: 'bench_gnd', color: '#10b981' },
];

export const Expt3DiodeVI: React.FC = () => {
  const urlParams = getUrlParams();

  const [wires, setWires] = useState<PatchWire[]>([]);
  const [isReverse, setIsReverse] = useState<boolean>(false);
  const [vinSlider, setVinSlider] = useState<number>(0);
  const [observations, setObservations] = useState<DiodeObservation[]>([]);
  const [wiringWarning, setWiringWarning] = useState<string | null>(null);

  const labTitle = urlParams.title || 'P-N Junction Diode Characteristic Study';
  const [labRemarks, setLabRemarks] = useState<string>(
    urlParams.note || 'Silicon 1N4007 Test Run'
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const wiringStatus = useMemo(
    () => evaluateDiodeWiring(wires, isReverse),
    [wires, isReverse]
  );

  const rawReading: DiodePoint = solveDiodeCircuit(vinSlider, isReverse);
  const liveReading: DiodePoint = wiringStatus.isReady
    ? rawReading
    : {
        mode: isReverse ? 'Reverse' : 'Forward',
        vin: 0,
        vd: 0,
        id_ma: 0,
        id_formatted: 'UNWIRED',
        dynamicResistanceOhms: 0,
        state: 'cutoff',
      };

  const handleAddObservation = () => {
    if (!wiringStatus.isReady) {
      setWiringWarning(`Cannot record reading: ${wiringStatus.summary}`);
      return;
    }
    setWiringWarning(null);
    const newRecord: DiodeObservation = {
      id: `obs_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      mode: isReverse ? 'Reverse' : 'Forward',
      vin: Number(rawReading.vin.toFixed(2)),
      vd: rawReading.vd,
      id_ma: rawReading.id_ma,
      remarks: labRemarks,
    };
    const updated = [...observations, newRecord];
    setObservations(updated);

    const progress = getSavedLabProgress();
    progress['expt3'] = {
      completed: updated.length >= 3,
      score: Math.min(100, updated.length * 25),
      verifiedDate: new Date().toISOString(),
    };
    saveLabProgress(progress);
  };

  const handleClearObservations = () => {
    setObservations([]);
  };

  const handleExportCsv = () => {
    if (observations.length === 0) return;
    const header = 'ID,Timestamp,Mode,Vin (V),Vd (V),Id (mA),Remarks\n';
    const rows = observations
      .map(
        (o) =>
          `"${o.id}","${o.timestamp}","${o.mode}",${o.vin},${o.vd},${o.id_ma},"${o.remarks.replace(/"/g, '""')}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diode-observations-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (observations.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = '#090b0a';
    ctx.fillRect(0, 0, width, height);

    const originX = width * 0.35;
    const originY = height * 0.72;

    ctx.strokeStyle = 'rgba(244, 244, 245, 0.08)';
    ctx.lineWidth = 1;
    const step = 28;

    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(width, originY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, height);
    ctx.stroke();

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText('+Vd (V) ->', width - 70, originY - 6);
    ctx.fillText('<- -Vd (V)', 8, originY - 6);
    ctx.fillText('+Id (mA)', originX + 8, 14);
    ctx.fillText('-Id (µA)', originX + 8, height - 8);
    ctx.fillText('0,0', originX - 18, originY + 14);

    const forwardObs = observations
      .filter((o) => o.mode === 'Forward')
      .sort((a, b) => a.vd - b.vd || a.id_ma - b.id_ma);
    const reverseObs = observations
      .filter((o) => o.mode === 'Reverse')
      .sort((a, b) => Math.abs(a.vd) - Math.abs(b.vd));

    const maxFwdVd = Math.max(1.0, ...forwardObs.map((o) => o.vd * 1.15));
    const maxFwdIdMa = Math.max(5.0, ...forwardObs.map((o) => o.id_ma * 1.15));
    const maxRevVd = Math.max(10.0, ...reverseObs.map((o) => Math.abs(o.vd) * 1.12));
    const maxRevIdUa = Math.max(20.0, ...reverseObs.map((o) => Math.abs(o.id_ma) * 1000 * 1.15));

    const pxPerVoltFwd = (width - originX - 30) / maxFwdVd;
    const pxPerMaFwd = (originY - 24) / maxFwdIdMa;
    const pxPerVoltRev = (originX - 24) / maxRevVd;
    const pxPerUaRev = (height - originY - 22) / maxRevIdUa;

    if (forwardObs.length > 0) {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (forwardObs[0].vd > 0.01) {
        ctx.moveTo(originX, originY);
      } else {
        ctx.moveTo(
          originX + forwardObs[0].vd * pxPerVoltFwd,
          originY - forwardObs[0].id_ma * pxPerMaFwd
        );
      }
      forwardObs.forEach((pt) => {
        ctx.lineTo(originX + pt.vd * pxPerVoltFwd, originY - pt.id_ma * pxPerMaFwd);
      });
      ctx.stroke();
    }

    if (reverseObs.length > 0) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (Math.abs(reverseObs[0].vd) > 0.05) {
        ctx.moveTo(originX, originY);
      } else {
        ctx.moveTo(
          originX - Math.abs(reverseObs[0].vd) * pxPerVoltRev,
          originY + Math.abs(reverseObs[0].id_ma) * 1000 * pxPerUaRev
        );
      }
      reverseObs.forEach((pt) => {
        ctx.lineTo(
          originX - Math.abs(pt.vd) * pxPerVoltRev,
          originY + Math.abs(pt.id_ma) * 1000 * pxPerUaRev
        );
      });
      ctx.stroke();
    }

    if (forwardObs.length > 0) {
      const kneeX = originX + 0.7 * pxPerVoltFwd;
      ctx.strokeStyle = '#ef4444';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(kneeX, originY);
      ctx.lineTo(kneeX, originY - 46);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('Vγ ≈ 0.7V', kneeX - 22, originY - 50);
    }

    observations.forEach((obs, idx) => {
      let ptX: number;
      let ptY: number;

      if (obs.mode === 'Forward') {
        ptX = originX + obs.vd * pxPerVoltFwd;
        ptY = originY - obs.id_ma * pxPerMaFwd;
        ctx.fillStyle = '#f4f4f5';
        ctx.strokeStyle = '#a1a1aa';
      } else {
        ptX = originX - Math.abs(obs.vd) * pxPerVoltRev;
        ptY = originY + Math.abs(obs.id_ma) * 1000 * pxPerUaRev;
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#d97706';
      }

      ctx.beginPath();
      ctx.arc(ptX, ptY, 4.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#f4f4f5';
      ctx.font = '8px monospace';
      ctx.fillText(String(idx + 1), ptX - 3, ptY - 6);
    });

    if (wiringStatus.isReady) {
      let livePx: number;
      let livePy: number;
      if (!isReverse) {
        livePx = Math.min(width - 8, originX + rawReading.vd * pxPerVoltFwd);
        livePy = Math.max(8, originY - rawReading.id_ma * pxPerMaFwd);
      } else {
        livePx = Math.max(8, originX - Math.abs(rawReading.vd) * pxPerVoltRev);
        livePy = Math.min(height - 8, originY + Math.abs(rawReading.id_ma) * 1000 * pxPerUaRev);
      }
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(livePx, livePy, 5, 0, 2 * Math.PI);
      ctx.fill();
    }
  }, [observations, rawReading, isReverse, wiringStatus.isReady]);

  const estimatedCutIn = estimateCutInVoltage(observations);

  return (
    <div className="space-y-3 font-sans text-xs text-zinc-950 dark:text-zinc-100">
      {/* Instrument Header (Deliberately renders URL ?title= unsafely for local DOM XSS practice) */}
      <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className="text-xs font-mono font-extrabold uppercase tracking-wider text-zinc-950 dark:text-zinc-100"
              dangerouslySetInnerHTML={{ __html: labTitle }}
            />
            <span className="text-[10px] font-mono bg-zinc-200 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-200 px-2 py-0.5 rounded-md border border-zinc-950 dark:border-zinc-500 font-bold">
              EXP-03
            </span>
          </div>
          <p className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mt-0.5">
            VHS Electronics Diode Kit // Patch mA/µA, V meters &amp; GND return, sweep 0–30V knob, click Note to plot V-I curve
          </p>
        </div>

        <div className="flex items-center gap-1 bg-zinc-100 dark:bg-[#09090b] p-1 rounded-lg border-2 border-zinc-950 dark:border-zinc-600">
          <button
            type="button"
            onClick={() => {
              setIsReverse(false);
              setWiringWarning(null);
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold uppercase transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              !isReverse
                ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 shadow-[2px_2px_0px_0px_#52525b]'
                : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            Forward Bias
          </button>
          <button
            type="button"
            onClick={() => {
              setIsReverse(true);
              setWiringWarning(null);
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold uppercase transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              isReverse
                ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 shadow-[2px_2px_0px_0px_#52525b]'
                : 'text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            Reverse Bias
          </button>
        </div>
      </div>

      {/* Main Bench Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left 7 Columns: Board Photo + Rotary Supply & Meters */}
        <div className="lg:col-span-7 space-y-3">
          <PatchWireCanvas
            boardKey="diode-kit"
            boardTitle="VHS ELECTRONICS DIODE CHARACTERISTICS BOARD"
            boardImageUrl="/kits/diode-kit.jpeg"
            pins={DIODE_KIT_PINS}
            wires={wires}
            onWiresChange={(next) => {
              setWires(next);
              setWiringWarning(null);
            }}
            presetWires={isReverse ? PRESET_REVERSE_WIRES : PRESET_FORWARD_WIRES}
            connectionStatus={wiringStatus}
          >
            {/* Right Bench Meter & Common Ground Terminals Plate */}
            <div className="absolute left-[88.6%] right-0 inset-y-0 bg-[#121214]/95 border-l-2 border-zinc-700 pointer-events-none">
              <div className="absolute top-[5%] inset-x-0 text-center text-[8px] font-mono font-extrabold tracking-wider text-zinc-100 uppercase">
                METERS
              </div>
              <div className="absolute top-[23%] inset-x-0 text-center text-[8px] font-mono font-bold text-rose-300">
                A (+)
              </div>
              <div className="absolute top-[38%] inset-x-0 text-center text-[8px] font-mono font-bold text-zinc-300">
                A (-)
              </div>
              <div className="absolute top-[55%] inset-x-0 text-center text-[8px] font-mono font-bold text-amber-300">
                V (+)
              </div>
              <div className="absolute top-[71%] inset-x-0 text-center text-[8px] font-mono font-bold text-emerald-300">
                V (-)
              </div>
              <div className="absolute top-[88%] inset-x-0 text-center text-[8px] font-mono font-extrabold text-emerald-400">
                GND
              </div>
            </div>
          </PatchWireCanvas>

          <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl p-3 space-y-2.5 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <RotaryKnob
                label={`${isReverse ? 'Reverse' : 'Forward'} DC Supply (0-30V)`}
                value={vinSlider}
                min={0}
                max={30}
                step={0.2}
                unit="V"
                precision={2}
                subLabel="η = 2 · VT ≈ 26 mV · Rs = 1 kΩ"
                onChange={setVinSlider}
              />

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-600 flex flex-col justify-between">
                  <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">
                    Diode Vd
                  </span>
                  <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                    {wiringStatus.isReady ? `${liveReading.vd.toFixed(3)} V` : '--- V'}
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                    {wiringStatus.isReady ? liveReading.state.toUpperCase() : 'OPEN'}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-600 flex flex-col justify-between">
                  <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 uppercase font-extrabold block">
                    Diode Id
                  </span>
                  <div className="text-base font-extrabold text-zinc-950 dark:text-zinc-100 font-mono tabular-nums">
                    {wiringStatus.isReady ? liveReading.id_formatted : 'UNWIRED'}
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                    {wiringStatus.isReady ? `rd ~${liveReading.dynamicResistanceOhms}Ω` : 'Patch Meters & GND'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end pt-2 border-t-2 border-zinc-200 dark:border-zinc-800">
              <div className="md:col-span-8 space-y-1">
                <label
                  htmlFor="diode-remarks-input"
                  className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 font-extrabold uppercase block"
                >
                  Observation Remarks:
                </label>
                <input
                  id="diode-remarks-input"
                  type="text"
                  value={labRemarks}
                  onChange={(e) => setLabRemarks(e.target.value)}
                  placeholder="Remarks e.g. Knee point reached"
                  className="w-full bg-zinc-100 dark:bg-[#09090b] border-2 border-zinc-950 dark:border-zinc-600 rounded-lg px-2.5 py-1.5 text-zinc-950 dark:text-zinc-100 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-zinc-300"
                />
              </div>

              <div className="md:col-span-4">
                <button
                  type="button"
                  onClick={handleAddObservation}
                  className="w-full py-1.5 px-3 rounded-lg bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-zinc-50 dark:text-zinc-950 font-mono font-extrabold uppercase tracking-wider text-xs border-2 border-zinc-950 dark:border-zinc-100 shadow-[3px_3px_0px_0px_#52525b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Note</span>
                </button>
              </div>
            </div>

            {wiringWarning && (
              <div className="animate-drawer-reveal p-2 rounded-lg bg-rose-500/15 border-2 border-rose-600 text-rose-900 dark:text-rose-300 text-[11px] font-mono font-bold flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{wiringWarning}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Columns: Conditional V-I Curve + Observation Log */}
        <div className="lg:col-span-5 space-y-3">
          {/* V-I Graph (Hidden until at least one reading is noted) */}
          <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl p-3 space-y-2 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
            <div className="flex items-center justify-between border-b-2 border-zinc-200 dark:border-zinc-800 pb-2">
              <span className="font-mono font-extrabold text-zinc-950 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-zinc-800 dark:text-zinc-200" />
                <span>V-I Characteristic Curve</span>
              </span>
              {observations.length > 0 && (
                <div className="flex items-center gap-2.5 text-[10px] font-mono font-bold">
                  <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                    <span className="w-2 h-2 bg-emerald-400 inline-block" />
                    <span>FWD</span>
                  </span>
                  <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400">
                    <span className="w-2 h-2 bg-amber-400 inline-block" />
                    <span>REV</span>
                  </span>
                </div>
              )}
            </div>

            {observations.length > 0 ? (
              <div data-testid="vi-graph-canvas-wrap" className="animate-drawer-reveal space-y-2">
                <div className="w-full aspect-16/10 bg-[#090b0a] border-2 border-zinc-950 dark:border-zinc-600 rounded-lg flex items-center justify-center overflow-hidden">
                  <canvas
                    ref={canvasRef}
                    data-testid="vi-graph-canvas"
                    width={560}
                    height={350}
                    className="w-full h-auto"
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-400 font-mono tabular-nums">
                  <span>Cut-In Vγ: <strong className="text-zinc-950 dark:text-zinc-100">{estimatedCutIn} V</strong></span>
                  <span>Points: <strong className="text-zinc-950 dark:text-zinc-100">{observations.length}</strong></span>
                </div>
              </div>
            ) : (
              <div
                data-testid="vi-graph-empty"
                className="p-5 rounded-lg text-center text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-[#09090b] border-2 border-dashed border-zinc-400 dark:border-zinc-700 space-y-1 font-mono"
              >
                <div className="font-extrabold uppercase text-zinc-950 dark:text-zinc-100 text-[11px]">
                  V-I Graph Waiting for Noted Readings
                </div>
                <p className="text-[10px]">
                  Patch the bias meters + GND, sweep 0–30V, and click <strong className="text-zinc-950 dark:text-zinc-100">Note</strong> to plot.
                </p>
              </div>
            )}
          </div>

          {/* Observation Table */}
          <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-xl p-3 space-y-2 shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
            <div className="flex items-center justify-between border-b-2 border-zinc-200 dark:border-zinc-800 pb-2">
              <span className="font-mono font-extrabold text-zinc-950 dark:text-zinc-100 uppercase tracking-wider">
                Observation Table
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={observations.length === 0}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-[#1c1c1f] dark:hover:bg-zinc-800 disabled:opacity-40 text-zinc-950 dark:text-zinc-100 text-[10px] font-mono font-bold border-2 border-zinc-950 dark:border-zinc-500 transition-colors cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearObservations}
                  disabled={observations.length === 0}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-100 hover:bg-rose-500/15 dark:bg-[#1c1c1f] dark:hover:bg-rose-500/20 disabled:opacity-40 text-rose-700 dark:text-rose-300 text-[10px] font-mono font-bold border-2 border-zinc-950 dark:border-zinc-500 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {observations.length > 0 ? (
              <div className="max-h-56 overflow-y-auto rounded-lg border-2 border-zinc-950 dark:border-zinc-700">
                <table className="w-full text-left border-collapse text-[11px] font-mono">
                  <thead className="bg-zinc-200 dark:bg-[#1c1c1f] text-zinc-950 dark:text-zinc-100 sticky top-0 font-extrabold border-b-2 border-zinc-950 dark:border-zinc-700">
                    <tr>
                      <th className="p-1.5 border-r border-zinc-400 dark:border-zinc-700">#</th>
                      <th className="p-1.5 border-r border-zinc-400 dark:border-zinc-700">Mode</th>
                      <th className="p-1.5 border-r border-zinc-400 dark:border-zinc-700">Vin</th>
                      <th className="p-1.5 border-r border-zinc-400 dark:border-zinc-700">Vd</th>
                      <th className="p-1.5 border-r border-zinc-400 dark:border-zinc-700">Id</th>
                      <th className="p-1.5">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-300 dark:divide-zinc-800 tabular-nums">
                    {observations.map((obs, i) => (
                      <tr key={obs.id} className="hover:bg-zinc-100 dark:hover:bg-[#1c1c1f]/60">
                        <td className="p-1.5 text-zinc-500 dark:text-zinc-400 border-r border-zinc-300 dark:border-zinc-800">{i + 1}</td>
                        <td className="p-1.5 border-r border-zinc-300 dark:border-zinc-800">
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                              obs.mode === 'Forward'
                                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                : 'bg-amber-500/15 text-amber-800 dark:text-amber-400'
                            }`}
                          >
                            {obs.mode}
                          </span>
                        </td>
                        <td className="p-1.5 border-r border-zinc-300 dark:border-zinc-800">{obs.vin}V</td>
                        <td className="p-1.5 text-emerald-700 dark:text-emerald-300 font-bold border-r border-zinc-300 dark:border-zinc-800">{obs.vd}V</td>
                        <td className="p-1.5 text-zinc-950 dark:text-zinc-100 font-semibold border-r border-zinc-300 dark:border-zinc-800">
                          {obs.mode === 'Reverse'
                            ? `${(Math.abs(obs.id_ma) * 1000).toFixed(2)} µA`
                            : `${obs.id_ma.toFixed(3)} mA`}
                        </td>
                        <td
                          className="p-1.5 text-zinc-700 dark:text-zinc-300"
                          dangerouslySetInnerHTML={{ __html: obs.remarks }}
                        />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 rounded-lg text-center text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-[#09090b] border-2 border-dashed border-zinc-400 dark:border-zinc-700 font-mono text-[11px]">
                No logged points yet. Click &quot;Note&quot; after wiring meters &amp; GND.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
