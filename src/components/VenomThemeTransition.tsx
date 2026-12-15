import React, { useEffect, useRef } from 'react';

export type ThemeMode = 'dark' | 'light';

export interface ThemeTransitionRequest {
  id: number;
  targetTheme: ThemeMode;
  /** Viewport coordinates (px) where the symbiote tendrils originate. */
  origin?: { x: number; y: number };
}

/**
 * Tunable configuration for the Venom-style symbiote theme transition.
 * Adjust tendrilCount, durationMs, waveSpeed, or defaultOrigin to customize feel.
 */
export const VENOM_TRANSITION_CONFIG = {
  /** Number of primary advancing symbiote lobes / tendrils (recommended: 12–18). */
  tendrilCount: 16,
  /** Total animation duration in ms (recommended: 650–900ms). */
  durationMs: 800,
  /** Fraction of duration spent engulfing the screen before flipping theme (0.5–0.62). */
  coverRatio: 0.56,
  /** Speed multiplier for organic writhing / wave undulation along the edge. */
  waveSpeed: 1.1,
  /** Edge serration / jagged webbing intensity (0.14–0.35). */
  jaggedness: 0.28,
  /** Fallback viewport ratio origin if button coordinates are unavailable. */
  defaultOrigin: { xRatio: 0.95, yRatio: 0.04 },
} as const;

interface VenomThemeTransitionProps {
  request: ThemeTransitionRequest | null;
  onCommitTheme: (nextTheme: ThemeMode) => void;
  onComplete: () => void;
}

interface TendrilLobe {
  angle: number;
  width: number;
  speed: number;
  phase: number;
  lengthBonus: number;
  forkAngleOffset: number;
  forkRatio: number;
  hasDroplet: boolean;
  dropletDist: number;
  dropletRadius: number;
}

interface DissolveVoid {
  cx: number;
  cy: number;
  delay: number;
  speed: number;
  lobes: number;
  phase: number;
  scaleBias: number;
}

