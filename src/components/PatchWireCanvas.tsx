import React, { useEffect, useRef, useState } from 'react';
import { PatchPin, PatchWire } from '../types/lab';
import { Trash2, Wand2, Cable } from 'lucide-react';

interface GhostWire {
  id: string;
  d: string;
  color: string;
}

interface PatchWireCanvasProps {
  boardKey?: string;
  boardTitle: string;
  boardSubtitle?: string;
  boardImageUrl?: string;
  boardReplica?: React.ReactNode;
  pins: PatchPin[];
  wires: PatchWire[];
  onWiresChange: (wires: PatchWire[]) => void;
  presetWires?: Array<{ fromPinId: string; toPinId: string; color?: string }>;
  connectionStatus?: {
    isReady: boolean;
    message?: string;
    summary?: string;
  };
  children?: React.ReactNode;
}

const WIRE_PALETTE = [
  '#ef4444', // Red (+V / Signal)
  '#10b981', // Emerald (GND)
  '#efe6d5', // Sand Beige (Probe / Ch2)
  '#f59e0b', // Amber Brass (Aux / Ch1)
  '#c8bca4', // Muted Sand
];

const getSocketRingColor = (type?: PatchPin['type']): string => {
  switch (type) {
    case 'power':
      return '#ef4444';
    case 'ground':
      return '#10b981';
    case 'input':
      return '#f59e0b';
    case 'output':
      return '#efe6d5';
    default:
      return '#c8bca4';
  }
};

