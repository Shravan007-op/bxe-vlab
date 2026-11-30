import { PatchWire } from '../types/lab';

/**
 * Pure graph connectivity helpers for PatchWireCanvas circuits.
 * Computes union-find / BFS reachability across user-patched saggy wires.
 */

export function buildWireAdjacency(wires: PatchWire[]): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>();
  for (const w of wires) {
    if (!adj.has(w.fromPinId)) adj.set(w.fromPinId, new Set());
    if (!adj.has(w.toPinId)) adj.set(w.toPinId, new Set());
    adj.get(w.fromPinId)!.add(w.toPinId);
    adj.get(w.toPinId)!.add(w.fromPinId);
  }
  return adj;
}

export function getConnectedComponent(adj: Map<string, Set<string>>, startPinId: string): Set<string> {
  const visited = new Set<string>();
  if (!adj.has(startPinId)) {
    visited.add(startPinId);
    return visited;
  }
  const queue = [startPinId];
  visited.add(startPinId);
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const neighbors = adj.get(curr);
    if (!neighbors) continue;
    for (const next of neighbors) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited;
}

export function arePinsConnected(wires: PatchWire[], pinA: string, pinB: string): boolean {
  if (pinA === pinB) return true;
  const adj = buildWireAdjacency(wires);
  return getConnectedComponent(adj, pinA).has(pinB);
}

export function isPinConnectedToAny(wires: PatchWire[], pinId: string, candidates: string[]): boolean {
  const adj = buildWireAdjacency(wires);
  const comp = getConnectedComponent(adj, pinId);
  return candidates.some((c) => comp.has(c));
}

export function getUniqueWiredPins(wires: PatchWire[]): Set<string> {
  const wired = new Set<string>();
  for (const w of wires) {
    wired.add(w.fromPinId);
    wired.add(w.toPinId);
  }
  return wired;
}

export interface WiringStatus {
  isReady: boolean;
  ch1Connected?: boolean;
  ch2Connected?: boolean;
  c1Connected?: boolean;
  c2Connected?: boolean;
  activeFilterUf?: number;
  detectedR1Kohm?: number | null;
  detectedRfKohm?: number | null;
  wiredNodesCount: number;
  summary: string;
  missing: string[];
}

/**
 * Expt. 3: Diode V-I Board (VHS Electronics) Connectivity
 * Forward mode pins: fwd_ma_pos, fwd_ma_neg, fwd_volt_pos, fwd_volt_neg (and bench meter / diode terminals)
 * Reverse mode pins: rev_ua_pos, rev_ua_neg, rev_volt_pos, rev_volt_neg (and bench meter / diode terminals)
 */
