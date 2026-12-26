import { useComposedRefs } from '@thestralui/compose-refs'
import { listenForReset } from '@thestralui/web/internal-runtime'
import React from 'react'

interface BubbleInputProps extends React.ComponentPropsWithRef<'input'> {
  accentColor?: string
  reset?: () => void
}

export const BubbleInput = ({ accentColor, reset, ...props }: BubbleInputProps) => {
  const ref = React.useRef<HTMLInputElement>(null)
  const composed = useComposedRefs(ref, props.ref)
  React.useLayoutEffect(() => {
    const input = ref.current!
    return listenForReset(input, () => {
      if (reset) reset()
      else input.checked = !!props.checked
    })
  })
  return (
    <input
      type="radio"
      {...props}
      ref={composed}
      style={{ appearance: 'auto', accentColor, ...props.style }}
    />
  )
}
