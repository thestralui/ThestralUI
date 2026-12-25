'use client'

import { getFontSized, type GetFontSizedInput } from '@thestralui/get-font-sized'
import type { GetProps } from '@thestralui/web'
import { Text, styled } from '@thestralui/web'

const SizableTextFrame = styled(Text, {
  displayName: 'SizableText',
  fontFamily: 'body',
  color: 'color',
  size: true,
  variants: {
    size: getFontSized,
  },
})

export const SizableText = SizableTextFrame.resolve((props, env) => {
  // Native size variants already use the authored family. Running the
  // inherited size again would erase heading and responsive overrides.
  if (process.env.THESTRALUI_TARGET === 'native') {
    if (typeof props.fontSize === 'number' && props.size === true)
      return { lineHeight: 'normal' }
    return {}
  }
  if (props.fontFamily === 'inherit') {
    return { fontFamily: 'inherit' }
  }

  // This replaces the old `fontFamily: { any: ... }` variant. Only an
  // authored fontFamily prop triggered that variant; running it for the
  // component's inherited base family would let this resolver overwrite a
  // later variant's size (for example H1's unstyled=false -> size=10).
  if (props.fontFamily === undefined) {
    return {}
  }

  const size =
    props.size === true && props.fontSize ? props.fontSize : (props.size ?? true)
  return getFontSized(size as GetFontSizedInput, env)
})

SizableText.staticConfig.inlineProps = new Set([
  ...(SizableText.staticConfig.inlineProps || []),
  'maxFontSizeMultiplier',
])

export type SizableTextProps = GetProps<typeof SizableText>
