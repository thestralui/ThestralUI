import { ControlSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
import { styled, View } from '@thestralui/core'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { ActionText } from './ActionText'
import { SymbolSlot } from './SymbolSlot'
import { destinationProps } from './destination'
import type { OverflowProps } from './types'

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

function choices(menu: HTMLElement) {
  return Array.from(
    menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')
  )
}

export function Overflow({ items, label, size, dir }: OverflowProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const startAtEnd = useRef(false)
  const id = useId()

  useEffect(() => {
    if (!open || !root.current) return
    const container = root.current
    const menu = container.querySelector<HTMLElement>('[role="menu"]')!
    const entries = choices(menu)
    const initial = entries[startAtEnd.current ? entries.length - 1 : 0] ?? menu
    initial.focus()
    startAtEnd.current = false

    function dismissOutside(event: Event) {
      if (!container.contains(event.target as Node)) setOpen(false)
    }
    const page = container.ownerDocument
    page.addEventListener('pointerdown', dismissOutside, true)
    page.addEventListener('focusin', dismissOutside)
    return () => {
      page.removeEventListener('pointerdown', dismissOutside, true)
      page.removeEventListener('focusin', dismissOutside)
    }
  }, [open])

  function dismiss() {
    setOpen(false)
    root.current?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus()
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const key = event.key
    const target = event.target as HTMLElement
    const menu = target.closest<HTMLElement>('[role="menu"]')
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
    if (key === ' ' && target.closest('a')) {
      event.preventDefault()
      target.closest('a')?.click()
      return
    }

    const entries = choices(menu)
    const index = entries.indexOf(target)
    let next: number
    switch (key) {
      case 'Home':
        next = 0
        break
      case 'End':
        next = entries.length - 1
        break
      case 'ArrowDown':
        next = (index + 1) % entries.length
        break
      case 'ArrowUp':
        next = (index + entries.length - 1) % entries.length
        break
      default:
        return
    }
    event.preventDefault()
    entries[next]?.focus()
  }

  return (
    <div ref={root} onKeyDown={navigate}>
      <SymbolSlot kind="overflow" size={size}>
        <View
          render={<button type="button" aria-label={label} />}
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
        <div style={{ position: 'relative' }}>
          <Menu
            role="menu"
            aria-label={label}
            tabIndex={-1}
            id={id}
            {...(dir === 'rtl' ? { right: 0 } : { left: 0 })}
          >
            {items.map((item, index) => {
              const disabled = item.href === undefined && !item.onPress
              return (
                <Choice
                  key={index}
                  {...destinationProps(item)}
                  role="menuitem"
                  tabIndex={-1}
                  aria-label={item.accessibilityLabel}
                  aria-disabled={disabled || undefined}
                  size={size}
                  onPress={() => {
                    if (disabled) return
                    dismiss()
                    item.onPress?.()
                  }}
                >
                  {item.label}
                </Choice>
              )
            })}
          </Menu>
        </div>
      )}
    </div>
  )
}
