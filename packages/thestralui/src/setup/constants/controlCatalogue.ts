import type { NativeControl } from '@thestralui/core/controls/decide'
import {
  createControlImplementations,
  type Table,
} from '@thestralui/native/system-ui/controls'
import { expoModules } from '@thestralui/expo-modules/registry'

export type Peer = (typeof expoModules)[keyof typeof expoModules]

// Capability reads and diagnostic listeners do not need the control catalogue.
export const controlImplementations: Readonly<Record<NativeControl, Table<Peer>>> =
  createControlImplementations<Peer>(expoModules.glass)