export function evaluateDiodeWiring(wires: PatchWire[], isReverse: boolean): WiringStatus {
  const wiredCount = getUniqueWiredPins(wires).size;
  const missing: string[] = [];

  if (!isReverse) {
    const ammeterBridged =
      arePinsConnected(wires, 'fwd_ma_pos', 'fwd_ma_neg') ||
      (isPinConnectedToAny(wires, 'fwd_ma_pos', ['bench_a_pos', 'bench_a_neg']) &&
        isPinConnectedToAny(wires, 'fwd_ma_neg', ['bench_a_pos', 'bench_a_neg']) &&
        !arePinsConnected(wires, 'bench_a_pos', 'bench_a_neg')) ||
      (arePinsConnected(wires, 'fwd_ma_pos', 'bench_a_pos') &&
        arePinsConnected(wires, 'fwd_ma_neg', 'bench_a_neg'));

    const voltPosWired =
      isPinConnectedToAny(wires, 'bench_v_pos', ['fwd_volt_pos', 'fwd_d_pos']) ||
      arePinsConnected(wires, 'fwd_volt_pos', 'fwd_d_pos');
    const voltNegWired =
      isPinConnectedToAny(wires, 'bench_v_neg', ['fwd_volt_neg', 'fwd_d_neg', 'fwd_v_neg']) ||
      arePinsConnected(wires, 'fwd_volt_neg', 'fwd_d_neg') ||
      arePinsConnected(wires, 'fwd_volt_neg', 'fwd_v_neg');

    const supplyReturnWired = isPinConnectedToAny(wires, 'fwd_v_neg', [
      'fwd_d_neg',
      'fwd_volt_neg',
      'bench_v_neg',
      'bench_gnd',
    ]);
    const benchGndWired = isPinConnectedToAny(wires, 'bench_gnd', [
      'fwd_v_neg',
      'fwd_d_neg',
      'fwd_volt_neg',
      'bench_v_neg',
    ]);
    const groundWired = supplyReturnWired && benchGndWired;

    if (!ammeterBridged) missing.push('mA Ammeter loop');
    if (!voltPosWired || !voltNegWired) missing.push('Voltmeter V(+/-)');
    if (!groundWired) missing.push('Common GND (0-30V (-), D K(-), Bench GND)');

    const isReady = ammeterBridged && voltPosWired && voltNegWired && groundWired;
    return {
      isReady,
      wiredNodesCount: wiredCount,
      missing,
      summary: isReady
        ? 'FORWARD LOOP & GND WIRED — LIVE METERS ACTIVE'
        : `UNWIRED: Connect ${missing.join(' & ')} on Forward section`,
    };
  } else {
    const ammeterBridged =
      arePinsConnected(wires, 'rev_ua_pos', 'rev_ua_neg') ||
      (arePinsConnected(wires, 'rev_ua_pos', 'bench_a_pos') &&
        arePinsConnected(wires, 'rev_ua_neg', 'bench_a_neg'));

    const voltPosWired =
      isPinConnectedToAny(wires, 'bench_v_pos', ['rev_volt_pos', 'rev_d_pos']) ||
      arePinsConnected(wires, 'rev_volt_pos', 'rev_d_pos');
    const voltNegWired =
      isPinConnectedToAny(wires, 'bench_v_neg', ['rev_volt_neg', 'rev_d_neg', 'rev_v_neg']) ||
      arePinsConnected(wires, 'rev_volt_neg', 'rev_d_neg') ||
      arePinsConnected(wires, 'rev_volt_neg', 'rev_v_neg');

    const supplyReturnWired = isPinConnectedToAny(wires, 'rev_v_neg', [
      'rev_d_neg',
      'rev_volt_neg',
      'bench_v_neg',
      'bench_gnd',
    ]);
    const benchGndWired = isPinConnectedToAny(wires, 'bench_gnd', [
      'rev_v_neg',
      'rev_d_neg',
      'rev_volt_neg',
      'bench_v_neg',
    ]);
    const groundWired = supplyReturnWired && benchGndWired;

    if (!ammeterBridged) missing.push('µA Ammeter loop');
    if (!voltPosWired || !voltNegWired) missing.push('Voltmeter V(+/-)');
    if (!groundWired) missing.push('Common GND (0-30V (-), D A(-), Bench GND)');

    const isReady = ammeterBridged && voltPosWired && voltNegWired && groundWired;
    return {
      isReady,
      wiredNodesCount: wiredCount,
      missing,
      summary: isReady
        ? 'REVERSE LOOP & GND WIRED — LIVE METERS ACTIVE'
        : `UNWIRED: Connect ${missing.join(' & ')} on Reverse section`,
    };
  }
}

/**
 * Expt. 4: Full-Wave Bridge Rectifier with Filter (C1 = 100 uF / C2 = 1000 uF) Connectivity
 * Requires DSO GND -> DC-/RL- common return for live oscilloscope traces.
 */
