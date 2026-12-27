import {
  getNativeCapabilities,
  resolveControl,
  useIsomorphicLayoutEffect,
} from '@thestralui/constants'
import { isThestralUIElement, useMessages, useThemeScheme } from '@thestralui/core'
import type { DialogProps } from '@thestralui/dialog'
import * as React from 'react'
import { Alert } from 'react-native'

import type { AlertDialogPartStaticConfig } from './alertDialogPart'
import { ALERT_DIALOG_PART } from './alertDialogPart'

let nextAlert = 0
type AlertSession = {
  content: string
  revoked: boolean
  close?: () => void
  result?: Promise<unknown>
}
// Each native presenter has a single window. A keyed React replacement gets
// a new ref before the outgoing window's dismissal callback has run.
let departing: AlertSession | null = null

function revoke(session: AlertSession | null) {
  if (!session || session.revoked) return
  session.revoked = true
  if (session.result) departing = session
  session.close?.()
}

/**
 * Pass statically readable titles and buttons to the platform presenter. Opaque content
 * falls through to a native dialog so React can render the translation.
 */
export const useNativeAlertDialog = (
  props: DialogProps & { native?: boolean; onOpenChange: (open: boolean) => void },
  portal: React.ElementType
): React.ReactElement | null => {
  const { native, open, onOpenChange: setOpen } = props
  const messages = useMessages()
  const active = React.useRef<AlertSession | null>(null)
  const [retry, restart] = React.useReducer((revision: number) => revision + 1, 0)
  const [presenting, setPresenting] = React.useState(false)
  const mounted = React.useRef(false)
  useIsomorphicLayoutEffect(() => {
    mounted.current = true
    // StrictMode replays the mount in the same turn. Keep that session.
    if (departing === active.current && !departing?.revoked) departing = null
    return () => {
      mounted.current = false
      const session = active.current
      if (session?.result) departing = session
      queueMicrotask(() => {
        if (!mounted.current && active.current === session) revoke(session)
      })
    }
  }, [])
  const dark = useThemeScheme() === 'dark'

  let opaque = false
  let hasTrigger = false
  let title = ''
  let description = ''
  const buttons: {
    text: string
    onPress: (value?: string | undefined) => void
    style?: 'default' | 'cancel' | 'destructive'
  }[] = []

  function textFor(child: React.ReactElement) {
    const attrs = child.props as {
      children?: React.ReactNode
      accessibilityLabel?: string
      'aria-label'?: string
    }
    // A translation can consume an authored key or sit next to literal text.
    // Only transparent wrappers are safe to flatten without rendering them.
    let text = ''
    let needsRender = false
    function collect(node: React.ReactNode) {
      React.Children.forEach(node, (part) => {
        if (typeof part === 'string' || typeof part === 'number') text += part
        else if (React.isValidElement<{ children?: React.ReactNode }>(part)) {
          if (
            part.type === React.Fragment ||
            typeof part.type === 'string' ||
            isThestralUIElement(part)
          ) {
            collect(part.props.children)
          } else {
            needsRender = true
          }
        }
      })
    }
    collect(attrs.children)
    const childLabel = React.isValidElement<typeof attrs>(attrs.children)
      ? attrs.children.props
      : undefined
    const explicit =
      attrs['aria-label'] ||
      attrs.accessibilityLabel ||
      childLabel?.['aria-label'] ||
      childLabel?.accessibilityLabel
    if (needsRender && !explicit) opaque = true
    return (needsRender ? explicit : text || explicit) || ''
  }
  forEachChildDeep(React.Children.toArray(props.children), (child) => {
    if (!React.isValidElement(child)) return false
    const part = isThestralUIElement(child)
      ? (child.type.staticConfig as AlertDialogPartStaticConfig)[ALERT_DIALOG_PART]
      : undefined
    switch (part) {
      case 'trigger': {
        hasTrigger = true
        return false
      }
      case 'title': {
        title = textFor(child)
        return false
      }
      case 'description': {
        const parts = React.Children.toArray(
          (child.props as { children?: React.ReactNode }).children
        )
        const paragraphs =
          parts.length > 1 &&
          parts.every(
            (part) => isThestralUIElement(part) && part.type.staticConfig.isText
          )
        const content = paragraphs
          ? parts.map((part) => textFor(part as React.ReactElement)).join('\n')
          : textFor(child)
        description = [description, content].filter(Boolean).join('\n')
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
        const text = textFor(child) || messages[`alertDialog.${part}`]
        const owner = child.props as {
          asChild?: boolean | string
          disabled?: boolean
          'aria-disabled'?: boolean | 'true' | 'false'
          accessibilityState?: { disabled?: boolean }
          children?: React.ReactNode
          onPress?: (event: object) => void
        }
        const target =
          owner.asChild && React.isValidElement<typeof owner>(owner.children)
            ? owner.children.props
            : undefined
        // Alert.alert has no per-button disabled state. Never register an
        // unavailable command with any of the native alert presenters.
        if (
          [owner, target].some(
            (button) =>
              button?.disabled ||
              button?.accessibilityState?.disabled ||
              button?.['aria-disabled'] === true ||
              button?.['aria-disabled'] === 'true'
          )
        )
          return false
        const onPress = () => {
          const event = {
            native: true,
            defaultPrevented: false,
            preventDefault() {
              this.defaultPrevented = true
            },
          }
          try {
            target?.onPress?.(event)
            if (!event.defaultPrevented) owner.onPress?.(event)
          } finally {
            // The platform already dismissed this alert before dispatching.
            setOpen(false)
          }
        }
        buttons.push({
          style,
          text,
          onPress,
        })
        return false
      }
      default: {
        // A wrapper can turn its children into an entire title or action.
        // Only traverse known containers without first rendering them.
        if (
          !isThestralUIElement(child) &&
          typeof child.type !== 'string' &&
          child.type !== React.Fragment &&
          child.type !== portal
        ) {
          opaque = true
          return false
        }
        return true
      }
    }
  })

  const valid = !!(title || description) && !opaque
  const content = JSON.stringify([
    title,
    description,
    props.cancelable !== false,
    messages['alertDialog.ok'],
    buttons.map(({ text, style }) => [text, style]),
  ])
  const liveButtons = React.useRef(buttons)
  useIsomorphicLayoutEffect(() => {
    liveButtons.current = buttons
  })
  useIsomorphicLayoutEffect(() => {
    const current = active.current
    // Native alerts are immutable. Replace a changed presentation only after
    // dismissal is acknowledged, and reject events from the superseded one.
    if (!open || (current?.close && (!valid || current.content !== content)))
      revoke(current)
    if (!open || !native || !valid || active.current) return
    const control = resolveControl('AlertDialog')
    if (control.kind !== 'native') return
    if (departing?.result) {
      // dismissAlert acknowledges the request before Android posts onDismiss.
      // Wait for the original presentation to settle and read fresh props.
      let waiting = true
      const resume = () => {
        if (waiting) restart()
      }
      void departing.result.then(resume, resume)
      return () => {
        waiting = false
      }
    }
    const session: AlertSession = { revoked: false, content }
    active.current = session
    setPresenting(true)
    let completed = false
    const complete = (action: (() => void) | 'failed') => {
      if (completed) return
      completed = true
      if (departing === session) departing = null
      active.current = null
      if (!mounted.current) return
      setPresenting(false)
      // A close followed by a reopen can race the OS dismissal callback.
      // A revoked action must never reach either logical presentation.
      if (session.revoked) return restart()
      // A rejected request never showed a window. Retrying it could loop.
      if (action === 'failed') return setOpen(false)
      try {
        action()
      } finally {
        // The OS already closed the alert. Reconcile the owner's next open
        // value even when it stays true because the owner declined dismissal.
        restart()
      }
    }
    const finish = () => complete(() => setOpen(false))
    const actions = buttons.map((button, index) => ({
      ...button,
      onPress: () =>
        complete(() => {
          const live = liveButtons.current[index]
          // RN's legacy Alert cannot be dismissed by the owner. A stale
          // command must never invoke a different action in the same slot.
          if (live?.style === button.style && live?.text === button.text) live.onPress()
          else setOpen(false)
        }),
    }))
    if (!actions.length)
      actions.push({ text: messages['alertDialog.ok'], onPress: finish })
    const cancelable = props.cancelable !== false
    const { modules, platform } = getNativeCapabilities()
    // Present from the current UIKit controller so the alert dims the
    // underlying controls, including the button that opened it.
    const uiKit = control.module === 'ThestralPresentation' && modules[control.module]
    const material = control.module === 'ThestralMaterial' && modules[control.module]
    // Older binaries cannot lock the Material window. Preserve their Back
    // and outside-tap contract by using RN's native alert for that case.
    if (uiKit || (material && (cancelable || material.dialogCancellation))) {
      const presenter = uiKit || material
      const id = `alert-${++nextAlert}`
      if (presenter.dismissAlert) session.close = () => void presenter.dismissAlert(id)
      const request = {
        id,
        title,
        message: description || undefined,
        cancelable,
        actions: actions.map(({ text, style }, index) => ({
          id: String(index),
          title: text,
          role: style === 'default' ? undefined : style,
        })),
      }
      const result = uiKit ? uiKit.alert(request) : material.dialog(request, false, dark)
      if (session.close) session.result = result
      void result.then(
        (result: { action: string | null }) => {
          const index = request.actions.findIndex(({ id }) => id === result.action)
          if (index === -1) finish()
          else actions[index].onPress()
        },
        () => {
          complete('failed')
          if (process.env.NODE_ENV !== 'production')
            console.warn('AlertDialog could not present a native alert in this window.')
        }
      )
      return
    }
    if (platform === 'android' && actions.length > 1) {
      // RN maps the last button to positive and the penultimate to negative.
      const cancel = actions.findIndex((action) => action.style === 'cancel')
      if (cancel >= 0) {
        const [action] = actions.splice(cancel, 1)
        actions.splice(actions.length - 1, 0, action)
      }
    }
    Alert.alert(title, description, actions, {
      cancelable,
      onDismiss: finish,
    })
  }, [native, open, valid, retry, content])

  if ((native && valid) || presenting) {
    function keepLayout(children: React.ReactNode): React.ReactNode {
      return React.Children.map(children, (child) => {
        if (
          !React.isValidElement<{
            children?: React.ReactNode
            accessibilityState?: { expanded?: boolean }
            __native?: boolean
            __onPress?: () => void
          }>(child)
        )
          return child
        const part = isThestralUIElement(child)
          ? (child.type.staticConfig as AlertDialogPartStaticConfig)[ALERT_DIALOG_PART]
          : undefined
        if (part === 'trigger')
          return React.cloneElement(child, {
            __native: true,
            accessibilityState: { ...child.props.accessibilityState, expanded: !!open },
            __onPress: () => {
              if (valid) setOpen(true)
            },
          })
        if (part || child.type === portal) return null
        if (!child.props.children) return child
        return React.cloneElement(child, undefined, keepLayout(child.props.children))
      })
    }
    return <>{hasTrigger && keepLayout(props.children)}</>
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
