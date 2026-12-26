'use client'

// Standalone mobile captions use the platform body appearance. An associated
// or interactive label keeps the same hit target as its control.
import {
  createStyledHOC,
  type GetProps,
  isAndroid,
  isIos,
  isWeb,
  styled,
} from '@thestralui/core'
import { nativeControlTarget } from '@thestralui/helpers-thestralui'
import { Label as UiLabel } from '@thestralui/label'
import { getBodyTextColor, labelText } from '@thestralui/text'
import { useInlineText, withPlainLabel } from '@thestralui/text/internal-runtime'
import { useState } from 'react'

const LabelFrame = styled(UiLabel, {
  displayName: 'Label',
  color: isWeb ? 'color press:color-press' : 'color',
})

export type LabelProps = GetProps<typeof LabelFrame> & { htmlFor?: string }

// iOS lays text at the top of a minimum-height paragraph. Center its actual
// lines without increasing the line height or changing the press responder.
const LinkedLabel = isIos
  ? createStyledHOC(LabelFrame, function LinkedLabel(props, ref) {
      const [inset, setInset] = useState(0)
      if (useInlineText()) return <LabelFrame {...props} ref={ref} />
      return (
        <LabelFrame
          paddingVertical={inset}
          {...props}
          ref={ref}
          onTextLayout={(event) => {
            const lines = event.nativeEvent.lines
            const last = lines.at(-1)
            if (last) {
              const height = last.y + last.height - lines[0].y
              setInset(Math.max(0, (nativeControlTarget.minimum - height) / 2))
            }
            props.onTextLayout?.(event)
          }}
        />
      )
    })
  : LabelFrame

export const Label = isWeb
  ? LabelFrame
  : createStyledHOC(
      LabelFrame,
      withPlainLabel((props: LabelProps, ref) => {
        const interactive = props.htmlFor || props.onPress || props.onLongPress
        const plain =
          !interactive &&
          !props.theme &&
          !props.render &&
          !props.asChild &&
          !props.size &&
          !props.fontFamily
        const Frame =
          interactive && !props.render && !props.asChild ? LinkedLabel : LabelFrame
        return (
          <Frame
            {...(interactive && {
              ...nativeControlTarget.minimumFrame,
              color: 'color press:color-press',
            })}
            {...(plain && labelText)}
            {...(plain && isAndroid && { color: getBodyTextColor() })}
            {...props}
            ref={ref}
          />
        )
      }),
      { disableTheme: true }
    )