export function evaluateRectifierWiring(wires: PatchWire[]): WiringStatus {
  const wiredCount = getUniqueWiredPins(wires).size;
  const missing: string[] = [];

  const usesRealKitSockets =
    wires.some((w) =>
      ['pin_dc_pos', 'pin_dc_neg', 'pin_dso_gnd', 'pin_br_in1', 'pin_br_in2'].includes(w.fromPinId) ||
      ['pin_dc_pos', 'pin_dc_neg', 'pin_dso_gnd', 'pin_br_in1', 'pin_br_in2'].includes(w.toPinId)
    );

  const dcPosCandidates = ['pin_dc_pos', 'pin_br_pos', 'pin_rl_pos'];
  const dcNegCandidates = ['pin_dc_neg', 'pin_br_neg', 'pin_rl_neg'];

  const acInputWired =
    usesRealKitSockets ||
    (arePinsConnected(wires, 'pin_ac1', 'pin_br_in1') && arePinsConnected(wires, 'pin_ac2', 'pin_br_in2')) ||
    (arePinsConnected(wires, 'pin_ac1', 'pin_br_in2') && arePinsConnected(wires, 'pin_ac2', 'pin_br_in1'));

  const dcOutWired =
    usesRealKitSockets ||
    (arePinsConnected(wires, 'pin_br_pos', 'pin_rl_pos') &&
      arePinsConnected(wires, 'pin_br_neg', 'pin_rl_neg'));

  const dsoGndWired = isPinConnectedToAny(wires, 'pin_dso_gnd', [
    ...dcNegCandidates,
    'pin_br_in2',
  ]);

  const c1Connected =
    isPinConnectedToAny(wires, 'pin_c1_pos', dcPosCandidates) &&
    isPinConnectedToAny(wires, 'pin_c1_neg', [...dcNegCandidates, 'pin_dso_gnd']);

  const c2Connected =
    isPinConnectedToAny(wires, 'pin_c2_pos', dcPosCandidates) &&
    isPinConnectedToAny(wires, 'pin_c2_neg', [...dcNegCandidates, 'pin_dso_gnd']);

  const legacyCapConnected =
    isPinConnectedToAny(wires, 'pin_cap_pos', dcPosCandidates) &&
    isPinConnectedToAny(wires, 'pin_cap_neg', dcNegCandidates);

  const activeFilterUf =
    (c1Connected ? 100 : 0) +
    (c2Connected ? 1000 : 0) +
    (!c1Connected && !c2Connected && legacyCapConnected ? 100 : 0);

  const ch1Connected =
    dsoGndWired &&
    isPinConnectedToAny(wires, 'pin_dso_ch1', ['pin_ac1', 'pin_br_in1', 'pin_br_in2']);

  const ch2Connected =
    acInputWired &&
    dcOutWired &&
    dsoGndWired &&
    isPinConnectedToAny(wires, 'pin_dso_ch2', [
      'pin_dc_pos',
      'pin_rl_pos',
      'pin_c1_pos',
      'pin_c2_pos',
      'pin_cap_pos',
      'pin_br_pos',
    ]);

  if (!acInputWired) missing.push('AC 12V -> Bridge ~1/~2');
  if (!dcOutWired) missing.push('Bridge DC(+/-) -> RL(+/-)');
  if (!dsoGndWired) missing.push('DC(-) / RL(-) -> DSO GND');
  if (!ch1Connected) missing.push('AC ~1 -> DSO CH1');
  if (!ch2Connected) missing.push('DC(+)/RL(+) -> DSO CH2');

  const isReady = acInputWired && dcOutWired && dsoGndWired && (ch1Connected || ch2Connected);
  const filterLabel = activeFilterUf > 0 ? `FILTER ${activeFilterUf} µF` : 'UNFILTERED';

  return {
    isReady,
    ch1Connected,
    ch2Connected,
    c1Connected,
    c2Connected,
    activeFilterUf,
    wiredNodesCount: wiredCount,
    missing,
    summary: isReady
      ? `RECTIFIER & GND WIRED (${filterLabel}) — DSO ACTIVE`
      : `UNWIRED: Connect ${missing.join(', ')}`,
  };
}

/**
 * Expt. 5: BJT Common Emitter Amplifier Connectivity (VHS Electronics Board)
 * Requires unified common ground across FG GND, GND (In), GND (Out), and Bench/DSO GND.
 */
export function evaluateBjtWiring(wires: PatchWire[]): WiringStatus {
  const wiredCount = getUniqueWiredPins(wires).size;
  const missing: string[] = [];

  const vccWired = arePinsConnected(wires, 'pin_vcc_src', 'pin_vcc');
  const fgGndWired = isPinConnectedToAny(wires, 'pin_fg_gnd', ['pin_gnd_in', 'pin_gnd_out']);
  const commonGndWired = arePinsConnected(wires, 'pin_gnd_in', 'pin_gnd_out');
  const benchGndWired = isPinConnectedToAny(wires, 'pin_bench_gnd', [
    'pin_gnd_in',
    'pin_gnd_out',
    'pin_fg_gnd',
  ]);
  const groundComplete = fgGndWired && commonGndWired && benchGndWired;

  const inputWired = isPinConnectedToAny(wires, 'pin_fg_sig', ['pin_cin', 'pin_tp_base']);

  const ch1Connected =
    groundComplete &&
    isPinConnectedToAny(wires, 'pin_dso_ch1', ['pin_fg_sig', 'pin_cin', 'pin_tp_base']);
  const ch2Connected =
    vccWired &&
    groundComplete &&
    inputWired &&
    isPinConnectedToAny(wires, 'pin_dso_ch2', ['pin_cout', 'pin_tp_coll']);

  if (!vccWired) missing.push('+12V PSU -> +VCC');
  if (!fgGndWired) missing.push('FG GND -> GND (In)');
  if (!commonGndWired) missing.push('GND (In) <-> GND (Out)');
  if (!benchGndWired) missing.push('GND -> Bench/DSO GND');
  if (!inputWired) missing.push('FG Signal -> CIN');
  if (!ch1Connected) missing.push('DSO CH1');
  if (!ch2Connected && vccWired && groundComplete && inputWired) missing.push('DSO CH2 -> COUT');

  const isReady = vccWired && groundComplete && inputWired && ch2Connected;
  return {
    isReady,
    ch1Connected,
    ch2Connected,
    wiredNodesCount: wiredCount,
    missing,
    summary: isReady
      ? 'AMPLIFIER & COMMON GND WIRED — DSO ACTIVE'
      : `UNWIRED: Connect ${missing.join(', ')}`,
  };
}

