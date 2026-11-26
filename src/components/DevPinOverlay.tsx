import React, { useEffect, useState } from 'react';
import { Crosshair, Copy, Check } from 'lucide-react';

interface DevPinOverlayProps {
  active: boolean;
}

export const DevPinOverlay: React.FC<DevPinOverlayProps> = ({ active }) => {
  const [lastClick, setLastClick] = useState<{ x: number; y: number } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!active) return;

    const handleBoardClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const boardContainer = target.closest('[data-board-frame="true"]') as HTMLElement | null;
      if (!boardContainer) return;

      const rect = boardContainer.getBoundingClientRect();
      const xPct = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1));
      const yPct = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1));

      setLastClick({ x: xPct, y: yPct });
      setCopied(false);
    };

    window.addEventListener('click', handleBoardClick);
    return () => window.removeEventListener('click', handleBoardClick);
  }, [active]);

  if (!active) return null;

  const snippet = lastClick ? `{ id: 'pin_id', label: 'Label', x: ${lastClick.x}, y: ${lastClick.y} },` : '';

  const copySnippet = () => {
    if (!snippet) return;
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed bottom-3 right-3 z-50 bg-[#162b20] border border-[#2f523f] rounded-lg px-3 py-2 text-[11px] font-mono text-[#efe6d5] shadow-lg max-w-xs">
      <div className="flex items-center gap-1.5 font-bold uppercase text-[#efe6d5]">
        <Crosshair className="w-3.5 h-3.5 text-[#e2d4b7]" />
        <span>Dev Pin Coordinate Helper</span>
      </div>
      {lastClick ? (
        <div className="mt-1.5 space-y-1">
          <div className="text-[#c8bca4] tabular-nums">
            x: <span className="text-[#f59e0b] font-bold">{lastClick.x}%</span>, y:{' '}
            <span className="text-[#f59e0b] font-bold">{lastClick.y}%</span>
          </div>
          <div className="flex items-center justify-between gap-2 bg-[#0f1f17] border border-[#2f523f] px-2 py-1 rounded-md">
            <code className="text-[10px] text-[#c8bca4] truncate">{snippet}</code>
            <button
              type="button"
              onClick={copySnippet}
              className="text-[#efe6d5] hover:text-white cursor-pointer shrink-0"
              aria-label="Copy pin snippet"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-1 text-[#c8bca4]">Click anywhere on the active board frame to inspect (x%, y%).</div>
      )}
    </div>
  );
};
