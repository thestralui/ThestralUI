export * from '@thestralui/react-native-use-responder-events'
export { usePressEvents } from '@thestralui/react-native-use-pressable'
import type { PressResponderConfig as PressConfig } from '@thestralui/react-native-use-pressable'
import { Text as CoreText, View as CoreView } from '@thestralui/core'
import { enable } from '@thestralui/use-element-layout'
import type * as Hosts from './Hosts'
import * as Browser from '@thestralui/react-native-web-lite'
import type { PanResponderConfig } from '@thestralui/react-native-pan-responder'
import type { SyntheticEvent } from 'react'
import type {
  AnimatedValue,
  GestureResponderHandlers,
} from '@thestralui/react-native-types'

// Use the platform-backed host bindings so bundlers retain their setup when
// an application only imports these hosts and supplies a web provider.
enable()
export type View = Hosts.View
export type Text = Hosts.Text
export const View: typeof Hosts.View = CoreView as typeof Hosts.View
export const Text: typeof Hosts.Text = CoreText as typeof Hosts.Text

type Animation = {
  start(callback?: (result: { finished: boolean }) => void): void
  stop(): void
  reset(): void
}
type Animate = (
  value: AnimatedValue,
  options: {
    toValue: number | AnimatedValue
    duration?: number
    useNativeDriver?: boolean
    [option: string]: unknown
  }
) => Animation

// ResponderSystem sets the DOM host before dispatching. Its normalized
// touch payload supplies coordinates for move events.
type Contact = 'onPressStart' | 'onPressEnd' | 'onLongPress' | 'onPressMove'
type WebContact<K extends Contact> = Parameters<NonNullable<PressConfig[K]>>[0] &
  Omit<SyntheticEvent<HTMLElement>, 'nativeEvent' | 'type'> & { type?: string }

export interface PressResponderConfig extends Omit<PressConfig, Contact> {
  onPressStart?(event: WebContact<'onPressStart'>): void
  onPressEnd?(event: WebContact<'onPressEnd'>): void
  onLongPress?(event: WebContact<'onLongPress'>): void
  onPressMove?(event: WebContact<'onPressMove'>): void
}

export * from './Dimensions'

type WebSelection<T> = T extends unknown
  ? 'web' extends keyof T
    ? T['web'] | (string extends keyof T ? undefined : never)
    : undefined
  : never

export const Platform = {
  OS: 'web',

  select<T extends object>(obj: T & { web?: unknown }) {
    return obj.web as WebSelection<T>
  },
}

// The public web adapter promises a flat record. Leave the shared resolver's
// array composition intact for React Native Web callers.
export const StyleSheet: {
  create<T>(styles: T): T
  flatten(styles: unknown): Record<string, unknown>
  compose(first: unknown, second: unknown): Record<string, unknown>
  hairlineWidth: number
  absoluteFill: React.CSSProperties
  absoluteFillObject: React.CSSProperties
} = Object.assign(Browser.StyleSheet.bind(null), Browser.StyleSheet, {
  compose(first: unknown, second: unknown) {
    return Browser.StyleSheet.flatten([first, second])
  },
})

export {
  Pressable,
  ScrollView,
  Image,
  ActivityIndicator,
  TextInput,
  Switch,
} from './Controls'

export const Animated: {
  View: typeof import('./Hosts').View
  Text: typeof import('./Hosts').Text
  Value: typeof AnimatedValue
  timing: Animate
  spring: Animate
  delay(ms: number): Animation
  sequence(items: Animation[]): Animation
  parallel(items: Animation[]): Animation
  createAnimatedComponent<T>(component: T): T
} = Browser.Animated
export const PanResponder = Object.assign(() => null, {
  create(options: PanResponderConfig): {
    panHandlers: GestureResponderHandlers & {
      onClickCapture(event: SyntheticEvent): void
    }
    getInteractionHandle(): number | undefined
  } {
    const responder = Browser.PanResponder.create(options)
    return {
      panHandlers: responder.panHandlers,
      getInteractionHandle: () => responder.getInteractionHandle() ?? undefined,
    }
  },
})
export const Keyboard: {
  dismiss(): void
  addListener(name: string, listener: (event: Event) => void): { remove(): void }
  removeAllListeners(name: string): void
} = Browser.Keyboard
export const Linking: {
  canOpenURL(url: string): Promise<boolean>
  getInitialURL(): Promise<string>
  openURL(url: string, target?: string): Promise<object | void>
} = Browser.Linking
