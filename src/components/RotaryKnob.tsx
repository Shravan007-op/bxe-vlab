import React, { useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface RotaryKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
  precision?: number;
  subLabel?: string;
}

export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
  precision = 1,
  subLabel,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ y: number; x: number; startVal: number } | null>(null);

  const clampAndSnap = (raw: number) => {
    const clamped = Math.max(min, Math.min(max, raw));
    const snapped = Math.round(clamped / step) * step;
    return Number(snapped.toFixed(precision));
  };

  const ratio = max > min ? (value - min) / (max - min) : 0;
  const angleDeg = -135 + ratio * 270;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = { y: e.clientY, x: e.clientX, startVal: value };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dy = dragStartRef.current.y - e.clientY;
    const dx = e.clientX - dragStartRef.current.x;
    const deltaPx = dy + dx * 0.5;
    const range = max - min;
    const nextVal = dragStartRef.current.startVal + (deltaPx / 140) * range;
    onChange(clampAndSnap(nextVal));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      setIsDragging(false);
      dragStartRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    onChange(clampAndSnap(value + dir * step));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(clampAndSnap(value + step));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(clampAndSnap(value - step));
    }
  };

  const ticks = Array.from({ length: 11 }, (_, idx) => {
    const tAngle = -135 + (idx / 10) * 270;
    const active = idx / 10 <= ratio + 0.02;
    return { angle: tAngle, active };
  });

  return (
    <div className="bg-zinc-100 dark:bg-[#1c1c1f] border-2 border-zinc-950 dark:border-zinc-500 rounded-lg p-2.5 flex items-center justify-between gap-2.5 select-none">
      {/* Left: Label, Readout & Fine Stepper */}
      <div className="flex-1 min-w-0">
        <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 truncate">
          {label}
        </div>
        <div className="font-mono tabular-nums text-sm font-bold text-zinc-950 dark:text-zinc-100 mt-0.5">
          {value.toFixed(precision)} {unit}
        </div>
        {subLabel && (
          <div className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 mt-0.5 truncate">
            {subLabel}
          </div>
        )}
        <div className="flex items-center gap-1 mt-1.5">
          <button
            type="button"
            onClick={() => onChange(clampAndSnap(value - step))}
            className="px-1.5 py-0.5 rounded-md bg-white hover:bg-zinc-200 dark:bg-[#141416] dark:hover:bg-zinc-800 border-2 border-zinc-950 dark:border-zinc-500 text-zinc-950 dark:text-zinc-100 cursor-pointer transition-colors"
            aria-label={`Decrease ${label}`}
            title={`Decrease by ${step} ${unit}`}
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => onChange(clampAndSnap(value + step))}
            className="px-1.5 py-0.5 rounded-md bg-white hover:bg-zinc-200 dark:bg-[#141416] dark:hover:bg-zinc-800 border-2 border-zinc-950 dark:border-zinc-500 text-zinc-950 dark:text-zinc-100 cursor-pointer transition-colors"
            aria-label={`Increase ${label}`}
            title={`Increase by ${step} ${unit}`}
          >
            <Plus className="w-3 h-3" />
          </button>
          <span className="text-[9px] font-mono text-zinc-600 dark:text-zinc-400 ml-1 tabular-nums">
            {min}..{max}{unit}
          </span>
        </div>
      </div>

      {/* Right: Physical Rotary Dial */}
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        title="Drag up/down, scroll wheel, or use arrow keys to adjust"
        className={`allow-round relative w-14 h-14 flex items-center justify-center shrink-0 cursor-ns-resize focus:outline-none focus:ring-2 focus:ring-zinc-400 ${
          isDragging ? 'scale-105' : ''
        }`}
      >
        {ticks.map((t, i) => (
          <div
            key={i}
            className="absolute inset-0 pointer-events-none"
            style={{ transform: `rotate(${t.angle}deg)` }}
          >
            <div
              className={`mx-auto w-0.5 transition-colors duration-150 ${
                i % 5 === 0 ? 'h-1.5' : 'h-1'
              } ${t.active ? 'bg-amber-600 dark:bg-amber-400' : 'bg-zinc-400 dark:bg-zinc-600'}`}
            />
          </div>
        ))}

        <div
          className={`allow-round w-10 h-10 border-2 border-zinc-950 dark:border-zinc-300 relative flex items-center justify-center ${
            isDragging ? '' : 'transition-transform duration-75 ease-out'
          }`}
          style={{
            transform: `rotate(${angleDeg}deg)`,
            background:
              'radial-gradient(circle at 35% 30%, #3f3f46 0%, #18181b 70%, #09090b 100%)',
          }}
        >
          <div className="allow-round absolute top-1 left-1/2 -translate-x-1/2 w-0.5 h-3 bg-zinc-100" />
          <div className="allow-round w-1.5 h-1.5 bg-zinc-800 border border-zinc-400/70" />
        </div>
      </div>
    </div>
  );
};
