import type { ComponentType } from 'react'

// Only native text can inherit the shared animated font-size channel.
export const createAnimatedTextInput:
  | ((animate: (host: ComponentType<any>) => ComponentType<any>) => ComponentType<any>)
  | undefined = undefined
