import { isValidElement, type ReactNode } from 'react'

type Props = Record<string, any>
type Change = (next: string, previous: string) => void

const conventions = {
  reverseDropdown: true,
  radio: false,
  // Zeego dispatches only one of onSelect and onValueChange. Preserve both
  // callbacks for a controlled choice when the peer issues its single event.
  choice(props: Props, value: unknown, change?: Change) {
    const current = value === true ? 'on' : value === false ? 'off' : String(value)
    return {
      value,
      shouldDismissMenuOnSelect: !props.preventCloseOnSelect,
      onSelect: () => {
        props.onSelect?.(new Event('menu.itemSelect', { cancelable: true }))
        change?.(current === 'on' ? 'off' : 'on', current)
      },
    }
  },
  trigger(forwarded: Props, child: ReactNode) {
    if (!forwarded.asChild || !isValidElement<Props>(child)) return
    // The peer clones its trigger, replacing each original prop. Combine
    // both styles and handlers before handing it the element.
    const own = child.props
    forwarded.style = [own.style, forwarded.style]
    for (const key of Object.keys(forwarded)) {
      const first = forwarded[key]
      const second = own[key]
      if (
        /^on[A-Z]/.test(key) &&
        typeof second === 'function' &&
        typeof first === 'function'
      ) {
        forwarded[key] = (...args: unknown[]) => {
          first(...args)
          second(...args)
        }
      }
    }
  },
  root(direction?: 'ltr' | 'rtl') {
    return { style: { direction } }
  },
}

// Public custom adapters can also opt into Zeego's compound component protocol.
export function menuConventions(name?: string) {
  return name === 'zeego' ? conventions : undefined
}

// Only the adapter with the native MenuView protocol can substitute a system trigger.
export function usesSystemMenuView(name?: string) {
  return name === 'expo-ui'
}
