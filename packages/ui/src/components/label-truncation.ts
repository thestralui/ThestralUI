import type { TextProps } from '../styling/types/types'

const singleLine = {
  textOverflow: 'ellipsis',
  ...(process.env.THESTRALUI_TARGET === 'web' &&
    ({
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      maxWidth: '100%',
    } as const)),
} as const

export function labelTruncation(
  { ellipsis, numberOfLines }: Pick<TextProps, 'ellipsis' | 'numberOfLines'>,
  env: { largeText?: boolean }
) {
  if (numberOfLines == null && (ellipsis ?? !env.largeText) === true) return singleLine
}
