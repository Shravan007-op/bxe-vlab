import React, { useEffect, useRef, useState } from 'react';
import { DsoChannelState, DsoTimebaseState } from '../types/lab';
import { Activity, CheckCircle2, XCircle } from 'lucide-react';

interface VerificationProps {
  expectedCh1Vpp?: number;
  expectedCh2Vpp?: number;
  expectedFreq?: number;
  expectedGain?: number;
  expectedCh1Dc?: number;
  expectedCh2Dc?: number;
  onVerified?: (score: number) => void;
}

interface VirtualDSOProps {
  title?: string;
  ch1Waveform: number[];
  ch2Waveform: number[];
  baseFrequencyHz: number;
  ch1Label?: string;
  ch2Label?: string;
  ch1Connected?: boolean;
  ch2Connected?: boolean;
  signalMode?: 'AC' | 'DC';
  initialTimePerDivMs?: number;
  initialCh1VoltsPerDiv?: number;
  initialCh2VoltsPerDiv?: number;
  verificationMode?: 'rectifier' | 'bjt' | 'opamp';
  verificationProps?: VerificationProps;
}

const VOLTS_DIV_STEPS = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
const TIME_DIV_STEPS = [0.2, 0.5, 1, 2, 5, 10, 20];

export const VirtualDSO: React.FC<VirtualDSOProps> = ({
  title = 'DSO // Dual-Trace Oscilloscope',
  ch1Waveform,
  ch2Waveform,
  baseFrequencyHz,
  ch1Label = 'CH1 (Vin)',
  ch2Label = 'CH2 (Vout)',
  ch1Connected = true,
  ch2Connected = true,
  signalMode = 'AC',
  initialTimePerDivMs = 1,
  initialCh1VoltsPerDiv = 2,
  initialCh2VoltsPerDiv = 2,
  verificationMode = 'rectifier',
  verificationProps,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ch1, setCh1] = useState<DsoChannelState>({
    enabled: true,
    voltsPerDiv: initialCh1VoltsPerDiv,
    yPos: 0,
    dcCoupled: signalMode === 'DC',
    invert: false,
    color: '#f59e0b',
  });
  const [ch2, setCh2] = useState<DsoChannelState>({
    enabled: true,
    voltsPerDiv: initialCh2VoltsPerDiv,
    yPos: 0,
    dcCoupled: signalMode === 'DC',
    invert: false,
    color: '#f4f4f5',
  });
  const [timebase, setTimebase] = useState<DsoTimebaseState>({
    timePerDivMs: initialTimePerDivMs,
    xPosMs: 0,
    triggerLevel: 0,
    triggerMode: 'Auto',
    triggerSource: 'CH1',
  });

  const [measuredVpp, setMeasuredVpp] = useState('');
  const [measuredFreqOrGain, setMeasuredFreqOrGain] = useState('');
  const [verification, setVerification] = useState<{ passed: boolean; message: string } | null>(null);

  const computeVpp = (arr: number[]) => {
    if (!arr || arr.length === 0) return 0;
    let mn = Infinity;
    let mx = -Infinity;
    for (const v of arr) {
      if (v < mn) mn = v;
      if (v > mx) mx = v;
    }
    return mx - mn;
  };

  const ch1DisplayVpp = computeVpp(ch1Waveform);
  const ch2DisplayVpp = computeVpp(ch2Waveform);
  const dcCh1Val = ch1Waveform[0] ?? 0;
  const dcCh2Val = ch2Waveform[0] ?? 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let phaseTick = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cols = 10;
      const rows = 8;
      const cellW = w / cols;
      const cellH = h / rows;

      ctx.fillStyle = '#090b0a';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(244, 244, 245, 0.09)';
      ctx.lineWidth = 1;
      for (let i = 1; i < cols; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellW, 0);
        ctx.lineTo(i * cellW, h);
        ctx.stroke();
      }
      for (let j = 1; j < rows; j++) {
        ctx.beginPath();
        ctx.moveTo(0, j * cellH);
        ctx.lineTo(w, j * cellH);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(244, 244, 245, 0.24)';
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const totalScreenSeconds = (timebase.timePerDivMs * cols) / 1000;
      const baseCyclesOnScreen = Math.max(0.25, baseFrequencyHz * totalScreenSeconds);

      const drawTrace = (waveform: number[], channel: DsoChannelState, scrollSpeed: number) => {
        if (!channel.enabled || waveform.length === 0) return;

        ctx.save();
        ctx.strokeStyle = channel.color;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = channel.color;
        ctx.shadowBlur = 4;
        ctx.beginPath();

        const len = waveform.length;
        for (let px = 0; px < w; px += 2) {
          const normalizedX = px / w;
          const wavePos = ((normalizedX * baseCyclesOnScreen + scrollSpeed) % 1 + 1) % 1;
          const sampleIdx = Math.floor(wavePos * (len - 1));
          const valVolts = waveform[sampleIdx] || 0;

          const divOffset = valVolts / channel.voltsPerDiv;
          const py = h / 2 - divOffset * cellH + channel.yPos * cellH;

          if (px === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      };

      const isSteadyDc = signalMode === 'DC';
      const motionOffset = prefersReducedMotion || isSteadyDc ? 0 : (phaseTick * 0.008) % 1;
      if (ch1Connected) {
        drawTrace(ch1Waveform, ch1, motionOffset);
      }
      if (ch2Connected) {
        drawTrace(ch2Waveform, ch2, motionOffset);
      }

      if (!prefersReducedMotion && !isSteadyDc) {
        phaseTick++;
        animId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [ch1Waveform, ch2Waveform, baseFrequencyHz, ch1, ch2, timebase, ch1Connected, ch2Connected, signalMode]);

  const handleVerifyReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ch2Connected) {
      setVerification({
        passed: false,
        message: 'Patch CH2 output probe before verifying DSO measurements.',
      });
      return;
    }

    const vVal = parseFloat(measuredVpp);
    const vp = verificationProps;

    if (signalMode === 'DC') {
      const expectedDc = vp?.expectedCh2Dc ?? dcCh2Val;
      if (isNaN(vVal)) {
        setVerification({ passed: false, message: 'Enter measured DC Vout in Volts.' });
        return;
      }
      const vTol = Math.max(0.25, Math.abs(expectedDc) * 0.12);
      const vMatch = Math.abs(vVal - expectedDc) <= vTol;
      if (vMatch) vp?.onVerified?.(100);
      setVerification({
        passed: vMatch,
        message: vMatch
          ? `DC reading verified: Vout = ${expectedDc.toFixed(2)} V.`
          : `Check CH2 DC trace. Expected ${expectedDc.toFixed(2)} V.`,
      });
      return;
    }

    if (verificationMode === 'rectifier') {
      const expVpp = vp?.expectedCh2Vpp ?? ch2DisplayVpp;
      const expFreq = vp?.expectedFreq ?? baseFrequencyHz * 2;
      const fVal = parseFloat(measuredFreqOrGain);
      if (isNaN(vVal) || isNaN(fVal)) {
        setVerification({ passed: false, message: 'Enter CH2 Vpp and Output Frequency (Hz).' });
        return;
      }
      const vMatch = Math.abs(vVal - expVpp) <= Math.max(0.35, expVpp * 0.15);
      const fMatch = Math.abs(fVal - expFreq) <= Math.max(5, expFreq * 0.1);
      const passed = vMatch && fMatch;
      if (passed) vp?.onVerified?.(100);
      setVerification({
        passed,
        message: passed
          ? `Verified: Vpp ≈ ${expVpp.toFixed(2)} V at ${expFreq} Hz.`
          : `Expected Vpp ≈ ${expVpp.toFixed(2)} V and f ≈ ${expFreq} Hz.`,
      });
    } else {
      const expVpp = vp?.expectedCh2Vpp ?? ch2DisplayVpp;
      const expGain = vp?.expectedGain ?? 1;
      const gVal = parseFloat(measuredFreqOrGain);
      if (isNaN(vVal)) {
        setVerification({ passed: false, message: 'Enter CH2 output Vpp.' });
        return;
      }
      const vMatch = Math.abs(vVal - expVpp) <= Math.max(0.25, expVpp * 0.15);
      const gMatch = isNaN(gVal) ? true : Math.abs(gVal - expGain) <= Math.max(0.3, Math.abs(expGain) * 0.15);
      const passed = vMatch && gMatch;
      if (passed) vp?.onVerified?.(100);
      setVerification({
        passed,
        message: passed
          ? `Verified: CH2 Vpp ≈ ${expVpp.toFixed(2)} V (Av ≈ ${expGain}).`
          : `Expected CH2 Vpp ≈ ${expVpp.toFixed(2)} V and Av ≈ ${expGain}.`,
      });
    }
  };

  return (
    <div className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-200 rounded-xl p-3 space-y-2.5 text-xs shadow-[4px_4px_0px_0px_#09090b] dark:shadow-[4px_4px_0px_0px_#3f3f46]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-zinc-950/15 dark:border-zinc-700 pb-2">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-zinc-950 dark:text-zinc-200" />
          <span className="font-mono font-bold tracking-wider text-zinc-950 dark:text-zinc-100 uppercase">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums">
          <span
            className={`px-2 py-0.5 rounded-md border-2 font-bold ${
              ch1Connected
                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500'
                : 'bg-zinc-100 dark:bg-[#1c1c1f] text-zinc-600 dark:text-zinc-400 border-zinc-400 dark:border-zinc-600'
            }`}
          >
            {ch1Label}: {ch1Connected ? (signalMode === 'DC' ? `${dcCh1Val.toFixed(2)}V` : `${ch1DisplayVpp.toFixed(2)}Vpp`) : 'UNWIRED'}
          </span>
          <span
            className={`px-2 py-0.5 rounded-md border-2 font-bold ${
              ch2Connected
                ? 'bg-zinc-950 text-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 border-zinc-950 dark:border-zinc-100'
                : 'bg-zinc-100 dark:bg-[#1c1c1f] text-zinc-600 dark:text-zinc-400 border-zinc-400 dark:border-zinc-600'
            }`}
          >
            {ch2Label}: {ch2Connected ? (signalMode === 'DC' ? `${dcCh2Val.toFixed(2)}V` : `${ch2DisplayVpp.toFixed(2)}Vpp`) : 'UNWIRED'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
        {/* Left: CRT Graticule */}
        <div className="lg:col-span-2 relative border-2 border-zinc-950 dark:border-zinc-500 bg-[#090b0a] rounded-lg overflow-hidden">
          <canvas ref={canvasRef} width={640} height={240} className="w-full h-[210px] block" />
          <div className="dso-scanlines absolute inset-0 pointer-events-none" />
          <div className="absolute top-1.5 left-2 flex items-center gap-3 text-[10px] font-mono tabular-nums pointer-events-none bg-[#090b0a]/90 px-2 py-0.5 border border-zinc-600 rounded-md">
            <span className="text-amber-400 font-bold">
              CH1: {ch1Connected ? `${ch1.voltsPerDiv}V/div` : 'NC'}
            </span>
            <span className="text-zinc-100 font-bold">
              CH2: {ch2Connected ? `${ch2.voltsPerDiv}V/div` : 'NC'}
            </span>
            <span className="text-zinc-400">
              {signalMode === 'DC' ? 'DC COUPLED' : `TB: ${timebase.timePerDivMs}ms/div`}
            </span>
          </div>
          {!ch1Connected && !ch2Connected && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="px-3 py-1.5 bg-[#090b0a]/95 border-2 border-zinc-400 rounded-lg font-mono text-[11px] font-bold text-amber-400">
                PATCH DSO CH1 / CH2 &amp; GND TO VIEW TRACES
              </span>
            </div>
          )}
        </div>

        {/* Right: Channel Controls & Verification */}
        <div className="flex flex-col justify-between gap-2 bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-600 rounded-lg p-2.5 font-mono">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => setCh1((p) => ({ ...p, enabled: !p.enabled }))}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  ch1.enabled
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500'
                    : 'bg-white dark:bg-[#141416] text-zinc-600 dark:text-zinc-400 border-zinc-400 dark:border-zinc-600'
                }`}
              >
                CH1 {ch1.enabled ? 'ON' : 'OFF'}
              </button>
              <select
                value={ch1.voltsPerDiv}
                onChange={(e) => setCh1((p) => ({ ...p, voltsPerDiv: parseFloat(e.target.value) }))}
                aria-label="CH1 Volts per Division"
                className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 text-zinc-950 dark:text-zinc-100 px-1.5 py-0.5 rounded-md text-[11px] font-bold"
              >
                {VOLTS_DIV_STEPS.map((v) => (
                  <option key={v} value={v}>{v} V/div</option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => setCh2((p) => ({ ...p, enabled: !p.enabled }))}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  ch2.enabled
                    ? 'bg-zinc-950 text-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 border-zinc-950 dark:border-zinc-100'
                    : 'bg-white dark:bg-[#141416] text-zinc-600 dark:text-zinc-400 border-zinc-400 dark:border-zinc-600'
                }`}
              >
                CH2 {ch2.enabled ? 'ON' : 'OFF'}
              </button>
              <select
                value={ch2.voltsPerDiv}
                onChange={(e) => setCh2((p) => ({ ...p, voltsPerDiv: parseFloat(e.target.value) }))}
                aria-label="CH2 Volts per Division"
                className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 text-zinc-950 dark:text-zinc-100 px-1.5 py-0.5 rounded-md text-[11px] font-bold"
              >
                {VOLTS_DIV_STEPS.map((v) => (
                  <option key={v} value={v}>{v} V/div</option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold text-zinc-700 dark:text-zinc-300">TIME/DIV</span>
              <select
                value={timebase.timePerDivMs}
                onChange={(e) => setTimebase((p) => ({ ...p, timePerDivMs: parseFloat(e.target.value) }))}
                aria-label="Timebase ms per Division"
                className="bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 text-zinc-950 dark:text-zinc-100 px-1.5 py-0.5 rounded-md text-[11px] font-bold"
              >
                {TIME_DIV_STEPS.map((t) => (
                  <option key={t} value={t}>{t} ms/div</option>
                ))}
              </select>
            </div>
          </div>

          <form onSubmit={handleVerifyReading} className="space-y-1.5 pt-2 border-t-2 border-zinc-950/15 dark:border-zinc-700">
            <div className="text-[10px] font-bold uppercase text-zinc-700 dark:text-zinc-300">
              {signalMode === 'DC' ? 'Verify CH2 DC Level' : 'Verify CH2 Reading'}
            </div>
            <div className={`grid gap-1.5 ${signalMode === 'DC' ? 'grid-cols-1' : 'grid-cols-2'}`}>
              <input
                type="number"
                step="0.01"
                placeholder={signalMode === 'DC' ? 'Vout (V)' : 'Vpp (V)'}
                value={measuredVpp}
                onChange={(e) => setMeasuredVpp(e.target.value)}
                className="w-full px-2 py-1 text-[11px] bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-md text-zinc-950 dark:text-zinc-100 focus:outline-none"
              />
              {signalMode === 'AC' && (
                <input
                  type="number"
                  step="0.1"
                  placeholder={verificationMode === 'rectifier' ? 'Freq (Hz)' : 'Gain Av'}
                  value={measuredFreqOrGain}
                  onChange={(e) => setMeasuredFreqOrGain(e.target.value)}
                  className="w-full px-2 py-1 text-[11px] bg-white dark:bg-[#141416] border-2 border-zinc-950 dark:border-zinc-500 rounded-md text-zinc-950 dark:text-zinc-100 focus:outline-none"
                />
              )}
            </div>
            <button
              type="submit"
              className="w-full py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-bold uppercase text-[10px] tracking-wider border-2 border-zinc-950 dark:border-zinc-100 shadow-[2px_2px_0px_0px_#52525b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
            >
              Check Reading
            </button>
          </form>

          {verification && (
            <div
              className={`animate-drawer-reveal p-1.5 rounded-md border-2 text-[10px] font-bold flex items-start gap-1.5 ${
                verification.passed
                  ? 'bg-emerald-500/15 border-emerald-600 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-500/15 border-rose-600 text-rose-800 dark:text-rose-300'
              }`}
            >
              {verification.passed ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              )}
              <span>{verification.message}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
