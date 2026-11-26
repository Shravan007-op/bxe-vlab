import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateResistance,
  formatResistance,
  verifyResistorAnswer,
  DIGIT_BANDS,
  MULTIPLIER_BANDS,
  TOLERANCE_BANDS,
} from './resistorPhysics';

import {
  solveDiodeCircuit,
  estimateCutInVoltage,
  DIODE_PARAMS,
} from './diodePhysics';

import {
  calculateBridgeRectifier,
  calculateBjtCeAmplifier,
  calculateOpAmp741,
} from './analogPhysics';

import {
  generateCertificateToken,
  verifyCertificateToken,
} from './ctfSecurity';

// --- Resistor Physics Tests ---
test('resistor calculation: 4.7k Ohm 5% (Yellow, Violet, Red, Gold)', () => {
  const yellow = DIGIT_BANDS.find(b => b.name === 'Yellow')!;
  const violet = DIGIT_BANDS.find(b => b.name === 'Violet')!;
  const redMult = MULTIPLIER_BANDS.find(b => b.name === 'Red')!;
  const gold = TOLERANCE_BANDS.find(b => b.name === 'Gold')!;

  const result = calculateResistance({
    band1: yellow,
    band2: violet,
    band3: redMult,
    band4: gold,
  });

  assert.equal(result.nominalOhms, 4700);
  assert.equal(result.tolerancePercent, 5);
  assert.equal(result.minOhms, 4700 * 0.95);
  assert.equal(result.maxOhms, 4700 * 1.05);
  assert.equal(formatResistance(4700, 5), '4.7 kΩ ± 5%');

  const check = verifyResistorAnswer(
    { band1: yellow, band2: violet, band3: redMult, band4: gold },
    4700,
    5
  );
  assert.equal(check.correct, true);
});

test('resistor calculation: 220 Ohm 10% (Red, Red, Brown, Silver)', () => {
  const red = DIGIT_BANDS.find(b => b.name === 'Red')!;
  const brownMult = MULTIPLIER_BANDS.find(b => b.name === 'Brown')!;
  const silver = TOLERANCE_BANDS.find(b => b.name === 'Silver')!;

  const result = calculateResistance({
    band1: red,
    band2: red,
    band3: brownMult,
    band4: silver,
  });

  assert.equal(result.nominalOhms, 220);
  assert.equal(result.tolerancePercent, 10);
  assert.equal(formatResistance(220), '220 Ω');
});

// --- Diode V-I Physics Tests ---
test('diode Shockley model: forward bias cut-in and linear conduction', () => {
  // At Vin = 0V: zero current
  const pt0 = solveDiodeCircuit(0, false);
  assert.equal(pt0.vd, 0);
  assert.equal(pt0.id_ma, 0);
  assert.equal(pt0.state, 'cutoff');

  // At Vin = 1.0V: diode is conducting, Vd around 0.60 - 0.72V, Id around 0.25 - 0.40 mA
  const pt1 = solveDiodeCircuit(1.0, false);
  assert.ok(pt1.vd > 0.60 && pt1.vd < 0.75, `Vd should be ~0.66V, got ${pt1.vd}`);
  assert.ok(pt1.id_ma > 0.25 && pt1.id_ma < 0.40, `Id should be ~0.34mA, got ${pt1.id_ma}`);
  assert.ok(pt1.state === 'knee' || pt1.state === 'conducting');

  // At Vin = 5.0V: diode is fully conducting
  const pt5 = solveDiodeCircuit(5.0, false);
  assert.equal(pt5.state, 'conducting');

  // At Vin = 10.0V: Vd stays clamped around ~0.75 - 0.82V, Id rises to ~9.2 mA
  const pt10 = solveDiodeCircuit(10.0, false);
  assert.ok(pt10.vd >= 0.70 && pt10.vd <= 0.85, `Vd should clamp around 0.8V, got ${pt10.vd}`);
  assert.ok(pt10.id_ma >= 9.0 && pt10.id_ma <= 9.5, `Id should be ~9.2mA, got ${pt10.id_ma}`);

  // Cut-in voltage estimator
  const cutIn = estimateCutInVoltage([
    { vd: 0.65, id_ma: 0.1 },
    { vd: 0.70, id_ma: 1.0 },
    { vd: 0.75, id_ma: 4.0 },
  ]);
  assert.ok(cutIn >= 0.60 && cutIn <= 0.72, `Estimated cut-in should be ~0.65V, got ${cutIn}`);
});

