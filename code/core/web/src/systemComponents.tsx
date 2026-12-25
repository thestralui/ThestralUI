import type { ReactElement, ReactNode, Ref } from 'react'

// Native view props are shared with the platform implementation. On web the
// public components render their usual DOM trees and never mount these views.
type Frame = {
  testID?: string
  style?: unknown
  onLayout?: (event: any) => void
  ref?: Ref<any>
}
type Interactive = Frame & {
  direction?: 'ltr' | 'rtl'
  label?: string
  disabled?: boolean
  onPress?: (event: any) => void
}
export type DisclosureProps = Interactive & {
  component: 'Accordion' | 'Collapsible'
  label: string
  expanded: boolean
  locked?: boolean
}
export type SystemTabsProps = Frame & {
  value: string
  options: readonly {
    label: string
    value: string
    disabled?: boolean
    testID?: string
  }[]
  label: string
  disabled?: boolean
  direction?: 'ltr' | 'rtl'
  onValueChange: (value: string) => void
  fullWidth?: boolean
  iosSelectionStyle?: 'standard' | 'highContrast'
  typography?: object
}
export type SystemListItemProps = Interactive & {
  title: string
  subtitle?: string
  image?: string
  accessory?: 'disclosure' | 'detail' | 'checkmark' | 'none'
  checked?: boolean
  separator?: boolean
}
export type SystemProgressProps = Frame & {
  value: number | null
  label?: string
  valueLabel?: string
  tint?: string
  track?: string
}
export type SystemCardProps = Frame & {
  variant: 'filled' | 'outlined' | 'elevated'
  children?: ReactNode
}
export type SystemSeparatorProps = Frame & { vertical?: boolean; opaque?: boolean }

export type SystemControlFrameProps = Frame & { children?: ReactNode }

export function SystemControlFrame(_props: SystemControlFrameProps): ReactElement | null {
  return null
}
export function SystemProgress(_props: SystemProgressProps): ReactElement | null {
  return null
}
export function SystemDisclosure(_props: DisclosureProps): ReactElement | null {
  return null
}
export function SystemListItem(_props: SystemListItemProps): ReactElement | null {
  return null
}
export function SystemEmpty(_props: any): ReactElement | null {
  return null
}
export function SystemShape(_props: any): ReactElement | null {
  return null
}
export function SystemTextPlaceholder(_props: any): ReactElement | null {
  return null
}
export function SystemSeparator(_props: SystemSeparatorProps): ReactElement | null {
  return null
}
export function SystemCard(_props: SystemCardProps): ReactElement | null {
  return null
}
export function SystemTabs(_props: SystemTabsProps): ReactElement | null {
  return null
}
