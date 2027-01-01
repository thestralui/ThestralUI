import { htmlTemplates } from '../../../styling/html/htmlHosts'
const HostButton = htmlTemplates.button.type
const HostDiv = htmlTemplates.div.type

import {
  openCrumbMenu,
  restoreCrumbFocus,
  crumbMenu,
} from '../../../runtime/ports/breadcrumb-focus'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { styled } from '../../../styling/styled'
import { View } from '../../../styling/types/native-view'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { ActionText } from './action-text'
import { SymbolSlot } from './symbol-slot'
import { destinationProps } from './destination'
import type { OverflowProps } from './breadcrumbs.types'

const Menu = styled(View, {
  position: 'absolute',
  top: 0,
  zIndex: 1,
  width: 'max-content',
  maxWidth: '90vw',
  maxHeight: '50vh',
  overflow: 'auto',
  backgroundColor: 'background',
  borderColor: 'border-color',
  borderWidth: 1,
  borderRadius: '3',
  padding: '2',
})

const Choice = styled(ActionText, {
  textAlign: 'start',
  padding: '2',
  backgroundColor: 'focus:background-focus hover:background-hover',
})

export function Overflow({ items, label, size, dir }: OverflowProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<React.ComponentRef<'div'>>(null)
  const startAtEnd = useRef(false)
  const id = useId()

  useEffect(() => {
    if (!open || !root.current) return
    const last = startAtEnd.current
    startAtEnd.current = false
    return openCrumbMenu(root.current, last, () => setOpen(false))
  }, [open])

  function dismiss() {
    setOpen(false)
    restoreCrumbFocus(root.current)
  }

  function navigate(event: KeyboardEvent<React.ComponentRef<'div'>>) {
    const key = event.key
    const menu = crumbMenu(event.target)
    if (!menu) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault()
        startAtEnd.current = key === 'ArrowUp'
        setOpen(true)
      }
      return
    }

    if (key === 'Escape' || key === 'Tab') {
      if (key === 'Escape') event.preventDefault()
      dismiss()
      return
    }
    if (key === ' ') {
      const activate = menu.link()
      if (activate) {
        event.preventDefault()
        activate()
        return
      }
    }

    const { count, index, focus } = menu.order()
    let next: number
    switch (key) {
      case 'Home':
        next = 0
        break
      case 'End':
        next = count - 1
        break
      case 'ArrowDown':
        next = (index + 1) % count
        break
      case 'ArrowUp':
        next = (index + count - 1) % count
        break
      default:
        return
    }
    event.preventDefault()
    focus(next)
  }

  return (
    <HostDiv ref={root} onKeyDown={navigate}>
      <SymbolSlot kind="overflow" size={size}>
        <View
          render={<HostButton type="button" aria-label={label} />}
          aria-haspopup="menu"
          aria-controls={open ? id : undefined}
          aria-expanded={open}
          position="absolute"
          minWidth={44}
          minHeight={44}
          alignItems="center"
          justifyContent="center"
          cursor="pointer"
          onPress={() => setOpen(!open)}
        >
          <ControlSymbol name="more" />
        </View>
      </SymbolSlot>
      {open && (
        <HostDiv style={{ position: 'relative' }}>
          <Menu
            role="menu"
            aria-label={label}
            tabIndex={-1}
            id={id}
            {...(dir === 'rtl' ? { right: 0 } : { left: 0 })}
          >
            {items.map((item, index) => {
              const disabled = item.href === undefined && !item.onPress && !item.render
              return (
                <Choice
                  key={index}
                  {...destinationProps(item, true)}
                  role="menuitem"
                  tabIndex={-1}
                  aria-label={item.accessibilityLabel}
                  aria-disabled={disabled || undefined}
                  size={size}
                  onPress={() => {
                    if (disabled) return
                    dismiss()
                    if (!item.render) item.onPress?.()
                  }}
                >
                  {item.label}
                </Choice>
              )
            })}
          </Menu>
        </HostDiv>
      )}
    </HostDiv>
  )
}
