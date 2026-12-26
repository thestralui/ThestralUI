/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict-local
 * @format
 */

'use strict'

import * as React from 'react'
import { useCallback, useMemo, useRef, useState } from 'react'
import {
  StyleSheet,
  useMergeRefs,
  usePressEvents,
} from '@thestralui/react-native-web-internals'

import { View } from './View'
import type { ViewProps } from './View'
import type { ResponderEvent } from '@thestralui/react-native-web-internals'

type PressContact =
  | ResponderEvent
  | (React.KeyboardEvent<HTMLElement> & { dispatchConfig?: undefined })

export type TouchableProps = ViewProps & {
  delayPressIn?: number | null
  delayPressOut?: number | null
  delayLongPress?: number | null
  disabled?: boolean | null
  onLongPress?: (event: ResponderEvent) => void
  onPress?: (event: React.MouseEvent<HTMLElement> | KeyboardEvent) => void
  onPressIn?: (event: PressContact) => void
  onPressOut?: (event: PressContact) => void
  rejectResponderTermination?: boolean
}

/**
 * A wrapper for making views respond properly to touches.
 * On press down, the opacity of the wrapped view is decreased, dimming it.
 */
function TouchableOpacityImpl(
  props: TouchableProps & { activeOpacity?: number },
  forwardedRef: React.ForwardedRef<HTMLElement>
) {
  const {
    activeOpacity,
    delayPressIn,
    delayPressOut,
    delayLongPress,
    disabled,
    focusable,
    onLongPress,
    onPress,
    onPressIn,
    onPressOut,
    rejectResponderTermination,
    style,
    ...rest
  } = props

  const hostRef = useRef(null)
  const setRef = useMergeRefs(forwardedRef, hostRef)

  const [duration, setDuration] = useState('0s')
  const [opacityOverride, setOpacityOverride] = useState<number | null>(null)

  const setOpacityTo = useCallback(
    (value: number | null, duration: number) => {
      setOpacityOverride(value)
      setDuration(duration ? `${duration / 1000}s` : '0s')
    },
    [setOpacityOverride, setDuration]
  )

  const setOpacityActive = useCallback(
    (duration: number) => {
      setOpacityTo(activeOpacity ?? 0.2, duration)
    },
    [activeOpacity, setOpacityTo]
  )

  const setOpacityInactive = useCallback(
    (duration: number) => {
      setOpacityTo(null, duration)
    },
    [setOpacityTo]
  )

  const pressConfig = useMemo(
    () => ({
      cancelable: !rejectResponderTermination,
      disabled,
      delayLongPress,
      delayPressStart: delayPressIn,
      delayPressEnd: delayPressOut,
      onLongPress,
      onPress,
      onPressStart(event: PressContact) {
        const isGrant =
          event.dispatchConfig != null
            ? event.dispatchConfig.registrationName === 'onResponderGrant'
            : event.type === 'keydown'
        setOpacityActive(isGrant ? 0 : 150)
        if (onPressIn != null) {
          onPressIn(event)
        }
      },
      onPressEnd(event: PressContact) {
        setOpacityInactive(250)
        if (onPressOut != null) {
          onPressOut(event)
        }
      },
    }),
    [
      delayLongPress,
      delayPressIn,
      delayPressOut,
      disabled,
      onLongPress,
      onPress,
      onPressIn,
      onPressOut,
      rejectResponderTermination,
      setOpacityActive,
      setOpacityInactive,
    ]
  )

  const pressEventHandlers = usePressEvents(hostRef, pressConfig)

  return (
    <View
      {...rest}
      {...pressEventHandlers}
      accessibilityDisabled={disabled}
      focusable={!disabled && focusable !== false}
      ref={setRef}
      style={[
        styles.root,
        !disabled && styles.actionable,
        style,
        opacityOverride != null && { opacity: opacityOverride },
        { transitionDuration: duration },
      ]}
    />
  )
}

const styles = StyleSheet.create({
  root: {
    transitionProperty: 'opacity',
    transitionDuration: '0.15s',
    userSelect: 'none',
  },
  actionable: {
    cursor: 'pointer',
    touchAction: 'manipulation',
  },
})

export const TouchableOpacity = React.memo(React.forwardRef(TouchableOpacityImpl))
TouchableOpacity.displayName = 'TouchableOpacity'

// compat
Object.assign(TouchableOpacity, { Mixin: {} })
