import { emptyTitle, titleWeight, emptyIcon, emptyActions } from './emptyStyle'
import { isWeb } from '@thestralui/constants'
import {
  type ComponentSize,
  createStyledContext,
  type GetProps,
  resolveSizing,
  styled,
  Text,
  View,
  withStaticProperties,
} from '@thestralui/core'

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
      return { padding: size.paddingInline, gap: size.gap, borderRadius: size.radius }
    }),
  },
})

const EmptyIcon = styled(View, {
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
      return { fontSize: size.fontSize, lineHeight: size.lineHeight }
    }),
  },
} as const

const EmptyTitle = styled(Text, {
  ...textStyles,
  displayName: 'EmptyTitle',
  ...(isWeb ? { render: 'h2' } : { accessibilityRole: 'header' }),
  fontFamily: 'heading',
  fontWeight: titleWeight,
  variants: {
    size: styled.dynamic<EmptySize>((value, env) => {
      const size = resolveSizing(value, env)
      if (size) return emptyTitle(size)
    }),
  },
})

const EmptyDescription = styled(Text, {
  ...textStyles,
  displayName: 'EmptyDescription',
  ...(isWeb && { render: 'p' }),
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

export const Empty = withStaticProperties(EmptyFrame, {
  Icon: EmptyIcon,
  Title: EmptyTitle,
  Description: EmptyDescription,
  Actions: EmptyActions,
})

export type EmptyProps = GetProps<typeof EmptyFrame>
export type EmptyIconProps = GetProps<typeof EmptyIcon>
export type EmptyTitleProps = GetProps<typeof EmptyTitle>
export type EmptyDescriptionProps = GetProps<typeof EmptyDescription>
export type EmptyActionsProps = GetProps<typeof EmptyActions>
