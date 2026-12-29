import { createStyledHOC } from '../../../styling/createStyledHOC'
import { getTokenValue } from '../../../styling/config'
import { isAndroid } from '../../../runtime/environment'
import { styled } from '../../../styling/styled'
import { View } from '../../../styling/types/native-view'
import { type Token } from '../../../styling/types/types'
import { YStack } from '../../layout/stack'
import { FallbackButton } from './fallback-button'
import { FallbackGlass, SolidFrame } from '../../surfaces/glass/same-style-surface.native'
import { isGlassEnabled } from '../../surfaces/glass/material'
import { useButtonTypography } from './use-button-typography'
import type { GlassButtonProps, GlassProps } from '../../surfaces/glass/glass.types'
import { SameStyle } from '../../../behaviors/control-mode/drawnDesign'
import { createPageIndicator } from '../../navigation/page-indicator/drawn-indicator.native'
export { ContextMenu, EditMenu } from '../../overlays/menu/same-style-menus.native'
export { Map } from '../../media/map/same-style-map.native'
import { createMenuButtons } from '../../overlays/menu/menu-button-parts'
export type {
  PullDownButtonProps,
  PopUpOption,
  PopUpButtonProps,
} from '../../overlays/menu/menu-button-parts'
import { useDirection } from '../../../hooks/use-direction'

export { GlassBackdrop } from '../../surfaces/glass/same-style-backdrop.native'
export { useActionPresentation } from '../../overlays/presentation/presentation-context'
export type { PresentationActions } from '../../overlays/presentation/presentation-types'
export { ActionPresentationProvider } from '../../overlays/presentation/same-style-presentations.native'

export { Glass } from '../../surfaces/glass/glass.same-style.native'
const Frame = styled(YStack, { displayName: 'GlassButton' })
export const PageIndicator = createPageIndicator(useDirection)
function titleInset(size: number) {
  return getTokenValue('2' as Token, 'space') ?? size / 2
}

// Only Android uses a Material state layer. Keep its paint inside the
// clipped blur or solid fallback, independent of the system glass path.
function MaterialIconFrame({
  pressedInk,
  children,
  ...face
}: GlassProps & { pressedInk?: GlassProps['tint'] }) {
  return (
    <FallbackGlass {...face}>
      {pressedInk != null ? (
        <View
          aria-hidden
          pointerEvents="none"
          position="absolute"
          inset={0}
          backgroundColor={pressedInk}
          opacity={0.1}
        />
      ) : null}
      {children}
    </FallbackGlass>
  )
}

export const GlassButton = createStyledHOC(Frame, (props: GlassButtonProps) => {
  const typography = useButtonTypography(props)
  const pressed = props['aria-pressed']
  const state = props.accessibilityState
  const accessibilityState =
    typeof pressed === 'boolean' && state?.selected == null
      ? { ...state, selected: pressed }
      : state
  // An open menu must not follow a recycled trigger to a different record.
  // Lists can share either identifier across rows. Android also retains
  // a stale expanded tag when a disabled trigger drops that property.
  const menuKey =
    isAndroid && props.menu?.length
      ? JSON.stringify([props.testID, props.nativeID, isGlassEnabled(props)])
      : undefined
  if (isAndroid && props.title)
    return (
      <SameStyle>
        <FallbackButton
          key={menuKey}
          {...props}
          accessibilityState={accessibilityState}
          filledFrame={SolidFrame}
          minimumTitleInset={titleInset(typography.token.size)}
        />
      </SameStyle>
    )
  return (
    <SameStyle>
      <FallbackButton
        key={menuKey}
        {...props}
        accessibilityState={accessibilityState}
        materialIconFrame={isAndroid ? MaterialIconFrame : undefined}
      />
    </SameStyle>
  )
})

export const { PullDownButton, PopUpButton } = createMenuButtons(GlassButton, false)
