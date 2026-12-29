// Styling and components render browser or native hosts and call the same ref methods.
import type { ComponentType, ReactNode, Ref } from 'react'

export type MeasureInWindowOnSuccessCallback = (
  x: number,
  y: number,
  width: number,
  height: number
) => void

export interface ThestralUIElementMethods<RelativeTo = unknown> {
  measure(
    callback: (
      x: number,
      y: number,
      width: number,
      height: number,
      pageX: number,
      pageY: number
    ) => void
  ): void
  measureInWindow(callback: MeasureInWindowOnSuccessCallback): void
  measureLayout(
    relativeToNativeNode: RelativeTo,
    onSuccess: MeasureInWindowOnSuccessCallback,
    onFail?: () => void
  ): void
  focus(): void
  blur(): void
}

export interface Hosts<Host = unknown, Style = unknown> {
  View: ComponentType<HostProps<Host, Style>>
  Text: ComponentType<HostProps<Host, Style>>
  TextInput: ComponentType<
    HostProps<Host, Style> & {
      value?: string
      placeholder?: string
      onChangeText?(text: string): void
    }
  >
  Image: ComponentType<
    HostProps<Host, Style> & {
      source: number | { uri: string; width?: number; height?: number }
      onLoad?(): void
      onError?(message: string): void
    }
  >
  ScrollView: ComponentType<
    HostProps<Host, Style> & {
      horizontal?: boolean
      scrollEnabled?: boolean
      onScroll?(offset: { x: number; y: number }): void
    }
  >
  RefreshControl: ComponentType<{ refreshing: boolean; onRefresh(): void }>
  platformGradient(
    props: object,
    colors: readonly string[],
    locations?: readonly number[] | null,
    start?: readonly number[],
    end?: readonly number[]
  ): ReactNode
}

export interface HostProps<Host, Style> {
  ref?: Ref<Host>
  children?: ReactNode
  style?: Style
  testID?: string
  accessibilityLabel?: string
}
