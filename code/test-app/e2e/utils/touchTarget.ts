import type { Violation } from '../../../../scripts/lib/exceptions'

export type DevicePlatform = 'ios' | 'android'

export function targetIds(platform: DevicePlatform) {
  const minimum = platform === 'ios' ? 44 : 48
  const families = ['button', 'checkbox', 'switch', 'radio', 'slider', 'tab', 'toggle']
  return [
    ...families.map((name) => `sizes-${name}-default`),
    `sizes-seed-${minimum}`,
    `sizes-seed-${minimum - 1}`,
  ]
}

export function runIdentity() {
  if (process.env.GITHUB_ACTIONS !== 'true')
    return { sha: 'local', runId: 'local', runAttempt: 'local' }
  const sha = process.env.A11Y_DEVICE_TARGETS_CHECKOUT_SHA ?? process.env.GITHUB_SHA ?? ''
  const runId = process.env.GITHUB_RUN_ID ?? ''
  const runAttempt = process.env.GITHUB_RUN_ATTEMPT ?? ''
  if (
    !/^[a-f\d]{40}$/.test(sha) ||
    !/^[1-9]\d*$/.test(runId) ||
    !/^[1-9]\d*$/.test(runAttempt)
  ) {
    throw Error('Missing or invalid Actions checkout SHA, run ID or run attempt')
  }
  return { sha, runId, runAttempt }
}

export interface DeviceFrames {
  platform: DevicePlatform
  pixelsPerUnit: number
  sha: string
  runId: string
  runAttempt: string
  frames: { id: string; width: number; height: number }[]
}

export function checkDeviceFrames(
  report: DeviceFrames,
  platform: DevicePlatform,
  run = runIdentity()
) {
  if (
    !report ||
    report.platform !== platform ||
    report.sha !== run.sha ||
    report.runId !== run.runId ||
    report.runAttempt !== run.runAttempt
  ) {
    throw Error('Device evidence belongs to another platform, revision or workflow run')
  }
  const scale = report.pixelsPerUnit
  if (!Number.isFinite(scale) || scale <= 0 || (platform === 'ios' && scale !== 1))
    throw Error('Invalid device density')
  const ids = targetIds(platform)
  if (
    !Array.isArray(report.frames) ||
    ids.length !== report.frames.length ||
    !ids.every((id) => report.frames.some((frame) => frame?.id === id))
  ) {
    throw Error(
      'Expected seven distinct native control frames and two calibration frames'
    )
  }
  const findings: Violation[] = []
  const minimum = platform === 'ios' ? 44 : 48
  for (const frame of report.frames) {
    const rows = nativeFrameFindings(platform, frame.id, frame, scale)
    if (frame.id.startsWith('sizes-seed-')) {
      const good = frame.id === `sizes-seed-${minimum}`
      const expectedHeight = (minimum - (good ? 0 : 1)) * scale
      if (
        rows.length !== (good ? 0 : 1) ||
        Math.abs(frame.width - minimum * scale) >= 1 ||
        Math.abs(frame.height - expectedHeight) >= 1
      )
        throw Error(`Invalid calibration frame ${frame.id}`)
    } else findings.push(...rows)
  }
  return findings
}

export function androidDisplayScale(density: string) {
  const dpi =
    density.match(/Override density: (\d+)/)?.[1] ??
    density.match(/Physical density: (\d+)/)?.[1]
  if (!dpi || Number(dpi) <= 0)
    throw Error(`Cannot determine display density: ${density}`)
  return Number(dpi) / 160
}

export function nativeFrameFindings(
  platform: 'ios' | 'android',
  id: string,
  frame: { width: number; height: number },
  scale: number
): Violation[] {
  const { width, height } = frame
  if (![width, height, scale].every((v) => Number.isFinite(v) && v > 0)) {
    throw Error(
      `Invalid ${platform} frame or scale for ${id}: ${JSON.stringify(frame)} @ ${scale}`
    )
  }
  const minimum = platform === 'ios' ? 44 : 48
  // Android lays out integer physical pixels, rounding the final dp boundary.
  const threshold = Math.round(minimum * scale)
  if (width >= threshold && height >= threshold) return []
  const snippet = `${id} | ${(width / scale).toFixed(2)}x${(height / scale).toFixed(2)}`
  return [
    {
      path: 'code/test-app/src/usecases/ControlSizesCase.tsx',
      rule: 'P-11/native-frame',
      snippet,
      message: `${snippet}, minimum ${minimum} ${platform === 'ios' ? 'pt' : 'dp'}`,
    },
  ]
}
