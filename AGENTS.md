# AGENTS.md — AISSMS IOIT BXE Virtual Lab Architecture & Maintenance Contract

## Mandatory Self-Update Rule
**CRITICAL:** Any future agent or developer modifying this repository MUST update `AGENTS.md` **in the same turn** whenever any of the following change:
- Files are added, deleted, moved, or renamed
- Experiment list or navigation identifiers change
- Board images, SVG replicas, or `PatchPin` `(x%, y%)` coordinate arrays change
- Wiring rules, connectivity evaluators, or `IC_SIM_ADAPTER` hooks change
- Intentional client-side CTF/security practice surfaces change

---

## Project Overview
Single-page React + Vite + TypeScript + Tailwind CSS v4 virtual laboratory for **Basic Electronics Engineering (BXE)** at **AISSMS Institute of Information Technology (IOIT), Pune**.

- **Design System**: Monochrome **black, gray, and gray-white Neobrutalism** lab bench (`#09090b` canvas, `#121214` / `#141416` panels, `#1c1c1f` raised controls, `zinc-500`/`zinc-600` borders, `#3f3f46` offset shadows in dark mode; `#f4f4f0` paper / `white` panels / `border-2 border-zinc-950` + `#09090b` offset shadows in light mode, zero blue UI chrome), tactile `active:translate-x/y` press feedback, rounded corners (`rounded-xl` cards/panels, `rounded-lg`/`rounded-md` buttons/inputs, strictly circular `.allow-round` banana sockets/LEDs/rotary dials), Plus Jakarta Sans + IBM Plex Sans + JetBrains Mono `tabular-nums` typography.
- **Active Experiments Only** (DMM, LDR, and Washing Machine are intentionally excluded):
  1. `expt1` (`EXP-01`) — **Expt. 1:** Component Identification (with interactive 3D hardware models) & 4-Band Resistor Color Code
  2. `expt3` (`EXP-03`) — **Expt. 3:** V-I Characteristics of Silicon P-N Junction Diode (`/kits/diode-kit.jpeg`)
  3. `expt4` (`EXP-04`) — **Expt. 4:** Full-Wave Bridge Rectifier with Filter (C) (`/kits/bridge-rectifier-kit.jpeg`, `AISSMS/WCDE/EX/BR/5/1` with transformer, `D1–D4`, `FILTERS C1/C2`, `RL`)
  4. `expt5` (`EXP-05`) — **Expt. 5:** Single-Stage BJT Common Emitter Amplifier (`/kits/bjt-ce-kit.jpeg`, `VHS Electronics` R.C Coupled Single Stage Transistor Amplifier, `Ce` bypassed-only calibrated to `Av = 150.0` at `12V` `VCC`)
  5. `expt6` (`EXP-06`) — **Expt. 6:** Inverting & Non-Inverting Amplifier using IC 741 (`/kits/opamp-741-kit.jpeg`, `Hi-Tech Electronics Pune - 30` with added `10 kΩ` resistor overlay)
  6. `expt7` (`EXP-07/08`) — **Expt. 7 & 8:** Digital IC Trainer (`7408`, `7432`, `7404`, `7400`, `7402`, `7486`, `HALF_ADDER`, `FULL_ADDER` — clicking **Proceed** redirects to `https://icsimulator.vercel.app/`)

---

## Repository File Map

### Entry & Global Styling
- `README.md` — Project overview, experiment list, and local development/test commands (`npm run dev`, `npm run build`, `npm test`).
- `index.html` — Google Fonts (`Plus Jakarta Sans`, `IBM Plex Sans`, `JetBrains Mono`), monochrome `bg-[#f4f4f0] dark:bg-[#09090b]` body, and metadata synced with `metadata.json`.
- `src/index.css` — Tailwind CSS v4 entry, `#09090b`/`#141416`/`#f4f4f0`/`zinc-*` bench tokens, `.allow-round` circular utility, CRT `.dso-scanlines`, and keyframes (`benchEnter`, `drawerReveal`, `fileUnfold`, `staggerPop`, `wireSnapPop`, `wireGhostFade`) with `@media (prefers-reduced-motion: reduce)` overrides.
- `src/main.tsx` — React root mount entry.
- `src/App.tsx` — Root workspace shell, dark-default theme persistence (`bxe_theme`), `VenomThemeTransition` orchestration, `?expt=<id>` deep linking (`expt7` renders external `https://icsimulator.vercel.app/` launcher card), `initCtfEnvironment()` mount call, `UserManualModal`.
- `src/types/lab.ts` — Shared TypeScript types (`ExperimentId`, `PatchPin`, `PatchWire`, `DiodeObservation`, `DsoChannelState`, `DsoTimebaseState`).

