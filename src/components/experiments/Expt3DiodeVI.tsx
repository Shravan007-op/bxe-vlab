import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Download,
  Activity,
  AlertTriangle,
} from 'lucide-react';
import { PatchWireCanvas } from '../PatchWireCanvas';
import { DiodeBoardReplica } from '../BoardReplicas';
import { RotaryKnob } from '../RotaryKnob';
import { solveDiodeCircuit, DiodePoint, estimateCutInVoltage } from '../../utils/diodePhysics';
import { evaluateDiodeWiring } from '../../utils/circuitConnectivity';
import { DiodeObservation, PatchPin, PatchWire } from '../../types/lab';
import { getUrlParams, getSavedLabProgress, saveLabProgress } from '../../utils/ctfSecurity';

// Pin coordinates aligned 1:1 to DiodeBoardReplica & /assets/kits/diode-kit.jpg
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

  // Bench Meter Terminals (Right desk margin)
  { id: 'bench_a_pos', label: 'MTR A+', x: 94.0, y: 20.0, type: 'input', defaultColor: '#ef4444' },
  { id: 'bench_a_neg', label: 'MTR A-', x: 94.0, y: 35.0, type: 'input', defaultColor: '#c8bca4' },
  { id: 'bench_v_pos', label: 'MTR V+', x: 94.0, y: 56.0, type: 'output', defaultColor: '#f59e0b' },
  { id: 'bench_v_neg', label: 'MTR V-', x: 94.0, y: 72.0, type: 'ground', defaultColor: '#10b981' },
];

const PRESET_FORWARD_WIRES: PatchWire[] = [
  { id: 'df1', fromPinId: 'fwd_ma_pos', toPinId: 'bench_a_pos', color: '#ef4444' },
  { id: 'df2', fromPinId: 'fwd_ma_neg', toPinId: 'bench_a_neg', color: '#c8bca4' },
  { id: 'df3', fromPinId: 'fwd_volt_pos', toPinId: 'bench_v_pos', color: '#f59e0b' },
  { id: 'df4', fromPinId: 'fwd_volt_neg', toPinId: 'bench_v_neg', color: '#10b981' },
];

