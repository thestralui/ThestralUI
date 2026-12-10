import { useId, useState, type ReactNode } from 'react'
import { isWeb } from '@thestralui/core'
import { DrawnMenu } from './DrawnMenu'
import type { GlassButtonProps } from './types'
import { isGlassEnabled } from './material'

type TriggerProps = {
  id?: string
  nativeID?: string
  'aria-haspopup': 'menu'
  'aria-expanded': boolean
  onPress?: () => void
  onLongPress?: () => void
  onContextMenu?: (event: { preventDefault: () => void }) => void
}

export function MenuFallback({
  button,
  children,
}: {
  button: GlassButtonProps
  children: (trigger: TriggerProps) => ReactNode
}) {
  const localID = useId()
  const elementID = (isWeb && button.id) || button.nativeID
  const anchorID = button.testID ?? elementID ?? localID
  const [open, setOpen] = useState(false)
  const show = () => setOpen(true)
  const longPress = button.menuTrigger === 'longPress'
  const enabled = isGlassEnabled(button)
  return (
    <>
      {children({
        ...(isWeb
          ? { id: elementID ?? (button.testID ? undefined : localID) }
          : { nativeID: elementID ?? (button.testID ? undefined : localID) }),
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        onPress: enabled ? (longPress ? button.onPress : show) : undefined,
        onLongPress: enabled && longPress ? show : undefined,
        onContextMenu:
          enabled && longPress
            ? (event) => {
                event.preventDefault()
                show()
              }
            : undefined,
      })}
      {enabled && open && button.menu && (
        <DrawnMenu
          anchorID={anchorID}
          label={button.accessibilityLabel ?? button['aria-label'] ?? button.title}
          items={button.menu}
          onDismiss={() => setOpen(false)}
        />
      )}
    </>
  )
}
