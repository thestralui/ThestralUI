'use client'

// styled Sheet = the unstyled @thestralui/ui Sheet behavior primitive + the
// default v2-look skin, layered here in `thestralui`. Single skin definition; the
// shadcn registry item is generated from this file.
import { nativeControlTarget } from '../../native-control-target'
import {
  type Combined,
  withStaticProperties,
} from '../../../styling/withStaticProperties'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { type GetProps } from '../../../styling/types/types'
import { type GetRef } from '../../../styling/types/GetRef'
import { styled } from '../../../styling/styled'
import {
  Sheet as SheetBehavior,
  SheetSectionRail,
  type SheetProps,
  useSheetContext,
} from './index'

const handleMetrics = {
  height: 10,
  pill: 1000,
  sideSpace: '35%',
  roundingAllowance: 1,
} as const

const SheetHandleFrame = styled(SheetBehavior.Handle, {
  displayName: 'SheetHandle',
  height: handleMetrics.height,
  borderRadius: handleMetrics.pill,
  backgroundColor: 'color-5',
  zIndex: process.env.THESTRALUI_TARGET === 'native' ? 0 : 10,
  marginHorizontal: handleMetrics.sideSpace,
  marginBottom: '2',
  // Handle opacity aesthetics live in the skin, not the behavior package.
  opacity: '0.5 hover:0.7',
  variants: {
    open: {
      true: {
        opacity: 1,
      },
      false: {
        opacity: 0,
      },
    },
  } as const,
})

// the behavior forwards `open` to its inner handle frame, not to this styled
// wrapper, so read the sheet context here and forward `open` — otherwise the
// open-opacity variant above never toggles.
export const SheetHandle = createRefComponent<
  GetRef<typeof SheetHandleFrame>,
  GetProps<typeof SheetHandleFrame>
>(function SheetHandle(props, ref) {
  const context = useSheetContext((props as any).scope)
  // Native hit slop is clipped by the parent and can interfere with the
  // scroll view below. Reserve equal space inside the sheet on both sides.
  const needed =
    process.env.THESTRALUI_TARGET === 'native' && nativeControlTarget.minimum
      ? Math.max(
          0,
          Math.ceil(
            (nativeControlTarget.minimum -
              (typeof props.height === 'number' ? props.height : handleMetrics.height)) /
              2
          )
        )
      : 0
  // Android floors hit insets to whole physical pixels. At fractional
  // densities leave a point for the rounding of both the mark and its slop.
  const inset = needed > 0 ? needed + handleMetrics.roundingAllowance : 0
  return (
    <SheetHandleFrame
      ref={ref}
      {...(inset > 0 && {
        marginTop: inset,
        marginBottom: inset,
        hitSlop: { top: inset, bottom: inset },
      })}
      {...props}
      open={context.open}
    />
  )
})

export const SheetOverlay = styled(SheetBehavior.Overlay, {
  displayName: 'SheetOverlay',
  backgroundColor: 'shadow-color',
  opacity: 0.45,
})

const DrawnSheetContainer = styled(SheetBehavior.Container, {
  displayName: 'SheetContainer',
  borderTopLeftRadius: '6',
  borderTopRightRadius: '6',
  overflow: 'hidden',
  // no padding on the Container: the keyboard-avoidance measures this frame, and
  // in snapPointsMode="fit" any vertical padding here inflates the frame beyond
  // the preserved fit height, so the keyboard lift is off by exactly the padding
  // (SheetWebKeyboard geometry). Content inset comes from the ScrollView skin +
  // the consumer's own content padding, matching the pre-skin baseline.
})

// The system presenter already clips its content. Follow the same renderer
// choice as Sheet.Background so only drawn sheets add a second rounded edge.
export const SheetContainer =
  process.env.THESTRALUI_TARGET === 'web'
    ? DrawnSheetContainer
    : createStyledHOC(
        SheetBehavior.Container,
        function SheetContainer(props, ref) {
          const { onlyShowContainer } = useSheetContext(props.scope)
          const Container = onlyShowContainer
            ? SheetBehavior.Container
            : DrawnSheetContainer
          return <Container {...props} ref={ref} />
        },
        { displayName: 'SheetContainer', staticConfig: { memo: true } }
      )

export const SheetBackground = styled(SheetBehavior.Background, {
  displayName: 'SheetBackground',
  backgroundColor: 'background',
  borderTopLeftRadius: '6',
  borderTopRightRadius: '6',
})

export const SheetScrollView = styled(SheetBehavior.ScrollView, {
  displayName: 'SheetScrollView',
  // no flex here: the behavior's fitSizingStyle sets flex per mode (undefined for
  // snapPointsMode="fit" so the content-sized Container doesn't collapse, 1
  // otherwise), and consumer props apply AFTER that guard — a skin-level flex:1
  // would override it and collapse the fit-mode scrollview (SheetWebKeyboard).
  paddingHorizontal: '2',
})

const sheetParts = {
  Container: SheetContainer,
  Background: SheetBackground,
  Overlay: SheetOverlay,
  Handle: SheetHandle,
  ScrollView: SheetScrollView,
  SectionRail: SheetSectionRail,
}

type SheetRef = GetRef<typeof SheetBehavior.Root>

export const SheetRoot = createRefComponent<SheetRef, SheetProps>(
  function SheetRoot(props, ref) {
    return <SheetBehavior.Root ref={ref} {...props} />
  }
)

const SheetControlledRoot = createRefComponent<
  SheetRef,
  Omit<SheetProps, 'open' | 'onOpenChange'>
>(function SheetControlled(props, ref) {
  return <SheetBehavior.Controlled ref={ref} {...props} />
})

export const SheetControlled = withStaticProperties(SheetControlledRoot, sheetParts)

export const Sheet: Combined<
  typeof SheetRoot,
  typeof sheetParts & {
    Root: typeof SheetRoot
    Controlled: typeof SheetControlled
    useAnimatedPosition: typeof SheetBehavior.useAnimatedPosition
  }
> = withStaticProperties(SheetRoot, {
  Root: SheetRoot,
  Controlled: SheetControlled,
  useAnimatedPosition: SheetBehavior.useAnimatedPosition,
  ...sheetParts,
})
