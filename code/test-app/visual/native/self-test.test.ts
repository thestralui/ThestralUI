import { expect, test } from 'bun:test'
import {
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import {
  proveGateRejection,
  runFixtureGate,
  withSourceFixture,
} from '../../../../scripts/gates/self-test'
import { families, schemes } from '../matrix'
import { androidCaretVisible } from './androidControls'
import { compareScreenshots } from './compare'
import { dimensions, masksFor, screenshots } from './config'
import { pendingIOSFrame } from './iosFrame'
import { nativeCases } from './roster'

test('native comparison checks RGBA tolerance and the changed share outside masks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'native-visual-pixels-'))
  try {
    const expected = join(dir, 'expected.png')
    const actual = join(dir, 'actual.png')
    const diff = join(dir, 'results/diff.png')
    const tile = new PNG({ width: 100, height: 100 })
    tile.data.fill(255)
    writeFileSync(expected, PNG.sync.write(tile))
    writeFileSync(actual, PNG.sync.write(tile))
    expect(compareScreenshots(expected, actual, diff)).toEqual({
      changed: 0,
      total: 10000,
      passed: true,
    })
    tile.data[0] -= 8
    tile.data[4] -= 9
    writeFileSync(actual, PNG.sync.write(tile))
    expect(compareScreenshots(expected, actual, diff)).toEqual({
      changed: 1,
      total: 10000,
      passed: true,
    })
    expect(existsSync(diff)).toBe(false)

    tile.data[11] = 0
    writeFileSync(actual, PNG.sync.write(tile))
    expect(compareScreenshots(expected, actual, diff)).toEqual({
      changed: 2,
      total: 10000,
      passed: false,
    })
    const saved = PNG.sync.read(readFileSync(diff))
    expect(saved.data.readUInt32BE(4)).toBe(0xff0055ff)
    expect(saved.data.readUInt32BE(8)).toBe(0xff0055ff)

    const first = { x: 1, y: 0, width: 1, height: 1, reason: 'Animated test tile' }
    expect(compareScreenshots(expected, actual, diff, [first])).toEqual({
      changed: 1,
      total: 9999,
      passed: false,
    })
    expect(
      compareScreenshots(expected, actual, diff, [first, { ...first, width: 2 }])
    ).toEqual({
      changed: 0,
      total: 9998,
      passed: true,
    })
    expect(existsSync(diff)).toBe(false)
    for (const invalid of [{ reason: '' }, { x: -1 }, { width: 100 }]) {
      expect(() =>
        compareScreenshots(expected, actual, diff, [{ ...first, ...invalid }])
      ).toThrow('Invalid native visual mask')
    }
    writeFileSync(actual, PNG.sync.write(new PNG({ width: 101, height: 100 })))
    expect(compareScreenshots(expected, actual, diff).passed).toBe(false)
    expect(PNG.sync.read(readFileSync(diff)).width).toBe(101)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('native visual gate checks both rosters and rejects stale configurations', () => {
  const gate = 'native-visual'
  withSourceFixture(gate, (root) => {
    const app = join(root, 'code/test-app')
    const baselines = join(app, 'visual/baselines-native')
    mkdirSync(baselines, { recursive: true })
    // The temporary app records which compare scripts the gate requests, without devices.
    writeFileSync(
      join(app, 'package.json'),
      JSON.stringify({
        scripts: {
          'visual:native': 'echo native-comparison-probe',
        },
      })
    )
    // Specify the expected product independently of the gate and capture manifest.
    const rosters = [
      ['native', nativeCases, ['ios-glass', 'ios-compat', 'android']],
      ['styled', Object.keys(families), ['ios', 'android']],
    ] as const
    const paths = new Set<string>()
    for (const [set, names, configurations] of rosters) {
      for (const config of configurations) {
        mkdirSync(join(baselines, set, config), { recursive: true })
        const tile = join(app, config + '.png')
        if (!existsSync(tile))
          writeFileSync(tile, PNG.sync.write(new PNG(dimensions[config])))
        for (const name of names) {
          for (const scheme of schemes) {
            const path = `${set}/${config}/${name}-${scheme}.png`
            linkSync(tile, join(baselines, path))
            paths.add(path)
          }
        }
      }
    }
    expect(screenshots).toHaveLength(paths.size)
    for (const { set, config, name, scheme, path } of screenshots) {
      expect(path).toBe(`${set}/${config}/${name}-${scheme}.png`)
      expect(paths.delete(path)).toBe(true)
    }
    const before = runFixtureGate(root, [gate])
    if (process.platform === 'darwin') {
      expect(before.output).toContain('native-comparison-probe')
    }
    rmSync(join(baselines, 'native/ios-compat/Glass-dark.png'))
    rmSync(join(baselines, 'styled/ios/Avatar-dark.png'))
    for (const [path, wrongTile] of [
      ['native/ios-glass/GlassButton-light.png', 'android.png'],
      ['styled/android/Button-light.png', 'ios.png'],
    ]) {
      rmSync(join(baselines, path))
      linkSync(join(app, wrongTile), join(baselines, path))
    }
    linkSync(join(app, 'android.png'), join(baselines, 'native/android/Extra-dark.png'))
    mkdirSync(join(baselines, 'styled/ios-plain'))
    linkSync(join(app, 'ios.png'), join(baselines, 'styled/ios-plain/Avatar-dark.png'))
    const after = runFixtureGate(root, [gate])
    proveGateRejection(gate, before, after, /Missing native\/ios-compat\/Glass-dark\.png/)
    expect(after.output).toContain('Missing styled/ios/Avatar-dark.png')
    expect(after.output).toContain('Unreferenced native/android/Extra-dark.png')
    expect(after.output).toContain('Unreferenced styled/ios-plain/Avatar-dark.png')
    expect(after.output).toMatch(
      /Invalid PNG or dimensions .*native\/ios-glass\/GlassButton-light\.png/
    )
    expect(after.output).toMatch(
      /Invalid PNG or dimensions .*styled\/android\/Button-light\.png/
    )
    expect(after.output).not.toContain('native-comparison-probe')
  })
}, 30_000)

test('Android compares the entire frame and captures both blinking fields with the caret visible', () => {
  for (const { config, name } of screenshots) {
    if (config === 'android') expect(masksFor(config, name)).toEqual([])
  }
  for (const [field, x, y] of [
    ['AlertTextField', 198, 773],
    ['NavigationSearchField', 128, 140],
  ] as const) {
    const frame = new PNG(dimensions.android)
    for (const [background, cursor] of [
      [0xece6f0ff, 0x6750a4ff],
      [0x2b2930ff, 0xd0bcffff],
    ]) {
      for (let i = x - 3; i <= x + 3; i++)
        frame.data.writeUInt32BE(background, (y * frame.width + i) * 4)
      expect(androidCaretVisible(field, frame)).toBe(false)
      for (let i = x - 2; i <= x + 2; i++) {
        frame.data.writeUInt32BE(cursor, (y * frame.width + i) * 4)
        expect(androidCaretVisible(field, frame)).toBe(i === x + 2)
      }
    }
  }
})

test('MapKit labels and the center pin are included in both iOS comparisons', () => {
  for (const config of ['ios-glass', 'ios-compat'] as const) {
    expect(masksFor(config, 'Map')).toEqual([])
  }
})

test('every pixel including both system bars is checked on every device', () => {
  for (const { config, name } of screenshots) {
    expect(masksFor(config, name)).toEqual([])
  }
})

test('iPhone capture waits for the launch UI to clear and the insertion point to turn fully opaque', () => {
  const frame = new PNG(dimensions.ios)
  const fill = (x: number, y: number, count: number, pixel: number) => {
    for (let i = x; i < x + count; i++)
      frame.data.writeUInt32BE(pixel, (y * frame.width + i) * 4)
  }
  const ready = () => pendingIOSFrame(frame, 'ios-glass', 'Glass')
  frame.data.fill(255)
  expect(ready()).toBeUndefined()
  fill(414, 96, 378, 0x000000ff)
  expect(ready()).toBe('Dynamic Island')
  frame.data.fill(255)
  for (let y = 2583; y < 2598; y++) fill(400, y, 406, 0x646465ff)
  expect(ready()).toBe('home indicator')
  for (const [config, name, x, top, bottom] of [
    ['ios-glass', 'NavigationSearchField', 167, 244, 307],
    ['ios-glass', 'AlertTextField', 213, 871, 937],
    ['ios-compat', 'NavigationSearchField', 142, 215, 278],
    ['ios-compat', 'AlertTextField', 265, 948, 999],
  ] as const) {
    frame.data.fill(255)
    expect(pendingIOSFrame(frame, config, name)).toBe('opaque caret')
    const y = Math.ceil((top + bottom) / 2)
    fill(x, y, 6, 0x426bf2ff)
    expect(pendingIOSFrame(frame, config, name)).toBe('opaque caret')
    for (let row = top; row <= bottom; row++) fill(x + 1, row, 4, 0x426bf2ff)
    fill(x + 5, y, 1, 0x436bf2ff)
    expect(pendingIOSFrame(frame, config, name)).toBe('opaque caret')
    fill(x + 5, y, 1, 0x426bf2ff)
    expect(pendingIOSFrame(frame, config, name)).toBeUndefined()
  }
})
