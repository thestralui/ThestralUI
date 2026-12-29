/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict-local
 * @format
 */

import { hostComponent } from '../rendering/host-component'
import * as React from 'react'
import { useMemo, useRef } from 'react'
import { pick, useMergeRefs, usePressEvents } from '../rendering/dom'

import type { TouchableProps } from './TouchableOpacity'

type Props = Omit<TouchableProps, 'children'> & {
  children: React.ReactElement<{ children?: React.ReactNode }>
}

const forwardPropsList = {
  accessibilityDisabled: true,
  accessibilityLabel: true,
  accessibilityLiveRegion: true,
  accessibilityRole: true,
  accessibilityState: true,
  accessibilityValue: true,
  children: true,
  disabled: true,
  focusable: true,
  nativeID: true,
  onBlur: true,
  onFocus: true,
  onLayout: true,
  testID: true,
}

const pickProps = (props: Props) => pick(props, forwardPropsList)

function TouchableWithoutFeedbackImpl(
  props: Props,
  forwardedRef: React.ForwardedRef<HTMLElement>
) {
  const {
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
  } = props

  const hostRef = useRef(null)

  const pressConfig = useMemo(
    () => ({
      cancelable: !rejectResponderTermination,
      disabled,
      delayLongPress,
      delayPressStart: delayPressIn,
      delayPressEnd: delayPressOut,
      onLongPress,
      onPress,
      onPressStart: onPressIn,
      onPressEnd: onPressOut,
    }),
    [
      disabled,
      delayPressIn,
      delayPressOut,
      delayLongPress,
      onLongPress,
      onPress,
      onPressIn,
      onPressOut,
      rejectResponderTermination,
    ]
  )

  const pressEventHandlers = usePressEvents(hostRef, pressConfig)

  // React exposes the legacy element.ref accessor and returns null for an absent ref.
  const element = React.Children.only(props.children) as Props['children'] & {
    ref: React.Ref<HTMLElement>
  }
  const children = [element.props.children]
  const elementProps = {
    ...pickProps(props),
    accessibilityDisabled: disabled,
    focusable: !disabled && focusable !== false,
    ref: useMergeRefs(forwardedRef, hostRef, element.ref),
    ...pressEventHandlers,
  }

  return React.cloneElement(element, elementProps, ...children)
}

export const TouchableWithoutFeedback = hostComponent(
  React.memo(React.forwardRef(TouchableWithoutFeedbackImpl)),
  { displayName: 'TouchableWithoutFeedback' }
)