test('diode Shockley model: reverse bias leakage and breakdown', () => {
  // At Vin = -5V: small microampere leakage
  const ptRev5 = solveDiodeCircuit(-5.0, true);
  assert.equal(ptRev5.mode, 'Reverse');
  assert.equal(ptRev5.state, 'reverse_leakage');

  // At Vin = -30V (exceeds 28V breakdown): avalanche breakdown occurs
  const ptRev30 = solveDiodeCircuit(-30.0, true);
  assert.equal(ptRev30.state, 'breakdown');
  assert.ok(Math.abs(ptRev30.id_ma) > 1.0, 'Breakdown current should rise significantly');
});

test('diode Shockley model: 30V forward numerical stability and reverse leakage uA', () => {
  // Forward up to 30V without exp() overflow; Id ~ (30 - Vd) / 1kOhm ~ 29.15 mA
  const pt30 = solveDiodeCircuit(30.0, false);
  assert.equal(pt30.state, 'conducting');
  assert.ok(Number.isFinite(pt30.vd) && Number.isFinite(pt30.id_ma));
  assert.ok(pt30.vd > 0.78 && pt30.vd < 0.92, `Vd at 30V should be ~0.83-0.86V, got ${pt30.vd}`);
  assert.ok(pt30.id_ma > 28.8 && pt30.id_ma < 29.3, `Id at 30V should be ~29.1mA, got ${pt30.id_ma}`);
  assert.ok(Math.abs(pt30.vd + (pt30.id_ma / 1000) * DIODE_PARAMS.rs - 30.0) < 0.05, 'KVL loop must balance at 30V');

  // Reverse bias 10V leakage in microamperes (< 1 uA)
  const ptRev10 = solveDiodeCircuit(-10.0, true);
  assert.equal(ptRev10.mode, 'Reverse');
  assert.equal(ptRev10.state, 'reverse_leakage');
  assert.ok(Math.abs(ptRev10.id_ma) < 0.01, `Reverse leakage should stay in uA (<0.01mA), got ${ptRev10.id_ma}`);
});

// --- Analog Circuits Physics Tests ---
test('full-wave bridge rectifier: frequency doubling, diode drop, steady-state ripple & IL', () => {
  const resultUnfiltered = calculateBridgeRectifier(12, 0, 1000, 50, 50);
  assert.equal(resultUnfiltered.outputFrequencyHz, 100); // 2 * 50Hz = 100Hz
  assert.ok(
    resultUnfiltered.peakOutputV < resultUnfiltered.peakInputV,
    'Output peak must be reduced by 2-diode drop'
  );
  assert.ok(
    Math.abs(resultUnfiltered.peakInputV - resultUnfiltered.peakOutputV - 1.4) < 0.2,
    '2-diode drop should be approximately 1.4V'
  );
  assert.ok(resultUnfiltered.loadCurrentMa > 9 && resultUnfiltered.loadCurrentMa < 11);
  assert.equal(resultUnfiltered.dsoOutputVpp, resultUnfiltered.peakOutputV);

  // C1 = 100 uF filter: Delta_Vr ~ Idc / (2 * 50 * 100e-6) ~ 1.48V, steady-state waveform stays well above 0V
  const resultC1 = calculateBridgeRectifier(12, 100, 1000, 50, 100);
  assert.ok(resultC1.rippleFactor < resultUnfiltered.rippleFactor, 'Filter cap must lower ripple factor');
  assert.ok(resultC1.dcVoltageV > resultUnfiltered.dcVoltageV, 'Filter cap must raise Vdc');
  assert.ok(Math.min(...resultC1.outputWaveform) > 12.0, 'Steady-state filtered waveform must not dip to 0V');
  assert.ok(resultC1.rippleVoltageVpp > 1.2 && resultC1.rippleVoltageVpp < 1.8);
  assert.equal(resultC1.dsoOutputVpp, resultC1.rippleVoltageVpp);

  // C2 = 1000 uF and C1+C2 = 1100 uF smooth ripple ~10x further
  const resultC2 = calculateBridgeRectifier(12, 1000, 1000, 50, 100);
  const resultC1C2 = calculateBridgeRectifier(12, 1100, 1000, 50, 100);
  assert.ok(resultC2.rippleVoltageVpp < 0.25 && resultC2.rippleVoltageVpp > 0.08);
  assert.ok(resultC1C2.rippleVoltageVpp <= resultC2.rippleVoltageVpp);
  assert.ok(resultC2.loadCurrentMa > 14.5 && resultC2.loadCurrentMa < 16.0);
});

