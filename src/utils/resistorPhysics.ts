export interface ColorBand {
  name: string;
  digit?: number;
  multiplier?: number;
  tolerance?: number;
  hex: string;
  textColor?: string;
}

export const DIGIT_BANDS: ColorBand[] = [
  { name: 'Black', digit: 0, multiplier: 1, hex: '#18181b', textColor: '#ffffff' },
  { name: 'Brown', digit: 1, multiplier: 10, tolerance: 1, hex: '#78350f', textColor: '#ffffff' },
  { name: 'Red', digit: 2, multiplier: 100, tolerance: 2, hex: '#dc2626', textColor: '#ffffff' },
  { name: 'Orange', digit: 3, multiplier: 1000, hex: '#ea580c', textColor: '#ffffff' },
  { name: 'Yellow', digit: 4, multiplier: 10000, hex: '#facc15', textColor: '#000000' },
  { name: 'Green', digit: 5, multiplier: 100000, hex: '#16a34a', textColor: '#ffffff' },
  { name: 'Blue', digit: 6, multiplier: 1000000, hex: '#2563eb', textColor: '#ffffff' },
  { name: 'Violet', digit: 7, multiplier: 10000000, hex: '#7c3aed', textColor: '#ffffff' },
  { name: 'Gray', digit: 8, multiplier: 100000000, hex: '#64748b', textColor: '#ffffff' },
  { name: 'White', digit: 9, multiplier: 1000000000, hex: '#f8fafc', textColor: '#000000' },
];

export const MULTIPLIER_BANDS: ColorBand[] = [
  ...DIGIT_BANDS.slice(0, 8),
  { name: 'Gold', multiplier: 0.1, hex: '#d97706', textColor: '#ffffff' },
  { name: 'Silver', multiplier: 0.01, hex: '#94a3b8', textColor: '#000000' },
];

export const TOLERANCE_BANDS: ColorBand[] = [
  { name: 'Brown', tolerance: 1, hex: '#78350f', textColor: '#ffffff' },
  { name: 'Red', tolerance: 2, hex: '#dc2626', textColor: '#ffffff' },
  { name: 'Gold', tolerance: 5, hex: '#d97706', textColor: '#ffffff' },
  { name: 'Silver', tolerance: 10, hex: '#94a3b8', textColor: '#000000' },
];

export interface ResistorCode {
  band1: ColorBand; // 1st digit
  band2: ColorBand; // 2nd digit
  band3: ColorBand; // multiplier
  band4: ColorBand; // tolerance
}

export function calculateResistance(code: ResistorCode): {
  nominalOhms: number;
  tolerancePercent: number;
  minOhms: number;
  maxOhms: number;
  displayFormatted: string;
} {
  const d1 = code.band1.digit ?? 0;
  const d2 = code.band2.digit ?? 0;
  const mult = code.band3.multiplier ?? 1;
  const tol = code.band4.tolerance ?? 5;

  const nominalOhms = (d1 * 10 + d2) * mult;
  const minOhms = nominalOhms * (1 - tol / 100);
  const maxOhms = nominalOhms * (1 + tol / 100);

  return {
    nominalOhms,
    tolerancePercent: tol,
    minOhms,
    maxOhms,
    displayFormatted: formatResistance(nominalOhms, tol),
  };
}

export function formatResistance(ohms: number, tolerance?: number): string {
  let valStr: string;
  if (ohms >= 1_000_000) {
    const m = ohms / 1_000_000;
    valStr = `${Number(m.toFixed(2))} MΩ`;
  } else if (ohms >= 1_000) {
    const k = ohms / 1_000;
    valStr = `${Number(k.toFixed(2))} kΩ`;
  } else {
    valStr = `${Number(ohms.toFixed(2))} Ω`;
  }

  if (tolerance !== undefined) {
    return `${valStr} ± ${tolerance}%`;
  }
  return valStr;
}

export function getRandomResistor(): ResistorCode {
  // Typical preferred E12/E24 standard style combinations
  const digit1 = DIGIT_BANDS[Math.floor(Math.random() * 9) + 1]; // 1-9 (first digit is never black)
  const digit2 = DIGIT_BANDS[Math.floor(Math.random() * 10)]; // 0-9
  const multiplierPool = MULTIPLIER_BANDS.slice(0, 7); // 1 to 1M + Gold
  const multiplier = multiplierPool[Math.floor(Math.random() * multiplierPool.length)];
  const tolerancePool = [
    TOLERANCE_BANDS[2], // Gold (5%)
    TOLERANCE_BANDS[3], // Silver (10%)
    TOLERANCE_BANDS[0], // Brown (1%)
  ];
  const tolerance = tolerancePool[Math.floor(Math.random() * tolerancePool.length)];

  return {
    band1: digit1,
    band2: digit2,
    band3: multiplier,
    band4: tolerance,
  };
}

export function verifyResistorAnswer(
  actualCode: ResistorCode,
  studentValueOhms: number,
  studentTolerance: number
): { correct: boolean; message: string; diffPercent: number } {
  const actual = calculateResistance(actualCode);
  const valDiff = Math.abs(studentValueOhms - actual.nominalOhms);
  const diffPercent = (valDiff / actual.nominalOhms) * 100;

  const valueMatch = diffPercent < 0.5; // within 0.5% calculation rounding
  const tolMatch = studentTolerance === actual.tolerancePercent;

  if (valueMatch && tolMatch) {
    return {
      correct: true,
      message: `Correct! ${actual.displayFormatted} is the accurate 4-band value.`,
      diffPercent: 0,
    };
  }

  if (!valueMatch && tolMatch) {
    return {
      correct: false,
      message: `Tolerance is correct (±${studentTolerance}%), but resistance value was incorrect. Nominal is ${actual.displayFormatted}.`,
      diffPercent,
    };
  }

  return {
    correct: false,
    message: `Incorrect. Bands (${actualCode.band1.name}, ${actualCode.band2.name}, ${actualCode.band3.name}, ${actualCode.band4.name}) evaluate to ${actual.displayFormatted}.`,
    diffPercent,
  };
}
