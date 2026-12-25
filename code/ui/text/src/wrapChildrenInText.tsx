import React from 'react'

import { getConfigMaybe } from '@thestralui/web/static-resolve'
import { textParentProps, type TextParentStyles } from './types'

type Props = TextParentStyles & {
  children?: React.ReactNode
  size?: unknown
}

export function wrapChildrenInText(
  TextComponent: any,
  propsIn: Props & {},
  extraProps?: Record<string, any>
) {
  const { children, textProps, noTextWrap } = propsIn

  if (noTextWrap || !children) {
    return [children]
  }

  const props = {
    ...extraProps,
  }

  const shorthands: Readonly<Record<string, string>> | undefined =
    getConfigMaybe()?.shorthands
  for (const key in propsIn) {
    if (key === 'textProps' || key === 'noTextWrap') continue
    if (key === 'size' || Object.hasOwn(textParentProps, shorthands?.[key] ?? key)) {
      const value = propsIn[key as keyof Props]
      if (value != null) props[key] = value
    }
  }

  // adjacent text children are joined into ONE TextComponent. `<Button>hi {name}</Button>`
  // is two children ('hi ', name), and wrapping each separately renders them as sibling
  // text nodes: they lay out with a gap, ellipsis/wrapping applies per fragment instead of
  // to the whole string, and assistive tech (plus native test matchers) sees fragments
  // rather than one label. Numbers count as text too — leaving them unwrapped throws
  // "Text strings must be rendered within a <Text>" on native.
  const out: React.ReactNode[] = []
  let run: (string | number)[] = []
  let runKey = 0

  const flushRun = () => {
    if (!run.length) return
    out.push(
      // data-disable-theme keeps wrapped text from adding another theme boundary
      <TextComponent key={`text-${runKey++}`} {...props} {...textProps}>
        {run.length === 1 ? run[0] : run.join('')}
      </TextComponent>
    )
    run = []
  }

  React.Children.toArray(children).forEach((child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      run.push(child)
      return
    }
    flushRun()
    out.push(child)
  })
  flushRun()

  return out
}
