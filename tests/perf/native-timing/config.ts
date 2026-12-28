// Relative thresholds are retained for the historical false-alarm study only.
// Deadline misses use percentage-point differences because the base can be zero.
export const timing = {
  ratioTolerance: 1.05,
  missTolerancePp: 1,
  looks: [12, 18, 24, 30, 36, 40],
  attempts: 2,
  alpha: 0.05,
  familyAlpha: 0.01,
  bootstrapDraws: 16384,
  aaRounds: 6,
  maxWidth: 0.06,
  maxBias: 0.03,
  maxLoadPerCore: 0.85,
  maxOtherCpu: 400,
  nightlyRounds: 20,
} as const