test('BJT Common Emitter amplifier: 180 deg phase shift, bypass vs unbypassed gain, load current & clipping', () => {
  // Small signal unbypassed vs bypassed: bypassed gain must exceed unbypassed gain
  const unbypassed = calculateBjtCeAmplifier(20, 4.7, 470, false, 12, 100);
  const bypassed = calculateBjtCeAmplifier(20, 4.7, 470, true, 12, 100);
  assert.equal(unbypassed.phaseShiftDeg, 180);
  assert.equal(unbypassed.isClippingTop, false);
  assert.equal(unbypassed.isClippingBottom, false);
  assert.ok(bypassed.theoreticalGain > unbypassed.theoreticalGain * 10);
  assert.ok(unbypassed.outputVpp > unbypassed.inputVpp);
  assert.ok(unbypassed.loadCurrentMaRms > 0);
  assert.ok(unbypassed.icqMa > 0.8 && unbypassed.icqMa < 2.0);

  // Overdriven unbypassed (1000 mV peak) & bypassed (100 mV peak): should clip at rails
  const largeUnbypassed = calculateBjtCeAmplifier(1000, 4.7, 470, false, 12, 100);
  const largeBypassed = calculateBjtCeAmplifier(100, 4.7, 470, true, 12, 100);
  assert.ok(
    largeUnbypassed.isClippingTop || largeUnbypassed.isClippingBottom,
    '1V peak unbypassed input should induce rail clipping'
  );
  assert.ok(
    largeBypassed.isClippingTop || largeBypassed.isClippingBottom,
    '100mV peak bypassed input should saturate/clip at power rails'
  );
});

test('IC 741 Op-Amp: 1k/10k pairings, KCL currents, phase and rail saturation', () => {
  // Inverting 1k / 10k: Av = -10, phase = 180 deg, Iin = If = 0.5mA peak at Vin=0.5V
  const inv10x = calculateOpAmp741('inverting', 0.5, 10, 1, 12, 100);
  assert.equal(inv10x.theoreticalGain, -10);
  assert.equal(inv10x.actualGain, -10);
  assert.equal(inv10x.phaseShiftDeg, 180);
  assert.equal(inv10x.isSaturated, false);
  assert.ok(Math.abs(inv10x.inputCurrentMaPeak - 0.5) < 0.01);
  assert.ok(Math.abs(inv10x.feedbackCurrentMaPeak - 0.5) < 0.01);

  // Inverting 10k / 1k: Av = -0.1, Iin = If = 0.2V / 10k = 0.02 mA
  const invAtten = calculateOpAmp741('inverting', 2.0, 1, 10, 12, 100);
  assert.equal(invAtten.theoreticalGain, -0.1);
  assert.equal(invAtten.actualGain, -0.1);
  assert.ok(Math.abs(invAtten.inputCurrentMaPeak - 0.2) < 0.01);
  assert.ok(Math.abs(invAtten.feedbackCurrentMaPeak - 0.2) < 0.01);

  // Non-Inverting 1k / 10k: Av = +11, phase = 0 deg, negligible Pin 3 current, Idiv = Vout/(1+10)
  const nonInv11x = calculateOpAmp741('non-inverting', 0.5, 10, 1, 12, 100);
  assert.equal(nonInv11x.theoreticalGain, 11);
  assert.equal(nonInv11x.phaseShiftDeg, 0);
  assert.equal(nonInv11x.isSaturated, false);
  assert.ok(nonInv11x.inputCurrentMaPeak < 0.001);
  assert.ok(Math.abs(nonInv11x.feedbackCurrentMaPeak - 0.5) < 0.01);

  // Overdriven Op-Amp: saturation clipping at ±10.5V & KCL continuity (Iin == If in inverting)
  const saturatedInv = calculateOpAmp741('inverting', 2.5, 10, 1, 12, 100);
  assert.equal(saturatedInv.isSaturated, true);
  assert.equal(saturatedInv.outputVpp, 21);
  assert.ok(Math.abs(saturatedInv.inputCurrentMaPeak - saturatedInv.feedbackCurrentMaPeak) < 0.002);
});

