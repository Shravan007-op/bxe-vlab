export type ExperimentId =
  | 'expt1'
  | 'expt3'
  | 'expt4'
  | 'expt5'
  | 'expt6'
  | 'expt7';

export interface ExperimentInfo {
  id: ExperimentId;
  code: string;
  title: string;
  shortName: string;
  category: 'Components' | 'Semiconductors' | 'Analog' | 'Linear IC' | 'Digital';
  description: string;
  learningOutcomes: string[];
}

export interface PatchPin {
  id: string;
  label: string;
  x: number; // percentage (0-100) on board
  y: number; // percentage (0-100) on board
  type: 'power' | 'input' | 'output' | 'ground' | 'node';
  defaultColor?: string;
  description?: string;
}

export interface PatchWire {
  id: string;
  fromPinId: string;
  toPinId: string;
  color: string;
  sag?: number; // catenary sag factor in px
}

export interface DiodeObservation {
  id: string;
  timestamp: string;
  mode: 'Forward' | 'Reverse';
  vin: number;
  vd: number;
  id_ma: number;
  remarks: string;
}

export interface DsoChannelState {
  voltsPerDiv: number; // Volts per vertical division
  yPos: number; // Div offset (-4 to +4)
  enabled: boolean;
  dcCoupled: boolean;
  invert: boolean;
  color: string;
}

export interface DsoTimebaseState {
  timePerDivMs: number; // ms per horizontal division
  xPosMs: number; // ms offset
  triggerLevel: number;
  triggerMode: 'Auto' | 'Normal' | 'Single';
  triggerSource: 'CH1' | 'CH2';
}

export interface ComponentQuestion {
  id: string;
  name: string;
  category: string;
  svgType: string;
  packageType?: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface LabSecurityRecord {
  studentId: string;
  studentName: string;
  completedExpts: Record<string, { completed: boolean; score: number; verifiedDate: string }>;
  token: string;
  isAdmin: boolean;
}
