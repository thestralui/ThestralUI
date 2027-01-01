import { expect, test } from 'bun:test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { nativeMetricFiles } from './native-layout-metrics'
import { proveGateRejection, runFixtureGate, withSourceFixture } from './self-test'
import {
  nativeLayoutViolations,
  nativeLiteralConstants,
} from './native-layout-literals.gate'

test.each([
  ['Widget.swift', 'let size = button.minimumInset ?? 4'],
  [
    'Widget.swift',
    'config.contentInsets = .init(top: .zero, leading: max(0,\n requested ?? 4), bottom: .zero, trailing: token)',
  ],
  ['Widget.swift', 'let local = 4\nlet choice = local\nconfig.imagePadding = choice'],
  [
    'Widget.swift',
    'view.layer.cornerRadius = Values.compact\nenum Values { static let compact: CGFloat = 5 }',
  ],
  ['Widget.swift', 'widthAnchor.constraint(equalToConstant: 36)'],
  ['Widget.swift', 'view.frame = CGRect(x: x, y: y, width: CGFloat(32), height: h)'],
  ['Widget.swift', 'let width = 3 * 4'],
  ['Widget.m', 'view.contentInset = UIEdgeInsetsMake(top,\n 4, base, end);'],
  ['Widget.kt', 'val local = 7\nsetPaddingRelative(local, top, end, base)'],
  ['Widget.kt', 'val insets = fallback ?: 4'],
  ['Widget.kt', 'view.setSize(34.dp, height)'],
  ['Widget.kt', 'minimumHeight = (48 * density).roundToInt()'],
  ['Widget.m', 'view.contentInset = UIEdgeInsetsMake(0, 4, 0, 4);'],
  ['Widget.mm', '[view.widthAnchor constraintEqualToConstant: 42];'],
])('%s rejects a physical layout value in %s', (path, source) => {
  expect(nativeLayoutViolations(path, source).length).toBeGreaterThan(0)
})

test('accepts bridged dimensions, system sizing, relative geometry and comments', () => {
  const source = [
    'let width = host.width / 2',
    'config.imagePadding = theme.spacing',
    'let height = max(PlatformLayout.minimumHitTarget, view.intrinsicContentSize.height)',
    'let bar = BarMark(width: .ratio(0.64))',
    'let text = "padding = 4"',
    '// config.imagePadding = 4',
    'button.contentInsets = .init(top: .zero, leading: minimum, bottom: .zero, trailing: minimum)',
  ].join('\n')
  expect(nativeLayoutViolations('Controls.swift', source)).toEqual([])
})

test('resolves a number declared in another native source', () => {
  const external = new Set(
    nativeLiteralConstants('enum Other { static let custom: CGFloat = 7 }')
  )
  expect(
    nativeLayoutViolations(
      'Host.swift',
      'view.layer.cornerRadius = Other.custom',
      external
    )
  ).toHaveLength(1)
})

test('the workflow rejects an unbridged native radius at its use site', () => {
  const name = 'native-layout-literals'
  withSourceFixture(name, (root) => {
    for (const [relative, content] of nativeMetricFiles) {
      const file = join(root, relative)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, content)
    }
    const file = join(
      root,
      'packages/integrations/system-ui/expo-modules/ios/glass/GlassButtonLayout.swift'
    )
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, 'view.layer.cornerRadius = PlatformLayout.roundedButtonRadius')
    const clean = runFixtureGate(root, [name])
    writeFileSync(file, 'view.layer.cornerRadius = 17')
    proveGateRejection(
      name,
      clean,
      runFixtureGate(root, [name]),
      /native-layout-literal.*cornerRadius = 17/
    )
  })
})
