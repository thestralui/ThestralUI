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
): React.ReactNode[] {
  // Fragments split text runs but still belong to the same caption.
  let attached = false
  const { children, textProps, noTextWrap } = propsIn

  if (noTextWrap || children == null || typeof children === 'boolean') {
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
  function wrap(children: React.ReactNode): React.ReactNode[] {
    const out: React.ReactNode[] = []
    let run: string | number | undefined
    let runKey = 0

    const flushRun = () => {
      if (run === undefined) return
      const runProps: Record<string, unknown> = { ...props, ...textProps }
      if (attached) {
        delete runProps.id
        delete runProps.nativeID
        delete runProps.testID
        delete runProps.ref
      }
      attached = true
      out.push(
        <TextComponent key={`text-${runKey++}`} {...runProps}>
          {run}
        </TextComponent>
      )
      run = undefined
    }

    for (const child of React.Children.toArray(children)) {
      if (child === '') continue
      if (typeof child === 'string' || typeof child === 'number') {
        run = run === undefined ? child : `${run}${child}`
        continue
      }
      flushRun()
      if (
        React.isValidElement<{ children?: React.ReactNode }>(child) &&
        child.type === React.Fragment
      ) {
        out.push(React.cloneElement(child, undefined, wrap(child.props.children)))
      } else {
        out.push(child)
      }
    }
    flushRun()

    return out
  }
  return wrap(children)
}
