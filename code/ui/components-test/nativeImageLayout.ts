import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import type { ReactTestInstance } from 'react-test-renderer'
import { hostChildren } from './glassNativeFixture'

const yoga = join(
  dirname(createRequire(import.meta.url).resolve('react-native/package.json')),
  'ReactCommon/yoga'
)
const upper = (s: string) => s[0].toUpperCase() + s.slice(1)
const enumName = (s: string) => s.split('-').map(upper).join('')
const cache = new Map<string, number[][]>()
const enums = {
  alignItems: 'Align',
  alignSelf: 'Align',
  alignContent: 'Align',
  display: 'Display',
  flexDirection: 'FlexDirection',
  justifyContent: 'Justify',
  flexWrap: 'Wrap',
  overflow: 'Overflow',
  position: 'PositionType',
} as const
function numeric(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw Error('Unsupported Yoga value: ' + value)
  return value
}

// Feed the mounted native styles to the same Yoga implementation shipped with React Native.
export function imageLayout(root: ReactTestInstance) {
  const nodes: ReactTestInstance[] = []
  const setup: string[] = []
  function visit(host: ReactTestInstance, parent?: number, index = 0) {
    const id = nodes.push(host) - 1
    const node = 'n' + id
    setup.push('auto ' + node + ' = YGNodeNewWithConfig(config);')
    if (parent != null) setup.push(`YGNodeInsertChild(n${parent}, ${node}, ${index});`)
    const style = Object.assign({}, ...[host.props.style].flat(Infinity))
    for (const [key, value] of Object.entries(style)) {
      const set = (name: string, args: string) =>
        setup.push(`YGNodeStyleSet${name}(${node}, ${args});`)
      if (
        /^(width|height|(min|max)(Width|Height)|flex|flexGrow|flexShrink|flexBasis)$/.test(
          key
        )
      ) {
        const percent = typeof value === 'string' && /^-?\d+(?:\.\d+)?%$/.test(value)
        set(
          upper(key) + (percent ? 'Percent' : ''),
          String(numeric(percent ? Number(value.slice(0, -1)) : value))
        )
      } else if (/^(left|right|top|bottom|inset)$/.test(key)) {
        set(
          'Position',
          'YGEdge' + (key === 'inset' ? 'All' : upper(key)) + ', ' + numeric(value)
        )
      } else if (
        /^(padding|margin)(Top|Left|Right|Bottom|Start|End|Horizontal|Vertical)?$/.test(
          key
        )
      ) {
        const [, property, edge] = key.match(/^(padding|margin)(.*)$/)!
        set(upper(property), 'YGEdge' + (edge || 'All') + ', ' + numeric(value))
      } else if (/^border(Top|Left|Right|Bottom|Start|End)?Width$/.test(key)) {
        set('Border', 'YGEdge' + (key.slice(6, -5) || 'All') + ', ' + numeric(value))
      } else if (key === 'gap') {
        set('Gap', 'YGGutterAll, ' + numeric(value))
      } else if (key in enums) {
        const type = key === 'position' ? 'PositionType' : upper(key)
        if (typeof value !== 'string' || !/^[a-z]+(?:-[a-z]+)*$/.test(value))
          throw Error('Unknown Yoga enum: ' + value)
        set(
          type,
          'YG' +
            enums[key as keyof typeof enums] +
            (value === 'nowrap' ? 'NoWrap' : enumName(value))
        )
      } else if (
        !/^(backgroundColor|pointerEvents|opacity|border(?:.*Color|.*Radius|Style|Curve)|outline.*|shadow.*)$/.test(
          key
        )
      ) {
        throw Error('Unhandled native image fixture style: ' + key)
      }
    }
    hostChildren(host).forEach((child, i) => visit(child, id, i))
  }
  visit(root)
  const program = [
    '#include <yoga/Yoga.h>',
    '#include <cstdio>',
    'int main() {',
    'auto config = YGConfigNew(); YGConfigSetErrata(config, YGErrataAll);',
    ...setup,
    'YGNodeCalculateLayout(n0, YGUndefined, YGUndefined, YGDirectionLTR);',
    ...nodes.map(
      (_, i) =>
        `std::printf("%g %g %g %g\\n", YGNodeLayoutGetLeft(n${i}), YGNodeLayoutGetTop(n${i}), YGNodeLayoutGetWidth(n${i}), YGNodeLayoutGetHeight(n${i}));`
    ),
    'YGNodeFreeRecursive(n0); YGConfigFree(config); }',
  ].join('\n')
  let frames = cache.get(program)
  if (!frames) {
    const dir = mkdtempSync(join(tmpdir(), 'native-image-layout-'))
    try {
      const cpp = join(dir, 'layout.cpp'),
        executable = join(dir, 'layout')
      writeFileSync(cpp, program)
      const sources = readdirSync(join(yoga, 'yoga'), {
        recursive: true,
        encoding: 'utf8',
      })
        .filter((path) => path.endsWith('.cpp'))
        .map((path) => join(yoga, 'yoga', path))
      execFileSync(process.env.CXX || 'c++', [
        '-std=c++20',
        '-I' + yoga,
        cpp,
        ...sources,
        '-o',
        executable,
      ])
      frames = execFileSync(executable, { encoding: 'utf8' })
        .trim()
        .split('\n')
        .map((line) => line.split(' ').map(Number))
      cache.set(program, frames)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
  return new Map(nodes.map((node, i) => [node, frames[i]]))
}