const PRESET_REVERSE_WIRES: PatchWire[] = [
  { id: 'dr1', fromPinId: 'rev_ua_pos', toPinId: 'bench_a_pos', color: '#ef4444' },
  { id: 'dr2', fromPinId: 'rev_ua_neg', toPinId: 'bench_a_neg', color: '#c8bca4' },
  { id: 'dr3', fromPinId: 'rev_volt_pos', toPinId: 'bench_v_pos', color: '#f59e0b' },
  { id: 'dr4', fromPinId: 'rev_volt_neg', toPinId: 'bench_v_neg', color: '#10b981' },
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

    ctx.fillStyle = '#0a1610';
    ctx.fillRect(0, 0, width, height);

    const originX = width * 0.35;
    const originY = height * 0.72;

    ctx.strokeStyle = 'rgba(226, 212, 183, 0.08)';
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

    ctx.strokeStyle = '#3d6b52';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(width, originY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, height);
    ctx.stroke();

    ctx.fillStyle = '#c8bca4';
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
        ctx.fillStyle = '#efe6d5';
        ctx.strokeStyle = '#c8bca4';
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

      ctx.fillStyle = '#efe6d5';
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
    <div className="space-y-3 font-sans text-xs text-[#0f1f17] dark:text-[#efe6d5]">
      {/* Instrument Header (Deliberately renders URL ?title= unsafely for local DOM XSS practice) */}
      <div className="bg-[#fcf9f2] dark:bg-[#162b20] border border-[#c8bca4] dark:border-[#2f523f] rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-sm">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className="text-xs font-mono font-bold uppercase tracking-wider text-[#0f1f17] dark:text-[#efe6d5]"
              dangerouslySetInnerHTML={{ __html: labTitle }}
            />
            <span className="text-[10px] font-mono bg-[#ebe2ce] dark:bg-[#1d382a] text-[#0f1f17] dark:text-[#e2d4b7] px-2 py-0.5 rounded-md border border-[#c8bca4] dark:border-[#2f523f] font-bold">
              EXP-03
            </span>
          </div>
          <p className="text-[11px] font-mono text-[#335141] dark:text-[#c8bca4] mt-0.5">
            VHS Electronics Diode Kit // Patch mA/µA &amp; V terminals, sweep 0–30V knob, click Note to plot V-I curve
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#f5efe2] dark:bg-[#0f1f17] p-1 rounded-lg border border-[#c8bca4] dark:border-[#2f523f]">
          <button
            type="button"
            onClick={() => {
              setIsReverse(false);
              setWiringWarning(null);
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              !isReverse
                ? 'bg-[#162b20] text-[#efe6d5] dark:bg-[#e2d4b7] dark:text-[#0f1f17]'
                : 'text-[#335141] dark:text-[#c8bca4] hover:text-[#0f1f17] dark:hover:text-[#efe6d5]'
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
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isReverse
                ? 'bg-[#162b20] text-[#efe6d5] dark:bg-[#e2d4b7] dark:text-[#0f1f17]'
                : 'text-[#335141] dark:text-[#c8bca4] hover:text-[#0f1f17] dark:hover:text-[#efe6d5]'
            }`}
          >
            Reverse Bias
          </button>
        </div>
      </div>

      {/* Main Bench Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left 7 Columns: SVG Board Replica + Rotary Supply & Meters */}
        <div className="lg:col-span-7 space-y-3">
          <PatchWireCanvas
            boardKey="diode-kit"
            boardTitle="VHS ELECTRONICS DIODE CHARACTERISTICS BOARD"
            boardReplica={<DiodeBoardReplica />}
            pins={DIODE_KIT_PINS}
            wires={wires}
            onWiresChange={(next) => {
              setWires(next);
              setWiringWarning(null);
            }}
            presetWires={isReverse ? PRESET_REVERSE_WIRES : PRESET_FORWARD_WIRES}
            connectionStatus={wiringStatus}
          >
            {/* Right Bench Meter Terminals Plate */}
            <div className="absolute left-[88.6%] right-0 inset-y-0 bg-[#162b20]/95 border-l border-[#2f523f] pointer-events-none">
              <div className="absolute top-[7%] inset-x-0 text-center text-[8px] font-mono font-bold tracking-wider text-[#e2d4b7] uppercase">
                METERS
              </div>
              <div className="absolute top-[25%] inset-x-0 text-center text-[8px] font-mono font-semibold text-[#efe6d5]">
                A (+)
              </div>
              <div className="absolute top-[40%] inset-x-0 text-center text-[8px] font-mono font-semibold text-[#c8bca4]">
                A (-)
              </div>
              <div className="absolute top-[61%] inset-x-0 text-center text-[8px] font-mono font-semibold text-[#f59e0b]">
                V (+)
              </div>
              <div className="absolute top-[77%] inset-x-0 text-center text-[8px] font-mono font-semibold text-emerald-300">
                V (-)
              </div>
            </div>
          </PatchWireCanvas>

          <div className="bg-[#fcf9f2] dark:bg-[#162b20] border border-[#c8bca4] dark:border-[#2f523f] rounded-xl p-3 space-y-2.5 shadow-sm">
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
                <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#1d382a] border border-[#c8bca4] dark:border-[#2f523f] flex flex-col justify-between">
                  <span className="text-[10px] font-mono text-[#335141] dark:text-[#c8bca4] uppercase font-bold block">
                    Diode Vd
                  </span>
                  <div className="text-base font-bold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                    {wiringStatus.isReady ? `${liveReading.vd.toFixed(3)} V` : '--- V'}
                  </div>
                  <span className="text-[10px] font-mono text-[#5c7263] dark:text-[#c8bca4]/80">
                    {wiringStatus.isReady ? liveReading.state.toUpperCase() : 'OPEN'}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-[#f5efe2] dark:bg-[#1d382a] border border-[#c8bca4] dark:border-[#2f523f] flex flex-col justify-between">
                  <span className="text-[10px] font-mono text-[#335141] dark:text-[#c8bca4] uppercase font-bold block">
                    Diode Id
                  </span>
                  <div className="text-base font-bold text-[#0f1f17] dark:text-[#efe6d5] font-mono tabular-nums">
                    {wiringStatus.isReady ? liveReading.id_formatted : 'UNWIRED'}
                  </div>
                  <span className="text-[10px] font-mono text-[#5c7263] dark:text-[#c8bca4]/80">
                    {wiringStatus.isReady ? `rd ~${liveReading.dynamicResistanceOhms}Ω` : 'Patch mA/µA & V'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end pt-2 border-t border-[#d4c8ae] dark:border-[#2f523f]">
              <div className="md:col-span-8 space-y-1">
                <label
                  htmlFor="diode-remarks-input"
                  className="text-[10px] font-mono text-[#335141] dark:text-[#c8bca4] font-bold uppercase block"
                >
                  Observation Remarks:
                </label>
                <input
                  id="diode-remarks-input"
                  type="text"
                  value={labRemarks}
                  onChange={(e) => setLabRemarks(e.target.value)}
                  placeholder="Remarks e.g. Knee point reached"
                  className="w-full bg-[#f5efe2] dark:bg-[#0f1f17] border border-[#c8bca4] dark:border-[#2f523f] rounded-lg px-2.5 py-1.5 text-[#0f1f17] dark:text-[#efe6d5] text-xs font-mono focus:outline-none focus:border-[#b45309] dark:focus:border-[#e2d4b7]"
                />
              </div>

              <div className="md:col-span-4">
                <button
                  type="button"
                  onClick={handleAddObservation}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#162b20] hover:bg-[#1d382a] dark:bg-[#e2d4b7] dark:hover:bg-[#efe6d5] text-[#efe6d5] dark:text-[#0f1f17] font-mono font-bold uppercase tracking-wider text-xs border border-[#2f523f] dark:border-[#e2d4b7] transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Note</span>
                </button>
              </div>
            </div>

            {wiringWarning && (
              <div className="animate-drawer-reveal p-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-800 dark:text-rose-300 text-[11px] font-mono font-semibold flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{wiringWarning}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Columns: Conditional V-I Curve + Observation Log */}
        <div className="lg:col-span-5 space-y-3">
          {/* V-I Graph (Hidden until at least one reading is noted) */}
          <div className="bg-[#fcf9f2] dark:bg-[#162b20] border border-[#c8bca4] dark:border-[#2f523f] rounded-xl p-3 space-y-2 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#d4c8ae] dark:border-[#2f523f] pb-2">
              <span className="font-mono font-bold text-[#0f1f17] dark:text-[#efe6d5] uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#162b20] dark:text-[#e2d4b7]" />
                <span>V-I Characteristic Curve</span>
              </span>
              {observations.length > 0 && (
                <div className="flex items-center gap-2.5 text-[10px] font-mono font-bold">
                  <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                    <span className="w-2 h-2 bg-emerald-400 inline-block" />
                    <span>FWD</span>
                  </span>
                  <span className="flex items-center gap-1 text-amber-700 dark:text-[#f59e0b]">
                    <span className="w-2 h-2 bg-amber-400 inline-block" />
                    <span>REV</span>
                  </span>
                </div>
              )}
            </div>

            {observations.length > 0 ? (
              <div data-testid="vi-graph-canvas-wrap" className="animate-drawer-reveal space-y-2">
                <div className="w-full aspect-16/10 bg-[#0a1610] border border-[#2f523f] rounded-lg flex items-center justify-center overflow-hidden">
                  <canvas
                    ref={canvasRef}
                    data-testid="vi-graph-canvas"
                    width={560}
                    height={350}
                    className="w-full h-auto"
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#335141] dark:text-[#c8bca4] font-mono tabular-nums">
                  <span>Cut-In Vγ: <strong className="text-[#0f1f17] dark:text-[#efe6d5]">{estimatedCutIn} V</strong></span>
                  <span>Points: <strong className="text-[#0f1f17] dark:text-[#efe6d5]">{observations.length}</strong></span>
                </div>
              </div>
            ) : (
              <div
                data-testid="vi-graph-empty"
                className="p-5 rounded-lg text-center text-[#335141] dark:text-[#c8bca4] bg-[#f5efe2] dark:bg-[#0f1f17] border border-dashed border-[#c8bca4] dark:border-[#2f523f] space-y-1 font-mono"
              >
                <div className="font-bold uppercase text-[#0f1f17] dark:text-[#efe6d5] text-[11px]">
                  V-I Graph Waiting for Noted Readings
                </div>
                <p className="text-[10px]">
                  Patch the bias meters, sweep 0–30V, and click <strong className="text-[#0f1f17] dark:text-[#efe6d5]">Note</strong> to plot.
                </p>
              </div>
            )}
          </div>

          {/* Observation Table */}
          <div className="bg-[#fcf9f2] dark:bg-[#162b20] border border-[#c8bca4] dark:border-[#2f523f] rounded-xl p-3 space-y-2 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#d4c8ae] dark:border-[#2f523f] pb-2">
              <span className="font-mono font-bold text-[#0f1f17] dark:text-[#efe6d5] uppercase tracking-wider">
                Observation Table
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={observations.length === 0}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#f5efe2] hover:bg-[#e2d4b7] dark:bg-[#1d382a] dark:hover:bg-[#254735] disabled:opacity-40 text-[#0f1f17] dark:text-[#efe6d5] text-[10px] font-mono font-bold border border-[#c8bca4] dark:border-[#2f523f] transition-colors cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearObservations}
                  disabled={observations.length === 0}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#f5efe2] hover:bg-rose-500/15 dark:bg-[#1d382a] dark:hover:bg-rose-500/20 disabled:opacity-40 text-rose-700 dark:text-rose-300 text-[10px] font-mono font-bold border border-[#c8bca4] dark:border-[#2f523f] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {observations.length > 0 ? (
              <div className="max-h-56 overflow-y-auto rounded-lg border border-[#c8bca4] dark:border-[#2f523f]">
                <table className="w-full text-left border-collapse text-[11px] font-mono">
                  <thead className="bg-[#ebe2ce] dark:bg-[#1d382a] text-[#0f1f17] dark:text-[#e2d4b7] sticky top-0 font-bold border-b border-[#c8bca4] dark:border-[#2f523f]">
                    <tr>
                      <th className="p-1.5 border-r border-[#c8bca4] dark:border-[#2f523f]">#</th>
                      <th className="p-1.5 border-r border-[#c8bca4] dark:border-[#2f523f]">Mode</th>
                      <th className="p-1.5 border-r border-[#c8bca4] dark:border-[#2f523f]">Vin</th>
                      <th className="p-1.5 border-r border-[#c8bca4] dark:border-[#2f523f]">Vd</th>
                      <th className="p-1.5 border-r border-[#c8bca4] dark:border-[#2f523f]">Id</th>
                      <th className="p-1.5">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4c8ae] dark:divide-[#2f523f] tabular-nums">
                    {observations.map((obs, i) => (
                      <tr key={obs.id} className="hover:bg-[#f5efe2] dark:hover:bg-[#1d382a]/60">
                        <td className="p-1.5 text-[#5c7263] dark:text-[#c8bca4] border-r border-[#d4c8ae] dark:border-[#2f523f]">{i + 1}</td>
                        <td className="p-1.5 border-r border-[#d4c8ae] dark:border-[#2f523f]">
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                              obs.mode === 'Forward'
                                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                : 'bg-amber-500/15 text-amber-800 dark:text-[#f59e0b]'
                            }`}
                          >
                            {obs.mode}
                          </span>
                        </td>
                        <td className="p-1.5 border-r border-[#d4c8ae] dark:border-[#2f523f]">{obs.vin}V</td>
                        <td className="p-1.5 text-emerald-700 dark:text-emerald-300 font-bold border-r border-[#d4c8ae] dark:border-[#2f523f]">{obs.vd}V</td>
                        <td className="p-1.5 text-[#0f1f17] dark:text-[#efe6d5] font-semibold border-r border-[#d4c8ae] dark:border-[#2f523f]">
                          {obs.mode === 'Reverse'
                            ? `${(Math.abs(obs.id_ma) * 1000).toFixed(2)} µA`
                            : `${obs.id_ma.toFixed(3)} mA`}
                        </td>
                        <td
                          className="p-1.5 text-[#335141] dark:text-[#c8bca4]"
                          dangerouslySetInnerHTML={{ __html: obs.remarks }}
                        />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 rounded-lg text-center text-[#335141] dark:text-[#c8bca4] bg-[#f5efe2] dark:bg-[#0f1f17] border border-dashed border-[#c8bca4] dark:border-[#2f523f] font-mono text-[11px]">
                No logged points yet. Click &quot;Note&quot; after wiring meters.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
