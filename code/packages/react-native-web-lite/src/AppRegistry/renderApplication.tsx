/**
 * Copyright (c) Nicolas Gallagher.
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */

import type { ComponentType, ReactNode } from 'react'
import React from 'react'
import { StyleSheet } from '@thestralui/react-native-web-internals'
import { invariant } from '@thestralui/react-native-web-internals'

import { renderLegacy, hydrate, hydrateLegacy, render } from '../render/index'
import { AppContainer } from './AppContainer'

export function renderApplication<Props extends object>(
  RootComponent: ComponentType<Props>,
  WrapperComponent: ComponentType<any> | null = null,
  callback: () => void = () => {},
  options: {
    hydrate: boolean
    initialProps: Props
    mode: 'concurrent' | 'legacy'
    rootTag: any
  }
) {
  const { hydrate: shouldHydrate, initialProps, mode, rootTag } = options
  const renderFn = shouldHydrate
    ? mode === 'concurrent'
      ? hydrate
      : hydrateLegacy
    : mode === 'concurrent'
      ? render
      : renderLegacy

  invariant(rootTag, 'Expect to have a valid rootTag, instead got ', rootTag)

  return renderFn(
    <AppContainer WrapperComponent={WrapperComponent} ref={callback} rootTag={rootTag}>
      <RootComponent {...initialProps} />
    </AppContainer>,
    rootTag,
    undefined
  )
}

export function getApplication(
  RootComponent: ComponentType<object>,
  initialProps: object,
  WrapperComponent?: ComponentType<any> | null
): {
  element: ReactNode
  getStyleElement: (object: object) => ReactNode
} {
  const element = (
    <AppContainer WrapperComponent={WrapperComponent} rootTag={{}}>
      <RootComponent {...initialProps} />
    </AppContainer>
  )
  const getStyleElement = (props: React.ComponentProps<'style'> = {}) => {
    const sheet = StyleSheet.getSheet()
    // Only the generated sheet may supply style content.
    const styleProps = { ...props }
    delete styleProps.dangerouslySetInnerHTML
    return (
      <style {...styleProps} id={sheet.id}>
        {sheet.textContent}
      </style>
    )
  }
  return { element, getStyleElement }
}
