import React from 'react'
import { describe, expect, test } from 'vitest'
import {
  ThestralUIProvider,
  createFont,
  createThestralUI,
  styled,
} from 'thestralui/styling'
import { Input, TextArea } from '@thestralui/ui/components/forms/input/input.skin'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { render } from '@testing-library/react-native'

const defaults = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...defaults,
  fonts: {
    body: createFont({
      ...defaults.fonts.body,
      family: 'System',
      size: { ...defaults.fonts.body.size, 'Body-sm': 14, 'Body-md': 16, true: 16 },
      lineHeight: {
        ...defaults.fonts.body.lineHeight,
        'Body-sm': 20,
        'Body-md': 24,
        true: 24,
      },
      weight: {
        ...defaults.fonts.body.weight,
        'Body-sm': '500',
        'Body-md': '400',
        true: '400',
      },
    }),
  },
  settings: { defaultFont: 'body' },
})
const tokens = {
  fontSize: '$Body-sm',
  lineHeight: '$Body-sm',
  fontWeight: '$Body-sm',
} as const

describe('styled input font tokens', () => {
  for (const [name, Base] of Object.entries({ Input, TextArea })) {
    for (const placement of [
      'variant',
      'branch family',
      'root family',
      'inherited family',
      'root',
    ]) {
      test(`${name}: ${placement}`, () => {
        const Parent =
          placement === 'inherited family' ? styled(Base, { fontFamily: '$body' }) : Base
        const Component = styled(Parent, {
          ...(placement === 'root' ? tokens : {}),
          ...(placement === 'root family' ? { fontFamily: '$body' } : {}),
          variants: {
            size: {
              sm: {
                ...(placement === 'branch family' ? { fontFamily: '$body' } : {}),
                ...tokens,
              },
            },
          },
        } as const)
        const tree = render(
          <ThestralUIProvider config={config}>
            <Component
              testID="target"
              {...(placement === 'root' ? {} : { size: 'sm' as const })}
            />
          </ThestralUIProvider>
        )
        const style = (tree.toJSON() as any).props.style
        expect(
          Object.assign({}, ...(Array.isArray(style) ? style.flat(Infinity) : [style]))
        ).toMatchObject({
          fontSize: 14,
          lineHeight: 20,
          fontWeight: 500,
        })
        tree.unmount()
      })
    }
    test.each([undefined, true, false, 'xs', 'sm', 'md', 'lg', 'xl'])(
      `%s keeps ${name} defaults`,
      (size) => {
        const tree = render(
          <ThestralUIProvider config={config}>
            <Base testID="target" size={size as any} />
          </ThestralUIProvider>
        )
        const style = (tree.toJSON() as any).props.style
        expect(
          Object.assign({}, ...(Array.isArray(style) ? style.flat(Infinity) : [style]))
            .lineHeight
        ).toBeUndefined()
        tree.unmount()
      }
    )
    test(`${name} gives call-site leading precedence over a variant`, () => {
      const Component = styled(Base, { variants: { size: { sm: tokens } } } as any)
      const tree = render(
        <ThestralUIProvider config={config}>
          <Component testID="target" size="sm" lineHeight="32px" />
        </ThestralUIProvider>
      )
      const style = (tree.toJSON() as any).props.style
      expect(
        Object.assign({}, ...(Array.isArray(style) ? style.flat(Infinity) : [style]))
          .lineHeight
      ).toBe(32)
      tree.unmount()
    })
  }
})