### Shared Bench Hardware Components
- `src/components/TopBar.tsx` — Compact monochrome Neobrutalist bench strip (`Back to Menu`, active `EXP-0x` tag, `User Manual` modal toggle, Light/Dark toggle passing button origin coordinates).
- `src/components/VenomThemeTransition.tsx` — Full-viewport `pointer-events-none` `<canvas>` overlay (`VENOM_TRANSITION_CONFIG`) rendering bidirectional multi-lobed symbiote tendrils from the toggle origin, synchronized zero-flicker theme switching, organic webbed dissolve, and `prefers-reduced-motion` instant fallback.
- `src/components/UserManualModal.tsx` — Built-in accessible user manual & laboratory guide with tabbed walkthroughs for multi-wire socket stacking, mandatory ground wiring, experiment steps, and FAQ.
- `src/components/LandingSelector.tsx` — Physical **BXE Lab File / Binder** closed cover with **"Open Lab File"** (`animate-file-unfold` + `animate-stagger-pop` 6-experiment index displaying experiment code & title without right-side `kitName` labels, `prefers-reduced-motion` + `?autostart=1` support, synced `<select>` dropdown + clickable index rows, **Proceed** launcher, and subtle bottom-right `"made by shravan"` LinkedIn credit; selecting `expt7` (`EXP-07/08`) and clicking **Proceed** redirects to `https://icsimulator.vercel.app/`).
- `src/components/PatchWireCanvas.tsx` — 16:9 interactive board canvas (`boardImageUrl`, fixed aspect ratio, `z-30` banana-jack socket buttons layered above `z-20` SVG cords with `pointer-events-none` on cord endpoint circles so multiple cords can stack onto the same socket without deleting existing wires) with saggy catenary cubic Bézier cables (`sag = Math.min(135, Math.max(20, 14 + dist * 0.27))`), stacked-wire count badges, circular socket snap highlight rings (`animate-wire-snap`), 180ms ghost unplug fade (`animate-wire-ghost`), mid-span click/right-click cord removal, `Clear (N)`, and `Auto Patch`.
- `src/components/RotaryKnob.tsx` — Hardware rotary dial (`pointer` drag, mouse wheel, arrow keys, `-`/`+` fine buttons).
- `src/components/VirtualDSO.tsx` — Dual-trace Tektronix-style CRT oscilloscope (yellow CH1 + gray-white `#f4f4f5` CH2) with `ch1Connected`/`ch2Connected` trace & `UNWIRED` HUD gating, `signalMode` (`'AC' | 'DC'`), `prefers-reduced-motion` static trace fallback, and measurement verification form.
- `src/components/Component3DCanvas.tsx` & `src/components/Resistor3D.tsx` — Interactive 3D component viewers for Expt. 1.

