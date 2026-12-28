import { expect, test } from 'bun:test'
import { processLoad, validateNoise, type HostSample } from './noise'

test('other VMs contribute CPU, but only the measured emulator and its workers are excluded', () => {
  const ps = [
    '555550 1 650 /sdk/emulator/qemu-system-aarch64 -avd owned',
    '555551 555550 600 crashpad_handler',
    '555552 1 402 /sdk/emulator/qemu-system-aarch64 -avd Jun',
    '555553 1 370 Simulator',
    '555554 1 98 vfkit',
    '555555 1 1 /bin/zsh -lc bun run build:js',
    '555556 1 2 /usr/bin/grep /repo/scripts/thestralui-build-workspace.js',
    '555557 1 2 /bin/zsh -c ' + 'y'.repeat(100000) + ' gradlew',
    '555558 1 3 node script.js --grep build',
  ].join('\n')
  const result = processLoad(ps, 555550, '/repo', (pids) => {
    expect(pids).toEqual([])
    return new Map()
  })
  expect(result).toEqual({ otherCpu: 402, pid: 555552, builds: [] })
  expect(() => processLoad('', 0, '/repo')).toThrow(/CPU inventory/)
})

test('concurrent builds are attributed to their own worktree across tools and directory arguments', () => {
  const ps = [
    '555550 1 50 /opt/bun run build:js',
    '555551 1 20 /opt/node /repo/node_modules/.bin/tsc --noEmit',
    '555552 1 35 /bin/sh ./gradlew app:assembleRelease',
    '555553 1 45 /jdk/bin/java -Xms512m org.gradle.launcher.daemon.bootstrap.GradleDaemon',
    '555554 1 1 /usr/bin/ninja build',
    '555555 1 4 /opt/bun run --cwd /repo build',
    '555556 1 84 /usr/bin/xcodebuild -project /repo-other/app',
    '555557 1 90 /opt/node /peer/node_modules/typescript/bin/tsc',
  ].join('\n')
  const result = processLoad(ps, 0, '/repo', (pids) => {
    expect(pids).toHaveLength(8)
    return new Map([
      [555550, '/repo'],
      [555551, '/other'],
      [555552, '/repo/code/test-app'],
      [555553, '/repo/android'],
      [555554, '/repo-other'],
      [555555, '/'],
      [555556, '/repo-other'],
      [555557, '/peer'],
    ])
  })
  expect(result.builds).toEqual([555550, 555551, 555552, 555553, 555555])
  expect(result.otherCpu).toBe(90)
})

function observation(overrides: Partial<HostSample> = {}) {
  const clean: HostSample = {
    at: 1000,
    load: 8.5,
    cores: 10,
    otherCpu: 400,
    pid: 5,
    builds: [],
  }
  return {
    host: 'studio',
    samples: [clean, { ...clean, at: 3000, ...overrides }, { ...clean, at: 5000 }],
  }
}

test('every spike reason is retained once, with exact threshold values accepted', () => {
  const check = (extra: Partial<HostSample>) =>
    validateNoise(observation(extra), 'studio', 1000, 5000)
  expect(check({})).toEqual([])
  expect(check({ otherCpu: 400.01 })).toEqual(['other CPU'])
  expect(check({ load: 8.51 })).toEqual(['load/cores'])
  expect(check({ otherCpu: 501, load: 9 })).toEqual(['load/cores', 'other CPU'])
  expect(() => check({ builds: [45] })).toThrow(/Concurrent build/)
  for (const bad of [
    { cores: 0 },
    { cores: 20 },
    { otherCpu: NaN },
    { load: -1 },
    { at: 500 },
  ])
    expect(() => check(bad)).toThrow()
})

test('missing or reordered host evidence cannot admit a round', () => {
  const o = observation()
  expect(() => validateNoise(o, 'other', 2000, 4000)).toThrow(/Host changed/)
  expect(() => validateNoise(o, 'studio', 999, 4000)).toThrow(/Missing host coverage/)
  expect(() => validateNoise(o, 'studio', 1000, 5001)).toThrow(/Missing host coverage/)
  o.samples[2].at = 18001
  expect(() => validateNoise(o, 'studio', 1000, 18000)).toThrow(/sampling gap/)
})