test('IC 741 Op-Amp DC input mode: flat steady traces, signed polarity & rail clamping', () => {
  // Inverting DC: Vin = +0.5V, R1 = 1k, Rf = 10k -> Vout = -5.0V, Av = -10
  const dcInv = calculateOpAmp741('inverting', 0.5, 10, 1, 12, 50, 'DC');
  assert.equal(dcInv.inputType, 'DC');
  assert.equal(dcInv.dcInputV, 0.5);
  assert.equal(dcInv.dcOutputV, -5.0);
  assert.equal(dcInv.actualGain, -10);
  assert.equal(dcInv.isSaturated, false);
  assert.ok(dcInv.inputWaveform.every((v) => v === 0.5));
  assert.ok(dcInv.outputWaveform.every((v) => v === -5.0));

  // Negative DC input in Inverting mode -> positive output (+2.0V * -1 = +2.0V for 1k/1k, or -0.5V * -10 = +5.0V)
  const dcNegInv = calculateOpAmp741('inverting', -0.5, 10, 1, 12, 50, 'DC');
  assert.equal(dcNegInv.dcOutputV, 5.0);
  assert.equal(dcNegInv.actualGain, -10);

  // Saturated DC Non-Inverting: Vin = +1.5V, 1k/10k -> raw +16.5V clamped to +10.5V
  const dcSatNonInv = calculateOpAmp741('non-inverting', 1.5, 10, 1, 12, 50, 'DC');
  assert.equal(dcSatNonInv.isSaturated, true);
  assert.equal(dcSatNonInv.dcOutputV, 10.5);
  assert.equal(dcSatNonInv.actualGain, 7);
});

// --- CTF Security Layer Tests ---
test('CTF predictable token generation and validation', () => {
  const token = generateCertificateToken('2026-IOIT-042', 95);
  const verified = verifyCertificateToken(token);

  assert.equal(verified.valid, true);
  assert.equal(verified.studentId, '2026-IOIT-042');
  assert.equal(verified.score, 95);

  const invalid = verifyCertificateToken('InvalidMalformedToken!');
  assert.equal(invalid.valid, false);
});

// --- Circuit Wiring Connectivity Evaluators ---
import {
  arePinsConnected,
  evaluateDiodeWiring,
  evaluateRectifierWiring,
  evaluateBjtWiring,
  evaluateOpAmpWiring,
} from './circuitConnectivity';

test('circuit connectivity: transitive multi-hop patch cord detection', () => {
  const wires = [
    { id: 'w1', fromPinId: 'a', toPinId: 'b', color: '#dc2626' },
    { id: 'w2', fromPinId: 'b', toPinId: 'c', color: '#2563eb' },
  ];
  assert.equal(arePinsConnected(wires, 'a', 'c'), true);
  assert.equal(arePinsConnected(wires, 'a', 'd'), false);
});

test('circuit connectivity: all experiment evaluators start unwired (isReady = false)', () => {
  assert.equal(evaluateDiodeWiring([], false).isReady, false);
  assert.equal(evaluateDiodeWiring([], true).isReady, false);
  assert.equal(evaluateRectifierWiring([]).isReady, false);
  assert.equal(evaluateBjtWiring([]).isReady, false);
  assert.equal(evaluateOpAmpWiring([], 'inverting').isReady, false);
  assert.equal(evaluateOpAmpWiring([], 'non-inverting').isReady, false);
});

test('circuit connectivity: Diode Forward & Reverse valid patching activates meters', () => {
  const fwdWires = [
    { id: '1', fromPinId: 'fwd_ma_pos', toPinId: 'bench_a_pos', color: '#dc2626' },
    { id: '2', fromPinId: 'fwd_ma_neg', toPinId: 'bench_a_neg', color: '#18181b' },
    { id: '3', fromPinId: 'fwd_volt_pos', toPinId: 'bench_v_pos', color: '#ca8a04' },
    { id: '4', fromPinId: 'fwd_volt_neg', toPinId: 'bench_v_neg', color: '#16a34a' },
  ];
  assert.equal(evaluateDiodeWiring(fwdWires, false).isReady, true);
  assert.equal(evaluateDiodeWiring(fwdWires, true).isReady, false);

  const revWires = [
    { id: '1', fromPinId: 'rev_ua_pos', toPinId: 'bench_a_pos', color: '#dc2626' },
    { id: '2', fromPinId: 'rev_ua_neg', toPinId: 'bench_a_neg', color: '#18181b' },
    { id: '3', fromPinId: 'rev_volt_pos', toPinId: 'bench_v_pos', color: '#ca8a04' },
    { id: '4', fromPinId: 'rev_volt_neg', toPinId: 'bench_v_neg', color: '#16a34a' },
  ];
  assert.equal(evaluateDiodeWiring(revWires, true).isReady, true);
});

