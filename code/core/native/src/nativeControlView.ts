import type { NativeControl } from '@thestralui/constants'
import type { ComponentType } from 'react'
import { controlHost, selectTriggerHost } from './controlHost'
import { NativeLayer } from './NativeLayer'
import { createControlView } from './createControlView'

export const nativeControlView: <Props extends object = any>(
  name: NativeControl
) => ComponentType<Props> = createControlView<NativeControl>(
  controlHost,
  selectTriggerHost,
  NativeLayer
)
