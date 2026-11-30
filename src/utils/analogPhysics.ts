/**
 * Analog Circuits Physics:
 * - Full-Wave Bridge Rectifier (Expt. 4)
 * - Single-Stage BJT CE Amplifier (Expt. 5)
 * - IC 741 Operational Amplifier (Expt. 6)
 */

export interface RectifierWaveformResult {
  inputWaveform: number[]; // instantaneous voltage points across one cycle
  outputWaveform: number[];
  peakInputV: number;
  peakOutputV: number;
  dcVoltageV: number;
  loadCurrentMa: number; // IL = Vdc / RL
  rippleVoltageVpp: number;
  dsoOutputVpp: number; // Steady-state Vpp seen on DSO CH2 (peakOutputV unfiltered, Vr(pp) filtered)
  rippleFactor: number;
  frequencyHz: number;
  outputFrequencyHz: number;
}

export interface BjtWaveformResult {
  inputWaveform: number[];
  outputWaveform: number[];
  gainAv: number;
  theoreticalGain: number;
  phaseShiftDeg: number;
  inputVpp: number;
  outputVpp: number;
  isClippingTop: boolean;
  isClippingBottom: boolean;
  operatingPointVceq: number;
  icqMa: number;
  rePrimeOhms: number;
  loadResistanceKohm: number;
  loadCurrentMaPeak: number;
  loadCurrentMaRms: number;
}

export interface OpAmpWaveformResult {
  inputWaveform: number[];
  outputWaveform: number[];
  theoreticalGain: number;
  actualGain: number;
  phaseShiftDeg: number;
  inputVpp: number;
  outputVpp: number;
  dcInputV: number;
  dcOutputV: number;
  inputType: 'AC' | 'DC';
  saturationRailV: number;
  isSaturated: boolean;
  mode: 'inverting' | 'non-inverting';
  r1Kohm: number;
  rfKohm: number;
  inputCurrentMaPeak: number;
  inputCurrentMaRms: number;
  feedbackCurrentMaPeak: number;
  feedbackCurrentMaRms: number;
}

/**
 * Full-Wave Bridge Rectifier Physics (1N4007 x 4, RL = 1 kOhm, C1 = 100 uF, C2 = 1000 uF)
 * AC Input: Vm * sin(2 * pi * f * t)
 * Output: Full wave rectified minus 2 * V_diode (~1.4V) when Vm > 1.4V
 * Filter Capacitor smoothing with steady-state RC charge/discharge ripple:
 *   Delta_Vr ~ Idc / (2 * f_in * C_total)
 */
