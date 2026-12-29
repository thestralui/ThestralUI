import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AccessibilityActionEvent } from '../../../styling/ports/native-host'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { DrawnMenu } from './drawn-menu'
import type { GlassButtonProps } from '../../surfaces/glass/glass.types'
import { isGlassEnabled } from '../../surfaces/glass/material'

type TriggerProps = {
  testID?: string
  id?: string
  nativeID?: string
  'aria-haspopup': 'menu'
  'aria-expanded'?: boolean
  accessibilityActions?: GlassButtonProps['accessibilityActions']
  onAccessibilityAction?: GlassButtonProps['onAccessibilityAction']
  onPress?: () => void
  onLongPress?: () => void
  onContextMenu?: GlassButtonProps['onContextMenu']
}

export function MenuFallback(props: Parameters<typeof MenuFallbackContent>[0]) {
  if (!useDrawnControl('PullDownButton', 'MenuFallback')) return null
  const { testID, nativeID, id } = props.button
  return <MenuFallbackContent key={JSON.stringify([testID, nativeID, id])} {...props} />
}

// Keep authored test IDs for unambiguous controls. Repeated list rows need
// an instance-specific presentation ID while their menu is on screen.
const mountedTriggers = new Map<string, number>()

function MenuFallbackContent({
  button,
  children,
}: {
  button: GlassButtonProps
  children: (trigger: TriggerProps) => ReactNode
}) {
  const localID = useId()
  const elementID = (isWeb && button.id) || button.nativeID
  const { testID } = button
  useLayoutEffect(() => {
    if (!testID) return
    mountedTriggers.set(testID, (mountedTriggers.get(testID) ?? 0) + 1)
    return () => {
      const count = (mountedTriggers.get(testID) ?? 1) - 1
      if (count) mountedTriggers.set(testID, count)
      else mountedTriggers.delete(testID)
    }
  }, [testID])
  const [open, setOpen] = useState(false)
  const [disambiguate, setDisambiguate] = useState(false)
  const show = () => {
    setDisambiguate(!!testID && (mountedTriggers.get(testID) ?? 0) > 1)
    setOpen(true)
  }
  const anchorID = (isWeb || disambiguate ? undefined : testID) ?? elementID ?? localID
  const longPress = button.menuTrigger === 'longPress'
  const enabled = isGlassEnabled(button)
  const authored = button.accessibilityActions
  const actions = useMemo(() => {
    if (!isAndroid) return
    // A localized label can describe a system command without replacing it.
    // Advertise only the direction that applies to the current presentation.
    const custom = (authored ?? []).filter(
      ({ name }) =>
        name !== 'expand' && name !== 'collapse' && !(longPress && name === 'longpress')
    )
    if (!enabled) return custom
    const names = [open ? 'collapse' : 'expand']
    if (longPress && !open) names.push('longpress')
    return [
      ...custom,
      ...names.map(
        (name) => authored?.find((action) => action.name === name) ?? { name }
      ),
    ]
  }, [authored, enabled, longPress, open])
  // Don't reopen a retired menu from a queued reader command after re-enabling it.
  const active = useRef<typeof actions>(undefined)
  useLayoutEffect(() => {
    active.current = actions
    return () => {
      active.current = undefined
    }
  }, [actions])
  // Losing permission to use the trigger ends this presentation.
  if (open && !enabled) setOpen(false)
  return (
    <>
      {children({
        ...(isWeb
          ? { id: anchorID }
          : {
              nativeID: elementID ?? localID,
              ...(!isAndroid &&
                (!testID || (open && disambiguate)) && { testID: anchorID }),
            }),
        'aria-haspopup': 'menu',
        'aria-expanded': isAndroid && !enabled ? undefined : open,
        ...(actions && {
          accessibilityActions: actions,
          onAccessibilityAction: (event: AccessibilityActionEvent) => {
            if (active.current !== actions) return
            if (!enabled) return
            const command = event.nativeEvent.actionName
            if (button.onAccessibilityAction && authored?.some((a) => a.name === command))
              button.onAccessibilityAction(event)
            else if (command === 'expand' || (command === 'longpress' && longPress))
              show()
            else if (command === 'collapse') setOpen(false)
            else button.onAccessibilityAction?.(event)
          },
        }),
        onPress: enabled ? (longPress ? button.onPress : show) : undefined,
        onLongPress: enabled && longPress ? show : undefined,
        onContextMenu:
          enabled && longPress
            ? (event) => {
                if (isWeb) {
                  button.onContextMenu?.(event)
                  if (event.defaultPrevented) return
                }
                event.preventDefault()
                if (isWeb) event.stopPropagation()
                show()
              }
            : isWeb
              ? button.onContextMenu
              : undefined,
      })}
      {enabled && open && button.menu && (
        <DrawnMenu
          direction={
            button.direction === 'rtl'
              ? 'rtl'
              : button.direction === 'ltr'
                ? 'ltr'
                : undefined
          }
          anchorID={anchorID}
          label={button.accessibilityLabel ?? button['aria-label'] ?? button.title}
          single={button.menuSelection === 'single'}
          items={button.menu}
          onDismiss={(selected) => {
            // The chosen action can immediately open another Material sheet.
            // Register before dispatch so its first attachment owns the return.
            if (process.env.THESTRALUI_TARGET !== 'web' && isAndroid && selected) {
              const host = getNativeCapabilities().modules.ThestralMaterial
              void host?.prepareMenuReturn?.(anchorID).catch(() => {})
            }
            setOpen(false)
          }}
        />
      )}
    </>
  )
}
