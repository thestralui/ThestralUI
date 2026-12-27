// Owner-approved relative policy, 2026-12-27. Times are candidate/base ratios.
// Deadline misses use percentage-point differences because the base can be zero.
export const timing = {
  ratioTolerance: 1.05,
  missTolerancePp: 1,
  looks: [12, 18, 24, 30, 36, 40],
  attempts: 2,
  alpha: 0.05,
  familyAlpha: 0.01,
  bootstrapDraws: 16384,
  // Pilot release-to-visible p95 was 117–138 ms. Inject only in the canary.
  canaryDelayUs: 8000,
  aaRounds: 6,
  maxWidth: 0.06,
  maxBias: 0.03,
  admissionDelayMs: 5 * 60_000,
  retryDelayMs: 10 * 60_000,
  maxLoadPerCore: 0.85,
  maxOtherCpu: 400,
  nightlyRounds: 20,
} as const
