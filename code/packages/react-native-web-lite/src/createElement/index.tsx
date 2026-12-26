/**
 * Copyright (c) Nicolas Gallagher.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @noflow
 */

import {
  AccessibilityUtil,
  LocaleProvider,
  createDOMProps,
  stylesFromProps,
} from '@thestralui/react-native-web-internals'
import {
  type StyleObject,
  getStyleTags,
  insertStyleRules,
  useDidFinishSSR,
} from '@thestralui/web'
import React, { useInsertionEffect, useState } from 'react'

// SSR safe create element
export const useCreateElement = (
  component: React.ElementType,
  props: object,
  options?: unknown
) => {
  const { element, styles } = createElementAndStyles(component, props, options)

  const isHydrated = useDidFinishSSR()

  // only for ssr
  const [styleTags] = useState(() =>
    isHydrated || !styles ? null : getStyleTags(styles)
  )

  // after that we insert
  useInsertionEffect(() => {
    if (!styles) return
    const styleObj: Record<string, StyleObject> = {}
    for (const style of styles) {
      styleObj[style[0]] = style
    }
    insertStyleRules(styleObj)
  }, [styles])

  return (
    <>
      {element}
      {styleTags}
    </>
  )
}

export const createElement = (
  component: React.ElementType,
  props: object,
  options?: unknown
) => {
  return withStyleTags(createElementAndStyles(component, props, options))
}

// The public factory reserves its third argument for DOM conversion options.
// Internal hosts can send children directly to React after converting props.
export function createElementWithChildren(
  component: React.ElementType,
  props: object,
  child: React.ReactNode
) {
  return withStyleTags(createElementAndStyles(component, props, undefined, child))
}

function withStyleTags({ element, styles }: ReturnType<typeof createElementAndStyles>) {
  return (
    <>
      {element}
      {styles ? getStyleTags(styles) : null}
    </>
  )
}

const createElementAndStyles = (
  component: React.ElementType,
  props: object,
  options?: unknown,
  ...children: React.ReactNode[]
) => {
  // Use equivalent platform elements where possible.
  let accessibilityComponent
  if (component && component.constructor === String) {
    accessibilityComponent = AccessibilityUtil.propsToAccessibilityComponent(props)
  }
  const Component = accessibilityComponent || component
  const domProps = createDOMProps(Component, props, options)

  const styles = stylesFromProps.get(domProps)

  const element = React.createElement(Component, domProps, ...children)

  // Update locale context if element's writing direction prop changes
  const elementWithLocaleProvider = domProps.dir ? (
    <LocaleProvider direction={domProps.dir} locale={domProps.lang}>
      {element}
    </LocaleProvider>
  ) : (
    element
  )

  return {
    element: elementWithLocaleProvider,
    styles,
  }
}
