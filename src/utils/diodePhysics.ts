export interface DiodePoint {
  mode: 'Forward' | 'Reverse';
  vin: number; // Applied DC Voltage (V)
  vd: number; // Diode voltage drop (V)
  id_ma: number; // Diode current in mA
  id_formatted: string; // Formatted with unit (mA or µA)
  dynamicResistanceOhms: number; // r_d = dV_D / dI_D
  state: 'cutoff' | 'knee' | 'conducting' | 'reverse_leakage' | 'breakdown';
}

export const DIODE_PARAMS = {
  eta: 1.95, // Ideality factor for 1N4007 silicon junction (1.8-2.0)
  vt: 0.026, // Thermal voltage (V) at 300K
  is: 1.2e-9, // Saturation current (1.2 nA) -> smooth cut-in around 0.62-0.70V
  rs: 1000, // Series current limiting resistor (1 kOhm)
  reverseBreakdownV: 28.0, // Avalanche breakdown threshold (V)
};

/**
 * Solves the non-linear series circuit equation:
 * Vin = Vd + Id * Rs
 * Id = Is * (exp(Vd / (eta * Vt)) - 1)
 * Uses safeguarded bracketed Newton-Raphson on [0, Vin] so it never overflows exp().
 */
export function solveDiodeCircuit(vin: number, isReverse: boolean = false): DiodePoint {
  const { eta, vt, is, rs, reverseBreakdownV } = DIODE_PARAMS;
  const etaVt = eta * vt; // ~0.0507 V

  if (!isReverse) {
    // Forward bias
    const appliedVin = Math.max(0, vin);
    if (appliedVin < 0.001) {
      return {
        mode: 'Forward',
        vin: 0,
        vd: 0,
        id_ma: 0,
        id_formatted: '0.000 mA',
        dynamicResistanceOhms: 1e6,
        state: 'cutoff',
      };
    }

    // Tight bracket [lo, hi] for strictly monotonic f(Vd) = Vd + Id(Vd)*Rs - Vin = 0
    let lo = 0;
    const maxPhysVd = etaVt * Math.log(appliedVin / (rs * is) + 1) + 0.05;
    let hi = Math.min(appliedVin, maxPhysVd);
    let vd = Math.min(hi, Math.max(lo, 0.65));

    const evalF = (v: number) => {
      const exponent = Math.min(v / etaVt, 35);
      const expTerm = Math.exp(exponent);
      const id = is * (expTerm - 1);
      const f = v + id * rs - appliedVin;
      const fPrime = 1 + (rs * is / etaVt) * expTerm;
      return { f, fPrime };
    };

    for (let iter = 0; iter < 50; iter++) {
      const { f, fPrime } = evalF(vd);
      if (Math.abs(f) < 1e-8) break;

      if (f < 0) lo = Math.max(lo, vd);
      else hi = Math.min(hi, vd);

      const newtonNext = vd - f / fPrime;
      // Keep iterate strictly inside bracket; otherwise bisect
      if (newtonNext > lo && newtonNext < hi) {
        vd = newtonNext;
      } else {
        vd = 0.5 * (lo + hi);
      }
      if (hi - lo < 1e-8) break;
    }

    vd = Math.max(0, Math.min(appliedVin, vd));
    const currentA = Math.max(0, (appliedVin - vd) / rs);
    const id_ma = currentA * 1000;

    // Dynamic resistance rd = eta * Vt / Id
    const rd = currentA > 1e-6 ? etaVt / currentA : 10000;

    let state: DiodePoint['state'] = 'cutoff';
    if (vd < 0.55) state = 'cutoff';
    else if (vd < 0.68) state = 'knee';
    else state = 'conducting';

    return {
      mode: 'Forward',
      vin: appliedVin,
      vd: Number(vd.toFixed(4)),
      id_ma: Number(id_ma.toFixed(4)),
      id_formatted: `${id_ma.toFixed(3)} mA`,
      dynamicResistanceOhms: Number(rd.toFixed(1)),
      state,
    };
  } else {
    // Reverse bias
    const appliedVin = Math.abs(vin);
    if (appliedVin < 0.001) {
      return {
        mode: 'Reverse',
        vin: 0,
        vd: 0,
        id_ma: 0,
        id_formatted: '0.000 µA',
        dynamicResistanceOhms: 1e7,
        state: 'reverse_leakage',
      };
    }

    // Check for avalanche breakdown
    if (appliedVin >= reverseBreakdownV) {
      const overV = appliedVin - reverseBreakdownV;
      const breakdownCurrentMa = 0.05 + (overV / rs) * 1000;
      const vd = -(appliedVin - (breakdownCurrentMa / 1000) * rs);
      return {
        mode: 'Reverse',
        vin: appliedVin,
        vd: Number(vd.toFixed(3)),
        id_ma: Number((-breakdownCurrentMa).toFixed(4)),
        id_formatted: `${(breakdownCurrentMa * 1000).toFixed(1)} µA (Breakdown)`,
        dynamicResistanceOhms: 50,
        state: 'breakdown',
      };
    }

    // Normal reverse leakage: Shockley Is + realistic 1N4007 surface leakage in µA range
    const shockleyRevA = is * (1 - Math.exp(-appliedVin / etaVt));
    const surfaceLeakA = appliedVin * 3.5e-8; // ~1.05 µA at 30V
    const totalLeakA = shockleyRevA + surfaceLeakA;
    const leakageUa = totalLeakA * 1e6;
    const vd = -(appliedVin - totalLeakA * rs);

    return {
      mode: 'Reverse',
      vin: appliedVin,
      vd: Number(vd.toFixed(3)),
      id_ma: Number((-leakageUa / 1000).toFixed(6)),
      id_formatted: `${leakageUa.toFixed(3)} µA`,
      dynamicResistanceOhms: 5e6,
      state: 'reverse_leakage',
    };
  }
}

/**
 * Computes cut-in voltage (V_gamma) from a set of forward observations
 */
export function estimateCutInVoltage(points: { vd: number; id_ma: number }[]): number {
  const conducting = points.filter(p => p.id_ma > 0.5);
  if (conducting.length < 2) return 0.65; // default nominal Si
  // Linear regression on steep conduction slope to find zero-current intercept
  const p1 = conducting[0];
  const p2 = conducting[conducting.length - 1];
  const slope = (p2.id_ma - p1.id_ma) / (p2.vd - p1.vd);
  if (slope <= 0) return 0.65;
  const interceptVd = p1.vd - (p1.id_ma / slope);
  return Number(Math.max(0.55, Math.min(0.75, interceptVd)).toFixed(3));
}
