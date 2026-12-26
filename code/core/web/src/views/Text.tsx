import { stylePropsTextOnly, validStyles } from '@thestralui/helpers'

import { createComponent } from '../createComponent'
import { resolveVariantStyle } from '../helpers/resolveVariantStyle'
import { styledDynamic } from '../helpers/styledDynamic'
import { warnOnce } from '../helpers/warnOnce'
import type {
  StaticConfig,
  ThestralUITextElement,
  TextNonStyleProps,
  TextProps,
  TextStylePropsBase,
} from '../types'

export type Text = ThestralUITextElement

const ellipsisStyle =
  process.env.THESTRALUI_TARGET === 'web'
    ? {
        display: 'inline-block',
        maxWidth: '100%',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }
    : {
        textOverflow: 'ellipsis',
      }

const textConfig: StaticConfig & { variantStyleResolver: typeof resolveVariantStyle } = {
  acceptsClassName: true,
  variantStyleResolver: resolveVariantStyle,
  isText: true,

  defaultProps:
    process.env.THESTRALUI_TARGET === 'web'
      ? undefined
      : {
          suppressHighlighting: true,
        },

  inlineProps: new Set(['maxFontSizeMultiplier']),
  ...(process.env.THESTRALUI_TARGET === 'web' && {
    neverSkipProps: { ellipsizeMode: 1 as const },
  }),

  variants: {
    ...(process.env.THESTRALUI_TARGET === 'web' && {
      ellipsizeMode: styledDynamic<string>((mode) => {
        // CSS draws a single-line ellipsis at the inline end. Inverting
        // direction moves it to the beginning without rewriting the text.
        if (mode === 'head') return { direction: 'rtl', textAlign: 'left' }
        if (mode === 'clip') return { textOverflow: 'clip' }
        if (mode === 'middle' && process.env.NODE_ENV !== 'production') {
          warnOnce(
            'text-middle-ellipsis',
            'Web Text cannot truncate the middle of a line. Using a trailing ellipsis.'
          )
        }
        return null
      }),
      numberOfLines: styledDynamic<number | false>((numberOfLines) => {
        if (!numberOfLines) {
          return {
            maxWidth: 'unset',
            overflow: 'visible',
            textOverflow: 'clip',
            whiteSpace: 'normal',
            WebkitLineClamp: 'unset',
            WebkitBoxOrient: 'unset',
            display: 'unset',
          }
        }
        if (numberOfLines === 1) {
          return {
            display: 'inline-block',
            WebkitLineClamp: 'unset',
            WebkitBoxOrient: 'unset',
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }
        }
        return numberOfLines >= 1
          ? {
              maxWidth: '100%',
              whiteSpace: 'normal',
              textOverflow: 'clip',
              WebkitLineClamp: numberOfLines,
              WebkitBoxOrient: 'vertical',
              display: '-webkit-box',
              overflow: 'hidden',
            }
          : null
      }),
    }),

    ellipsis: {
      true: ellipsisStyle,
    },
  },

  validStyles: {
    ...validStyles,
    ...stylePropsTextOnly,
  },
}

/**
 * Shared by every frontend's Text — see the note on `viewStaticConfig`.
 */
export const textStaticConfig: StaticConfig = textConfig

export const Text = createComponent<
  TextProps,
  Text,
  TextNonStyleProps,
  TextStylePropsBase
>({ ...textStaticConfig, displayName: 'Text' })
