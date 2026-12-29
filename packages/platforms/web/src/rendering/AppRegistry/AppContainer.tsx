/**
 * Copyright (c) Nicolas Gallagher.
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */

import { hostComponent } from '../host-component'
import * as React from 'react'
import { StyleSheet } from '../dom'

import { View } from '../View/index'

type Props = {
  WrapperComponent?: React.ComponentType<any> | null
  children?: React.ReactNode
  rootTag: any
}

export const RootTagContext: React.Context<any> = React.createContext(null)

const AppContainer = hostComponent(
  React.forwardRef((props: Props, forwardedRef?: React.Ref<any>) => {
    const { children, WrapperComponent } = props

    let innerView = (
      <View key={1} pointerEvents="box-none" style={styles.appContainer}>
        {children}
      </View>
    )

    if (WrapperComponent) {
      innerView = <WrapperComponent>{innerView}</WrapperComponent>
    }

    return (
      <RootTagContext.Provider value={props.rootTag}>
        <View pointerEvents="box-none" ref={forwardedRef} style={styles.appContainer}>
          {innerView}
        </View>
      </RootTagContext.Provider>
    )
  }),
  { displayName: 'AppContainer' }
)

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
  },
})

export { AppContainer }
