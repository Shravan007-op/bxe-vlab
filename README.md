<div align="center">

# ⚡ BXE VLab

### **The Browser-Native Electronics Engineering Workbench — Rebuilt from First Principles**

**Photorealistic trainer kits. Real catenary patch-cord physics. Dual-trace CRT oscilloscope instrumentation. Safeguarded Newton-Raphson & steady-state RC circuit solvers. Zero hardware bottlenecks.**

*Built for **Basic Electronics Engineering (BXE)** at **AISSMS Institute of Information Technology (IOIT), Pune**.*

<br />

[![React](https://img.shields.io/badge/React-19.0-111111?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-111111?style=for-the-badge&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-111111?style=for-the-badge&logo=vite&logoColor=646CFF)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3-111111?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Unit_Tests-14%2F14_Passing-15803d?style=for-the-badge&logo=node.js&logoColor=white)](#-benchmarks--tech-stack)
[![Boards](https://img.shields.io/badge/Interactive_Kits-4_PCB_Replicas_%2B_3D_Tray-18181b?style=for-the-badge)](#1-interactive-hardware-replicas)
[![Theme Engine](https://img.shields.io/badge/Theme_Engine-Venom_Symbiote_Canvas-166534?style=for-the-badge)](#4-the-venom-inspired-theme-engine)
[![Status](https://img.shields.io/badge/Status-Production_Ready-09090b?style=for-the-badge)](#-roadmap)
[![License](https://img.shields.io/badge/License-MIT-3f3f46?style=for-the-badge)](#license)

<br />

[Explore Experiments](#1-interactive-hardware-replicas) · [Architecture](#-system-architecture) · [Physics Engine](#2-catenary--saggy-wire-physics) · [Theme Engine](#4-the-venom-inspired-theme-engine) · [Quick Start](#-getting-started) · [Roadmap](#-roadmap)

</div>

---

> **"Physical electronics labs shouldn't be gated by broken banana jacks, queued CRO stations, or a single miswired ground lead ruining a two-hour session. BXE VLab puts an uncompromising, calibrated hardware test bench directly in your browser — at 60 FPS, with zero cloud latency."**

---

## 🔥 Why BXE VLab?

Most "virtual labs" are glorified slideshow clickers with pre-baked PNG waveforms and a fake "Show Output" button. **BXE VLab is built like an actual test bench.**

Every experiment boots **100% disconnected (`wires = []`)**. Oscilloscope traces flatline at `UNWIRED` and meters hold dead zero until **you** physically patch the power rails, signal paths, feedback resistors, **and mandatory ground/return loops** across calibrated banana-jack sockets on real photographed trainer kits.

- **No fake "instant pass" shortcuts** — a pure Breadth-First Search (BFS) graph connectivity engine evaluates transitive multi-hop paths and stacked sockets on every single patch event.
- **No hand-waved math** — a safeguarded bracketed Newton-Raphson Shockley solver (`1N4007`), a 4-cycle pre-warmed RC ripple integrator, a bypassed BJT Common Emitter stage calibrated to `Av = 150.0` at `12V VCC`, and a rail-clamped IC 741 KCL engine compute every voltage, current, and sample live in TypeScript.
- **No sterile SaaS chrome** — wrapped in a brutalist, high-contrast **black / gray / sand-paper Neobrutalist workbench** with tactile press feedback, `tabular-nums` JetBrains Mono readouts, rotary hardware knobs, and a custom **HTML5 Canvas symbiote theme transition** that literally crawls across your viewport.

---

## 🧭 System Architecture

BXE VLab cleanly decouples **visual board geometry**, **graph topology verification**, **physics solvers**, **virtual instrumentation**, and the **viewport-level theme transition layer** so every frame stays crisp and side-effect free.

```mermaid
flowchart TD
    subgraph UI["Workbench Shell & Theme Engine"]
        APP["App.tsx (Root Orchestrator)"]
        TOP["TopBar.tsx (Origin-Aware Toggle)"]
        LAND["LandingSelector.tsx (BXE Lab File Binder)"]
        VENOM["VenomThemeTransition.tsx (Full-Viewport Canvas Veil)"]
    end

    subgraph EXP["Experiment Modules"]
        E1["Expt 1: 3D Components & 4-Band Resistor"]
        E3["Expt 3: Diode V-I Board (VHS Kit)"]
        E4["Expt 4: Bridge Rectifier + Filter C (AISSMS Kit)"]
        E5["Expt 5: BJT CE Amplifier (VHS Kit)"]
        E6["Expt 6: IC 741 Op-Amp (Hi-Tech Pune-30)"]
        E7["Expt 7/8: External Digital IC Trainer"]
    end

    subgraph BENCH["Hardware Canvas & Wire Physics"]
        PWC["PatchWireCanvas.tsx (16:9 Layered Socket Stage)"]
        CAT["Catenary Bezier Cord Engine + Ghost Unplug Fade"]
        KNOB["RotaryKnob.tsx (Drag / Wheel / Keyboard Dial)"]
    end

    subgraph ENGINE["Pure TypeScript Physics & Topology Core"]
        BFS["circuitConnectivity.ts (BFS Reachability & GND Guard)"]
        DIO["diodePhysics.ts (Newton-Raphson Shockley Solver)"]
        ANA["analogPhysics.ts (Rectifier, BJT CE, IC 741 KCL)"]
        RES["resistorPhysics.ts (4-Band Color Decoder)"]
    end

    subgraph INST["Virtual Bench Instrumentation"]
        DSO["VirtualDSO.tsx (Dual-Trace CRT + Verification)"]
        PLOT["Conditional V-I Curve Plotter & Telemetry Meters"]
    end

    APP --> TOP
    APP --> LAND
    TOP -->|"Origin (x, y)"| VENOM
    VENOM -->|"2-Frame Opaque Commit"| APP
    LAND --> E1 & E3 & E4 & E5 & E6 & E7

    E3 & E4 & E5 & E6 --> PWC
    E3 & E4 & E5 & E6 --> KNOB
    PWC --> CAT
    CAT -->|"PatchWire[] Graph"| BFS

    BFS -->|"isReady / ch1 / ch2 / C1 / C2 / R1 / Rf"| DIO
    BFS -->|"isReady / ch1 / ch2 / C1 / C2 / R1 / Rf"| ANA
    E1 --> RES

    DIO --> PLOT
    ANA --> DSO
```

---

## 📊 Lab Coverage & System Breakdown

A balanced mix of real-kit analog simulation, graph-verified wiring discipline, live CRT instrumentation, and obsessive frontend craft.

```mermaid
pie showData
    title BXE VLab Module & Engineering Surface Breakdown
    "IC 741 Op-Amp Board (AC/DC + KCL)" : 22
    "BJT CE Amplifier Board (Av=150)" : 18
    "Full-Wave Bridge Rectifier + C1/C2" : 18
    "Silicon Diode V-I Board (FWD/REV)" : 16
    "3D Component Tray & Resistor Decoder" : 10
    "Virtual Dual-Trace DSO & Verification" : 8
    "Venom Theme Engine & Wire Physics" : 8
```

---

## 🔄 Real-Time Patch-to-Waveform Pipeline

From the millisecond a student clicks a second banana jack to the phosphor trace lighting up on the CRT oscilloscope — zero server round-trips, zero blocking spinners, pure deterministic execution:

```mermaid
sequenceDiagram
    actor Student
    participant Socket as PatchWireCanvas (z-30 Sockets)
    participant Cord as Catenary SVG Engine (z-20 Cords)
    participant BFS as circuitConnectivity.ts
    participant Solver as Physics Solver (Shockley / Analog)
    participant DSO as VirtualDSO CRT Canvas

    Student->>Socket: Click source banana jack (e.g., FG 1kHz)
    Socket-->>Cord: Render live sagging preview cord to pointer
    Student->>Socket: Click destination jack (e.g., CIN / Pin 2)
    Socket->>Cord: Commit PatchWire & trigger wireSnapPop ring
    Cord->>BFS: Pass updated PatchWire[] adjacency graph
    BFS->>BFS: Run transitive BFS + mandatory GND/return check
    alt Ground or Signal Path Missing
        BFS-->>DSO: { isReady: false, ch2Connected: false }
        DSO-->>Student: Hold UNWIRED HUD & FLAT_ZERO_WAVE trace
    else Complete Valid Loop Detected
        BFS-->>Solver: { isReady: true, activeFilterUf / R1 / Rf }
        Solver->>Solver: Compute calibrated waveform & KCL/ripple telemetry
        Solver-->>DSO: Stream sampled arrays (100 pts/cycle) + Vpp / f / Av
        DSO-->>Student: Render phosphor CH1 (amber) & CH2 (gray-white) traces
    end
```

---

## 🚀 Deep-Dive Feature Showcase

### 1. Interactive Hardware Replicas
Every analog experiment sits on top of a **fixed 16:9 (`1024 × 576`) photographed physical trainer board** calibrated down to percentage-based `(x%, y%)` banana-jack coordinates, flanked by monochrome bench terminal plates (`FG`, `PSU`, `METERS`, `DSO PROBES`, `GND`) that keep the stage clean and distraction-free.

| Experiment | Physical Kit Replica | Core Physics & Capabilities |
| :--- | :--- | :--- |
| **`EXP-01`** | **3D Component Tray** | Interactive 3D hardware component viewers, identification quiz, and real-time 4-band resistor color decoder (`resistorPhysics.ts`). |
| **`EXP-03`** | **VHS Electronics Diode Board** (`diode-kit.jpeg`) | Dual Forward & Reverse bias sections, `0–30V` rotary supply, safeguarded Newton-Raphson `1N4007` Shockley solver (`η = 1.95`, `Is = 1.2 nA`, `Rs = 1 kΩ`, `Vbr = 28 V`), dynamic V-I plotting gated on logged observations. |
| **`EXP-04`** | **AISSMS Bridge Rectifier Kit** (`AISSMS/WCDE/EX/BR/5/1`) | Full `D1–D4` silicon bridge (`1.4 V` drop), `6–24 V RMS` rotary AC secondary, patchable `C1` (`100 µF`), `C2` (`1000 µF`), or parallel (`1100 µF`) filters, 4-cycle pre-warmed RC ripple steady-state solver, `IL` readout. |
| **`EXP-05`** | **VHS R.C Coupled BJT Amplifier** (`bjt-ce-kit.jpeg`) | Single-stage bypassed Common Emitter (`Rc = 4.7 kΩ`, `Re = 220 Ω`, `RL = 10 kΩ`, `Ce` bypassed), calibrated to **`Av = 150.0` at `12 V VCC`**, `180°` phase inversion, `Rac = Rc \|\| RL` load current, clipping indicators. |
| **`EXP-06`** | **Hi-Tech Electronics Pune-30 IC 741** (`opamp-741-kit.jpeg`) | On-board `1 kΩ (A/B)` resistors + precision overlaid `10 kΩ` (`Brown-Black-Orange-Gold`), Inverting & Non-Inverting modes, `AC Signal` / `DC Input` coupling, `1k/10k`, `10k/1k`, `1k/1k` pairings, live `Iin`/`If`/`Idiv` KCL telemetry, `±10.5 V` rail saturation. |
| **`EXP-07/08`** | **Digital IC Trainer** | Seamless hand-off launcher to the companion external TTL logic trainer (`7408`, `7432`, `7404`, `7400`, `7402`, `7486`, Half/Full Adders) at [icsimulator.vercel.app](https://icsimulator.vercel.app/). |

> **Built-in Security Lab Surface:** BXE VLab also ships an intentional client-side CTF sandbox (`src/utils/ctfSecurity.ts`) covering DOM XSS (`?title=` / `?note=` / Remarks), `localStorage` tampering, global answer exposure (`window.__BXE_LAB_DATA__`), unsigned Base64 certificate tokens, and wildcard `postMessage` listeners — ideal for cybersecurity + engineering lab demos.

---

### 2. Catenary / Saggy Wire Physics
Rigid straight lines feel dead. **`PatchWireCanvas.tsx`** simulates weighted bench patch cords draped between banana sockets using a tuned cubic Bézier catenary solver:

```ts
const dist = Math.hypot(x2 - x1, y2 - y1);
const sag = Math.min(135, Math.max(20, 14 + dist * 0.27));
const clampedCy = Math.min(552, Math.max(y1, y2) + sag * 0.85);
```

- **True Multi-Wire Socket Stacking:** `z-30` banana-jack buttons sit cleanly above `z-20` SVG cords with `pointer-events-none` on endpoint rings — plug 2, 3, or 4 leads into a single common `GND` socket just like a real lab bench. Live count badges keep dense patches readable.
- **Tactile Feedback Loop:** Crisp circular snap highlight rings (`animate-wire-snap`, 320 ms), live dangling preview wire that tracks your pointer, mid-span click/right-click unplugging with a **180 ms ghost fade (`animate-wire-ghost`)**, one-click `Clear (N)`, and `Auto Patch` for rapid demos.
- **5-Color Test-Lead Palette:** Red (`+V / Signal`), Emerald (`GND`), Gray-White (`Probe / CH2`), Amber (`Aux / CH1`), and Neutral Gray — matched automatically to socket ring semantics.
- **Zero-Bypass Topology Guard:** A pure undirected BFS graph engine (`buildWireAdjacency` + `getConnectedComponent` in `circuitConnectivity.ts`) validates transitive multi-hop wiring chains and refuses to power on instruments if a return/ground wire is missing.

---

### 3. Live DSO Readouts
Modeled after classic dual-trace bench oscilloscopes, **`VirtualDSO.tsx`** renders real-time HTML5 `<canvas>` waveforms layered under CRT scanlines (`.dso-scanlines`):

- **Dual Independent Channels:** Amber **CH1 (`#f59e0b`)** and crisp gray-white **CH2 (`#f4f4f5`)** with independent `VOLTS/DIV` stepping (`0.05 V` to `10 V/div`), vertical offset, invert, and `AC`/`DC` coupling.
- **Timebase Sweep Control:** Stepped `TIME/DIV` from `0.2 ms` to `20 ms/div` across a precision graticule.
- **Honest `UNWIRED` Gating:** Each channel respects its own live BFS connectivity flag (`ch1Connected` / `ch2Connected`). Unplug a probe mid-experiment and watch its trace drop instantaneously to flat zero.
- **Integrated Measurement Verification:** Built-in grading form lets students measure and verify `Vpp`, frequency, DC bias, and voltage gain directly against the live physics engine.
- **Accessibility Built In:** Automatically switches to razor-sharp static traces under `prefers-reduced-motion: reduce`.

---

### 4. The Venom-Inspired Theme Engine
Why settle for a jarring CSS color snap when toggling Dark and Light mode can feel *alive*?

**`VenomThemeTransition.tsx`** orchestrates a full-viewport, non-blocking `<canvas>` overlay (`z-[9999]`, `pointer-events-none`) that erupts directly from the exact `(x, y)` center of the clicked theme toggle button:

1. **Multi-Lobed Symbiote Surge (0 → 56%):** A 260-vertex polar membrane radiates outward using **16 asymmetrical writhing tendrils** with concave webbed falloff, multi-harmonic serrated edges (`jaggedness: 0.28`), secondary forked filaments, detached leading droplets, and high-contrast **forest-green veins** (`#15803d` / `#166534`) framing matte obsidian (`#09090b`) or warm sand-paper (`#f4f4f0`) bodies.
2. **Zero-Flicker 2-Frame Opaque Commit:** The moment the symbiote engulfs all four viewport corners, the canvas locks to a solid veil and holds for exactly **2 animation frames** while React and Tailwind repaint the entire DOM underneath — completely eliminating card, border, and panel flashes.
3. **Organic Webbed Dissolve (56% → 100%):** Six seeded organic voids tear open via `destination-out` compositing with retreating green-accented rims, revealing the newly themed workbench cleanly without leaving a single pixel behind.
4. **Rapid-Click Safe & Motion-Aware:** Rapidly toggling mid-animation chains from the *target* theme smoothly. Under `prefers-reduced-motion: reduce`, it collapses cleanly to an instant zero-overhead swap.

<details>
<summary><strong>🎛️ Tunable Symbiote Engine Parameters (<code>VENOM_TRANSITION_CONFIG</code>)</strong></summary>

```ts
export const VENOM_TRANSITION_CONFIG = {
  tendrilCount: 16,     // Primary advancing pseudopod lobes (12–18)
  durationMs: 800,      // Total surge + dissolve duration in ms (650–900)
  coverRatio: 0.56,     // Engulfment phase fraction before DOM theme flip
  waveSpeed: 1.1,       // Lateral writhing & harmonic edge speed multiplier
  jaggedness: 0.28,     // Serrated webbing intensity (0.14–0.35)
  defaultOrigin: { xRatio: 0.95, yRatio: 0.04 }, // Fallback anchor
} as const;
```

</details>

---

## ⚔️ Feature Matrix

| Capability | **BXE VLab** | Traditional Static Simulators | Physical Hardware Lab |
| :--- | :---: | :---: | :---: |
| Real photographed trainer PCB kits | ✅ **4 calibrated 16:9 kits** | ❌ Abstract schematics only | ✅ Physical board |
| Saggy catenary multi-wire stacking | ✅ **Unlimited per socket** | ❌ Rigid 1:1 orthogonal lines | ✅ Physical leads |
| Mandatory ground/return enforcement | ✅ **Transitive BFS guard** | ⚠️ Often auto-grounded | ✅ Manual wiring |
| Zero-latency local physics solver | ✅ **100% in-browser TS** | ⚠️ Often server-queued | ✅ Instant |
| Dual-trace CRT DSO w/ `UNWIRED` gating | ✅ **CH1/CH2 probe-gated** | ⚠️ Always-on plots | ✅ Real bench CRO |
| Live KCL / ripple / clipping telemetry | ✅ **Real-time computed** | ⚠️ Limited | ⚠️ Manual calc |
| Availability & cost | ✅ **24/7, free, any laptop** | ⚠️ Often paywalled/desktop | ❌ Lab hours & queues |
| Broken leads / blown IC 741 risk | ✅ **Zero** | ✅ Zero | ❌ Constant maintenance |
| Bidirectional Venom canvas theme transition | ✅ **60 FPS, 800 ms, origin-aware** | ❌ | ❌ |
| Automated unit test suite | ✅ **14/14 passing** | ⚠️ Rare | N/A |

---

## 🛠️ Benchmarks & Tech Stack

| Layer | Technology | Version | Role |
| :--- | :--- | :--- | :--- |
| **UI Framework** | React | `^19.0.1` | Concurrent workbench rendering & modular experiment state |
| **Language** | TypeScript | `^7.0.2` | Strict end-to-end typing across solvers, pins & DSO telemetry |
| **Build Tool** | Vite | `^8.3.0` | Sub-second cold starts, optimized production bundling |
| **Styling** | Tailwind CSS + `@tailwindcss/vite` | `^4.3.3` | Monochrome Neobrutalist design system (`dark:` class strategy) |
| **Icons** | Lucide React | `^0.546.0` | Crisp utilitarian hardware & instrument iconography |
| **Motion** | Motion + CSS Keyframes + Canvas 2D | `^12.23.24` | Lab file unfold, wire snap rings, ghost fade & Venom overlay |
| **Test Runner** | `tsx --test` (Node.js native) | `^4.21.0` | Fast physics & BFS connectivity regression suite |

### Performance & Engineering Highlights
- **Zero-Network Simulation Loop:** Every solver (`diodePhysics.ts`, `analogPhysics.ts`, `resistorPhysics.ts`, `circuitConnectivity.ts`) executes synchronously in pure TypeScript — sub-millisecond recalculations on every knob turn or wire patch.
- **Zero-Flicker Theme Repaints:** The Venom overlay uses DPR-capped (`Math.min(devicePixelRatio, 2)`) Canvas 2D rendering and a deterministic 2-frame settle barrier before dissolving, ensuring crisp performance on both Retina and integrated GPUs.
- **Pointer-Safe Layer Architecture:** `PatchWireCanvas` strictly separates `z-20` SVG cables from `z-30` interactive socket targets and marks decorative overlays + the theme transition canvas as `pointer-events-none`.
- **Accessibility First:** Full keyboard control on `RotaryKnob` (arrow keys + fine `-`/`+` buttons), accessible `UserManualModal`, and global `prefers-reduced-motion: reduce` fallbacks across CSS animations, DSO traces, lab file opening, and the Venom theme transition.
- **Verified Engineering Core:** `14/14` automated Node tests covering resistor color decoding, Newton-Raphson `30 V` diode numerical stability, rectifier frequency doubling & ripple math, BJT `Av = 150.0` clipping, IC 741 AC/DC saturation & KCL currents, transitive multi-hop BFS connectivity, and mandatory ground gating.

<details>
<summary><strong>🧪 Test Suite Snapshot (<code>npm test</code>)</strong></summary>

- Resistor 4-band decoding (`4.7 kΩ ±5%`, `220 Ω ±10%`)
- Silicon diode Shockley cut-in, linear conduction, `30 V` numerical stability, reverse leakage (`µA`), and breakdown (`28 V`)
- Full-wave bridge rectifier frequency doubling (`100 Hz`), `1.4 V` diode drop, steady-state filter ripple & load current `IL`
- BJT CE Amplifier `180°` phase inversion, `Av = 150` bypassed gain, `Rac` load current & waveform clipping
- IC 741 Op-Amp `1k / 10k` pairings, KCL currents, phase shift, AC/DC modes & `±10.5 V` rail clamping
- Transitive multi-hop & multi-wire-per-socket BFS connectivity
- Disconnected-by-default invariants (`isReady = false` on boot for every circuit kit)
- Mandatory ground/return loop enforcement across Diode, Rectifier, BJT & IC 741 evaluators
- Predictable CTF certificate token generation & verification

</details>

---

## 📦 Getting Started

### Prerequisites
- **Node.js** `20+` (Node 22 recommended)
- **npm** `10+`

### Installation & Local Development

```bash
# 1. Clone the repository
git clone https://github.com/Shravan007-op/bxe-vlab.git
cd bxe-vlab

# 2. Install dependencies
npm install

# 3. Launch the local bench on http://localhost:3000
npm run dev
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite dev server on `http://0.0.0.0:3000` |
| `npm run build` | Compile the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run strict TypeScript typechecking (`tsc --noEmit`) |
| `npm test` | Execute all 14 physics & connectivity unit tests via `tsx --test` |

<details>
<summary><strong>🔗 Useful Deep-Link Query Parameters</strong></summary>

- `?expt=expt1` | `expt3` | `expt4` | `expt5` | `expt6` | `expt7` — Jump straight into an experiment module.
- `?autostart=1` — Open the BXE Lab File binder index immediately on load.
- `?title=<...>` & `?note=<...>` — Intentional CTF practice inputs inside `EXP-03` (do not use untrusted input outside lab demos).

</details>

---

## 🗺️ Roadmap

### Shipped
- [x] Monochrome Neobrutalist workbench with persistent Dark/Light theme (`bxe_theme`)
- [x] Physical BXE Lab File binder landing experience with staggered index reveal
- [x] Interactive 3D Component Tray & 4-Band Resistor Color Decoder (`EXP-01`)
- [x] Real photographed 16:9 trainer PCB replicas (`EXP-03`, `EXP-04`, `EXP-05`, `EXP-06`)
- [x] Saggy catenary Bézier patch-wire canvas with multi-wire socket stacking & ghost unplug fade
- [x] Transitive BFS connectivity engine with mandatory ground/return loop gating
- [x] Dual-trace Virtual DSO with `UNWIRED` gating, AC/DC coupling & verification form
- [x] Full-viewport **Venom-inspired symbiote canvas theme transition** (bidirectional, origin-aware, reduced-motion safe)
- [x] Built-in accessible User Manual modal & external Digital IC Trainer integration (`EXP-07/08`)
- [x] Automated 14-test physics & circuit connectivity suite

### Upcoming
- [ ] **Real-Time Multimeter Overlay** — Draggable DMM probes for live node-to-node continuity, resistance, and AC/DC voltage checks across any socket pair
- [ ] **Exportable Lab Journal (PDF / CSV)** — One-click formatted observation tables, plotted V-I curves, and DSO snapshots with timestamped student verification
- [ ] **Fault Injection Mode** — Instructor-toggled open resistors, shorted filter caps, or lifted ground leads for hands-on troubleshooting exams
- [ ] **Keyboard-Accessible Patching** — Full tab/arrow-key banana-jack navigation and screen-reader announcements for every connection state
- [ ] **SPICE Netlist Export** — Translate any patched `PatchWireCanvas` topology directly into downloadable `.cir` netlists for LTspice / ngspice cross-checking
- [ ] **PWA Offline Lab Mode** — Installable service-worker bundle so the entire virtual lab runs seamlessly inside zero-Wi-Fi college basements

---

## License

Built with craft for **AISSMS IOIT, Pune** by [**shravan**](https://www.linkedin.com/in/ishravan07).  
Distributed under the **MIT License**. See `LICENSE` for details.

<div align="center">

<sub>**Patch the circuit. Ground the bench. Trust the waveform.**</sub>

</div>
