import { getNativeCapabilities } from '../constants/index'
import { loadGlassModules } from '../native/index'
import { type ComponentType } from 'react'
import { bindSystemComponents } from '@thestralui/ui/styling/systemFrames'
import * as Native from 'react-native'
import {
  createSystemComponents,
  useRowSize,
} from '@thestralui/native/system-ui/components'
import { View, type ViewProps } from '@thestralui/ui/styling/View'
import { hooks } from './setupHooks'
import type {
  SystemControlFrameProps,
  SystemEmptyProps,
  SystemShapeProps,
  SystemTextPlaceholderProps,
} from '../platform/ui/styling/systemComponents'

const { NativeAccordion, NativeCollapsible, NativeListItem, NativeTabs, NativeSegments } =
  loadGlassModules()

export const {
  SystemEmpty,
  SystemShape,
  SystemTextPlaceholder,
}: {
  SystemEmpty: ComponentType<SystemEmptyProps>
  SystemShape: ComponentType<SystemShapeProps>
  SystemTextPlaceholder: ComponentType<SystemTextPlaceholderProps>
} = loadGlassModules()

// Yoga must lay out the inset content box. Padding on an Expo view alone
// cannot inset a UIKit or Material control that fills the view's bounds.
export function SystemControlFrame({ ref, style, ...props }: SystemControlFrameProps) {
  const Host = hooks.getBaseViews?.().View ?? View
  return <Host {...props} ref={ref} style={style} />
}

const android = () => getNativeCapabilities().platform === 'android'
const { renderProgress, renderCard, renderSeparator } = createSystemComponents(
  loadGlassModules(),
  Native,
  android,
  () => !!getNativeCapabilities().modules.ThestralComponents?.swiftDivider,
  (name) => {
    // PlatformColor is absent in the static evaluation host.
    const { PlatformColor } = require('react-native') as typeof import('react-native')
    return PlatformColor(name)
  },
  SystemControlFrame,
  (props) => <View {...props} style={props.style as ViewProps['style']} />
)

export const {
  SystemProgress,
  SystemDisclosure,
  SystemCard,
  SystemListItem,
  SystemSeparator,
  SystemTabs,
} = bindSystemComponents(
  { NativeAccordion, NativeCollapsible, NativeListItem, NativeTabs, NativeSegments },
  android,
  useRowSize,
  renderProgress,
  renderSeparator,
  renderCard
)
