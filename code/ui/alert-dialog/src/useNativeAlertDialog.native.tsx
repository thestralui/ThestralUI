import { controlText } from '@thestralui/native'
import {
  getNativeCapabilities,
  resolveControl,
  useIsomorphicLayoutEffect,
} from '@thestralui/constants'
import { isThestralUIElement } from '@thestralui/core'
import type { DialogProps } from '@thestralui/dialog'
import { useControllableState } from '@thestralui/use-controllable-state'
import * as React from 'react'
import { Alert } from 'react-native'

import type { AlertDialogPartStaticConfig } from './alertDialogPart'
import { ALERT_DIALOG_PART } from './alertDialogPart'

/**
 * With `native`, the dialog is the platform's own alert: the children are never
 * rendered, they are read for their title, description and buttons and handed
 * to `Alert.alert`, and only the trigger stays in the tree.
 */
export const useNativeAlertDialog = (
  props: DialogProps & { native?: boolean }
): React.ReactElement | null => {
  const { native } = props

  const [open, setOpen] = useControllableState({
    prop: props.open,
    defaultProp: props.defaultOpen || false,
    onChange: props.onOpenChange,
    transition: true,
  })

  let triggerElement: any = null
  let title = ''
  let description = ''
  const buttons: {
    text: string
    onPress: (value?: string | undefined) => void
    style?: 'default' | 'cancel' | 'destructive'
  }[] = []

  function textFor(child: React.ReactElement, part: string) {
    const attrs = child.props as { accessibilityLabel?: string; 'aria-label'?: string }
    const text =
      controlText(child) || attrs['aria-label'] || attrs.accessibilityLabel || ''
    if (native && !text && process.env.NODE_ENV !== 'production')
      console.warn(
        'AlertDialog.' +
          part +
          ' needs text or an accessibility label to appear in a native alert.'
      )
    return text
  }
  forEachChildDeep(React.Children.toArray(props.children), (child) => {
    if (!React.isValidElement(child)) return false
    const part = isThestralUIElement(child)
      ? (child.type.staticConfig as AlertDialogPartStaticConfig)[ALERT_DIALOG_PART]
      : undefined
    switch (part) {
      case 'trigger': {
        triggerElement = React.cloneElement(child as any, {
          __native: true,
        })
        return false
      }
      case 'title': {
        title = textFor(child, part)
        return false
      }
      case 'description': {
        description = textFor(child, part)
        return false
      }
      case 'action':
      case 'destructive':
      case 'cancel': {
        const style =
          part === 'action'
            ? 'default'
            : part === 'destructive'
              ? 'destructive'
              : 'cancel'
        const text = textFor(child, part)
        if (!text) return false
        const onPress = () => {
          const childProps = child.props as any
          childProps?.onPress?.({ native: true })
          setOpen(false)
        }
        buttons.push({
          style,
          text,
          onPress,
        })
        return false
      }
      default: {
        return true
      }
    }
  })

  const valid = !!(title || description)
  useIsomorphicLayoutEffect(() => {
    if (!open || !native) return
    if (!valid) {
      setOpen(false)
      return
    }
    if (resolveControl('AlertDialog').kind !== 'native') return
    let completed = false
    const finish = () => {
      if (completed) return
      completed = true
      setOpen(false)
    }
    const actions = buttons.map((button) => ({
      ...button,
      onPress: () => {
        if (completed) return
        completed = true
        button.onPress()
      },
    }))
    if (!actions.length) actions.push({ text: 'OK', onPress: finish })
    if (getNativeCapabilities().platform === 'android' && actions.length > 1) {
      // RN maps the last button to positive and the penultimate to negative.
      const cancel = actions.findIndex((action) => action.style === 'cancel')
      if (cancel >= 0) {
        const [action] = actions.splice(cancel, 1)
        actions.splice(actions.length - 1, 0, action)
      }
    }
    Alert.alert(title, description, actions, {
      cancelable: props.cancelable !== false,
      onDismiss: finish,
    })
  }, [native, open, valid])

  if (native) {
    return triggerElement ? (
      React.cloneElement(triggerElement, {
        __onPress: () => {
          if (valid) setOpen(true)
        },
      })
    ) : (
      <></>
    )
  }
  return null
}

function forEachChildDeep(
  children: React.ReactNode[],
  onChild: (el: React.ReactElement) => boolean
) {
  for (const child of children) {
    if (!React.isValidElement(child)) continue
    if (!onChild(child)) continue
    // TODO react 19 doesn't like child.props
    const childProps = child.props as unknown as any
    if (childProps.children) {
      forEachChildDeep(React.Children.toArray(childProps.children), onChild)
    }
  }
}