export function calculateBridgeRectifier(
  inputVrms: number = 12,
  filterCapUf: number = 0, // 0 = No filter cap, 100 (C1), 1000 (C2), or 1100 (C1+C2)
  loadResistorOhms: number = 1000,
  freqHz: number = 50,
  numPoints: number = 100
): RectifierWaveformResult {
  const peakInputV = inputVrms * Math.SQRT2; // ~16.97 V for 12V RMS
  const diodeDrop = 1.4; // 2 silicon 1N4007 diodes conducting in series
  const peakUnfiltered = Math.max(0, peakInputV - diodeDrop);

  const inputWaveform: number[] = [];
  const outputWaveform: number[] = [];
  const periodSec = 1 / freqHz;
  const dt = periodSec / numPoints;

  let currentCapV = 0;

  // Pre-warm 4 input cycles (8 half-cycles) when filtered so outputWaveform captures steady-state ripple
  const warmupPoints = filterCapUf > 0 ? numPoints * 4 : 0;
  const cFarad = filterCapUf * 1e-6;
  const tau = loadResistorOhms * cFarad;

  for (let i = 0; i < warmupPoints + numPoints; i++) {
    const t = (i % numPoints) * dt;
    const vin = peakInputV * Math.sin(2 * Math.PI * freqHz * t);
    const rectifiedInstantaneous = Math.max(0, Math.abs(vin) - diodeDrop);

    let outV = rectifiedInstantaneous;
    if (filterCapUf > 0) {
      if (rectifiedInstantaneous >= currentCapV) {
        currentCapV = rectifiedInstantaneous;
      } else {
        currentCapV = currentCapV * Math.exp(-dt / tau);
      }
      outV = currentCapV;
    }

    if (i >= warmupPoints) {
      inputWaveform.push(Number(vin.toFixed(3)));
      outputWaveform.push(Number(outV.toFixed(3)));
    }
  }

  let dcVoltageV: number;
  let rippleVoltageVpp: number;
  let rippleFactor: number;

  if (filterCapUf <= 0) {
    // Unfiltered full-wave: Vdc = 2 * Vm_rect / pi
    dcVoltageV = (2 * peakUnfiltered) / Math.PI;
    const vRms = peakUnfiltered / Math.SQRT2;
    rippleVoltageVpp = peakUnfiltered;
    rippleFactor = peakUnfiltered > 0.01 ? Math.sqrt(Math.max(0, Math.pow(vRms / Math.max(0.01, dcVoltageV), 2) - 1)) : 0;
  } else {
    // Filtered steady-state full-wave rectifier:
    // Delta_Vr = Idc / (2 * f_in * C_total) with Vdc = Vm_rect - Delta_Vr / 2 and Idc = Vdc / RL
    // Solving simultaneously: Delta_Vr = Vm_rect / (2 * f_in * RL * C_total + 0.5)
    rippleVoltageVpp = peakUnfiltered / (2 * freqHz * loadResistorOhms * cFarad + 0.5);
    dcVoltageV = peakUnfiltered - rippleVoltageVpp / 2;
    // Ripple factor r = 1 / (4 * sqrt(3) * f_in * C_total * RL)
    rippleFactor = 1 / (4 * Math.sqrt(3) * freqHz * cFarad * loadResistorOhms);
  }

  const loadCurrentMa = (dcVoltageV / loadResistorOhms) * 1000;
  const peakOutputV = Math.max(...outputWaveform);
  const minOutputV = Math.min(...outputWaveform);
  const steadyWaveVpp = peakOutputV - minOutputV;
  const dsoOutputVpp = filterCapUf > 0 ? rippleVoltageVpp : steadyWaveVpp;

  return {
    inputWaveform,
    outputWaveform,
    peakInputV: Number(peakInputV.toFixed(2)),
    peakOutputV: Number(peakOutputV.toFixed(2)),
    dcVoltageV: Number(dcVoltageV.toFixed(2)),
    loadCurrentMa: Number(loadCurrentMa.toFixed(2)),
    rippleVoltageVpp: Number(rippleVoltageVpp.toFixed(2)),
    dsoOutputVpp: Number(dsoOutputVpp.toFixed(2)),
    rippleFactor: Number(rippleFactor.toFixed(3)),
    frequencyHz: freqHz,
    outputFrequencyHz: freqHz * 2, // Full-wave doubles frequency (100 Hz)
  };
}

/**
 * BJT Common Emitter Amplifier Physics
 * - 180 degree phase shift
 * - AC Collector Load Rac = Rc || RL
 * - Gain Av = - Rac / (r'e + RE_unbypassed)
 * - Clipping at Vcc (Cutoff) and Vce(sat) ~ 0.2V (Saturation)
 */
