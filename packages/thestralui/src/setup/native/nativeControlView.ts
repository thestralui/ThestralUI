import type { NativeControl } from '../constants/index'
import type { ComponentType } from 'react'
import { controlHost, selectTriggerHost, NativeLayer } from './NativeLayer'
import { createControlView } from './control-view'

export const nativeControlView: <Props extends object = any>(
  name: NativeControl
) => ComponentType<Props> = createControlView<NativeControl>(
  controlHost,
  selectTriggerHost,
  NativeLayer
)
