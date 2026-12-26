import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/web'
import {
  Dimensions,
  Text,
  Pressable,
  View,
  usePressEvents,
  useResponderEvents,
  StyleSheet,
  Animated,
  PanResponder,
  Keyboard,
  Linking,
} from '@thestralui/react-native-web'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { useRef } from 'react'

export { Dimensions, StyleSheet, Animated, PanResponder, Keyboard, Linking }
const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const log: string[] = []
export const samples: unknown[] = []
const record = (name: string) => () => {
  log.push(name)
}
const start = () => {
  log.push('start')
  return true
}

function Shared() {
  const ref = useRef(null)
  useResponderEvents(ref, {
    onStartShouldSetResponder: start,
    onResponderGrant: record('grant'),
  })
  useResponderEvents(ref, { onMoveShouldSetResponder: () => false })
  return (
    <div id="shared" ref={ref}>
      Shared
    </div>
  )
}
function Mouse() {
  const ref = useRef(null)
  useResponderEvents(ref, {
    onStartShouldSetResponder: () => true,
    onResponderGrant(event) {
      const { nativeEvent: e } = event
      samples.push([
        Reflect.get(e, 'pageX'),
        Reflect.get(e, 'pageY'),
        Array.from(e.changedTouches, (t) => t.identifier),
      ])
      event.preventDefault()
    },
    onResponderMove: record('move'),
    onResponderRelease: record('end'),
    onResponderTerminate: record('cancel'),
  })
  return (
    <div id="mouse" ref={ref}>
      Mouse
    </div>
  )
}
function Selectable() {
  const ref = useRef(null)
  useResponderEvents(ref, {
    onSelectionChangeShouldSetResponder: () => {
      log.push('select')
      return false
    },
    onScrollShouldSetResponder: () => {
      log.push('scroll')
      return false
    },
  })
  return (
    <div id="selection" ref={ref} style={{ height: 25, overflow: 'scroll' }}>
      <div style={{ height: 200 }}>Select this sample</div>
    </div>
  )
}
function Actions() {
  const ref = useRef(null)
  const presses = usePressEvents(ref, {
    onPressStart: record('in'),
    onPressEnd: record('out'),
    onPress: record('click'),
    delayPressStart: 0,
    delayPressEnd: 0,
  })
  return (
    <View id="view" ref={ref} {...presses}>
      Save
    </View>
  )
}
export function show(withButtons = true) {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <input aria-label="Other" id="other" />
        {withButtons &&
          (
            [
              'button',
              'link',
              'checkbox',
              'radio',
              'switch',
              'tab',
              'option',
              'menuitem',
            ] as const
          ).map((role) => (
            <Pressable
              key={role}
              id={role}
              accessibilityRole={role}
              onPress={(e: { nativeEvent: unknown }) =>
                log.push(role + (e.nativeEvent ? '' : '-raw'))
              }
              onPressIn={record('down')}
              onPressOut={(e: { nativeEvent: unknown }) =>
                log.push(e.nativeEvent ? 'up' : 'up-raw')
              }
            >
              <span>{role}</span>
              {role === 'button' && <input id="edit" aria-label="Edit" />}
            </Pressable>
          ))}
        <Shared />
        <Mouse />
        <Selectable />
        <Actions />
        <View id="measure" {...{ onLayout: record('layout') }}>
          Measure
        </View>
        <Text numberOfLines={1} ellipsizeMode="head" id="truncate" width={78}>
          file-name-in-a-project.pdf
        </Text>
      </ThestralUIProvider>
    )
  )
}

export function gesture() {
  const host = document.getElementById('mouse')!
  // WebKit exposes Touch but does not allow construction. Supply the contact
  // fields directly so all engines exercise the same IDs and zero coordinates.
  const touches = [1, 21].map((identifier) => ({
    target: host,
    identifier,
    clientX: 0,
    clientY: 0,
    pageX: 0,
    pageY: 0,
  }))
  const contact = (type: string) => {
    const active = type === 'touchstart' ? touches : []
    return Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      touches: active,
      changedTouches: touches,
      targetTouches: active,
    })
  }
  const e = contact('touchstart')
  host.dispatchEvent(e)
  host.dispatchEvent(contact('touchend'))
  return { blocked: e.defaultPrevented, samples }
}