export function calculateBjtCeAmplifier(
  inputMvPeak: number = 15, // 15 mV peak = 30 mVpp
  rcKohm: number = 4.7, // Collector resistor
  reOhm: number = 220, // Emitter resistor (calibrated for Av = 150.0 at 12V Vcc)
  bypassCapEnabled: boolean = true, // Ce bypasses Re for high AC gain
  vccV: number = 12,
  numPoints: number = 100,
  rlKohm: number = 10 // RC-coupled load resistor RL = 10 kOhm
): BjtWaveformResult {
  const vceq = vccV / 2; // Nominal centered Q-point
  const icMa = (vccV - vceq) / (rcKohm + reOhm / 1000);
  const rePrime = 26 / Math.max(0.1, icMa); // Intrinsic emitter resistance r'e (Ohms)
  const rcOhms = rcKohm * 1000;
  const rlOhms = rlKohm * 1000;
  const racOhms = (rcOhms * rlOhms) / (rcOhms + rlOhms); // AC collector load Rc || RL

  // AC Gain calculation
  const theoreticalGain = bypassCapEnabled
    ? racOhms / rePrime
    : racOhms / (rePrime + reOhm);

  const inputWaveform: number[] = [];
  const outputWaveform: number[] = [];
  const vceSat = 0.2;

  let isClippingTop = false;
  let isClippingBottom = false;

  const inputVPeak = inputMvPeak / 1000;

  for (let i = 0; i < numPoints; i++) {
    const angle = (i / numPoints) * 2 * Math.PI;
    const vin = inputVPeak * Math.sin(angle);
    inputWaveform.push(Number((vin * 1000).toFixed(1))); // in mV

    // CE amplifier provides 180 deg phase inversion:
    // v_out(t) = Vceq - Av * v_in(t)
    const rawVout = vceq - theoreticalGain * vin;

    // Clipping at rails
    let clampedVout = rawVout;
    if (rawVout >= vccV - 0.2) {
      clampedVout = vccV - 0.2;
      isClippingTop = true;
    } else if (rawVout <= vceSat) {
      clampedVout = vceSat;
      isClippingBottom = true;
    }

    // AC-coupled output (remove DC Q-point to observe on DSO channel centered around 0)
    outputWaveform.push(Number((clampedVout - vceq).toFixed(3)));
  }

  const outMax = Math.max(...outputWaveform);
  const outMin = Math.min(...outputWaveform);
  const actualVpp = outMax - outMin;
  const inVpp = (2 * inputMvPeak) / 1000;
  const actualGain = inVpp > 0 ? actualVpp / inVpp : 0;

  // Load current IL = Vout / RL
  const outPeakV = Math.max(Math.abs(outMax), Math.abs(outMin));
  const sumSqOut = outputWaveform.reduce((acc, v) => acc + v * v, 0);
  const outRmsV = Math.sqrt(sumSqOut / Math.max(1, outputWaveform.length));
  const loadCurrentMaPeak = (outPeakV / rlOhms) * 1000;
  const loadCurrentMaRms = (outRmsV / rlOhms) * 1000;

  return {
    inputWaveform,
    outputWaveform,
    gainAv: Number(actualGain.toFixed(2)),
    theoreticalGain: Number(theoreticalGain.toFixed(1)),
    phaseShiftDeg: 180,
    inputVpp: Number(inVpp.toFixed(3)),
    outputVpp: Number(actualVpp.toFixed(3)),
    isClippingTop,
    isClippingBottom,
    operatingPointVceq: Number(vceq.toFixed(2)),
    icqMa: Number(icMa.toFixed(2)),
    rePrimeOhms: Number(rePrime.toFixed(1)),
    loadResistanceKohm: rlKohm,
    loadCurrentMaPeak: Number(loadCurrentMaPeak.toFixed(3)),
    loadCurrentMaRms: Number(loadCurrentMaRms.toFixed(3)),
  };
}

/**
 * IC 741 Op-Amp Physics
 * Dual supply +/-12V, saturation at +/-(Vcc - 1.5V) = +/-10.5V
 * Inverting:
 *   Av = - Rf / R1 (180 deg phase shift)
 *   I_in = (Vin - V-) / R1 (approx Vin / R1 in linear virtual-ground region)
 *   I_f  = (V- - Vout) / Rf (equals I_in by KCL at Pin 2, even in rail saturation)
 * Non-Inverting:
 *   Av = 1 + Rf / R1 (0 deg phase shift)
 *   I_in ~ 0 (negligible ~80 nA into Pin 3)
 *   I_div = Vout / (R1 + Rf)
 */
