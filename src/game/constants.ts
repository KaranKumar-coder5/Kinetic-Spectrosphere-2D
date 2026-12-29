export const PHYSICS = {
  /** Angular velocity damping factor per second */
  angularDrag: 0.42,
  /** Maximum angular speed of the crank shaft (rad/s) */
  maxOmega: 6.8,
  /** Keyboard crank torque acceleration (rad/s²) */
  keyCrankTorque: 7.4,
  /** Mouse drag torque gain */
  dragTorqueGain: 12.0,
  /** Minimum meaningful RPM considered spinning */
  minSpinRpm: 12,
  /** Conversion from rad/s to displayed RPM */
  omegaToRpm: 60 / (Math.PI * 2),
  /** Resonance surge angular boost when a lock snaps shut */
  lockSurgeOmega: 1.5,
  /** Stall reduction when a lock snaps shut */
  lockSurgeStallRelief: 22,
} as const;

export const TEXTURES = {
  GLOW_SOFT: 'tex_glow_soft',
  STAR_DOT: 'tex_star_dot',
  SPARK: 'tex_spark',
} as const;

export const CENTER = {
  X: 640,
  Y: 360,
} as const;