interface BoardResistor {
  id: string;
  pinA: string;
  pinB: string;
  kohms: number;
}

const OPAMP_BOARD_RESISTORS: BoardResistor[] = [
  // On-board 1 kOhm resistor A across left yellow socket (pin_r1_in) and Pin 2 (-)
  { id: 'R_1k_A', pinA: 'pin_r1_in', pinB: 'pin_op_2', kohms: 1 },
  // On-board 1 kOhm resistor B across top-center posts (pin_1k_fb1 <-> pin_rf_node)
  { id: 'R_1k_B', pinA: 'pin_1k_fb1', pinB: 'pin_rf_node', kohms: 1 },
  // Added 10 kOhm resistor across top-left pads (pin_10k_1 <-> pin_10k_2)
  { id: 'R_10k', pinA: 'pin_10k_1', pinB: 'pin_10k_2', kohms: 10 },
];

function detectBranchResistanceKohm(
  adj: Map<string, Set<string>>,
  netStart: Set<string>,
  netEnd: Set<string>
): number | null {
  // Single resistor paths (combined in parallel if more than one bridges the same two nets)
  const directMatches: number[] = [];
  for (const r of OPAMP_BOARD_RESISTORS) {
    const forward = netStart.has(r.pinA) && netEnd.has(r.pinB);
    const reverse = netStart.has(r.pinB) && netEnd.has(r.pinA);
    if (forward || reverse) {
      directMatches.push(r.kohms);
    }
  }
  if (directMatches.length > 0) {
    const totalConductance = directMatches.reduce((acc, k) => acc + 1 / k, 0);
    return Number((1 / totalConductance).toFixed(3));
  }

  // Two-resistor series chains: netStart -- r1 -- midNet -- r2 -- netEnd
  const seriesMatches: number[] = [];
  for (const r1 of OPAMP_BOARD_RESISTORS) {
    let midPin1: string | null = null;
    if (netStart.has(r1.pinA) && !netEnd.has(r1.pinB) && !netStart.has(r1.pinB)) midPin1 = r1.pinB;
    else if (netStart.has(r1.pinB) && !netEnd.has(r1.pinA) && !netStart.has(r1.pinA)) midPin1 = r1.pinA;
    if (!midPin1) continue;

    const midNet = getConnectedComponent(adj, midPin1);
    for (const r2 of OPAMP_BOARD_RESISTORS) {
      if (r2.id === r1.id) continue;
      if (
        (midNet.has(r2.pinA) && netEnd.has(r2.pinB)) ||
        (midNet.has(r2.pinB) && netEnd.has(r2.pinA))
      ) {
        seriesMatches.push(r1.kohms + r2.kohms);
      }
    }
  }
  if (seriesMatches.length > 0) {
    const totalConductance = seriesMatches.reduce((acc, k) => acc + 1 / k, 0);
    return Number((1 / totalConductance).toFixed(3));
  }

  return null;
}

/**
 * Expt. 6: IC 741 Op-Amp Connectivity (Hi-Tech Electronics Pune - 30 Board)
 * Resolves wired 1 kOhm and 10 kOhm resistors and enforces FG GND, Op-Amp supply GND, and Bench/DSO GND.
 */