export function calculateOpAmp741(
  mode: 'inverting' | 'non-inverting',
  inputLevel: number = 0.5, // AC: Vpeak (>=0); DC: signed Vin (V)
  rfKohm: number = 10,
  r1Kohm: number = 1,
  supplyV: number = 12,
  numPoints: number = 100,
  inputType: 'AC' | 'DC' = 'AC'
): OpAmpWaveformResult {
  const safeR1 = Math.max(0.05, r1Kohm);
  const safeRf = Math.max(0.05, rfKohm);

  const theoreticalGain =
    mode === 'inverting'
      ? -(safeRf / safeR1)
      : 1 + (safeRf / safeR1);

  const satRailV = supplyV - 1.5; // ~10.5V saturation level for IC 741
  const inputWaveform: number[] = [];
  const outputWaveform: number[] = [];
  const iInSamplesMa: number[] = [];
  const iFbSamplesMa: number[] = [];

  let isSaturated = false;

  for (let i = 0; i < numPoints; i++) {
    const angle = (i / numPoints) * 2 * Math.PI;
    const vin = inputType === 'DC' ? inputLevel : Math.abs(inputLevel) * Math.sin(angle);
    inputWaveform.push(Number(vin.toFixed(3)));

    const rawVout = theoreticalGain * vin;
    let clampedVout = rawVout;

    if (rawVout >= satRailV) {
      clampedVout = satRailV;
      isSaturated = true;
    } else if (rawVout <= -satRailV) {
      clampedVout = -satRailV;
      isSaturated = true;
    }

    outputWaveform.push(Number(clampedVout.toFixed(3)));

    if (mode === 'inverting') {
      // KCL at Pin 2 (-): (Vin - V-) / R1 = (V- - Vout) / Rf
      // In linear mode V- = 0 so Iin = Vin / R1 and If = -Vout / Rf = Vin / R1.
      // In saturation V- shifts from 0V so Iin = If = (Vin - Vout) / (R1 + Rf).
      const vMinus =
        Math.abs(rawVout) > satRailV
          ? (vin * safeRf + clampedVout * safeR1) / (safeR1 + safeRf)
          : 0;
      const iInMa = (vin - vMinus) / safeR1;
      const iFbMa = (vMinus - clampedVout) / safeRf;
      iInSamplesMa.push(iInMa);
      iFbSamplesMa.push(iFbMa);
    } else {
      // Non-inverting: negligible Pin 3 bias current (~80 nA), divider current Vout / (R1 + Rf)
      iInSamplesMa.push(0.00008);
      iFbSamplesMa.push(clampedVout / (safeR1 + safeRf));
    }
  }

  const outMax = Math.max(...outputWaveform);
  const outMin = Math.min(...outputWaveform);
  const actualVpp = outMax - outMin;
  const inVpp = inputType === 'DC' ? 0 : 2 * Math.abs(inputLevel);
  const dcInputV = inputType === 'DC' ? Number(inputLevel.toFixed(3)) : 0;
  const dcOutputV = inputType === 'DC' ? Number((outputWaveform[0] ?? 0).toFixed(3)) : 0;

  const actualGain =
    inputType === 'DC'
      ? Math.abs(inputLevel) > 1e-6
        ? Number((dcOutputV / inputLevel).toFixed(2))
        : Number(theoreticalGain.toFixed(2))
      : Math.abs(inputLevel) > 0
      ? Number(((actualVpp / (2 * Math.abs(inputLevel))) * (mode === 'inverting' ? -1 : 1)).toFixed(2))
      : 0;

  const rms = (arr: number[]) =>
    Math.sqrt(arr.reduce((sum, x) => sum + x * x, 0) / Math.max(1, arr.length));
  const peakAbs = (arr: number[]) =>
    arr.reduce((max, x) => Math.max(max, Math.abs(x)), 0);

  return {
    inputWaveform,
    outputWaveform,
    theoreticalGain: Number(theoreticalGain.toFixed(2)),
    actualGain,
    phaseShiftDeg: mode === 'inverting' ? 180 : 0,
    inputVpp: Number(inVpp.toFixed(2)),
    outputVpp: Number(actualVpp.toFixed(2)),
    dcInputV,
    dcOutputV,
    inputType,
    saturationRailV: Number(satRailV.toFixed(1)),
    isSaturated,
    mode,
    r1Kohm: safeR1,
    rfKohm: safeRf,
    inputCurrentMaPeak: Number(peakAbs(iInSamplesMa).toFixed(4)),
    inputCurrentMaRms: Number(rms(iInSamplesMa).toFixed(4)),
    feedbackCurrentMaPeak: Number(peakAbs(iFbSamplesMa).toFixed(4)),
    feedbackCurrentMaRms: Number(rms(iFbSamplesMa).toFixed(4)),
  };
}
