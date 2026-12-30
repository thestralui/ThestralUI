import { htmlTemplates } from '../../../styling/html/htmlHosts'

import {
  emptyTitle,
  emptyDescription,
  emptyGap,
  titleWeight,
  emptyIcon,
  emptyIconChild,
  emptyActions,
} from './empty-style'
import { systemEmpty } from './system-empty'
import { isWeb } from '../../../runtime/environment'
import { type ComponentSize, type GetProps } from '../../../styling/types/types'
import { createStyledContext } from '../../../styling/createStyledContext'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { resolveSizing } from '../../../styling/resolveSizing'
import { styled } from '../../../styling/styled'
import { Text } from '../../../styling/types/native-view'
import { View } from '../../../styling/types/native-view'
import { withStaticProperties } from '../../../styling/withStaticProperties'

export type EmptySize = ComponentSize | boolean

const EmptyContext = createStyledContext<{ size: EmptySize }>({ size: true })

const EmptyFrame = styled(View, {
  displayName: 'Empty',
  context: EmptyContext,
  ...(isWeb ? { role: 'group' } : { accessible: false }),
  flexDirection: 'column',
  alignSelf: 'stretch',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 0,
  backgroundColor: 'background',
  variants: {
    size: styled.dynamic<EmptySize>((value, env) => {
      const size = resolveSizing(value, env)
      if (!size) return
      return {
        padding: size.paddingInline,
        gap: emptyGap(size),
        borderRadius: size.radius,
      }
    }),
  },
})

const EmptyIconFrame = styled(View, {
  displayName: 'EmptyIcon',
  ...emptyIcon,
  context: EmptyContext,
  ...(isWeb
    ? { 'aria-hidden': true }
    : {
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants',
      }),
  alignItems: 'center',
  justifyContent: 'center',
  maxWidth: '100%',
  variants: {
    size: styled.dynamic<EmptySize>((value, env) => {
      const size = resolveSizing(value, env)
      if (!size) return
      return { minWidth: size.icon, minHeight: size.icon }
    }),
  },
})

const EmptyIcon: typeof EmptyIconFrame = createStyledHOC(EmptyIconFrame, (props, ref) => {
  const { children, ...frame } = props as GetProps<typeof EmptyIconFrame>
  return (
    <EmptyIconFrame {...frame} ref={ref}>
      {emptyIconChild(children)}
    </EmptyIconFrame>
  )
})

const textStyles = {
  context: EmptyContext,
  textAlign: 'center',
  maxWidth: '100%',
  margin: 0,
  color: 'color',
  ...(isWeb
    ? { whiteSpace: 'normal', overflowWrap: 'anywhere' }
    : { allowFontScaling: true }),
  variants: {
    size: styled.dynamic<EmptySize>((value, env) => {
      const size = resolveSizing(value, env)
      if (!size) return
      return emptyDescription(size, env.theme)
    }),
  },
} as const

const EmptyTitle = styled(Text, {
  ...textStyles,
  displayName: 'EmptyTitle',
  ...(isWeb ? { render: htmlTemplates.h2.type } : { accessibilityRole: 'header' }),
  fontFamily: 'heading',
  fontWeight: titleWeight,
  variants: {
    size: styled.dynamic<EmptySize>((value, env) => {
      const size = resolveSizing(value, env)
      if (size) return emptyTitle(size, env.theme)
    }),
  },
})

const EmptyDescription = styled(Text, {
  ...textStyles,
  displayName: 'EmptyDescription',
  ...(isWeb && { render: htmlTemplates.p.type }),
  fontFamily: 'body',
})

const EmptyActions = styled(View, {
  displayName: 'EmptyActions',
  ...emptyActions,
  context: EmptyContext,
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'center',
  maxWidth: '100%',
  variants: {
    size: styled.dynamic<EmptySize>((value, env) => {
      const size = resolveSizing(value, env)
      if (!size) return
      return { gap: size.gap }
    }),
  },
})

const parts = {
  Icon: EmptyIcon,
  Title: EmptyTitle,
  Description: EmptyDescription,
  Actions: EmptyActions,
}
const EmptyRoot: typeof EmptyFrame = isWeb
  ? EmptyFrame
  : createStyledHOC(
      EmptyFrame,
      (props: EmptyProps, ref) =>
        systemEmpty(props, parts, ref) ?? <EmptyFrame {...props} ref={ref} />,
      { disableTheme: true }
    )
export const Empty = withStaticProperties(EmptyRoot, parts)

export type EmptyProps = GetProps<typeof EmptyFrame>
export type EmptyIconProps = GetProps<typeof EmptyIcon>
export type EmptyTitleProps = GetProps<typeof EmptyTitle>
export type EmptyDescriptionProps = GetProps<typeof EmptyDescription>
export type EmptyActionsProps = GetProps<typeof EmptyActions>
