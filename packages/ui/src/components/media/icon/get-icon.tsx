import React from 'react'

export const getIcon = (
  el: any,
  props: {
    size?: number
    color?: string
    style?: Record<string, any>
  }
) => {
  if (!el) return el
  if (React.isValidElement<Record<string, unknown>>(el)) {
    return React.cloneElement(el, {
      ...props,
      ...el.props,
    })
  }
  return React.createElement(el, props)
}