function createSeededRng(seed: number) {
  let s = (seed * 9301 + 49297) % 233280;
  if (s <= 0) s += 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function angularDistance(a: number, b: number): number {
  let diff = Math.abs(a - b) % (Math.PI * 2);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  return diff;
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Computes the organic multi-lobed polar radius of the symbiote membrane
 * at angle `theta` and normalized cover progress `p` (0 -> 1).
 */
function sampleSymbioteRadius(
  theta: number,
  p: number,
  maxDist: number,
  lobes: TendrilLobe[],
  waveSpeed: number,
  jaggedness: number,
): number {
  const eased = easeInOutQuad(p);
  const envelope = Math.sin(Math.min(1, p * 1.05) * Math.PI * 0.92);

  let lobeField = 0;
  for (let i = 0; i < lobes.length; i++) {
    const lobe = lobes[i];
    // Lateral writhing as the pseudopod surges forward
    const writhingAngle = lobe.angle + Math.sin(p * 6.5 * waveSpeed + lobe.phase) * 0.12;
    const dist = angularDistance(theta, writhingAngle);
    const normalized = dist / lobe.width;
    if (normalized < 2.6) {
      // Concave webbed falloff between adjacent tendrils
      lobeField += lobe.speed * Math.exp(-normalized * normalized * 1.4);
    }
  }

  // Multi-harmonic jagged edge serration
  const serrated =
    Math.sin(theta * 15 + p * 8 * waveSpeed) * 0.5 +
    Math.sin(theta * 29 - p * 11 * waveSpeed) * 0.32 +
    Math.cos(theta * 47 + p * 6 * waveSpeed) * 0.18;

  const baseR = 16 + maxDist * eased * 1.18;
  const organicScale =
    0.66 + 0.58 * lobeField * (0.45 + 0.55 * envelope) + serrated * jaggedness * (0.35 + 0.65 * envelope);

  // Full-coverage guarantee near p -> 1 so valleys never leave uncovered corners
  const guaranteeBoost = Math.pow(p, 2.0) * maxDist * 0.72;

  return Math.max(0, baseR * organicScale + guaranteeBoost);
}

export const VenomThemeTransition: React.FC<VenomThemeTransitionProps> = ({
  request,
  onCommitTheme,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCommitRef = useRef(onCommitTheme);
  const onCompleteRef = useRef(onComplete);

  onCommitRef.current = onCommitTheme;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!request) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      onCommitRef.current(request.targetTheme);
      onCompleteRef.current();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      onCommitRef.current(request.targetTheme);
      onCompleteRef.current();
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onCommitRef.current(request.targetTheme);
      onCompleteRef.current();
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const originX =
      request.origin?.x ?? width * VENOM_TRANSITION_CONFIG.defaultOrigin.xRatio;
    const originY =
      request.origin?.y ?? height * VENOM_TRANSITION_CONFIG.defaultOrigin.yRatio;

    const maxDist = Math.hypot(
      Math.max(originX, width - originX),
      Math.max(originY, height - originY),
    );

    const rng = createSeededRng(request.id);
    const { tendrilCount, durationMs, coverRatio, waveSpeed, jaggedness } =
      VENOM_TRANSITION_CONFIG;

    // Seed primary asymmetrical symbiote tendrils around 360 degrees
    const lobes: TendrilLobe[] = Array.from({ length: tendrilCount }, (_, i) => {
      const baseAngle = (i / tendrilCount) * Math.PI * 2;
      const jitter = (rng() - 0.5) * ((Math.PI * 2) / tendrilCount) * 0.55;
      return {
        angle: baseAngle + jitter,
        width: 0.13 + rng() * 0.12,
        speed: 0.72 + rng() * 0.85,
        phase: rng() * Math.PI * 2,
        lengthBonus: 48 + rng() * 96,
        forkAngleOffset: (rng() > 0.5 ? 1 : -1) * (0.14 + rng() * 0.22),
        forkRatio: 0.48 + rng() * 0.26,
        hasDroplet: rng() > 0.2,
        dropletDist: 16 + rng() * 40,
        dropletRadius: 2.5 + rng() * 4.2,
      };
    });

    // Seed organic webbed dissolve openings (origin void + secondary tears)
    const dissolveVoids: DissolveVoid[] = [
      {
        cx: originX,
        cy: originY,
        delay: 0,
        speed: 1.08,
        lobes: 9,
        phase: rng() * Math.PI * 2,
        scaleBias: 1.24,
      },
      ...Array.from({ length: 5 }, (_, idx) => ({
        cx: width * (0.14 + rng() * 0.72),
        cy: height * (0.16 + rng() * 0.68),
        delay: 0.05 + idx * 0.035,
        speed: 0.9 + rng() * 0.45,
        lobes: 6 + Math.floor(rng() * 4),
        phase: rng() * Math.PI * 2,
        scaleBias: 0.7 + rng() * 0.28,
      })),
    ];

    // Theme-aligned symbiote colors (matte dark bench vs warm sand-beige bench + forest green veins)
    const isToDark = request.targetTheme === 'dark';
    const palette = isToDark
      ? {
          body: '#09090b',
          veinOuter: '#3f3f46',
          veinAccent: '#15803d',
          sheen: '#27272a',
        }
      : {
          body: '#f4f4f0',
          veinOuter: '#d6d3c9',
          veinAccent: '#166534',
          sheen: '#e7e5dc',
        };

    const vertexCount = 260;
    const coverDuration = durationMs * coverRatio;
    const dissolveDuration = durationMs * (1 - coverRatio);

    let rafId = 0;
    let startTime: number | null = null;
    let committed = false;
    let settleFramesLeft = 0;
    let dissolveStartTime: number | null = null;

    const drawSymbioteCover = (p: number) => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 1. Main organic creeping membrane polygon
      const pointsX = new Float32Array(vertexCount);
      const pointsY = new Float32Array(vertexCount);

      ctx.beginPath();
      for (let i = 0; i < vertexCount; i++) {
        const theta = (i / vertexCount) * Math.PI * 2;
        const r = sampleSymbioteRadius(theta, p, maxDist, lobes, waveSpeed, jaggedness);
        const x = originX + Math.cos(theta) * r;
        const y = originY + Math.sin(theta) * r;
        pointsX[i] = x;
        pointsY[i] = y;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      // High-contrast creeping rim around the advancing membrane
      ctx.lineJoin = 'round';
      ctx.strokeStyle = palette.veinOuter;
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.strokeStyle = palette.veinAccent;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.fillStyle = palette.body;
      ctx.fill();

      // 2. Whip-like reaching symbiote tendrils & forked pseudopod arms
      const tipStrength = Math.sin(Math.min(1, p * 1.06) * Math.PI);
      if (tipStrength > 0.03) {
        for (let i = 0; i < lobes.length; i++) {
          const lobe = lobes[i];
          const theta = lobe.angle + Math.sin(p * 6.5 * waveSpeed + lobe.phase) * 0.12;
          const baseRadius = sampleSymbioteRadius(
            theta,
            p,
            maxDist,
            lobes,
            waveSpeed,
            jaggedness,
          );

          const startR = Math.max(0, baseRadius - 32);
          const tipR = baseRadius + lobe.lengthBonus * tipStrength * lobe.speed;

          const perpAngle = theta + Math.PI / 2;
          const baseHalfW = 10 + 11 * lobe.speed * tipStrength;
          const curveSwing = Math.sin(p * 9 * waveSpeed + lobe.phase) * 32 * tipStrength;

          const sx = originX + Math.cos(theta) * startR;
          const sy = originY + Math.sin(theta) * startR;
          const mx =
            originX +
            Math.cos(theta) * ((startR + tipR) * 0.54) +
            Math.cos(perpAngle) * curveSwing;
          const my =
            originY +
            Math.sin(theta) * ((startR + tipR) * 0.54) +
            Math.sin(perpAngle) * curveSwing;
          const tx = originX + Math.cos(theta) * tipR;
          const ty = originY + Math.sin(theta) * tipR;

          ctx.beginPath();
          ctx.moveTo(
            sx + Math.cos(perpAngle) * baseHalfW,
            sy + Math.sin(perpAngle) * baseHalfW,
          );
          ctx.quadraticCurveTo(
            mx + Math.cos(perpAngle) * (baseHalfW * 0.28),
            my + Math.sin(perpAngle) * (baseHalfW * 0.28),
            tx,
            ty,
          );
          ctx.quadraticCurveTo(
            mx - Math.cos(perpAngle) * (baseHalfW * 0.28),
            my - Math.sin(perpAngle) * (baseHalfW * 0.28),
            sx - Math.cos(perpAngle) * baseHalfW,
            sy - Math.sin(perpAngle) * baseHalfW,
          );
          ctx.closePath();

          ctx.strokeStyle = palette.veinAccent;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = palette.body;
          ctx.fill();

          // Secondary forked filament
          const forkTheta = theta + lobe.forkAngleOffset;
          const forkStartR = startR + (tipR - startR) * lobe.forkRatio;
          const forkTipR = forkStartR + lobe.lengthBonus * 0.52 * tipStrength;
          const fsx = originX + Math.cos(theta) * forkStartR;
          const fsy = originY + Math.sin(theta) * forkStartR;
          const ftx = originX + Math.cos(forkTheta) * forkTipR;
          const fty = originY + Math.sin(forkTheta) * forkTipR;

          ctx.beginPath();
          ctx.moveTo(fsx, fsy);
          ctx.quadraticCurveTo(
            (fsx + ftx) * 0.5 + Math.cos(perpAngle) * (curveSwing * 0.35),
            (fsy + fty) * 0.5 + Math.sin(perpAngle) * (curveSwing * 0.35),
            ftx,
            fty,
          );
          ctx.strokeStyle = palette.body;
          ctx.lineWidth = 3.8 * tipStrength;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Detached forward symbiote droplet
          if (lobe.hasDroplet && tipStrength > 0.16) {
            const dropR = tipR + lobe.dropletDist * tipStrength;
            const dx = originX + Math.cos(theta + curveSwing * 0.002) * dropR;
            const dy = originY + Math.sin(theta + curveSwing * 0.002) * dropR;
            ctx.beginPath();
            ctx.arc(dx, dy, lobe.dropletRadius * tipStrength, 0, Math.PI * 2);
            ctx.fillStyle = palette.body;
            ctx.fill();
            ctx.strokeStyle = palette.veinAccent;
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
      }

      // 3. Subtle inner symbiote sheen striations near origin
      if (p > 0.12) {
        ctx.beginPath();
        for (let i = 0; i < vertexCount; i += 2) {
          const x = originX + (pointsX[i] - originX) * 0.74;
          const y = originY + (pointsY[i] - originY) * 0.74;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = palette.sheen;
        ctx.globalAlpha = 0.42 * (1 - p * 0.35);
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawOpaqueVeil = () => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = palette.body;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    };

    const drawSymbioteDissolve = (dp: number) => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Start with opaque symbiote veil
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = palette.body;
      ctx.fillRect(0, 0, width, height);

      const voidPaths: Path2D[] = [];
      const holePoints = 96;

      for (let v = 0; v < dissolveVoids.length; v++) {
        const hole = dissolveVoids[v];
        const localP = Math.max(0, Math.min(1, (dp - hole.delay) / (1 - hole.delay)));
        if (localP <= 0) continue;

        const eased = easeOutCubic(localP);
        const holeMax = maxDist * hole.scaleBias * 1.65;
        const baseR = holeMax * eased;

        const path = new Path2D();
        for (let i = 0; i < holePoints; i++) {
          const theta = (i / holePoints) * Math.PI * 2;
          const organic =
            1 +
            0.24 * Math.sin(theta * hole.lobes + hole.phase + localP * 4 * waveSpeed) +
            0.12 * Math.cos(theta * (hole.lobes * 2 + 3) - localP * 7 * waveSpeed);
          const r = baseR * hole.speed * organic;
          const x = hole.cx + Math.cos(theta) * r;
          const y = hole.cy + Math.sin(theta) * r;
          if (i === 0) path.moveTo(x, y);
          else path.lineTo(x, y);
        }
        path.closePath();
        voidPaths.push(path);
      }

      // Draw crisp retreating symbiote rim along the edges BEFORE cutting the void
      ctx.lineJoin = 'round';
      for (let i = 0; i < voidPaths.length; i++) {
        ctx.strokeStyle = palette.veinOuter;
        ctx.lineWidth = 9;
        ctx.stroke(voidPaths[i]);
        ctx.strokeStyle = palette.veinAccent;
        ctx.lineWidth = 4;
        ctx.stroke(voidPaths[i]);
      }

      // Carve organic webbed voids out of the veil to reveal the new theme UI cleanly
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < voidPaths.length; i++) {
        ctx.fill(voidPaths[i]);
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;

      if (!committed) {
        const p = Math.min(1, elapsed / coverDuration);
        drawSymbioteCover(p);

        if (p >= 1) {
          drawOpaqueVeil();
          committed = true;
          settleFramesLeft = 2;
          onCommitRef.current(request.targetTheme);
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // Hold the 100% opaque veil for 2 frames so React + Tailwind finish repainting underneath
      if (settleFramesLeft > 0) {
        settleFramesLeft -= 1;
        drawOpaqueVeil();
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (dissolveStartTime === null) dissolveStartTime = now;
      const dp = Math.min(1, (now - dissolveStartTime) / dissolveDuration);
      drawSymbioteDissolve(dp);

      if (dp >= 1) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        onCompleteRef.current();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [request]);

  if (!request) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[9999] pointer-events-none select-none"
    />
  );
};
