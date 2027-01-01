import {
  createPresentationHosts,
  useAnchorTag,
} from '../../../runtime/ports/presentation-hosts'
import { controlHost, nativeControlView } from '../../../styling/ports/native-controls'
import { ComponentContext, useConfiguration } from '../../../styling/ComponentContext'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import {
  type ThestralUIElement,
  type OnTransition,
  type TransitionEvent,
} from '../../../styling/types/types'
import { useOptionalThemeState } from '../../../styling/theme/useThemeName'
import { materialARGB, useMaterialColor } from '../../../hooks/native-appearance'
import { View } from '../../../styling/types/native-view'
import { PortalProvider } from '../../../behaviors/layering/portal/PortalRegistry'
import { ScrollView } from '../../layout/scroll-view'
import {
  Children,
  isValidElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react'
import * as ReactNative from '../../../styling/ports/native-host'
import {
  findNodeHandle,
  Platform,
  useWindowDimensions,
  useColorScheme,
} from '../../../styling/ports/native-host'
import { SheetNativeSystemContext } from '../sheet/sheet-context'
import type { SystemPresentationProps } from './system-presentation'

// Scrolling and self-scrolling dialog bodies share the system sheet inset.
const dialogBody = { inset: 20 }

export function hasSystemPresentation(control: 'Sheet' | 'Popover' = 'Sheet') {
  return getNativeCapabilities().platform === 'ios' && !!controlHost(control)
}

function presentationHosts() {
  return createPresentationHosts((name) => nativeControlView(name))
}
let hosts: ReturnType<typeof presentationHosts> | undefined
function presentations() {
  return (hosts ??= presentationHosts())
}
function readTag(source: unknown) {
  return findNodeHandle(source as Parameters<typeof findNodeHandle>[0])
}

export function SystemPresentation(props: SystemPresentationProps) {
  // Report a missing registration before looking up the theme or mounting
  // any children in the presenting window.
  if (!controlHost(presentations()[props.kind].name)) return null
  if (props.kind === 'popover' && Platform.OS === 'ios') return <IOSPopover {...props} />
  return <MountedPresentation {...props} />
}

// Popover.Content owns the frame. Its background also covers the part of
// the compact sheet that lies outside the safe-area viewport.
function IOSPopover(props: SystemPresentationProps) {
  const frame = isValidElement<{
    bg?: string
    background?: string
    backgroundColor?: string
    style?: ReactNative.ViewProps['style']
  }>(props.children)
    ? props.children.props
    : undefined
  const fill =
    frame?.backgroundColor ??
    frame?.background ??
    frame?.bg ??
    ReactNative.StyleSheet.flatten(frame?.style)?.backgroundColor
  const color = useMaterialColor(typeof fill === 'string' ? fill : undefined)
  const background = ReactNative.processColor(typeof fill === 'string' ? color : fill)
  return <MountedPresentation {...props} popoverBackground={background} />
}

// A vertical list needs the bounded native viewport. A surrounding
// ScrollView would give its virtualized rows an unbounded layout instead.
function ownsVerticalScroll(children: ReactNode): boolean {
  return Children.toArray(children).some((child) => {
    if (!isValidElement<{ children?: ReactNode; horizontal?: boolean }>(child))
      return false
    // Production builds may rename component functions. Match the actual
    // React Native exports and unwrap memo without executing user components.
    type ListType = {
      $$typeof?: symbol
      type?: ListType
      displayName?: string
      name?: string
      Trigger?: unknown
      Content?: unknown
      Portal?: unknown
      Adapt?: unknown
      Container?: unknown
      Handle?: unknown
      Overlay?: unknown
    }
    let type = child.type as ListType
    while (type.$$typeof === Symbol.for('react.memo') && type.type) type = type.type
    // A nested dialog, popover, select or sheet manages a separate viewport,
    // even while closed. Its list cannot scroll any of this window's content.
    if (
      (type.Trigger && type.Content && (type.Portal || type.Adapt)) ||
      (type.Container && type.Handle && type.Overlay)
    )
      return false
    if (
      type === ScrollView ||
      ('FlatList' in ReactNative && type === ReactNative.FlatList) ||
      ('SectionList' in ReactNative && type === ReactNative.SectionList) ||
      ('VirtualizedList' in ReactNative && type === ReactNative.VirtualizedList) ||
      ('ScrollView' in ReactNative && type === ReactNative.ScrollView) ||
      /^(?:VirtualizedList|FlatList|SectionList|FlashList|FastList|(?:Sheet)?ScrollView)$/.test(
        type.displayName || type.name || ''
      )
    )
      return !child.props.horizontal
    return ownsVerticalScroll(child.props.children)
  })
}

function MountedPresentation({
  kind,
  popoverBackground,
  showsGrabber,
  appearance,
  dismissOnOverlayPress: overlayPress,
  label,
  onAppear,
  onTransition,
  open,
  onOpenChange,
  onDismiss,
  onPositionChange,
  anchorRef,
  anchorID,
  placement,
  modal,
  disableRemoveScroll,
  managesCloseFocus,
  anchorRect,
  snapPoints,
  fitHeight,
  position = 0,
  dismissible = true,
  disableDrag = false,
  children,
  ref,
}: SystemPresentationProps & {
  popoverBackground?: ReturnType<typeof ReactNative.processColor>
  onTransition?: OnTransition
  placement?: string
  modal?: boolean
  disableRemoveScroll?: boolean
  managesCloseFocus?: boolean
}) {
  const capabilities = getNativeCapabilities()
  const entry = useContext(SheetNativeSystemContext)
  const android = capabilities.platform === 'android'
  const popup =
    android &&
    kind === 'popover' &&
    !!capabilities.modules.ThestralMaterialControls?.anchoredPopovers
  const window = useWindowDimensions()
  const allowBackgroundInteraction =
    kind === 'sheet'
      ? !modal || !!disableRemoveScroll
      : kind === 'dialog' && (modal === false || !!disableRemoveScroll)
  const dismissOnOverlayPress =
    !(kind === 'dialog' && allowBackgroundInteraction) &&
    (overlayPress ?? (kind === 'sheet' || dismissible))
  const deviceScheme = useColorScheme()
  const palette = useOptionalThemeState()
  const popoverTheme = kind === 'popover' ? palette.theme : undefined
  const scheme = palette.scheme ?? deviceScheme
  const dark = scheme === 'dark'
  const portalId = useId()
  const parent = useConfiguration()
  const overlayRoot = useRef<ThestralUIElement>(null)
  // Only the iPad popover needs an intrinsic width. The iPhone presentation
  // fills the sheet and its children align relative to that full width.
  const fitPopoverWidth = kind === 'popover' && Platform.OS === 'ios' && Platform.isPad
  const [intrinsicWidth, setIntrinsicWidth] = useState(0)
  const [measuredWidth, setMeasuredWidth] = useState(0)
  const [viewport, setViewport] = useState<{ width: number; height: number }>()
  const [measuredHeight, setMeasuredHeight] = useState<number>()
  // A standalone presentation can wait for its first fit measurement.
  // A dialog with a dismissal owner must register the open request now:
  // UIKit acknowledges a cancelled pre-layout request through onRemoved,
  // which releases the retained body and returns focus to its trigger.
  const waitingForBody =
    ((kind === 'dialog' && !onDismiss) || (kind === 'sheet' && !!snapPoints)) &&
    children != null &&
    (!snapPoints || snapPoints[position]?.type === 'fit') &&
    fitHeight == null &&
    measuredHeight == null
  const [revision, acknowledge] = useReducer((value: number) => value + 1, 0)
  const needsAnchor = !anchorID && !anchorRect && !!anchorRef
  const anchorTag = useAnchorTag(open, needsAnchor, anchorRef, children, readTag)
  const removed = useRef(false)
  const closed = useRef(false)
  const appeared = useRef(false)
  useLayoutEffect(() => {
    if (open) closed.current = false
    else appeared.current = false
  }, [open])
  useEffect(() => {
    if (removed.current) {
      removed.current = false
      if (!open) onDismiss?.()
    }
  }, [revision, open, onDismiss])
  const { Host } = presentations()[kind]
  const width = viewport?.width ?? window.width
  const height = viewport?.height ?? window.height
  // PopupWindow measures its content. Give Yoga the available width on the
  // hidden host, then let its body shrink to the children before the first layout.
  const androidBody =
    popup && !viewport ? { alignSelf: 'flex-start' as const, maxWidth: width } : { width }
  function onViewport({
    nativeEvent,
  }: {
    nativeEvent: { width: number; height: number }
  }) {
    setViewport({ width: nativeEvent.width, height: nativeEvent.height })
  }

  function onNativeAppear() {
    if (!open || appeared.current) return
    appeared.current = true
    onAppear?.()
  }

  function onNativeTransition({ nativeEvent }: { nativeEvent: TransitionEvent }) {
    const { cause, phase, finished } = nativeEvent
    onTransition?.(phase === 'start' ? { cause, phase } : { cause, phase, finished })
  }

  function onRemoved(interactive: boolean) {
    // A lower presentation can finish asynchronously after its child. Keep
    // duplicate removal acknowledgements local to this closed window.
    if (!open && closed.current) return
    closed.current = !open
    removed.current = true
    if (interactive && (dismissible || dismissOnOverlayPress)) onOpenChange(false)
    // Even a rejected dismissal needs an acknowledgement. The OS window
    // has already gone away and must be presented again with its live body.
    acknowledge()
  }

  // Host overlays next to the scroll view, inside the reparented React
  // body. They must neither contribute to fit height nor escape the window.
  const body =
    android ||
    (kind === 'sheet' && !snapPoints?.some((point) => point.type === 'fit')) ? (
      children
    ) : ownsVerticalScroll(children) ? (
      <View
        flex={1}
        padding={kind === 'dialog' ? dialogBody.inset : undefined}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout
          setMeasuredWidth(width)
          setMeasuredHeight(height)
        }}
      >
        {children}
      </View>
    ) : (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        // The system form sheet clips its corners. Inset the scrolling body
        // so the first line and the bottom action both clear the mask.
        contentContainerStyle={
          kind === 'dialog' ? { padding: dialogBody.inset } : undefined
        }
        onContentSizeChange={(nextWidth, nextHeight) => {
          setMeasuredWidth(nextWidth)
          setMeasuredHeight(nextHeight)
        }}
      >
        {fitPopoverWidth ? (
          <View
            alignSelf="flex-start"
            maxWidth="100%"
            onLayout={(event) => setIntrinsicWidth(event.nativeEvent.layout.width)}
          >
            {children}
          </View>
        ) : (
          children
        )}
      </ScrollView>
    )
  const contents = (
    <ComponentContext.Provider {...parent} nativeOverlayRoot={overlayRoot}>
      <PortalProvider rootHostName={`${kind}-${portalId}`}>{body}</PortalProvider>
    </ComponentContext.Provider>
  )

  return (
    <View
      position="absolute"
      width={1}
      height={1}
      pointerEvents="box-none"
      overflow="hidden"
    >
      {android ? (
        <Host
          ref={ref}
          dark={dark}
          popoverBackground={materialARGB(popoverTheme?.background?.val)}
          popoverBorderColor={materialARGB(
            popoverTheme?.['border-color']?.val ?? popoverTheme?.borderColor?.val
          )}
          style={{ position: 'absolute', width }}
          open={open && (!needsAnchor || anchorTag !== undefined)}
          placement={placement?.split('-')[0]}
          anchorID={anchorID}
          anchorTag={anchorTag}
          anchorRect={anchorRect}
          revision={revision}
          acceptsInput={!popup}
          allowBackgroundInteraction={allowBackgroundInteraction}
          cancelable={dismissible}
          dismissOnTouchOutside={dismissOnOverlayPress}
          onRequestClose={() => {
            if (dismissible) onOpenChange(false)
          }}
          onDismiss={() => onRemoved(false)}
          onViewport={onViewport}
          onAppear={onNativeAppear}
          onTransition={onNativeTransition}
        >
          {/* The dialog window scrolls the entire body. Its last measured
              height must not constrain the next React layout. */}
          <View
            ref={overlayRoot}
            collapsable={false}
            accessibilityLabel={label}
            style={androidBody}
          >
            {contents}
          </View>
        </Host>
      ) : (
        <Host
          ref={ref}
          style={{ position: 'absolute', width, height }}
          pointerEvents="box-none"
          kind={kind === 'dialog' ? 'sheet' : kind}
          popoverBackground={popoverBackground}
          prefersFormSheet={kind === 'dialog'}
          managesCloseFocus={managesCloseFocus}
          skipNextAnimation={kind === 'sheet' && open && !!entry?.skipNextAnimation}
          appearance={kind === 'dialog' ? scheme : (appearance ?? undefined)}
          fitWidth={(fitPopoverWidth && intrinsicWidth) || measuredWidth}
          showsGrabber={showsGrabber}
          allowBackgroundInteraction={allowBackgroundInteraction}
          dismissOnOverlayPress={dismissOnOverlayPress}
          open={open && !waitingForBody && (!needsAnchor || anchorTag !== undefined)}
          revision={revision}
          // UIKit uses preferredContentSize only at regular widths. Its
          // compact popover sheet needs the same fit detent as a dialog.
          snapPoints={snapPoints ?? (kind !== 'sheet' ? [{ type: 'fit' }] : undefined)}
          position={Math.max(0, position)}
          fitHeight={
            fitHeight ??
            measuredHeight ??
            (kind === 'popover' || (kind === 'dialog' && children == null)
              ? 0
              : undefined)
          }
          dismissible={dismissible}
          disableDrag={disableDrag}
          placement={placement?.split('-')[0]}
          anchorID={anchorID}
          anchorTag={anchorTag}
          anchorRect={anchorRect}
          onViewport={onViewport}
          onAppear={onNativeAppear}
          onTransition={onNativeTransition}
          onSelectedPosition={({
            nativeEvent,
          }: {
            nativeEvent: { position: number }
          }) => {
            onPositionChange?.(nativeEvent.position)
            acknowledge()
          }}
          onRemoved={({ nativeEvent }: { nativeEvent: { interactive: boolean } }) => {
            onRemoved(nativeEvent.interactive)
          }}
        >
          {/* Fabric positions this child within the host before UIKit reparents it.
          Matching the viewport keeps its physical origin at zero in either direction. */}
          <View
            ref={overlayRoot}
            collapsable={false}
            accessibilityLabel={label}
            style={{ width, height }}
          >
            {contents}
          </View>
        </Host>
      )}
    </View>
  )
}
