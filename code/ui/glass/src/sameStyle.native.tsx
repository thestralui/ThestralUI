import {
  createStyledHOC,
  getTokenValue,
  isAndroid,
  styled,
  View,
  type Token,
} from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import { FallbackButton } from './FallbackButton'
import { FallbackGlass, SolidFrame } from './sameStyleSurface.native'
import { isGlassEnabled } from './material'
import { useButtonTypography } from './useControlTypography'
import type { GlassButtonProps, GlassProps } from './types'
import { PortableMap } from './PortableMap'
import type { MapProps } from './systemServiceTypes'
import { SameStyle } from './drawnDesign'
import * as menus from './DrawnInteractionMenu'
import type { ContextMenuProps, EditMenuProps } from './interactionTypes'
import { TouchPageIndicator } from './sameStylePageIndicator.native'
import type { PageIndicatorProps } from './pageIndicatorModel'
import { useDirection } from '@thestralui/use-direction'

export { GlassBackdrop } from './sameStyleBackdrop.native'
export { useActionPresentation } from './presentationContext'
export type { PresentationActions } from './presentationTypes'
export { ActionPresentationProvider } from './sameStylePresentations.native'

export { Glass } from './sameStyleGlass.native'
const Frame = styled(YStack, { displayName: 'GlassButton' })
export function ContextMenu(props: ContextMenuProps) {
  return (
    <SameStyle>
      <menus.ContextMenu key={props.testID} {...props} />
    </SameStyle>
  )
}
export function EditMenu(props: EditMenuProps) {
  return (
    <SameStyle>
      <menus.EditMenu key={props.testID} {...props} />
    </SameStyle>
  )
}
export function PageIndicator(props: PageIndicatorProps) {
  const direction = useDirection(props.direction)
  return (
    <SameStyle>
      <TouchPageIndicator key={props.testID} {...props} direction={direction} />
    </SameStyle>
  )
}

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

const usesUIKitButton = false
import type { MenuItem } from './menuModel'

type ButtonProps = Omit<GlassButtonProps, 'menu' | 'menuTrigger' | 'menuSelection'>
export type PullDownButtonProps = Omit<ButtonProps, 'items'> & {
  items: readonly MenuItem[]
}
export function PullDownButton({ items, ...props }: PullDownButtonProps) {
  return <GlassButton {...props} menu={items} />
}

export type PopUpOption = {
  value: string
  title: string
  systemImage?: string
  disabled?: boolean
}
export type PopUpButtonProps = ButtonProps & {
  value: string
  options: readonly PopUpOption[]
  onValueChange: (value: string) => void
}
export function PopUpButton({
  value,
  options,
  onValueChange,
  ...props
}: PopUpButtonProps) {
  const choice = options.find((option) => option.value === value)
  const items = options.map(
    (option): MenuItem => ({
      id: option.value,
      title: option.title,
      disabled: option.disabled,
      systemImage: option.systemImage,
      state: option.value === value ? 'on' : 'off',
      onPress: () => onValueChange(option.value),
    })
  )
  return (
    <GlassButton
      {...props}
      title={choice?.title ?? props.title}
      systemImage={
        usesUIKitButton ? props.systemImage : (choice?.systemImage ?? props.systemImage)
      }
      menu={items}
      menuSelection={choice ? 'single' : undefined}
    />
  )
}

export function Map(props: MapProps) {
  return (
    <SameStyle>
      <PortableMap {...props} />
    </SameStyle>
  )
}