export const PatchWireCanvas: React.FC<PatchWireCanvasProps> = ({
  boardTitle,
  boardSubtitle,
  boardImageUrl,
  boardReplica,
  pins,
  wires,
  onWiresChange,
  presetWires,
  connectionStatus,
  children,
}) => {
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [hoverPinId, setHoverPinId] = useState<string | null>(null);
  const [pointerPercent, setPointerPercent] = useState<{ x: number; y: number } | null>(null);
  const [wireColor, setWireColor] = useState<string>(WIRE_PALETTE[0]);
  const [recentSnapPinId, setRecentSnapPinId] = useState<string | null>(null);
  const [ghostWires, setGhostWires] = useState<GhostWire[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
  const wiresRef = useRef<PatchWire[]>(wires);
  wiresRef.current = wires;

  const pinMap = new Map<string, PatchPin>();
  pins.forEach((p) => pinMap.set(p.id, p));

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('bxe:wire-count', { detail: wires.length }));
  }, [wires.length]);

  useEffect(() => {
    const handleClearEvent = () => {
      if (wiresRef.current.length > 0) {
        onWiresChange([]);
        setSelectedPinId(null);
      }
    };
    window.addEventListener('bxe:clear-wires', handleClearEvent);
    return () => {
      window.removeEventListener('bxe:clear-wires', handleClearEvent);
      window.dispatchEvent(new CustomEvent('bxe:wire-count', { detail: 0 }));
    };
  }, [onWiresChange]);

  const computeCatenaryPath = (x1Pct: number, y1Pct: number, x2Pct: number, y2Pct: number) => {
    const x1 = x1Pct * 10;
    const y1 = y1Pct * 5.625;
    const x2 = x2Pct * 10;
    const y2 = y2Pct * 5.625;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const maxY = Math.max(y1, y2);
    const sag = Math.min(135, Math.max(20, 14 + dist * 0.27));
    const clampedCy = Math.min(552, maxY + sag * 0.85);
    const cx1 = x1 + (x2 - x1) * 0.28;
    const cx2 = x1 + (x2 - x1) * 0.72;
    return `M ${x1} ${y1} C ${cx1} ${clampedCy}, ${cx2} ${clampedCy}, ${x2} ${y2}`;
  };

  const triggerSnapHighlight = (pinId: string) => {
    setRecentSnapPinId(pinId);
    window.setTimeout(() => {
      setRecentSnapPinId((prev) => (prev === pinId ? null : prev));
    }, 320);
  };

  const spawnGhostWire = (wire: PatchWire) => {
    const pFrom = pinMap.get(wire.fromPinId);
    const pTo = pinMap.get(wire.toPinId);
    if (!pFrom || !pTo) return;
    const ghost: GhostWire = {
      id: `${wire.id}-ghost-${Date.now()}`,
      d: computeCatenaryPath(pFrom.x, pFrom.y, pTo.x, pTo.y),
      color: wire.color,
    };
    setGhostWires((prev) => [...prev, ghost]);
    window.setTimeout(() => {
      setGhostWires((prev) => prev.filter((g) => g.id !== ghost.id));
    }, 200);
  };

  const handlePinClick = (pinId: string) => {
    if (!selectedPinId) {
      setSelectedPinId(pinId);
      return;
    }

    if (selectedPinId === pinId) {
      setSelectedPinId(null);
      return;
    }

    const exists = wires.some(
      (w) =>
        (w.fromPinId === selectedPinId && w.toPinId === pinId) ||
        (w.fromPinId === pinId && w.toPinId === selectedPinId)
    );

    if (!exists) {
      const nextWire: PatchWire = {
        id: `wire-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fromPinId: selectedPinId,
        toPinId: pinId,
        color: wireColor,
      };
      onWiresChange([...wires, nextWire]);
      triggerSnapHighlight(pinId);
    }

    setSelectedPinId(null);
    setPointerPercent(null);
  };

  const handleRemoveWire = (wireId: string) => {
    const removed = wires.find((w) => w.id === wireId);
    if (removed) {
      spawnGhostWire(removed);
    }
    onWiresChange(wires.filter((w) => w.id !== wireId));
  };

  const handleAutoPatch = () => {
    if (!presetWires || presetWires.length === 0) return;
    const autoWires: PatchWire[] = presetWires.map((rw, idx) => ({
      id: `auto-wire-${idx}-${Date.now()}`,
      fromPinId: rw.fromPinId,
      toPinId: rw.toPinId,
      color: rw.color || WIRE_PALETTE[idx % WIRE_PALETTE.length],
    }));
    onWiresChange(autoWires);
    setSelectedPinId(null);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedPinId || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    setPointerPercent({ x: xPct, y: yPct });
  };

  const connectedPinIds = new Set<string>();
  wires.forEach((w) => {
    connectedPinIds.add(w.fromPinId);
    connectedPinIds.add(w.toPinId);
  });

  const statusText = connectionStatus?.message ?? connectionStatus?.summary ?? '';

  return (
    <div className="flex flex-col border border-[#c8bca4] dark:border-[#2f523f] bg-[#fcf9f2] dark:bg-[#162b20] rounded-xl overflow-hidden shadow-sm">
      {/* Bench Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#ebe2ce] dark:bg-[#1d382a] border-b border-[#d4c8ae] dark:border-[#2f523f]">
        <div className="flex items-center gap-2 min-w-0">
          <Cable className="w-3.5 h-3.5 text-[#162b20] dark:text-[#e2d4b7] shrink-0" />
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0f1f17] dark:text-[#efe6d5] truncate">
            {boardTitle}
          </span>
          {boardSubtitle && (
            <span className="hidden sm:inline text-[11px] font-mono text-[#335141] dark:text-[#c8bca4] truncate">
              // {boardSubtitle}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Wire Color Picker */}
          <div
            className="flex items-center gap-1 bg-[#fcf9f2] dark:bg-[#0f1f17] border border-[#c8bca4] dark:border-[#2f523f] rounded-lg px-2 py-0.5"
            title="Select Patch Cord Color"
          >
            <span className="text-[10px] font-mono text-[#335141] dark:text-[#c8bca4] mr-0.5">CORD:</span>
            {WIRE_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setWireColor(c)}
                className={`allow-round w-3.5 h-3.5 border cursor-pointer transition-transform ${
                  wireColor === c
                    ? 'border-[#0f1f17] dark:border-[#efe6d5] scale-115'
                    : 'border-[#8c7d62]/60 dark:border-[#2f523f] opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Wire color ${c}`}
              />
            ))}
          </div>

          {presetWires && presetWires.length > 0 && (
            <button
              type="button"
              onClick={handleAutoPatch}
              className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-semibold uppercase rounded-lg bg-[#162b20] hover:bg-[#1d382a] dark:bg-[#e2d4b7] dark:hover:bg-[#efe6d5] text-[#efe6d5] dark:text-[#0f1f17] border border-[#2f523f] dark:border-[#e2d4b7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Automatically connect recommended experiment patch cords"
            >
              <Wand2 className="w-3 h-3" />
              <span>Auto Patch</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onWiresChange([]);
              setSelectedPinId(null);
            }}
            disabled={wires.length === 0}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-semibold uppercase rounded-lg bg-[#fcf9f2] hover:bg-[#e2d4b7] dark:bg-[#162b20] dark:hover:bg-[#254735] disabled:opacity-40 text-[#0f1f17] dark:text-[#efe6d5] border border-[#c8bca4] dark:border-[#2f523f] transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear ({wires.length})</span>
          </button>
        </div>
      </div>

      {/* Interactive 16:9 Circuit Board Canvas */}
      <div
        ref={boardRef}
        data-board-frame="true"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setPointerPercent(null)}
        className="relative w-full aspect-16/9 min-h-[300px] bg-[#0d1b14] select-none overflow-hidden"
      >
        {boardReplica ? (
          <div className="absolute inset-0 w-full h-full pointer-events-none">
            {boardReplica}
          </div>
        ) : boardImageUrl ? (
          <img
            src={boardImageUrl}
            alt={boardTitle}
            draggable={false}
            className="absolute inset-0 w-full h-full object-fill pointer-events-none"
          />
        ) : (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(rgba(226, 212, 183, 0.14) 1px, transparent 1px), linear-gradient(to right, rgba(47, 82, 63, 0.34) 1px, transparent 1px), linear-gradient(to bottom, rgba(47, 82, 63, 0.34) 1px, transparent 1px)',
              backgroundSize: '20px 20px, 40px 40px, 40px 40px',
            }}
          />
        )}

        {/* Custom Board Graphics Overlay */}
        <div className="absolute inset-0 pointer-events-none z-10">{children}</div>

        {/* Interactive Banana Jack Sockets */}
        <div className="absolute inset-0 z-20 pointer-events-none">
          {pins.map((pin) => {
            const isSelected = selectedPinId === pin.id;
            const isHovered = hoverPinId === pin.id;
            const isConnected = connectedPinIds.has(pin.id);
            const isSnapped = recentSnapPinId === pin.id;
            const ringColor = getSocketRingColor(pin.type);

            return (
              <div
                key={pin.id}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto group"
              >
                <button
                  type="button"
                  data-pin-id={pin.id}
                  onClick={() => handlePinClick(pin.id)}
                  onMouseEnter={() => setHoverPinId(pin.id)}
                  onMouseLeave={() => setHoverPinId(null)}
                  className={`allow-round relative flex items-center justify-center w-5 h-5 cursor-pointer transition-transform ${
                    isSelected
                      ? 'scale-125'
                      : isHovered
                      ? 'scale-120'
                      : 'hover:scale-110'
                  }`}
                  title={`${pin.label}${isConnected ? ' (Wired)' : ' (Click to patch)'}`}
                  aria-label={`Socket ${pin.label}`}
                >
                  {isSnapped && (
                    <span
                      className="allow-round animate-wire-snap absolute -inset-1 border-2 rounded-full pointer-events-none"
                      style={{ borderColor: ringColor }}
                    />
                  )}
                  {/* Subtle, realistic socket ring blending naturally into the hardware photo */}
                  <span
                    className={`allow-round w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                      isSelected
                        ? 'ring-2 ring-amber-400 border-amber-300 bg-amber-400/30'
                        : isHovered
                        ? 'ring-2 ring-white/70 border-white bg-white/20'
                        : isConnected
                        ? 'border-white/60 shadow-md'
                        : 'border-white/35 bg-black/35 backdrop-blur-[0.5px] hover:border-white/70'
                    }`}
                    style={{
                      borderColor: isSelected
                        ? '#f59e0b'
                        : isHovered
                        ? '#ffffff'
                        : isConnected
                        ? ringColor
                        : undefined,
                      backgroundColor: isConnected ? `${ringColor}33` : undefined,
                    }}
                  >
                    {/* Dark center bore hole or inserted plug */}
                    <span
                      className={`allow-round rounded-full transition-transform ${
                        isConnected
                          ? 'w-2 h-2 shadow-sm'
                          : 'w-1.5 h-1.5 bg-black/90 shadow-inner'
                      }`}
                      style={{
                        backgroundColor: isConnected ? ringColor : undefined,
                      }}
                    />
                  </span>
                </button>

                {(isHovered || isSelected) && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 bg-[#0f1f17]/95 border border-[#2f523f] rounded-md text-[10px] font-mono text-[#efe6d5] whitespace-nowrap pointer-events-none z-40">
                    {pin.label}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* SVG Layer for Realistic Saggy Catenary Patch Cords */}
        <svg
          viewBox="0 0 1000 562.5"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none z-30 overflow-visible"
        >
          <defs>
            <filter id="wire-shadow" x="-15%" y="-15%" width="130%" height="145%">
              <feDropShadow dx="0" dy="3.5" stdDeviation="2.5" floodColor="#07110c" floodOpacity="0.65" />
            </filter>
          </defs>

          {ghostWires.map((gw) => (
            <path
              key={gw.id}
              d={gw.d}
              fill="none"
              stroke={gw.color}
              strokeWidth="4.5"
              strokeLinecap="round"
              className="animate-wire-ghost pointer-events-none"
            />
          ))}

          {wires.map((wire) => {
            const pFrom = pinMap.get(wire.fromPinId);
            const pTo = pinMap.get(wire.toPinId);
            if (!pFrom || !pTo) return null;

            const pathD = computeCatenaryPath(pFrom.x, pFrom.y, pTo.x, pTo.y);

            return (
              <g
                key={wire.id}
                className="pointer-events-auto cursor-pointer group"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveWire(wire.id);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  handleRemoveWire(wire.id);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  handleRemoveWire(wire.id);
                }}
              >
                <title>Click or right-click cord to unplug ({pFrom.label} ↔ {pTo.label})</title>
                <path d={pathD} fill="none" stroke="transparent" strokeWidth="14" strokeLinecap="round" />
                <path
                  d={pathD}
                  fill="none"
                  stroke={wire.color}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  filter="url(#wire-shadow)"
                  className="transition-opacity group-hover:opacity-65"
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke="#efe6d5"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  strokeOpacity="0.28"
                />
                <circle
                  cx={pFrom.x * 10}
                  cy={pFrom.y * 5.625}
                  r="4.2"
                  fill={wire.color}
                  stroke="#0f1f17"
                  strokeWidth="1.3"
                />
                <circle
                  cx={pTo.x * 10}
                  cy={pTo.y * 5.625}
                  r="4.2"
                  fill={wire.color}
                  stroke="#0f1f17"
                  strokeWidth="1.3"
                />
              </g>
            );
          })}

          {selectedPinId && pointerPercent && pinMap.get(selectedPinId) && (
            <path
              d={computeCatenaryPath(
                pinMap.get(selectedPinId)!.x,
                pinMap.get(selectedPinId)!.y,
                pointerPercent.x,
                pointerPercent.y
              )}
              fill="none"
              stroke={wireColor}
              strokeWidth="3.2"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
          )}
        </svg>
      </div>

      {/* Bottom Patch Telemetry Bar */}
      <div className="px-3 py-1.5 bg-[#ebe2ce] dark:bg-[#1d382a] border-t border-[#d4c8ae] dark:border-[#2f523f] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <div className="flex items-center gap-2 text-[#335141] dark:text-[#c8bca4]">
          {selectedPinId ? (
            <span className="text-[#0f1f17] dark:text-[#efe6d5] font-semibold">
              PATCHING FROM [{pinMap.get(selectedPinId)?.label}] — SELECT TARGET SOCKET
            </span>
          ) : (
            <span>Click socket pairs to patch; click cord to unplug.</span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {connectionStatus && statusText && (
            <span
              className={`px-2 py-0.5 rounded-md border font-semibold ${
                connectionStatus.isReady
                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-600/40'
                  : 'bg-amber-500/15 text-amber-800 dark:text-[#f59e0b] border-amber-500/40'
              }`}
            >
              {statusText}
            </span>
          )}
          <span className="text-[#335141] dark:text-[#c8bca4] tabular-nums">
            WIRES: <strong className="text-[#0f1f17] dark:text-[#efe6d5]">{wires.length}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