test('circuit connectivity: Rectifier, BJT & OpAmp 741 gating', () => {
  const rectWires = [
    { id: 'w1', fromPinId: 'pin_ac1', toPinId: 'pin_br_in1', color: '#dc2626' },
    { id: 'w2', fromPinId: 'pin_ac2', toPinId: 'pin_br_in2', color: '#16a34a' },
    { id: 'w3', fromPinId: 'pin_br_pos', toPinId: 'pin_rl_pos', color: '#dc2626' },
    { id: 'w4', fromPinId: 'pin_br_neg', toPinId: 'pin_rl_neg', color: '#16a34a' },
    { id: 'w5', fromPinId: 'pin_ac1', toPinId: 'pin_dso_ch1', color: '#ca8a04' },
    { id: 'w6', fromPinId: 'pin_rl_pos', toPinId: 'pin_dso_ch2', color: '#2563eb' },
  ];
  const rectRes = evaluateRectifierWiring(rectWires);
  assert.equal(rectRes.isReady, true);
  assert.equal(rectRes.ch1Connected, true);
  assert.equal(rectRes.ch2Connected, true);
  assert.equal(rectRes.activeFilterUf, 0);

  const rectWithC1 = evaluateRectifierWiring([
    ...rectWires,
    { id: 'c1p', fromPinId: 'pin_br_pos', toPinId: 'pin_c1_pos', color: '#2563eb' },
    { id: 'c1n', fromPinId: 'pin_br_neg', toPinId: 'pin_c1_neg', color: '#16a34a' },
  ]);
  assert.equal(rectWithC1.c1Connected, true);
  assert.equal(rectWithC1.c2Connected, false);
  assert.equal(rectWithC1.activeFilterUf, 100);

  const rectWithBoth = evaluateRectifierWiring([
    ...rectWires,
    { id: 'c1p', fromPinId: 'pin_br_pos', toPinId: 'pin_c1_pos', color: '#2563eb' },
    { id: 'c1n', fromPinId: 'pin_br_neg', toPinId: 'pin_c1_neg', color: '#16a34a' },
    { id: 'c2p', fromPinId: 'pin_br_pos', toPinId: 'pin_c2_pos', color: '#ca8a04' },
    { id: 'c2n', fromPinId: 'pin_br_neg', toPinId: 'pin_c2_neg', color: '#18181b' },
  ]);
  assert.equal(rectWithBoth.c1Connected, true);
  assert.equal(rectWithBoth.c2Connected, true);
  assert.equal(rectWithBoth.activeFilterUf, 1100);

  const realRectKitUnfiltered = evaluateRectifierWiring([
    { id: 'rw1', fromPinId: 'pin_br_in1', toPinId: 'pin_dso_ch1', color: '#ca8a04' },
    { id: 'rw2', fromPinId: 'pin_dc_pos', toPinId: 'pin_dso_ch2', color: '#2563eb' },
    { id: 'rw3', fromPinId: 'pin_dc_neg', toPinId: 'pin_dso_gnd', color: '#16a34a' },
  ]);
  assert.equal(realRectKitUnfiltered.isReady, true);
  assert.equal(realRectKitUnfiltered.activeFilterUf, 0);

  const realRectKitC2 = evaluateRectifierWiring([
    { id: 'rw1', fromPinId: 'pin_br_in1', toPinId: 'pin_dso_ch1', color: '#ca8a04' },
    { id: 'rw2', fromPinId: 'pin_dc_pos', toPinId: 'pin_dso_ch2', color: '#2563eb' },
    { id: 'rw3', fromPinId: 'pin_dc_neg', toPinId: 'pin_dso_gnd', color: '#16a34a' },
    { id: 'rw4', fromPinId: 'pin_dc_pos', toPinId: 'pin_c2_pos', color: '#dc2626' },
    { id: 'rw5', fromPinId: 'pin_dc_neg', toPinId: 'pin_c2_neg', color: '#18181b' },
  ]);
  assert.equal(realRectKitC2.isReady, true);
  assert.equal(realRectKitC2.c2Connected, true);
  assert.equal(realRectKitC2.activeFilterUf, 1000);

  const bjtWires = [
    { id: 'bw1', fromPinId: 'pin_vcc_src', toPinId: 'pin_vcc', color: '#dc2626' },
    { id: 'bw2', fromPinId: 'pin_fg_sig', toPinId: 'pin_cin', color: '#ca8a04' },
    { id: 'bw3', fromPinId: 'pin_fg_gnd', toPinId: 'pin_gnd_in', color: '#16a34a' },
    { id: 'bw4', fromPinId: 'pin_fg_sig', toPinId: 'pin_dso_ch1', color: '#ca8a04' },
    { id: 'bw5', fromPinId: 'pin_cout', toPinId: 'pin_dso_ch2', color: '#2563eb' },
  ];
  assert.equal(evaluateBjtWiring(bjtWires).isReady, true);

  // Op-Amp 741 Inverting with R1 = 1 kOhm (pin_r1_in <-> pin_op_2) and Rf = 10 kOhm (pin_10k_1 <-> pin_10k_2)
  const inv1k10kWires = [
    { id: 'oi1', fromPinId: 'pin_psu_pos', toPinId: 'pin_op_vpos', color: '#dc2626' },
    { id: 'oi2', fromPinId: 'pin_psu_neg', toPinId: 'pin_op_vneg', color: '#2563eb' },
    { id: 'oi3', fromPinId: 'pin_fg_gnd', toPinId: 'pin_gnd_1', color: '#16a34a' },
    { id: 'oi4', fromPinId: 'pin_fg_sig', toPinId: 'pin_r1_in', color: '#dc2626' },
    { id: 'oi5', fromPinId: 'pin_op_3', toPinId: 'pin_gnd_2', color: '#16a34a' },
    { id: 'oi6', fromPinId: 'pin_op_2', toPinId: 'pin_10k_1', color: '#ca8a04' },
    { id: 'oi7', fromPinId: 'pin_10k_2', toPinId: 'pin_op_6', color: '#2563eb' },
    { id: 'oi8', fromPinId: 'pin_fg_sig', toPinId: 'pin_dso_ch1', color: '#ca8a04' },
    { id: 'oi9', fromPinId: 'pin_op_6', toPinId: 'pin_dso_ch2', color: '#2563eb' },
  ];
  const inv1k10kEval = evaluateOpAmpWiring(inv1k10kWires, 'inverting');
  assert.equal(inv1k10kEval.isReady, true);
  assert.equal(inv1k10kEval.detectedR1Kohm, 1);
  assert.equal(inv1k10kEval.detectedRfKohm, 10);
  assert.equal(evaluateOpAmpWiring(inv1k10kWires, 'non-inverting').isReady, false);

  // Op-Amp 741 Non-Inverting with R1 = 10 kOhm and Rf = 1 kOhm (pin_1k_fb1 <-> pin_rf_node)
  const nonInv10k1kWires = [
    { id: 'on1', fromPinId: 'pin_psu_pos', toPinId: 'pin_op_vpos', color: '#dc2626' },
    { id: 'on2', fromPinId: 'pin_psu_neg', toPinId: 'pin_op_vneg', color: '#2563eb' },
    { id: 'on3', fromPinId: 'pin_fg_gnd', toPinId: 'pin_gnd_1', color: '#16a34a' },
    { id: 'on4', fromPinId: 'pin_fg_sig', toPinId: 'pin_op_3', color: '#dc2626' },
    { id: 'on5', fromPinId: 'pin_gnd_2', toPinId: 'pin_10k_1', color: '#16a34a' },
    { id: 'on6', fromPinId: 'pin_10k_2', toPinId: 'pin_op_2', color: '#ca8a04' },
    { id: 'on7', fromPinId: 'pin_op_2', toPinId: 'pin_1k_fb1', color: '#ca8a04' },
    { id: 'on8', fromPinId: 'pin_rf_node', toPinId: 'pin_op_6', color: '#2563eb' },
    { id: 'on9', fromPinId: 'pin_fg_sig', toPinId: 'pin_dso_ch1', color: '#ca8a04' },
    { id: 'on10', fromPinId: 'pin_op_6', toPinId: 'pin_dso_ch2', color: '#2563eb' },
  ];
  const nonInv10k1kEval = evaluateOpAmpWiring(nonInv10k1kWires, 'non-inverting');
  assert.equal(nonInv10k1kEval.isReady, true);
  assert.equal(nonInv10k1kEval.detectedR1Kohm, 10);
  assert.equal(nonInv10k1kEval.detectedRfKohm, 1);
});