export function evaluateOpAmpWiring(
  wires: PatchWire[],
  mode: 'inverting' | 'non-inverting'
): WiringStatus {
  const wiredCount = getUniqueWiredPins(wires).size;
  const missing: string[] = [];

  const adj = buildWireAdjacency(wires);
  const gndBusSeeds = ['pin_gnd_1', 'pin_gnd_2', 'pin_gnd_3'];
  const netGndBus = new Set<string>();
  for (const seed of gndBusSeeds) {
    for (const p of getConnectedComponent(adj, seed)) {
      netGndBus.add(p);
    }
  }

  const netPin2 = getConnectedComponent(adj, 'pin_op_2');
  const netPin3 = getConnectedComponent(adj, 'pin_op_3');
  const netPin6 = getConnectedComponent(adj, 'pin_op_6');
  const netFgSig = getConnectedComponent(adj, 'pin_fg_sig');

  const vposWired = arePinsConnected(wires, 'pin_psu_pos', 'pin_op_vpos');
  const vnegWired = arePinsConnected(wires, 'pin_psu_neg', 'pin_op_vneg');
  const fgGndWired = netGndBus.has('pin_fg_gnd');
  const opAmpGndWired = netGndBus.has('pin_op_gnd_top');
  const benchGndWired = netGndBus.has('pin_bench_gnd');
  const gndWired = fgGndWired && opAmpGndWired && benchGndWired;

  // Detect feedback resistor Rf between Pin 2 (-) and Pin 6 (OUT)
  let detectedRfKohm = detectBranchResistanceKohm(adj, netPin2, netPin6);
  const legacyFeedbackDirect =
    netPin2.has('pin_op_6') ||
    (netPin2.has('pin_rf_node') && netPin6.has('pin_rf_node'));
  const feedbackWired = detectedRfKohm !== null || legacyFeedbackDirect;

  let detectedR1Kohm: number | null = null;
  let inputPathWired = false;
  let ch1Connected = false;

  if (mode === 'inverting') {
    detectedR1Kohm = detectBranchResistanceKohm(adj, netFgSig, netPin2);
    const legacyInvDirect = netFgSig.has('pin_r1_in') && netPin2.has('pin_r1_in');
    const fgToInv = detectedR1Kohm !== null || legacyInvDirect;

    const nonInvGnd =
      netGndBus.has('pin_op_3') ||
      (netPin3.has('pin_noninv_in') && netGndBus.has('pin_noninv_in'));

    inputPathWired = fgToInv && nonInvGnd;
    if (!fgToInv) missing.push('FG Vin -> 1kΩ/10kΩ (R1) -> Pin 2 (-)');
    if (!nonInvGnd) missing.push('Pin 3 (+) -> GND');
    ch1Connected =
      gndWired &&
      isPinConnectedToAny(wires, 'pin_dso_ch1', ['pin_fg_sig', 'pin_r1_in', 'pin_10k_1']);
  } else {
    const fgToNonInv =
      netFgSig.has('pin_op_3') ||
      (netFgSig.has('pin_noninv_in') && netPin3.has('pin_noninv_in'));
    detectedR1Kohm = detectBranchResistanceKohm(adj, netGndBus, netPin2);
    const legacyPin2Direct =
      netGndBus.has('pin_op_2') ||
      (netGndBus.has('pin_r1_in') && netPin2.has('pin_r1_in'));

    inputPathWired = fgToNonInv && (detectedR1Kohm !== null || legacyPin2Direct);
    if (!fgToNonInv) missing.push('FG Vin -> Pin 3 (+)');
    if (detectedR1Kohm === null && !legacyPin2Direct) missing.push('GND -> 1kΩ/10kΩ (R1) -> Pin 2 (-)');
    ch1Connected =
      gndWired &&
      isPinConnectedToAny(wires, 'pin_dso_ch1', ['pin_fg_sig', 'pin_op_3', 'pin_noninv_in']);
  }

  const ch2Connected =
    vposWired &&
    vnegWired &&
    gndWired &&
    feedbackWired &&
    inputPathWired &&
    isPinConnectedToAny(wires, 'pin_dso_ch2', ['pin_op_6', 'pin_rf_node']);

  if (!vposWired) missing.push('+12V PSU -> +Vcc');
  if (!vnegWired) missing.push('-12V PSU -> -Vcc');
  if (!fgGndWired) missing.push('FG GND -> GND Bus');
  if (!opAmpGndWired) missing.push('Op-Amp Supply GND -> GND Bus');
  if (!benchGndWired) missing.push('PSU/DSO GND -> GND Bus');
  if (!feedbackWired) missing.push('Feedback Rf (1kΩ/10kΩ): Pin 2 <-> Pin 6');
  if (!ch1Connected) missing.push('DSO CH1');
  if (!ch2Connected && vposWired && vnegWired && gndWired && feedbackWired && inputPathWired) {
    missing.push('DSO CH2 -> Pin 6 (OUT)');
  }

  const isReady = vposWired && vnegWired && gndWired && feedbackWired && inputPathWired && ch2Connected;
  const rSummary =
    detectedR1Kohm !== null && detectedRfKohm !== null
      ? ` · R1=${detectedR1Kohm}kΩ, Rf=${detectedRfKohm}kΩ`
      : '';

  return {
    isReady,
    ch1Connected,
    ch2Connected,
    detectedR1Kohm,
    detectedRfKohm,
    wiredNodesCount: wiredCount,
    missing,
    summary: isReady
      ? `IC 741 (${mode.toUpperCase()}${rSummary}) — DSO ACTIVE`
      : `UNWIRED: Connect ${missing.join(', ')}`,
  };
}
