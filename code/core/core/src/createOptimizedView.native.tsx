import { isAndroid } from '@thestralui/constants'
import React, { Context } from 'react' // native only, taken from react-native

/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict-local
 * @format
 */

export function createOptimizedView(
  children: any,
  viewProps: Record<string, any>,
  baseViews: { TextAncestor: Context<any> },
  // context value read by the caller (useChildren) — reading it here would put
  // a hook behind per-render branches and break hook-order stability
  isInText: boolean
) {
  const TextAncestor = baseViews.TextAncestor

  const {
    accessibilityState,
    accessibilityValue,
    'aria-busy': ariaBusy,
    'aria-checked': ariaChecked,
    'aria-disabled': ariaDisabled,
    'aria-expanded': ariaExpanded,
    'aria-hidden': ariaHidden,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-live': ariaLive,
    'aria-selected': ariaSelected,
    'aria-valuemax': ariaValueMax,
    'aria-valuemin': ariaValueMin,
    'aria-valuenow': ariaValueNow,
    'aria-valuetext': ariaValueText,
    id,
    role,
    tabIndex,
    // ...otherProps
  } = viewProps

  if (
    accessibilityState != null ||
    ariaBusy != null ||
    ariaChecked != null ||
    ariaDisabled != null ||
    ariaExpanded != null ||
    ariaSelected != null
  ) {
    viewProps.accessibilityState = {
      busy: ariaBusy ?? accessibilityState?.busy,
      checked: ariaChecked ?? accessibilityState?.checked,
      disabled: ariaDisabled ?? accessibilityState?.disabled,
      expanded: ariaExpanded ?? accessibilityState?.expanded,
      selected: ariaSelected ?? accessibilityState?.selected,
    }
  }
  if (
    accessibilityValue != null ||
    ariaValueMax != null ||
    ariaValueMin != null ||
    ariaValueNow != null ||
    ariaValueText != null
  ) {
    viewProps.accessibilityValue = {
      max: ariaValueMax ?? accessibilityValue?.max,
      min: ariaValueMin ?? accessibilityValue?.min,
      now: ariaValueNow ?? accessibilityValue?.now,
      text: ariaValueText ?? accessibilityValue?.text,
    }
  }

  if (viewProps.style?.pointerEvents) {
    viewProps.pointerEvents = viewProps.style?.pointerEvents
  }

  if (id) {
    viewProps.nativeID = id
  }

  if (ariaHidden === true) {
    viewProps.importantForAccessibility = 'no-hide-descendants'
  }

  // Android maps role=slider to SeekBar itself. Adding the legacy
  // adjustable tag makes the delegate return the View's scroll result
  // even after it has dispatched an increment or decrement.
  if (isAndroid && role === 'slider') {
    delete viewProps.accessibilityRole
  } else if (role) {
    viewProps.accessibilityRole = getAccessibilityRoleFromRole(role)
  }

  if (ariaLive) {
    viewProps.accessibilityLiveRegion = ariaLive === 'off' ? 'none' : ariaLive
  }
  if (ariaLabel) viewProps.accessibilityLabel = ariaLabel

  delete viewProps.focusable

  if (tabIndex !== undefined) {
    viewProps.focusable = Number(tabIndex) >= 0
  }

  if (ariaHidden != null) viewProps.accessibilityElementsHidden = ariaHidden
  if (ariaLabelledBy != null) {
    viewProps.accessibilityLabelledBy = ariaLabelledBy.split(/[\s,]+/).filter(Boolean)
  }

  // isInText is significantly faster than just providing it each time
  const finalElement = React.createElement('RCTView', viewProps, children)

  if (!isInText) {
    return finalElement
  }

  return React.createElement(TextAncestor.Provider, { value: false }, finalElement)
}

function getAccessibilityRoleFromRole(role: unknown) {
  switch (role) {
    case 'heading':
      return 'header'
    case 'img':
      return 'image'
    case 'presentation':
      return 'none'
    case 'searchbox':
      return 'search'
    case 'slider':
      return 'adjustable'
    case 'alert':
    case 'button':
    case 'checkbox':
    case 'combobox':
    case 'grid':
    case 'link':
    case 'list':
    case 'menu':
    case 'menubar':
    case 'menuitem':
    case 'none':
    case 'progressbar':
    case 'radio':
    case 'radiogroup':
    case 'scrollbar':
    case 'spinbutton':
    case 'summary':
    case 'switch':
    case 'tab':
    case 'tablist':
    case 'timer':
    case 'toolbar':
      return role
  }
}
