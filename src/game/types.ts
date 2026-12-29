import type { ElementId } from './palette';

export type GameMode = 'menu' | 'playing' | 'paused' | 'level_clear' | 'victory' | 'stalled';

export type WindPhase = 'steady' | 'telegraph' | 'lull' | 'surge';

export interface GearNodeConfig {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  teeth: number;
  /** Ratio relative to the driving crank gear (negative = counter-rotation) */
  ratioToCrank: number;
  /** Optional clutch group id (0-based) that can disengage this gear from the drive train */
  clutchIndex?: number;
  initialAngle: number;
  isCrank?: boolean;
}

export interface LockSocketConfig {
  id: string;
  element: ElementId;
  ringId: string;
  /** Target world angle on the ring in radians (0 = +X, PI/2 = +Y) */
  targetAngle: number;
  /** Angular offset on the ring where this element's spectral prism notch sits */
  prismLocalAngle: number;
  /** Acceptable alignment half-window in radians */
  toleranceRad: number;
  /** Seconds required to hold alignment before latching */
  holdDuration: number;
}

export interface WindProfileConfig {
  baseTorque: number;
  steadyDuration: [number, number];
  telegraphDuration: number;
  lullDuration: [number, number];
  lullStrength: number;
  stallFillRate: number;
  stallDrainRate: number;
  safeRpmThreshold: number;
  crossShear?: boolean;
}

export interface LevelConfig {
  index: number;
  title: string;
  subtitle: string;
  clutchCount: number;
  gears: GearNodeConfig[];
  locks: LockSocketConfig[];
  wind: WindProfileConfig;
  initialStall: number;
  parTimeSeconds: number;
}

export interface GameLaunchData {
  levelIndex?: number;
}

export interface LevelSummaryStats {
  levelIndex: number;
  score: number;
  elapsedSeconds: number;
  peakRpm: number;
  lullsSurvived: number;
  maxCombo: number;
}