### Experiment Modules (`src/components/experiments/`)
- `Expt1ComponentResistor.tsx` — Visual component quiz + 3D models + 4-band resistor color decoder.
- `Expt3DiodeVI.tsx` — Real upright `diode-kit.jpeg` (1024x576, 16:9) board photo with monochrome right-margin `METERS` + `GND` plate, Forward/Reverse bias toggle, rotary `0–30V` supply knob, mandatory negative return & `bench_gnd` ground enforcement, Shockley meters, conditional V-I canvas graph (hidden when 0 readings are noted; dynamically plotted from noted `observations` once `Note` is clicked), unsafe Remarks & `?title=`/`?note=` DOM XSS surfaces.
- `Expt4BridgeRectifier.tsx` — Real upright `bridge-rectifier-kit.jpeg` (1024x576, 16:9, `AISSMS/WCDE/EX/BR/5/1`) photo with monochrome right-margin `DSO PROBES` (`DSO GND`) plate, rotary AC secondary knob (`6–24V RMS`), wired `C1` (`100 µF`) / `C2` (`1000 µF`) / parallel (`1100 µF`) filter capacitor sockets, `RL = 1 kΩ` load, steady-state ripple & `IL` readout, live Virtual DSO.
- `Expt5BjtAmplifier.tsx` — Real upright `bjt-ce-kit.jpeg` (1024x576, 16:9) photo with monochrome left-margin `FG` & right-margin `BENCH I/O` (`BENCH GND`) plates, rotary `Vin` (`5–100 mV`) & `+VCC` (`6–15V`) knobs, bypassed-only emitter configuration (`Rc = 4.7 kΩ`, `Re = 220 Ω`, `RL = 10 kΩ`, `Ce` bypassed -> `Av = 150.0` at `12V` `VCC`), `pin_gnd_in` ↔ `pin_gnd_out` ↔ `pin_bench_gnd` mandatory ground continuity, `Rac = Rc || RL` load current `IL`, live Virtual DSO (`180°` phase inversion).
- `Expt6OpAmp741.tsx` — Real upright `opamp-741-kit.jpeg` (1024x576, 16:9, `Hi-Tech Pune-30`) photo with monochrome left/right `SRC` & `BENCH I/O` (`PSU/DSO GND`) plates, on-board `1 kΩ (A)`, `1 kΩ (B)`, and overlaid `10 kΩ` (`Brown-Black-Orange-Gold`) resistor graphic spanning `(20.5%, 22.8%)`–`(37.8%, 22.8%)`, Inverting/Non-Inverting mode toggle, `AC Signal` / `DC Input` coupling selector, rotary `Vin` knob, `1k / 10k`, `10k / 1k`, `1k / 1k` pairings, mandatory supply GND (`pin_op_gnd_top`) & bench return (`pin_bench_gnd`) to bottom GND bus, `Iin`/`If`/`Idiv` KCL current readouts, live Virtual DSO (`AC` & `DC` traces, `±10.5V` saturation).

### Physics, Connectivity & Security (`src/utils/`)
- `resistorPhysics.ts`, `diodePhysics.ts`, `analogPhysics.ts` — Calibrated electronics math models (`calculateBjtCeAmplifier` bypassed defaults `rcKohm = 4.7`, `reOhm = 220`, `bypassCapEnabled = true`, `vccV = 12`, `rlKohm = 10` yielding `Av = 150.0`).
- `circuitConnectivity.ts` — Pure BFS reachability evaluators (`evaluateDiodeWiring`, `evaluateRectifierWiring`, `evaluateBjtWiring`, `evaluateOpAmpWiring`) enforcing real ground/return connections in all circuit experiments.
- `ctfSecurity.ts` — Deliberate client-side CTF practice vulnerabilities (see below).
- `physics.test.ts` — Node test suite (`npx --yes tsx --test src/utils/*.test.ts`).

### Physical Kit Photo Assets (`public/kits/`)
Rendered directly as upright interactive `PatchWireCanvas` boards with fixed 16:9 (`1024 x 576`) aspect ratio (with monochrome side-margin terminal plates masking raw desk edges):
- `public/kits/diode-kit.jpeg` — VHS Electronics Diode Board (Forward & Reverse sections, 16:9)
- `public/kits/bridge-rectifier-kit.jpeg` — AISSMS Bridge Rectifier with Filter (C) (16:9)
- `public/kits/bjt-ce-kit.jpeg` — VHS Electronics R.C Coupled Single Stage Transistor Amplifier (16:9)
- `public/kits/opamp-741-kit.jpeg` — Hi-Tech Electronics Pune-30 IC 741 Op-Amp Board (16:9)

---

## Disconnected-by-Default Wiring & Mandatory Ground Architecture
1. Every circuit experiment (`Expt3`, `Expt4`, `Expt5`, `Expt6`) initializes `wires` to `[]` (0 cords connected).
2. Live meters, oscilloscope waveforms (`FLAT_ZERO_WAVE`), and HUD metrics stay `UNWIRED` / `0V` until required signal, power, **and ground/return** patch paths in `src/utils/circuitConnectivity.ts` are physically wired.
3. Sockets support multiple stacked cords (multiple wires terminating on the same banana jack pin without replacing/deleting existing cords).
4. Inside `PatchWireCanvas`, the `{children}` overlay wrapper uses `pointer-events-none`.

---

## Calibrated Pin Coordinates `(x%, y%)`

