import { compileFunction } from 'node:vm'
import { transform } from 'esbuild'
import { createRequire } from 'node:module'
import * as React from 'react'
import TestRenderer, { act } from 'react-test-renderer'
import { describe, expect, test } from 'vitest'

import { extractForNative } from './lib/extract'

Error.stackTraceLimit = Number.POSITIVE_INFINITY
process.env.THESTRALUI_TARGET = 'native'

window['React'] = React

describe('flatten-tests', () => {
  test('reuses a lowered static style across native renders', async () => {
    const output = await extractForNative(`
      import { View } from 'thestralui'

      export function Test({ revision }) {
        return (
          <View
            testID={revision ? 'after' : 'before'}
            width={20}
            height={20}
            backgroundColor="rgb(1,2,3)"
          />
        )
      }
    `)
    const executable = await transform(output.code, {
      format: 'cjs',
      jsx: 'automatic',
      loader: 'tsx',
      platform: 'node',
      target: 'node20',
    })
    const compiledModule = { exports: {} as Record<string, unknown> }
    const require = createRequire(import.meta.url)
    compileFunction(executable.code, ['require', 'module', 'exports'], {
      filename: 'flatten.native.test.tsx.compiled.cjs',
    })(require, compiledModule, compiledModule.exports)
    const Test = compiledModule.exports.Test as React.ComponentType<{
      revision: number
    }>
    let rendered: TestRenderer.ReactTestRenderer
    await act(async () => {
      rendered = TestRenderer.create(<Test revision={0} />)
    })
    const before = rendered!.root.find(
      (node) => (node.type as React.ElementType | string) === 'View'
    )
    expect(before.props.style).toEqual({
      width: 20,
      height: 20,
      backgroundColor: 'rgb(1,2,3)',
    })
    const beforeStyle = before.props.style

    await act(async () => {
      rendered!.update(<Test revision={1} />)
    })
    const after = rendered!.root.find(
      (node) => (node.type as React.ElementType | string) === 'View'
    )
    expect(after.props.style).toBe(beforeStyle)

    await act(async () => {
      rendered!.unmount()
    })
  })

  test(`flattened without extra attributes`, async () => {
    const output = await extractForNative(`
      import { YStack } from 'thestralui'
      import { useMedia } from 'thestralui'

      export function Test(isLoading) {
        const media = useMedia()

        return (
          <YStack
            y={10}
            x={20}
            rotate="10deg"
          />
        )
      }
    `)

    expect(output?.code).toContain('<__ThestralUINativeView')
    // extraction uses the same authored-order accumulator as runtime
    expect(output?.code).toContain(
      '"transform":[{"translateY":10},{"translateX":20},{"rotate":"10deg"}]'
    )
  })

  test('flattened media queries', async () => {
    const output = await extractForNative(`
      import { YStack } from 'thestralui'
      import { useMedia } from 'thestralui'

      export function Test(isLoading) {
        const media = useMedia()

        return (
          <YStack
            y={10}
            x={20}
            rotate="10deg"
            {...media.sm && {
              scale: 2,
              borderRadius: 10,
              backgroundColor: isLoading ? 'red' : 'blue'
            }}
          />
        )
      }
    `)

    const code = output?.code ?? ''

    expect(code).toMatchSnapshot()

    expect(code).toContain('...media.sm &&')
    expect(code).toContain("backgroundColor: isLoading ? 'red' : 'blue'")
    expect(code).toContain('<YStack')
  })

  test(`work with experimentalFlattenThemesOnNative`, async () => {
    const output = await extractForNative(`
      import { YStack } from 'thestralui'

      export function Test(isLoading) {
        return (
          <YStack
            y={10}
            x={20}
            rotate="10deg"
            backgroundColor="background"
          />
        )
      }
    `)

    expect(output?.code).toMatchSnapshot()
  })

  test(`work with experimentalFlattenThemesOnNative + ternary`, async () => {
    const output = await extractForNative(`
      import { View } from 'thestralui'

      export function Test() {
        return (
          <View backgroundColor={showBackground ? 'color-1' : 'color-2'} />
        )
      }
    `)

    expect(output?.code).toMatchSnapshot()
  })

  test(`allow invalid identifier`, async () => {
    const output = await extractForNative(`
        import { View } from 'thestralui'
        export function Test() {
          return (
            <View backgroundColor='invalid-identifier' />
          )
        }
      `)

    expect(output?.code).toContain('<__ThestralUINativeView')
    expect(output?.code).toContain('"backgroundColor":')
  })

  test(`bails on runtime event handlers — a bare RN View ignores onPress`, async () => {
    const output = await extractForNative(`
      import { View } from 'thestralui'
      export function Test() {
        return (
          <View
            width={60}
            backgroundColor="rgb(1,2,3)"
            onPress={() => console.info('pressed')}
          />
        )
      }
    `)
    const code = output?.code ?? ''
    expect(code).toContain('onPress')
    expect(code).toContain('<View')
    expect(code).not.toContain('__ThestralUINativeView')
  })

  test('disabled native stacks preserve their accessibility state with or without a press handler', async () => {
    const { code } = await extractForNative(`
      import { XStack, styled } from 'thestralui'
      const Inactive = styled(XStack, { disabled: true })
      export function Controls({ press }) {
        return <>
          <XStack role="button" accessibilityLabel="Pay" disabled width={60} />
          <XStack role="button" accessibilityLabel="Book" disabled width={60} onPress={press} />
          <Inactive role="button" accessibilityLabel="Save" width={60} />
        </>
      }
    `)
    expect(code.match(/<XStack /g)).toHaveLength(2)
    expect(code).toContain('accessibilityLabel="Pay"')
    expect(code).toContain('accessibilityLabel="Book"')
    expect(code).toContain('<Inactive role="button" accessibilityLabel="Save"')
  })

  test.each([false, true])(
    'extracts scalar native clips and retains patterned or mixed corners (fast path %s)',
    async (nativeFastPath) => {
      const { code } = await extractForNative(
        `
        import { XStack, styled } from 'thestralui'
        import { html, style } from '@thestralui/core/dom'
        const Clipped = styled(XStack, { overflow: 'hidden', borderRadius: 100 })
        const frame = style({ overflow: 'hidden' })
        const corners = style({ borderRadius: 75 })
        export function Rows({ dashed, radius }) {
          return <>
            <Clipped testID="clip" />
            <XStack testID="dash" borderStyle="dashed" borderRadius={9999} />
            <XStack testID="outline" outlineStyle="dotted" borderRadius={20} />
            <XStack testID="percent" overflow="hidden" borderRadius="50%" />
            <XStack testID="negative" overflow="hidden" borderRadius={-8} />
            <XStack testID="conditional" borderStyle={dashed ? 'dotted' : 'solid'} borderRadius={80} />
            <XStack testID="dynamic" overflow="hidden" borderRadius={radius ? 30 : 75} />
            <XStack testID="combined" overflow={dashed ? 'hidden' : 'visible'} borderRadius={radius ? 0 : 75} />
            <XStack testID="mixed" overflow="hidden" borderRadius={30} borderTopStartRadius={0} />
            <XStack testID="mixedDynamic" overflow="hidden" borderRadius={30} borderBottomRightRadius={radius ? 0 : 14} />
            <XStack testID="ordinary" borderStyle="solid" borderRadius={15} />
            <html.div testID="styled" style={[frame, corners]} />
          </>
        }
      `,
        { options: { experimental: { nativeFastPath } } }
      )
      expect(code).toMatch(/<__ThestralUINative\w+ [^>]*testID="clip"/)
      expect(code).toContain('<html.div testID="styled"')
      for (const id of ['dynamic', 'combined']) {
        expect(code).toMatch(new RegExp(`<__ThestralUIStableView\\d+ testID="${id}"`))
      }
      for (const id of [
        'dash',
        'outline',
        'percent',
        'negative',
        'conditional',
        'mixed',
        'mixedDynamic',
      ]) {
        expect(code).toContain(`<XStack testID="${id}"`)
      }
      expect(code).toMatch(/<__ThestralUINative\w+ testID="ordinary"/)
    }
  )

  test('retains native modal mapping and an authored trait that overrides a styled role', async () => {
    const { code } = await extractForNative(`
      import { XStack, styled } from 'thestralui'
      const Action = styled(XStack, { role: 'button' })
      export function Controls({ modal }) {
        return <XStack aria-modal={modal} width={80}>
          <Action accessibilityRole="link" accessibilityLabel="Map" width={40} />
        </XStack>
      }
    `)
    expect(code).toContain('<XStack aria-modal={modal}')
    expect(code).toContain('<Action accessibilityRole="link"')
  })

  test(`bails on pointer event handlers — usePointerEvents maps them to touch at runtime`, async () => {
    const output = await extractForNative(`
      import { View } from 'thestralui'
      export function Test() {
        return (
          <View
            width={60}
            backgroundColor="rgb(1,2,3)"
            onPointerDown={() => console.info('down')}
          />
        )
      }
    `)
    const code = output?.code ?? ''
    expect(code).toContain('onPointerDown')
    expect(code).toContain('<View')
    expect(code).not.toContain('__ThestralUINativeView')
  })

  test(`bails on asChild — the runtime renders a Slot, not a host view`, async () => {
    const output = await extractForNative(`
      import { View } from 'thestralui'
      export function Test() {
        return (
          <View asChild width={60} backgroundColor="rgb(1,2,3)">
            <View width={10} height={10} />
          </View>
        )
      }
    `)
    const code = output?.code ?? ''
    const outer = code.slice(code.indexOf('return ('))
    expect(outer.match(/<(__ThestralUINativeView|View)\b/)?.[1]).toBe('View')
    expect(code).toContain('asChild')
  })

  test(`bails on the container props — they provide the '@' context descendants read`, async () => {
    for (const prop of [
      'container',
      'container="side"',
      'containerName="side"',
      'containerType="size"',
    ]) {
      const output = await extractForNative(`
        import { View } from 'thestralui'
        export function Test() {
          return (
            <View ${prop} width={60} backgroundColor="rgb(1,2,3)">
              <View width={10} height={10} />
            </View>
          )
        }
      `)
      const code = output?.code ?? ''
      const outer = code.slice(code.indexOf('return ('))
      expect(outer.match(/<(__ThestralUINativeView|View)\b/)?.[1]).toBe('View')
    }
  })

  test(`preserves the complete runtime candidate on a state-clause bailout`, async () => {
    const output = await extractForNative(`
      import { View } from 'thestralui'
      export function Test() {
        return (
          <View
            width={60}
            height={40}
            backgroundColor="rgb(1,2,3)"
            opacity="hover:0.5 press:0.8"
          />
        )
      }
    `)
    const code = output?.code ?? ''
    expect(code).toContain('width={60}')
    expect(code).toContain('backgroundColor="rgb(1,2,3)"')
    expect(code).toContain('hover:0.5 press:0.8')
    expect(code).toContain('<View')
    expect(code).not.toContain('__ThestralUINativeView')
  })

  test(`keeps theme tokens inline on a state-clause bailout`, async () => {
    const output = await extractForNative(`
      import { View } from 'thestralui'
      export function Test() {
        return (
          <View
            width={60}
            height={40}
            backgroundColor="gray-2"
            opacity="press:0.8"
          />
        )
      }
    `)
    const code = output?.code ?? ''
    expect(code).toContain('width={60}')
    expect(code).toContain('backgroundColor="gray-2"')
    expect(code).toContain('press:0.8')
    expect(code).not.toContain('__ThestralUINativeView')
  })

  // TODO make this work:
  // test.skip(`keeps style object a single object case 2`, async () => {
  //   const output = await extractForNative(`
  //     import { View } from 'thestralui'

  //     export function Test() {
  //       return (
  //         <View position="absolute" key={0} right="2" top="2" />
  //       )
  //     }
  //   `)

  //   // just one sheet
  //   expect(output?.code).toContain(`style={_sheet["0"]}`)
  // })
})
