import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface Component3DCanvasProps {
  componentId: string;
}

// Helper: Metallic lead cylinder shading
function drawMetallicLead(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness = 6
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const angle = Math.atan2(dy, dx);
  const nx = -Math.sin(angle) * (thickness / 2);
  const ny = Math.cos(angle) * (thickness / 2);

  const grad = ctx.createLinearGradient(x1 + nx, y1 + ny, x1 - nx, y1 - ny);
  grad.addColorStop(0, '#3f3f46');
  grad.addColorStop(0.28, '#e4e4e7');
  grad.addColorStop(0.55, '#ffffff');
  grad.addColorStop(0.85, '#71717a');
  grad.addColorStop(1, '#27272a');

  ctx.save();
  ctx.strokeStyle = grad;
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

// Helper: 3D Extruded Box / Prism with shaded front, top, and side faces
function draw3DBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  dx: number,
  dy: number,
  colors: { front: string; top: string; side: string; stroke?: string }
) {
  ctx.save();
  // Drop shadow on bench
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(x + 8, y + h + 8, w + Math.abs(dx), 10);

  // Side face (right or left depending on dx)
  const sx = dx >= 0 ? x + w : x;
  ctx.fillStyle = colors.side;
  ctx.beginPath();
  ctx.moveTo(sx, y);
  ctx.lineTo(sx + dx, y + dy);
  ctx.lineTo(sx + dx, y + h + dy);
  ctx.lineTo(sx, y + h);
  ctx.closePath();
  ctx.fill();
  if (colors.stroke) {
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Top (or bottom) face
  const ty = dy <= 0 ? y : y + h;
  ctx.fillStyle = colors.top;
  ctx.beginPath();
  ctx.moveTo(x, ty);
  ctx.lineTo(x + dx, ty + dy);
  ctx.lineTo(x + w + dx, ty + dy);
  ctx.lineTo(x + w, ty);
  ctx.closePath();
  ctx.fill();
  if (colors.stroke) {
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Front face
  ctx.fillStyle = colors.front;
  ctx.fillRect(x, y, w, h);
  if (colors.stroke) {
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, w, h);
  }
  ctx.restore();
}

export const Component3DCanvas: React.FC<Component3DCanvasProps> = ({ componentId }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 18, y: -14 });
  const isDraggingRef = useRef(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;

    // 3D depth offset driven by user drag tilt
    const dx = tilt.x * 0.85;
    const dy = tilt.y * 0.7;

    ctx.clearRect(0, 0, W, H);

    // Subtle bench shadow oval
    const benchShadow = (rx: number, ry: number, offsetY = 74) => {
      const grad = ctx.createRadialGradient(cx, cy + offsetY, 4, cx, cy + offsetY, rx);
      grad.addColorStop(0, 'rgba(0,0,0,0.45)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + offsetY, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    switch (componentId) {
      // 1. Fixed Carbon Film Resistor
      case 'res_fixed': {
        benchShadow(145, 16, 62);
        drawMetallicLead(ctx, 50, cy, cx - 100, cy, 8);
        drawMetallicLead(ctx, cx + 100, cy, W - 50, cy, 8);

        const bx1 = cx - 105;
        const bx2 = cx + 105;
        const bh = 66;
        const bTop = cy - bh / 2;

        const bodyGrad = ctx.createLinearGradient(0, bTop, 0, bTop + bh);
        bodyGrad.addColorStop(0, '#a68761');
        bodyGrad.addColorStop(0.22, '#ecd8b9');
        bodyGrad.addColorStop(0.45, '#faf0dc');
        bodyGrad.addColorStop(0.78, '#cca87c');
        bodyGrad.addColorStop(1, '#6f5538');

        ctx.beginPath();
        ctx.moveTo(bx1 + 18, bTop);
        ctx.lineTo(bx2 - 18, bTop);
        ctx.bezierCurveTo(bx2 + 10, bTop, bx2 + 10, bTop + bh, bx2 - 18, bTop + bh);
        ctx.lineTo(bx1 + 18, bTop + bh);
        ctx.bezierCurveTo(bx1 - 10, bTop + bh, bx1 - 10, bTop, bx1 + 18, bTop);
        ctx.closePath();
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        // 4 color bands (1k Ohm 5%: Brown, Black, Red, Gold)
        const bands = [
          { x: bx1 + 42, color: '#78350f' },
          { x: bx1 + 80, color: '#18181b' },
          { x: bx1 + 118, color: '#dc2626' },
          { x: bx1 + 170, color: '#d97706' },
        ];
        bands.forEach((b) => {
          const g = ctx.createLinearGradient(0, bTop, 0, bTop + bh);
          g.addColorStop(0, '#09090b');
          g.addColorStop(0.32, b.color);
          g.addColorStop(0.68, b.color);
          g.addColorStop(1, '#09090b');
          ctx.fillStyle = g;
          ctx.fillRect(b.x, bTop, 16, bh);
          ctx.fillStyle = 'rgba(255,255,255,0.32)';
          ctx.fillRect(b.x, bTop + 12, 16, 6);
        });
        break;
      }

      // 2. Potentiometer (Rotary 3-Terminal)
      case 'res_pot': {
        benchShadow(100, 14, 88);
        // 3 solder lug pins underneath
        [-32, 0, 32].forEach((px) => {
          drawMetallicLead(ctx, cx + px, cy + 36, cx + px, cy + 86, 7);
          // Solder eye hole
          ctx.fillStyle = '#18181b';
          ctx.beginPath();
          ctx.arc(cx + px, cy + 78, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });

        // Metallic round aluminum can body (extruded)
        const r = 54;
        const canX = cx - dx * 0.4;
        const canY = cy - 10 - dy * 0.3;
        for (let i = 10; i >= 0; i--) {
          ctx.fillStyle = i === 0 ? '#a1a1aa' : '#52525b';
          ctx.beginPath();
          ctx.arc(canX - i * (dx * 0.04), canY - i * (dy * 0.04), r, 0, Math.PI * 2);
          ctx.fill();
        }
        const faceGrad = ctx.createRadialGradient(cx - 18, cy - 28, 6, cx, cy - 10, r);
        faceGrad.addColorStop(0, '#f4f4f5');
        faceGrad.addColorStop(0.6, '#a1a1aa');
        faceGrad.addColorStop(1, '#52525b');
        ctx.fillStyle = faceGrad;
        ctx.beginPath();
        ctx.arc(cx, cy - 10, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3f3f46';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Threaded brass hex nut & bushing
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        for (let a = 0; a < 6; a++) {
          const ang = (a * Math.PI) / 3;
          const hx = cx + dx * 0.22 + Math.cos(ang) * 26;
          const hy = cy - 10 + dy * 0.22 + Math.sin(ang) * 26;
          if (a === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.stroke();

        // Knurled protruding D-shaft
        const sx = cx + dx * 0.85;
        const sy = cy - 10 + dy * 0.85;
        ctx.strokeStyle = '#71717a';
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + dx * 0.2, cy - 10 + dy * 0.2);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        const shaftGrad = ctx.createLinearGradient(sx - 12, sy - 12, sx + 12, sy + 12);
        shaftGrad.addColorStop(0, '#ffffff');
        shaftGrad.addColorStop(0.5, '#d4d4d8');
        shaftGrad.addColorStop(1, '#52525b');
        ctx.fillStyle = shaftGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, 12, 0, Math.PI * 2);
        ctx.fill();
        // Split slot
        ctx.strokeStyle = '#27272a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx - 9, sy);
        ctx.lineTo(sx + 9, sy);
        ctx.stroke();
        break;
      }

      // 3. Wire-Wound Ceramic Rheostat
      case 'res_rheo': {
        benchShadow(165, 16, 74);
        // End mount feet & terminals
        drawMetallicLead(ctx, cx - 125, cy + 28, cx - 125, cy + 72, 9);
        drawMetallicLead(ctx, cx + 125, cy + 28, cx + 125, cy + 72, 9);

        // Ceramic cylindrical core
        const cw = 230;
        const ch = 58;
        const cLeft = cx - cw / 2;
        const cTop = cy - 6;
        const cerGrad = ctx.createLinearGradient(0, cTop, 0, cTop + ch);
        cerGrad.addColorStop(0, '#d6d3d1');
        cerGrad.addColorStop(0.35, '#f5f5f4');
        cerGrad.addColorStop(1, '#78716c');
        ctx.fillStyle = cerGrad;
        ctx.fillRect(cLeft, cTop, cw, ch);

        // Dense nichrome wire coil turns along core
        for (let wx = cLeft + 10; wx < cLeft + cw - 10; wx += 5) {
          const wGrad = ctx.createLinearGradient(0, cTop, 0, cTop + ch);
          wGrad.addColorStop(0, '#52525b');
          wGrad.addColorStop(0.3, '#e4e4e7');
          wGrad.addColorStop(0.7, '#71717a');
          wGrad.addColorStop(1, '#27272a');
          ctx.fillStyle = wGrad;
          ctx.fillRect(wx, cTop - 1, 2.8, ch + 2);
        }

        // Top brass slide rail bar
        const railGrad = ctx.createLinearGradient(0, cTop - 36, 0, cTop - 26);
        railGrad.addColorStop(0, '#fef08a');
        railGrad.addColorStop(0.5, '#d97706');
        railGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = railGrad;
        ctx.fillRect(cLeft - 12, cTop - 34, cw + 24, 9);

        // Support brackets
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(cLeft - 12, cTop - 36, 14, ch + 46);
        ctx.fillRect(cLeft + cw - 2, cTop - 36, 14, ch + 46);

        // Sliding Bakelite Wiper Knob
        const knobX = cx - 22 + dx * 0.4;
        draw3DBox(ctx, knobX, cTop - 52, 42, 32, dx * 0.25, -8, {
          front: '#18181b',
          top: '#3f3f46',
          side: '#09090b',
          stroke: '#52525b',
        });
        // Brass contact shoe touching coils
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(knobX + 16, cTop - 20, 10, 22);
        break;
      }

      // 4. Trimmer Resistor (Blue Multi-turn Preset)
      case 'res_trim': {
        benchShadow(95, 14, 80);
        // 3 bottom PCB leads
        [-30, 0, 30].forEach((px) => {
          drawMetallicLead(ctx, cx + px, cy + 32, cx + px, cy + 78, 5);
        });

        draw3DBox(ctx, cx - 55, cy - 45, 110, 82, dx * 0.6, dy * 0.6 - 10, {
          front: '#1d4ed8',
          top: '#3b82f6',
          side: '#1e3a8a',
          stroke: '#1e40af',
        });

        // Brass slotted adjustment screw on top-left corner
        const screwX = cx - 32 + dx * 0.3;
        const screwY = cy - 48 + dy * 0.3;
        const scGrad = ctx.createRadialGradient(screwX - 2, screwY - 2, 1, screwX, screwY, 10);
        scGrad.addColorStop(0, '#fef08a');
        scGrad.addColorStop(0.6, '#d97706');
        scGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = scGrad;
        ctx.beginPath();
        ctx.ellipse(screwX, screwY, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(screwX - 7, screwY);
        ctx.lineTo(screwX + 7, screwY);
        ctx.stroke();

        // Silkscreen marking "103"
        ctx.fillStyle = '#eff6ff';
        ctx.font = 'bold 16px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('3296', cx, cy - 6);
        ctx.font = 'bold 13px JetBrains Mono, monospace';
        ctx.fillText('103 W', cx, cy + 16);
        break;
      }

      // 5. Electrolytic Capacitor (Polarized Can)
      case 'cap_elec': {
        benchShadow(75, 14, 92);
        // Asymmetric radial leads: Left long (+), Right shorter (-)
        drawMetallicLead(ctx, cx - 18, cy + 36, cx - 18, cy + 92, 5.5);
        drawMetallicLead(ctx, cx + 18, cy + 36, cx + 18, cy + 78, 5.5);

        const cw = 84;
        const ch = 122;
        const left = cx - cw / 2;
        const top = cy - 78;

        // Cylindrical dark-blue PVC sleeve gradient
        const sleeveGrad = ctx.createLinearGradient(left, 0, left + cw, 0);
        sleeveGrad.addColorStop(0, '#0f172a');
        sleeveGrad.addColorStop(0.25, '#1e3a8a');
        sleeveGrad.addColorStop(0.45, '#3b82f6');
        sleeveGrad.addColorStop(0.7, '#172554');
        sleeveGrad.addColorStop(1, '#09090b');

        ctx.fillStyle = sleeveGrad;
        ctx.fillRect(left, top, cw, ch);

        // Bottom rounded crimp base
        ctx.beginPath();
        ctx.ellipse(cx, top + ch, cw / 2, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();

        // Negative polarity grey stripe down right edge
        const stripeX = left + cw - 20;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(stripeX, top + 6, 13, ch - 4);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        [-38, -10, 18].forEach((yy) => {
          ctx.fillText('-', stripeX + 6.5, cy + yy);
        });

        // Capacitance print on body
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 13px JetBrains Mono, monospace';
        ctx.fillText('1000µF', cx - 8, cy - 18);
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillText('25V', cx - 8, cy + 2);

        // Top exposed brushed aluminum cap with score vent
        const topEllY = top;
        const topGrad = ctx.createLinearGradient(left, topEllY - 12, left + cw, topEllY + 12);
        topGrad.addColorStop(0, '#94a3b8');
        topGrad.addColorStop(0.45, '#f8fafc');
        topGrad.addColorStop(1, '#475569');
        ctx.fillStyle = topGrad;
        ctx.beginPath();
        ctx.ellipse(cx, topEllY, cw / 2, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Cross safety score line
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 22, topEllY - 6);
        ctx.lineTo(cx + 22, topEllY + 6);
        ctx.moveTo(cx - 22, topEllY + 6);
        ctx.lineTo(cx + 22, topEllY - 6);
        ctx.stroke();
        break;
      }

      // 6. Ceramic Disc Capacitor
      case 'cap_cer': {
        benchShadow(70, 12, 84);
        drawMetallicLead(ctx, cx - 22, cy + 24, cx - 22, cy + 82, 5);
        drawMetallicLead(ctx, cx + 22, cy + 24, cx + 22, cy + 82, 5);

        // Dipped lead ceramic shoulders
        ctx.fillStyle = '#c2410c';
        ctx.fillRect(cx - 26, cy + 18, 9, 14);
        ctx.fillRect(cx + 17, cy + 18, 9, 14);

        // 3D depth rim behind disc
        ctx.fillStyle = '#9a3412';
        ctx.beginPath();
        ctx.ellipse(cx + dx * 0.25, cy - 16 + dy * 0.2, 50, 48, 0, 0, Math.PI * 2);
        ctx.fill();

        // Front glossy ochre-orange ceramic disc
        const discGrad = ctx.createRadialGradient(cx - 16, cy - 32, 6, cx, cy - 16, 52);
        discGrad.addColorStop(0, '#fdba74');
        discGrad.addColorStop(0.4, '#ea580c');
        discGrad.addColorStop(1, '#9a3412');
        ctx.fillStyle = discGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 16, 48, 46, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#27272a';
        ctx.font = 'bold 16px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('104', cx, cy - 12);
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText('50V', cx, cy + 4);
        break;
      }

      // 7. Silver Mica Capacitor
      case 'cap_mica': {
        benchShadow(80, 12, 82);
        drawMetallicLead(ctx, cx - 28, cy + 24, cx - 28, cy + 80, 5);
        drawMetallicLead(ctx, cx + 28, cy + 24, cx + 28, cy + 80, 5);

        // 3D Dipped burgundy resin pillow
        ctx.fillStyle = '#4c0519';
        ctx.beginPath();
        ctx.ellipse(cx + dx * 0.25, cy - 16 + dy * 0.2, 56, 38, 0, 0, Math.PI * 2);
        ctx.fill();

        const micaGrad = ctx.createRadialGradient(cx - 18, cy - 30, 5, cx, cy - 16, 60);
        micaGrad.addColorStop(0, '#fb7185');
        micaGrad.addColorStop(0.35, '#9f1239');
        micaGrad.addColorStop(1, '#4c0519');
        ctx.fillStyle = micaGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 16, 54, 36, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffe4e6';
        ctx.font = 'bold 14px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('470pF', cx, cy - 16);
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText('±1% 500V', cx, cy + 2);
        break;
      }

      // 8. Air-Variable Gang Capacitor
      case 'cap_air': {
        benchShadow(125, 16, 76);
        // Base frame & ceramic posts
        draw3DBox(ctx, cx - 80, cy + 36, 160, 16, dx * 0.5, -18, {
          front: '#52525b',
          top: '#a1a1aa',
          side: '#3f3f46',
        });

        // Interleaved semicircular aluminum stator/rotor fins
        for (let i = 0; i < 9; i++) {
          const px = cx - 56 + i * 14 + (dx * 0.04 * (i - 4));
          const py = cy + 34 - i * 1.4;
          const plateGrad = ctx.createLinearGradient(px - 20, py - 50, px + 20, py);
          plateGrad.addColorStop(0, '#f4f4f5');
          plateGrad.addColorStop(0.5, '#a1a1aa');
          plateGrad.addColorStop(1, '#52525b');
          ctx.fillStyle = plateGrad;
          ctx.beginPath();
          ctx.arc(px, py - 10, 44, Math.PI, 0);
          ctx.lineTo(px + 44, py);
          ctx.lineTo(px - 44, py);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#3f3f46';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Front & Rear End Brackets + Protruding Tuning Shaft
        ctx.fillStyle = '#71717a';
        ctx.fillRect(cx - 82, cy - 52, 12, 92);
        ctx.fillRect(cx + 70, cy - 52, 12, 92);
        drawMetallicLead(ctx, cx - 125, cy - 10, cx + 82, cy - 10, 10);
        break;
      }

      // 9. Air-Core Inductor
      case 'ind_air': {
        benchShadow(130, 14, 62);
        drawMetallicLead(ctx, 55, cy + 28, cx - 95, cy + 28, 6);
        drawMetallicLead(ctx, cx + 95, cy + 28, W - 55, cy + 28, 6);

        const turns = 8;
        const startX = cx - 84;
        const spacing = 22;

        // Back half-loops (darker copper shaded behind hollow center)
        for (let i = 0; i < turns; i++) {
          const lx = startX + i * spacing;
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.ellipse(lx + 4, cy, 10, 34, 0, Math.PI * 0.5, Math.PI * 1.5);
          ctx.stroke();
        }

        // Front half-loops (bright copper with specular highlight)
        for (let i = 0; i < turns; i++) {
          const lx = startX + i * spacing;
          const copGrad = ctx.createLinearGradient(lx, cy - 34, lx, cy + 34);
          copGrad.addColorStop(0, '#9a3412');
          copGrad.addColorStop(0.25, '#fdba74');
          copGrad.addColorStop(0.5, '#f97316');
          copGrad.addColorStop(0.85, '#9a3412');
          copGrad.addColorStop(1, '#431407');

          ctx.strokeStyle = copGrad;
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.ellipse(lx, cy, 10, 34, 0, -Math.PI * 0.5, Math.PI * 0.5);
          ctx.stroke();
        }
        break;
      }

      // 10. Iron / Ferrite Core Inductor
      case 'ind_iron': {
        benchShadow(100, 14, 82);
        drawMetallicLead(ctx, cx - 32, cy + 40, cx - 32, cy + 80, 6);
        drawMetallicLead(ctx, cx + 32, cy + 40, cx + 32, cy + 80, 6);

        // Top & Bottom Dark Ferrite Drum Flanges
        draw3DBox(ctx, cx - 54, cy - 62, 108, 18, dx * 0.4, dy * 0.3 - 10, {
          front: '#27272a',
          top: '#52525b',
          side: '#18181b',
          stroke: '#3f3f46',
        });
        draw3DBox(ctx, cx - 54, cy + 28, 108, 18, dx * 0.4, dy * 0.3 - 10, {
          front: '#27272a',
          top: '#52525b',
          side: '#18181b',
          stroke: '#3f3f46',
        });

        // Copper winding block wrapped around central iron core
        const wLeft = cx - 40;
        const wTop = cy - 44;
        for (let wy = wTop; wy < cy + 28; wy += 6) {
          const cg = ctx.createLinearGradient(wLeft, 0, wLeft + 80, 0);
          cg.addColorStop(0, '#7c2d12');
          cg.addColorStop(0.3, '#fb923c');
          cg.addColorStop(0.5, '#ffedd5');
          cg.addColorStop(0.75, '#ea580c');
          cg.addColorStop(1, '#431407');
          ctx.fillStyle = cg;
          ctx.fillRect(wLeft, wy, 80, 4.5);
        }
        break;
      }

      // 11. Toroidal Inductor
      case 'ind_toroid': {
        benchShadow(95, 14, 84);
        drawMetallicLead(ctx, cx - 22, cy + 45, cx - 22, cy + 84, 5.5);
        drawMetallicLead(ctx, cx + 22, cy + 45, cx + 22, cy + 84, 5.5);

        // Ferrite doughnut core
        const outerR = 62;
        const innerR = 28;

        // 3D Torus Thickness Extrusion
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.arc(cx + dx * 0.25, cy - 10 + dy * 0.2, outerR, 0, Math.PI * 2);
        ctx.fill();

        const torGrad = ctx.createRadialGradient(cx - 18, cy - 28, innerR, cx, cy - 10, outerR);
        torGrad.addColorStop(0, '#166534');
        torGrad.addColorStop(0.6, '#22c55e');
        torGrad.addColorStop(1, '#052e16');
        ctx.fillStyle = torGrad;
        ctx.beginPath();
        ctx.arc(cx, cy - 10, outerR, 0, Math.PI * 2);
        ctx.fill();

        // Cut out center hole
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(cx, cy - 10, innerR, 0, Math.PI * 2);
        ctx.fill();

        // Radial Copper Windings around ring
        const numCoils = 18;
        for (let i = 0; i < numCoils; i++) {
          const ang = (i / numCoils) * Math.PI * 2;
          const xIn = cx + Math.cos(ang) * (innerR - 1);
          const yIn = cy - 10 + Math.sin(ang) * (innerR - 1);
          const xOut = cx + Math.cos(ang) * (outerR + 3);
          const yOut = cy - 10 + Math.sin(ang) * (outerR + 3);

          const wGrad = ctx.createLinearGradient(xIn, yIn, xOut, yOut);
          wGrad.addColorStop(0, '#9a3412');
          wGrad.addColorStop(0.5, '#fdba74');
          wGrad.addColorStop(1, '#7c2d12');

          ctx.strokeStyle = wGrad;
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(xIn, yIn);
          ctx.lineTo(xOut, yOut);
          ctx.stroke();
        }
        break;
      }

      // 12. SPST Switch (2 Terminals)
      case 'sw_spst': {
        benchShadow(85, 12, 86);
        [-22, 22].forEach((px) => {
          drawMetallicLead(ctx, cx + px, cy + 44, cx + px, cy + 80, 7);
        });
        draw3DBox(ctx, cx - 44, cy + 4, 88, 42, dx * 0.5, dy * 0.4 - 10, {
          front: '#b91c1c',
          top: '#ef4444',
          side: '#7f1d1d',
          stroke: '#450a0a',
        });
        // Chrome bushing & bat toggle lever
        ctx.fillStyle = '#a1a1aa';
        ctx.fillRect(cx - 14, cy - 22, 28, 26);
        drawMetallicLead(ctx, cx, cy - 22, cx + 28 + dx * 0.4, cy - 72, 11);
        break;
      }

      // 13. SPDT Switch (3 Terminals)
      case 'sw_spdt': {
        benchShadow(85, 12, 86);
        [-28, 0, 28].forEach((px) => {
          drawMetallicLead(ctx, cx + px, cy + 44, cx + px, cy + 80, 6);
        });
        draw3DBox(ctx, cx - 46, cy + 4, 92, 42, dx * 0.5, dy * 0.4 - 10, {
          front: '#1d4ed8',
          top: '#3b82f6',
          side: '#1e3a8a',
          stroke: '#172554',
        });
        ctx.fillStyle = '#d4d4d8';
        ctx.fillRect(cx - 14, cy - 22, 28, 26);
        drawMetallicLead(ctx, cx, cy - 22, cx - 26 + dx * 0.4, cy - 72, 10);
        break;
      }

      // 14. DPDT Switch (6 Terminals - 2x3 Matrix)
      case 'sw_dpdt': {
        benchShadow(105, 14, 88);
        // Back row of 3 terminals
        [-34, 0, 34].forEach((px) => {
          drawMetallicLead(ctx, cx + px + 14, cy + 36, cx + px + 14, cy + 72, 5.5);
        });
        // Front row of 3 terminals
        [-34, 0, 34].forEach((px) => {
          drawMetallicLead(ctx, cx + px, cy + 44, cx + px, cy + 84, 6);
        });
        draw3DBox(ctx, cx - 60, cy + 2, 120, 44, dx * 0.55, dy * 0.4 - 12, {
          front: '#334155',
          top: '#64748b',
          side: '#1e293b',
          stroke: '#0f172a',
        });
        ctx.fillStyle = '#e4e4e7';
        ctx.fillRect(cx - 15, cy - 24, 30, 26);
        drawMetallicLead(ctx, cx, cy - 24, cx + 22 + dx * 0.4, cy - 74, 11);
        break;
      }

      // 15. Electromagnetic Relay (NO/NC)
      case 'relay_spdt': {
        benchShadow(105, 14, 84);
        [-42, -14, 14, 42].forEach((px) => {
          drawMetallicLead(ctx, cx + px, cy + 42, cx + px, cy + 78, 5);
        });

        draw3DBox(ctx, cx - 64, cy - 48, 128, 92, dx * 0.65, dy * 0.5 - 12, {
          front: '#0284c7',
          top: '#38bdf8',
          side: '#0369a1',
          stroke: '#0c4a6e',
        });

        // Subtle cutaway internal copper coil silhouette
        ctx.fillStyle = 'rgba(154, 52, 18, 0.35)';
        ctx.fillRect(cx - 46, cy - 28, 36, 52);

        // Silkscreen Specs
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SRD-05VDC', cx + 10, cy - 18);
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText('10A 250VAC', cx + 10, cy + 4);
        ctx.fillText('COIL / NO / NC', cx + 10, cy + 24);
        break;
      }

      // 16. Silicon P-N Junction Diode (1N4007 DO-41)
      case 'dio_pn': {
        benchShadow(130, 14, 54);
        drawMetallicLead(ctx, 50, cy, cx - 72, cy, 8);
        drawMetallicLead(ctx, cx + 72, cy, W - 50, cy, 8);

        const dw = 148;
        const dh = 58;
        const left = cx - dw / 2;
        const top = cy - dh / 2;
        const dioGrad = ctx.createLinearGradient(0, top, 0, top + dh);
        dioGrad.addColorStop(0, '#09090b');
        dioGrad.addColorStop(0.28, '#3f3f46');
        dioGrad.addColorStop(0.5, '#52525b');
        dioGrad.addColorStop(0.85, '#18181b');
        dioGrad.addColorStop(1, '#000000');
        ctx.fillStyle = dioGrad;
        ctx.fillRect(left, top, dw, dh);

        // Silver cathode band on right side
        const bandGrad = ctx.createLinearGradient(0, top, 0, top + dh);
        bandGrad.addColorStop(0, '#71717a');
        bandGrad.addColorStop(0.35, '#f4f4f5');
        bandGrad.addColorStop(0.7, '#d4d4d8');
        bandGrad.addColorStop(1, '#52525b');
        ctx.fillStyle = bandGrad;
        ctx.fillRect(left + dw - 30, top, 18, dh);

        ctx.fillStyle = '#a1a1aa';
        ctx.font = 'bold 12px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('1N4007', cx - 12, cy + 4);
        break;
      }

      // 17. Zener Diode (DO-35 Orange Glass Package)
      case 'dio_zener': {
        benchShadow(125, 14, 52);
        drawMetallicLead(ctx, 50, cy, cx - 64, cy, 7);
        drawMetallicLead(ctx, cx + 64, cy, W - 50, cy, 7);

        const dw = 128;
        const dh = 46;
        const left = cx - dw / 2;
        const top = cy - dh / 2;

        // Translucent amber glass cylinder
        const glassGrad = ctx.createLinearGradient(0, top, 0, top + dh);
        glassGrad.addColorStop(0, '#9a3412');
        glassGrad.addColorStop(0.25, '#fb923c');
        glassGrad.addColorStop(0.45, '#ffedd5');
        glassGrad.addColorStop(0.75, '#ea580c');
        glassGrad.addColorStop(1, '#7c2d12');
        ctx.fillStyle = glassGrad;
        ctx.fillRect(left, top, dw, dh);

        // Internal silicon die shadow
        ctx.fillStyle = 'rgba(24,24,27,0.6)';
        ctx.fillRect(cx - 12, cy - 10, 24, 20);

        // Black cathode band on right side
        ctx.fillStyle = '#09090b';
        ctx.fillRect(left + dw - 26, top, 16, dh);
        break;
      }

      // 18. Light Emitting Diode (LED)
      case 'dio_led': {
        benchShadow(70, 12, 92);
        // Long Anode (left), Short Cathode (right)
        drawMetallicLead(ctx, cx - 16, cy + 32, cx - 16, cy + 92, 5.5);
        drawMetallicLead(ctx, cx + 16, cy + 32, cx + 16, cy + 74, 5.5);

        const rw = 66;
        const left = cx - rw / 2;
        // Translucent crimson dome
        const ledGrad = ctx.createRadialGradient(cx - 14, cy - 34, 6, cx, cy - 10, 62);
        ledGrad.addColorStop(0, '#fecdd3');
        ledGrad.addColorStop(0.25, '#f43f5e');
        ledGrad.addColorStop(0.75, '#be123c');
        ledGrad.addColorStop(1, '#4c0519');

        ctx.fillStyle = ledGrad;
        ctx.beginPath();
        ctx.arc(cx, cy - 26, rw / 2, Math.PI, 0);
        ctx.lineTo(cx + rw / 2, cy + 28);
        ctx.lineTo(cx - rw / 2, cy + 28);
        ctx.closePath();
        ctx.fill();

        // Internal cathode anvil & post silhouette
        ctx.fillStyle = 'rgba(24,24,27,0.45)';
        ctx.beginPath();
        ctx.moveTo(cx + 8, cy + 28);
        ctx.lineTo(cx + 8, cy - 14);
        ctx.lineTo(cx - 2, cy - 22);
        ctx.lineTo(cx + 18, cy - 22);
        ctx.lineTo(cx + 18, cy + 28);
        ctx.fill();

        // Base epoxy flange rim
        ctx.fillStyle = '#9f1239';
        ctx.fillRect(left - 6, cy + 24, rw + 12, 10);
        break;
      }

      // 19. NPN BJT (TO-92 Black Epoxy with Laser Marking)
      case 'bjt_npn':
      case 'pkg_to92': {
        const isQuizNpn = componentId === 'bjt_npn';
        benchShadow(70, 12, 88);
        drawMetallicLead(ctx, cx - 24, cy + 20, cx - 34, cy + 84, 5.5);
        drawMetallicLead(ctx, cx, cy + 20, cx, cy + 84, 5.5);
        drawMetallicLead(ctx, cx + 24, cy + 20, cx + 34, cy + 84, 5.5);

        // Curved rear half-cylinder depth
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.ellipse(cx + dx * 0.25, cy - 42 + dy * 0.2, 42, 16, 0, Math.PI, 0);
        ctx.lineTo(cx + 42 + dx * 0.25, cy + 20 + dy * 0.2);
        ctx.lineTo(cx - 42 + dx * 0.25, cy + 20 + dy * 0.2);
        ctx.closePath();
        ctx.fill();

        // Flat front epoxy face
        const faceGrad = ctx.createLinearGradient(cx - 42, cy - 42, cx + 42, cy + 22);
        faceGrad.addColorStop(0, '#3f3f46');
        faceGrad.addColorStop(0.5, '#27272a');
        faceGrad.addColorStop(1, '#18181b');
        ctx.fillStyle = faceGrad;
        ctx.fillRect(cx - 42, cy - 42, 84, 64);
        ctx.strokeStyle = '#52525b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - 42, cy - 42, 84, 64);

        ctx.fillStyle = '#d4d4d8';
        ctx.font = 'bold 13px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(isQuizNpn ? 'BC547B' : 'TO-92', cx, cy - 12);
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText(isQuizNpn ? 'NPN BJT' : 'E · B · C', cx, cy + 8);
        break;
      }

      // 20. PNP BJT (Brushed Metal TO-39 Can Package)
      case 'bjt_pnp': {
        benchShadow(75, 12, 86);
        [-22, 0, 22].forEach((px) => {
          drawMetallicLead(ctx, cx + px, cy + 26, cx + px, cy + 82, 5.5);
        });

        // Metallic silver TO-39 can body
        const cw = 76;
        const ch = 64;
        const left = cx - cw / 2;
        const top = cy - 44;

        const canGrad = ctx.createLinearGradient(left, 0, left + cw, 0);
        canGrad.addColorStop(0, '#52525b');
        canGrad.addColorStop(0.28, '#f4f4f5');
        canGrad.addColorStop(0.55, '#a1a1aa');
        canGrad.addColorStop(0.85, '#3f3f46');
        canGrad.addColorStop(1, '#27272a');
        ctx.fillStyle = canGrad;
        ctx.fillRect(left, top, cw, ch);

        // Top metallic disc & orientation tab
        ctx.fillStyle = '#e4e4e7';
        ctx.beginPath();
        ctx.ellipse(cx, top, cw / 2, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#71717a';
        ctx.stroke();

        // Base flange + tab
        ctx.fillStyle = '#d4d4d8';
        ctx.fillRect(left - 8, top + ch - 6, cw + 22, 8);

        ctx.fillStyle = '#18181b';
        ctx.font = 'bold 12px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('2N2907', cx, cy - 12);
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText('PNP CAN', cx, cy + 6);
        break;
      }

      // 21. N-Channel Enhancement MOSFET (TO-220 Power Package)
      case 'mosfet_n': {
        benchShadow(80, 12, 92);
        [-24, 0, 24].forEach((px) => {
          drawMetallicLead(ctx, cx + px, cy + 36, cx + px, cy + 92, 7);
        });

        // Brushed aluminum heatsink tab at top
        draw3DBox(ctx, cx - 42, cy - 82, 84, 52, dx * 0.35, dy * 0.25 - 6, {
          front: '#cbd5e1',
          top: '#f8fafc',
          side: '#64748b',
          stroke: '#475569',
        });
        // Mounting bolt hole
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(cx, cy - 60, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Black matte epoxy molded body
        draw3DBox(ctx, cx - 42, cy - 30, 84, 68, dx * 0.35, dy * 0.25 - 6, {
          front: '#18181b',
          top: '#3f3f46',
          side: '#09090b',
          stroke: '#52525b',
        });
        ctx.fillStyle = '#e4e4e7';
        ctx.font = 'bold 13px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('IRF540N', cx, cy);
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText('G · D · S', cx, cy + 20);
        break;
      }

      // 22. Dual In-line Package (DIP-14 / DIP-16)
      case 'pkg_dip': {
        benchShadow(140, 16, 68);
        // Back row pins sticking out top
        for (let i = 0; i < 7; i++) {
          const px = cx - 72 + i * 24 + dx * 0.4;
          const py = cy - 30 + dy * 0.4;
          drawMetallicLead(ctx, px, py, px, py - 18, 6);
        }

        draw3DBox(ctx, cx - 92, cy - 28, 184, 52, dx * 0.6, dy * 0.4 - 20, {
          front: '#18181b',
          top: '#27272a',
          side: '#09090b',
          stroke: '#52525b',
        });

        // Front row bent shoulder pins descending down
        for (let i = 0; i < 7; i++) {
          const px = cx - 72 + i * 24;
          drawMetallicLead(ctx, px, cy + 24, px, cy + 56, 7);
        }

        // Pin-1 notch & dimple
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(cx - 92, cy - 2, 8, -Math.PI / 2, Math.PI / 2);
        ctx.fill();

        ctx.fillStyle = '#d4d4d8';
        ctx.font = 'bold 14px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SN74LS08N', cx, cy + 4);
        break;
      }

      // 23. Small Outline Integrated Circuit (SOIC-8)
      case 'pkg_soic': {
        benchShadow(115, 14, 62);
        // Gull-wing rear pins
        for (let i = 0; i < 4; i++) {
          const px = cx - 45 + i * 30 + dx * 0.45;
          const py = cy - 24 + dy * 0.35;
          drawMetallicLead(ctx, px, py, px, py - 18, 6);
        }

        draw3DBox(ctx, cx - 64, cy - 22, 128, 44, dx * 0.6, dy * 0.35 - 16, {
          front: '#18181b',
          top: '#3f3f46',
          side: '#09090b',
          stroke: '#52525b',
        });

        // Gull-wing front SMD bent leads
        for (let i = 0; i < 4; i++) {
          const px = cx - 45 + i * 30;
          ctx.strokeStyle = '#e4e4e7';
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.moveTo(px, cy + 20);
          ctx.lineTo(px, cy + 36);
          ctx.lineTo(px - 2, cy + 44);
          ctx.stroke();
        }

        // Pin-1 laser dot
        ctx.fillStyle = '#a1a1aa';
        ctx.beginPath();
        ctx.arc(cx - 46, cy - 10, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#e4e4e7';
        ctx.font = 'bold 13px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LM358', cx + 4, cy + 6);
        break;
      }

      // 24. Ball Grid Array (BGA - Underside 3D Solder Ball Matrix)
      case 'pkg_bga': {
        benchShadow(120, 16, 86);
        // Dark green fiberglass BGA PCB substrate tilted toward viewer
        draw3DBox(ctx, cx - 85, cy - 72, 170, 130, dx * 0.5, dy * 0.4 - 14, {
          front: '#064e3b',
          top: '#065f46',
          side: '#022c22',
          stroke: '#10b981',
        });

        // 6x6 Eutectic Metallic Solder Ball Grid Matrix
        const rows = 6;
        const cols = 6;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const bx = cx - 58 + c * 23;
            const by = cy - 48 + r * 20;
            // Drop shadow per ball
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.arc(bx + 2, by + 2, 6.2, 0, Math.PI * 2);
            ctx.fill();

            // Specular metallic solder ball sphere
            const ballGrad = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 6.2);
            ballGrad.addColorStop(0, '#ffffff');
            ballGrad.addColorStop(0.45, '#d4d4d8');
            ballGrad.addColorStop(1, '#52525b');
            ctx.fillStyle = ballGrad;
            ctx.beginPath();
            ctx.arc(bx, by, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }

      default:
        break;
    }
  }, [componentId, tilt]);

  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - lastMouseRef.current.x;
    const deltaY = e.clientY - lastMouseRef.current.y;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
    setTilt((prev) => ({
      x: Math.max(-36, Math.min(36, prev.x + deltaX * 0.45)),
      y: Math.max(-32, Math.min(32, prev.y + deltaY * 0.45)),
    }));
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center select-none">
      <canvas
        ref={canvasRef}
        width={520}
        height={240}
        data-testid={`component-3d-canvas-${componentId}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="w-full max-w-[520px] h-auto cursor-grab active:cursor-grabbing"
        title="Drag to tilt 3D perspective"
      />
      <div className="absolute bottom-1.5 left-2 text-[10px] font-mono font-bold text-zinc-600 dark:text-zinc-400 pointer-events-none">
        3D HARDWARE MODEL · DRAG TO TILT
      </div>
      <button
        type="button"
        onClick={() => setTilt({ x: 18, y: -14 })}
        className="absolute bottom-1.5 right-2 flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-white hover:bg-zinc-100 dark:bg-[#1c1c1f] dark:hover:bg-zinc-800 text-zinc-950 dark:text-zinc-100 border-2 border-zinc-950 dark:border-zinc-500 shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#3f3f46] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer whitespace-nowrap shrink-0"
        title="Reset 3D camera angle"
      >
        <RotateCcw className="w-3 h-3 text-zinc-900 dark:text-zinc-200" />
        <span>Reset View</span>
      </button>
    </div>
  );
};