### Expt. 3 — `DIODE_KIT_PINS` (`diode-kit.jpeg`, 16:9)
| Pin ID | Label | x (%) | y (%) | Section |
| --- | --- | --- | --- | --- |
| `fwd_v_pos` | `0-30V (+)` | 9.8 | 34.0 | Forward Biased |
| `fwd_v_neg` | `0-30V (-)` | 10.4 | 55.2 | Forward Biased |
| `fwd_ma_pos` | `mA (+)` | 12.6 | 15.8 | Forward Biased |
| `fwd_ma_neg` | `mA (-)` | 28.6 | 14.3 | Forward Biased |
| `fwd_volt_pos` | `V (+)` | 33.4 | 37.5 | Forward Biased |
| `fwd_volt_neg` | `V (-)` | 32.5 | 61.5 | Forward Biased |
| `fwd_d_pos` | `D A(+)` | 45.2 | 38.0 | Forward Biased |
| `fwd_d_neg` | `D K(-)` | 45.2 | 55.2 | Forward Biased |
| `rev_v_pos` | `0-30V (+)` | 51.6 | 30.8 | Reverse Biased |
| `rev_v_neg` | `0-30V (-)` | 51.4 | 52.8 | Reverse Biased |
| `rev_ua_pos` | `µA (+)` | 54.6 | 14.5 | Reverse Biased |
| `rev_ua_neg` | `µA (-)` | 68.1 | 13.8 | Reverse Biased |
| `rev_volt_pos` | `V (+)` | 71.2 | 37.0 | Reverse Biased |
| `rev_volt_neg` | `V (-)` | 71.2 | 55.2 | Reverse Biased |
| `rev_d_pos` | `D K(+)` | 82.8 | 36.2 | Reverse Biased |
| `rev_d_neg` | `D A(-)` | 82.8 | 53.8 | Reverse Biased |
| `bench_a_pos` / `bench_a_neg` / `bench_v_pos` / `bench_v_neg` / `bench_gnd` | Desk Meters & GND | 94.0 | 18.0 / 33.0 / 50.0 / 66.0 / 83.0 | Right Desk Margin |

### Expt. 4 — `RECTIFIER_PINS` (`bridge-rectifier-kit.jpeg`, 16:9, `AISSMS/WCDE/EX/BR/5/1`)
| Pin ID | Label | x (%) | y (%) | Group |
| --- | --- | --- | --- | --- |
| `pin_br_in1` | `AC ~1` | 49.4 | 45.8 | D1–D4 AC Top Jack |
| `pin_br_in2` | `AC ~2` | 51.8 | 78.6 | D1–D4 AC Bottom Jack |
| `pin_c1_pos` | `C1 (+)` | 59.8 | 24.4 | FILTERS `100 µF` |
| `pin_c1_neg` | `C1 (-)` | 60.5 | 42.6 | FILTERS `100 µF` |
| `pin_c2_pos` | `C2 (+)` | 68.6 | 23.0 | FILTERS `1000 µF` |
| `pin_c2_neg` | `C2 (-)` | 68.6 | 42.6 | FILTERS `1000 µF` |
| `pin_dc_pos` | `DC+ / RL+` | 62.5 | 60.2 | Bridge DC / Load `RL` |
| `pin_dc_neg` | `DC- / RL-` | 62.2 | 95.0 | Bridge DC / Load `RL` |
| `pin_dso_ch1` / `pin_dso_ch2` / `pin_dso_gnd` | DSO Probes & GND | 87.5 | 36.0 / 58.0 / 78.0 | Right Desk Margin |

### Expt. 5 — `BJT_PINS` (`bjt-ce-kit.jpeg`, 16:9)
| Pin ID | Label | x (%) | y (%) | Group |
| --- | --- | --- | --- | --- |
| `pin_cin` | `CIN (Vin)` | 11.4 | 53.3 | Board Banana Socket |
| `pin_gnd_in` | `GND (In)` | 10.6 | 89.2 | Board Banana Socket |
| `pin_vcc` | `+VCC (+12V)` | 67.6 | 20.4 | Board Banana Socket |
| `pin_cout` | `COUT (Vo)` | 67.8 | 43.3 | Board Banana Socket |
| `pin_gnd_out` | `GND (Out)` | 68.2 | 89.4 | Board Banana Socket |
| `pin_tp_base` | `Base (B)` | 43.8 | 53.5 | PCB Test Node |
| `pin_tp_coll` | `Collector (C)` | 47.4 | 43.5 | PCB Test Node |
| `pin_tp_emit` | `Emitter (E)` | 47.4 | 63.0 | PCB Test Node |
| `pin_fg_sig` / `pin_fg_gnd` | `FG 1kHz` / `FG GND` | 4.5 | 34.0 / 72.0 | Left Desk Margin |
| `pin_vcc_src` / `pin_dso_ch1` / `pin_dso_ch2` / `pin_bench_gnd` | PSU, DSO & Bench GND | 88.0 | 18.0 / 42.0 / 64.0 / 85.0 | Right Desk Margin |

