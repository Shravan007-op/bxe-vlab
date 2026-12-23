<div align="center">

# BXE VLab

**Browser-based Basic Electronics Engineering Virtual Lab for AISSMS IOIT, Pune.**

<br />

[![React](https://img.shields.io/badge/React-19.0-18181b?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-18181b?style=flat-square&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-18181b?style=flat-square&logo=vite&logoColor=646CFF)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3-18181b?style=flat-square&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-14%2F14_Passing-15803d?style=flat-square)](#scripts)
[![License](https://img.shields.io/badge/License-MIT-3f3f46?style=flat-square)](#license)

</div>

---

## What is BXE VLab?

BXE VLab is a single-page web app that replicates the physical electronics trainer kits used in the **Basic Electronics Engineering (BXE)** lab at **AISSMS Institute of Information Technology (IOIT), Pune**. Every board starts completely unwired; meters and oscilloscope traces stay at zero until you patch the power, signal, and ground connections yourself. All circuit math runs locally in TypeScript with no backend dependency.

---

## System Workflow

A single view of how user actions move through the board UI, wiring checks, local physics solvers, oscilloscope traces, and the Diode V-I graph:

```mermaid
flowchart TB
    subgraph SELECTION["EXPERIMENT SELECTION"]
        direction TB
        STUDENT(("Student")) -->|"opens lab"| MAIN["App entry point<br/>main.tsx"]
        MAIN -->|"renders app"| APP["Lab app<br/>App.tsx"]
        APP -->|"selects experiment"| SELECTOR["Experiment selector<br/>LandingSelector.tsx"]
    end

    subgraph EXPERIMENTS["EXPERIMENTS"]
        direction LR
        E1["Component ID & Resistor<br/>Expt1ComponentResistor.tsx"]
        E3["Diode V-I<br/>Expt3DiodeVI.tsx"]
        E4["Bridge Rectifier<br/>Expt4BridgeRectifier.tsx"]
        E5["BJT CE Amplifier<br/>Expt5BjtAmplifier.tsx"]
        E6["IC 741 Op-Amp<br/>Expt6OpAmp741.tsx"]
    end

    subgraph TRAINER["VIRTUAL TRAINER"]
        direction LR
        PWC["Patch wire canvas<br/>PatchWireCanvas.tsx"]
        C3D["3D component viewer<br/>Component3DCanvas.tsx"]
        KIT["Kit boards & replicas<br/>public/kits/*.jpeg, BoardReplicas.tsx"]
    end

    subgraph ANALYSIS["CIRCUIT ANALYSIS"]
        direction LR
        CONN["Circuit connectivity (BFS)<br/>circuitConnectivity.ts"]
        DIO["Diode physics (Shockley)<br/>diodePhysics.ts"]
        ANA["Analog physics<br/>analogPhysics.ts"]
        RES["Resistor decoder<br/>resistorPhysics.ts"]
    end

    subgraph OUTPUTS["READINGS & GRAPHS"]
        direction LR
        DSO["Virtual dual-trace DSO<br/>VirtualDSO.tsx"]
        GRAPH["Diode V-I canvas graph<br/>(plotted from logged notes)"]
        NOTES["Observation table &<br/>CSV export / cut-in est."]
    end

    SELECTOR -->|"opens experiment"| EXPERIMENTS
    SELECTOR -->|"EXP-07/08 redirect"| EXT["icsimulator.vercel.app"]

    E1 -->|"shows 3D model"| C3D
    E1 -->|"decodes bands"| RES
    E3 & E4 & E5 & E6 -->|"patches wires"| PWC
    PWC -->|"renders over"| KIT
    PWC -->|"PatchWire[] graph"| CONN

    CONN -->|"isReady + GND check"| DIO
    CONN -->|"isReady + C1/C2/R1/Rf"| ANA
    E3 -->|"Vin + bias mode"| DIO
    E4 & E5 & E6 -->|"knob & switch state"| ANA

    DIO -->|"Vd, Id (mA / uA)"| NOTES
    NOTES -->|"Note clicked (obs.length > 0)"| GRAPH
    ANA -->|"CH1 / CH2 waveforms"| DSO
    CONN -->|"probe gating (UNWIRED)"| DSO
```

### How Calculations & Graphs Work

- **Wiring Gate (`circuitConnectivity.ts`):** Every analog board starts disconnected (`wires = []`). On each patch change, a pure BFS graph traversal checks whether signal, meter/probe, power, and ground/return loops are complete. Until `isReady` is true, meters stay at zero and oscilloscope channels show `UNWIRED`.
- **Diode Solver & V-I Graph (`diodePhysics.ts`, `Expt3DiodeVI.tsx`):** `solveDiodeCircuit(vin, isReverse)` solves `Vin = Vd + Id * Rs` for a 1N4007 silicon diode using bracketed Newton-Raphson (forward cut-in around `0.62-0.70 V`, reverse leakage in `uA`, avalanche breakdown at `28 V`). Clicking **Note** appends the live reading to `observations[]`. The **V-I graph stays hidden at 0 readings** and dynamically plots auto-scaled axes once readings are logged: Forward (`+Vd` vs `+Id mA`, emerald) and Reverse (`-Vd` vs `-Id uA`, amber), with cut-in estimation and CSV export (`diode-observations-*.csv`).
- **Analog Waveform Solvers (`analogPhysics.ts`, `VirtualDSO.tsx`):**
  - *Bridge Rectifier:* Pre-warms 4 AC cycles through a steady-state RC charge/discharge loop (`C1 = 100 uF`, `C2 = 1000 uF`, or `1100 uF` parallel) with a `1.4 V` bridge drop.
  - *BJT CE Amplifier:* Computes bypassed gain (`Av = 150.0` at `12 V VCC`), `180 deg` phase inversion, `Rac = Rc || RL` load current, and clipping limits.
  - *IC 741 Op-Amp:* Computes Inverting/Non-Inverting AC or DC output clamped at `+/-10.5 V` along with `Iin`, `If`, and `Idiv` KCL branch currents.
- **Resistor Decoder (`resistorPhysics.ts`):** Maps 4-band color selections directly to resistance, multiplier, and tolerance, verified against the interactive quiz in `EXP-01`.

## Module Breakdown

```mermaid
pie showData
    title Included Lab Modules
    "Component ID & Resistor Task" : 1
    "Diode & Rectifier Boards" : 2
    "BJT Amplifier & Op-Amp Boards" : 2
    "Digital IC Trainer Redirect" : 1
```

---

## Experiments

Note: Only active syllabus experiments below are included (DMM, LDR, and Washing Machine modules are intentionally excluded).

| Code | Experiment | Board / Kit | Key Specs & Behavior |
| :--- | :--- | :--- | :--- |
| **EXP-01** | Component Identification & 4-Band Resistor Color Code | 3D Component Tray | Interactive 3D component viewers, identification quiz, and live 4-band resistor color decoder. |
| **EXP-03** | V-I Characteristics of Silicon P-N Junction Diode | VHS Electronics Diode Board (`diode-kit.jpeg`) | Forward and reverse bias sections, 1N4007 silicon diode model (`eta = 1.95`, `Is = 1.2 nA`, `Rs = 1 kOhm`, `Vbr = 28 V`), `0-30 V` rotary supply, conditional V-I plot built from logged readings. |
| **EXP-04** | Full-Wave Bridge Rectifier with Filter (C) | AISSMS/WCDE/EX/BR/5/1 (`bridge-rectifier-kit.jpeg`) | Four 1N4007 diodes (`1.4 V` drop), `6-24 V RMS` AC secondary knob, patchable `C1` (`100 uF`), `C2` (`1000 uF`), or parallel (`1100 uF`) filters, `RL = 1 kOhm`, steady-state ripple and load current readout. |
| **EXP-05** | Single-Stage BJT Common Emitter Amplifier | VHS Electronics R.C Coupled Kit (`bjt-ce-kit.jpeg`) | Bypassed emitter configuration (`Rc = 4.7 kOhm`, `Re = 220 Ohm`, `RL = 10 kOhm`, `Ce` bypassed), calibrated to `Av = 150.0` at `12 V VCC`, `180 deg` phase inversion, `Rac` load current, and clipping detection. |
| **EXP-06** | Inverting & Non-Inverting Amplifier using IC 741 | Hi-Tech Electronics Pune-30 (`opamp-741-kit.jpeg`) | On-board `1 kOhm` resistors plus overlaid `10 kOhm` resistor (`1k/10k`, `10k/1k`, `1k/1k` pairings), AC/DC coupling toggle, live `Iin`/`If`/`Idiv` KCL currents, and `+/-10.5 V` rail saturation. |
| **EXP-07/08** | Digital IC Trainer (Logic Gates & Adders) | External Simulator | Redirects to [icsimulator.vercel.app](https://icsimulator.vercel.app/) for `7408`, `7432`, `7404`, `7400`, `7402`, `7486`, Half Adder, and Full Adder simulations. |

---

## Key Features

- **Photographed Board Replicas:** All four analog experiments use real upright 16:9 (`1024 x 576`) kit photos with calibrated percentage-based banana-jack coordinates and clean monochrome terminal plates along the edges for function generator, PSU, meter, DSO, and ground leads.
- **Patch-Wire Physics & Stacking:** Click a source jack to pull a live sagging cubic Bezier cord to the pointer, then click a destination jack to snap it in. Multiple wires can stack onto the same socket (for example, common ground) with count badges. Click or right-click a cord mid-span to unplug it with a short fade. A pure BFS connectivity evaluator checks multi-hop paths and enforces ground/return wiring before activating readings.
- **Live Dual-Trace DSO:** HTML5 Canvas oscilloscope with independent CH1 (amber) and CH2 (gray-white) probes, `VOLTS/DIV` (`0.05` to `10 V`), `TIME/DIV` (`0.2` to `20 ms`), AC/DC coupling, invert toggle, `UNWIRED` channel gating, and a measurement verification form.
- **Conditional Diode V-I Graph:** On EXP-03, the V-I curve stays hidden until you click **Note** to record readings, then plots dynamically from your own observation table rather than showing a pre-drawn curve.
- **Venom-Style Theme Toggle:** Switching between dark (`#09090b`) and light (`#f4f4f0`) mode runs a full-viewport `pointer-events-none` canvas transition (`~800 ms`) with 16 multi-lobed tendrils and forest-green accents expanding from the toggle button. The theme class flips behind an opaque 2-frame hold so panels do not flicker, then clears through expanding voids. Respects `prefers-reduced-motion: reduce` with an instant switch.
- **Built-in User Manual & Theme Persistence:** Accessible modal covering wiring rules, ground requirements, and per-experiment steps. Selected theme persists via `localStorage` (`bxe_theme`).

---

## Tech Stack

| Layer | Technology | Version |
| :--- | :--- | :--- |
| Framework | React | `^19.0.1` |
| Language | TypeScript | `^7.0.2` |
| Build Tool | Vite | `^8.3.0` |
| Styling | Tailwind CSS (`@tailwindcss/vite`) | `^4.3.3` |
| Icons | Lucide React | `^0.546.0` |
| Animation | Motion + CSS Keyframes + Canvas 2D | `^12.23.24` |
| Testing | Node.js test runner via `tsx` | `^4.21.0` |

---

## Getting Started

```bash
git clone https://github.com/Shravan007-op/bxe-vlab.git
cd bxe-vlab
npm install
npm run dev
```

The dev server starts on `http://localhost:3000`.

### Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the Vite development server on port `3000` |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run TypeScript typechecking (`tsc --noEmit`) |
| `npm test` | Run all 14 unit tests in `src/utils/physics.test.ts` |

### Query Parameters

- `?expt=expt1` | `expt3` | `expt4` | `expt5` | `expt6` | `expt7` — Open a specific experiment directly.
- `?autostart=1` — Open the experiment selector index immediately on load.

### Security Practice Note

`src/utils/ctfSecurity.ts` and parts of `EXP-03` (`?title=`, `?note=`, and Remarks) contain intentional client-side vulnerabilities (DOM XSS, client-trusted `localStorage` flags, exposed globals on `window.__BXE_LAB_DATA__`, unsigned Base64 tokens, and wildcard `postMessage` handling) kept for CTF/security practice demos.

---

## Roadmap

- [x] Monochrome light/dark lab bench UI with `bxe_theme` persistence
- [x] Lab file landing selector with staggered experiment index
- [x] Interactive 3D components & 4-band resistor decoder (`EXP-01`)
- [x] Photographed 16:9 board replicas for Diode, Bridge Rectifier, BJT CE, and IC 741 (`EXP-03` to `EXP-06`)
- [x] Saggy catenary patch-wire engine with multi-wire socket stacking
- [x] BFS connectivity & mandatory ground/return checks across all circuit kits
- [x] Dual-trace Virtual DSO with probe gating, AC/DC coupling, and verification form
- [x] Conditional Diode V-I plot driven by user-logged readings
- [x] Origin-aware dark/light canvas tendril theme transition with reduced-motion fallback
- [x] User Manual modal and external Digital IC Trainer redirect (`EXP-07/08`)
- [x] 14 unit tests covering physics solvers and wiring evaluators
- [x] Diode observation CSV export (`diode-observations-*.csv`)
- [ ] Draggable multimeter probes for node-to-node continuity and voltage checks
- [ ] PDF export for all experiment observation tables and plotted curves
- [ ] Instructor fault-injection mode (open resistor, shorted capacitor, lifted ground)
- [ ] Full keyboard navigation for patching banana-jack sockets
- [ ] SPICE netlist (`.cir`) export from patched board wiring
- [ ] Offline PWA support

---

## License

Built for **AISSMS IOIT, Pune** by [shravan](https://www.linkedin.com/in/ishravan07).  
Licensed under the **MIT License**.
