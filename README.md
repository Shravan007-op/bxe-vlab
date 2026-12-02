# BXE Virtual Lab — AISSMS IOIT

Virtual laboratory for **Basic Electronics Engineering (BXE)** at **AISSMS Institute of Information Technology (IOIT), Pune**, built with React, TypeScript, Vite, and Tailwind CSS v4.

## Active Experiments
- **EXP-01:** Component Identification (with interactive 3D hardware models) & 4-Band Resistor Color Code
- **EXP-03:** V-I Characteristics of Silicon P-N Junction Diode
- **EXP-04:** Full-Wave Bridge Rectifier with Filter (C)
- **EXP-05:** Single-Stage BJT Common Emitter Amplifier
- **EXP-06:** Inverting & Non-Inverting Amplifier using IC 741
- **EXP-07/08:** Digital IC Trainer (Logic Gates & Adders) — launches [icsimulator.vercel.app](https://icsimulator.vercel.app/)

## Key Bench Features
- **Interactive Patch-Wire Canvas:** Click-to-connect banana jack sockets with saggy catenary cords, multi-wire socket stacking, and mandatory ground/return continuity checks.
- **Virtual Dual-Trace DSO & Bench Meters:** Real-time oscilloscope traces and readings gated on valid circuit wiring.
- **Clean Experiment Selector:** Lab file launcher displaying experiment codes and titles, light/dark monochrome theme toggle, and built-in User Manual modal.

## Development

```bash
npm install
npm run dev
```

### Scripts
- `npm run dev` — Start the Vite development server on port `3000`
- `npm run build` — Build the production bundle to `dist/`
- `npm run lint` — Run TypeScript typechecking (`tsc --noEmit`)
- `npm test` — Run physics and circuit connectivity unit tests