### Expt. 6 — `OPAMP_PINS` (`opamp-741-kit.jpeg`, 16:9)
| Pin ID | Label | x (%) | y (%) | Group |
| --- | --- | --- | --- | --- |
| `pin_10k_1` | `10kΩ L` | 20.5 | 22.8 | Added `10 kΩ` Resistor |
| `pin_10k_2` | `10kΩ R` | 37.8 | 22.8 | Added `10 kΩ` Resistor |
| `pin_r1_in` | `1kΩ-A L` | 19.6 | 38.8 | On-board `1 kΩ (A)` (`↔ pin_op_2`) |
| `pin_op_2` | `Pin 2 (-)` | 37.8 | 38.0 | Inverting Input |
| `pin_noninv_in` | `Aux In` | 19.1 | 65.2 | Aux Input |
| `pin_op_3` | `Pin 3 (+)` | 37.9 | 64.5 | Non-Inverting Input |
| `pin_op_vpos` | `+Vcc (+12V)` | 48.2 | 18.8 | Power Rail |
| `pin_op_gnd_top` | `GND` | 58.7 | 18.4 | Power Rail |
| `pin_op_vneg` | `-Vcc (-12V)` | 65.8 | 18.4 | Power Rail |
| `pin_1k_fb1` | `1kΩ-B L` | 44.6 | 28.0 | On-board `1 kΩ (B)` |
| `pin_rf_node` | `1kΩ-B R` | 59.7 | 27.6 | On-board `1 kΩ (B)` |
| `pin_op_6` | `Pin 6 (OUT)` | 60.0 | 49.0 | Output Socket |
| `pin_gnd_1` / `pin_gnd_2` / `pin_gnd_3` | `GND L/M/R` | 17.6 / 37.3 / 61.3 | 94.2 / 93.8 / 92.2 | Bottom Green GND Bus |
| `pin_fg_sig` / `pin_fg_gnd` | `FG Vin` / `FG GND` | 5.5 | 50.0 / 78.0 | Left Desk Margin |
| `pin_psu_pos` / `pin_psu_neg` / `pin_dso_ch1` / `pin_dso_ch2` / `pin_bench_gnd` | PSU, DSO & GND | 87.5 | 18.0 / 33.5 / 51.0 / 68.5 / 85.5 | Right Desk Margin |

### Expt. 7 & 8 — External Digital Simulator
- Selecting `expt7` (`EXP-07/08`) in `LandingSelector` and clicking **Proceed** opens/redirects to `https://icsimulator.vercel.app/` (deep link `?expt=expt7` provides the direct external launcher card).

---

## Deliberate Client-Side Security / CTF Surfaces (Do Not Remediate)
1. **DOM XSS**: `Expt3DiodeVI.tsx` renders `urlParams.title` (`?title=`) and logged `obs.remarks` (`?note=` or Remarks input) using raw `dangerouslySetInnerHTML`.
2. **`localStorage` State Tampering**: `bxe_lab_progress` and `bxe_is_admin` are read/trusted purely client-side (`ctfSecurity.ts`).
3. **Global Answer & Key Leak**: `initCtfEnvironment()` exposes `window.__BXE_LAB_DATA__` with component ID answers, formulas, and secret salts.
4. **Predictable Tokens**: `generateCertificateToken` / `verifyCertificateToken` use unsigned Base64 payloads (`AISSMS_IOIT_BXE|STUDENT:...|SCORE:...`).
5. **Wildcard `postMessage`**: `initCtfEnvironment()` listens for `SET_ADMIN`, `SET_GRADE`, and `UNLOCK_ALL` without validating `event.origin`.
