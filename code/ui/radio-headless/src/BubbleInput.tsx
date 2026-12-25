import React from 'react'

interface BubbleInputProps extends Omit<React.HTMLProps<HTMLInputElement>, 'checked'> {
  checked: boolean
  bubbles: boolean
  isHidden?: boolean
  accentColor?: string
}

export const BubbleInput = (props: BubbleInputProps) => {
  const { checked, bubbles = true, isHidden, accentColor, ...inputProps } = props
  const ref = React.useRef<HTMLInputElement>(null)
  const previous = React.useRef(checked)

  // Only the hidden form proxy needs a synthetic click. A visible radio
  // receives real input events and is controlled directly by React.
  React.useEffect(() => {
    if (!isHidden || previous.current === checked) return
    previous.current = checked
    const input = ref.current
    const view = input?.ownerDocument?.defaultView
    if (!input || !view) return
    const setChecked = Object.getOwnPropertyDescriptor(
      view.HTMLInputElement.prototype,
      'checked'
    )?.set
    if (setChecked) {
      setChecked.call(input, checked)
      input.dispatchEvent(new view.Event('click', { bubbles }))
    }
  }, [checked, bubbles, isHidden])

  return (
    <input
      type="radio"
      {...inputProps}
      {...(isHidden ? { defaultChecked: checked, tabIndex: -1 } : { checked })}
      ref={ref}
      aria-hidden={isHidden}
      style={{
        ...(isHidden
          ? {
              position: 'absolute',
              pointerEvents: 'none',
              opacity: 0,
              margin: 0,
            }
          : {
              appearance: 'auto',
              accentColor,
            }),

        ...props.style,
      }}
    />
  )
}
