import type { NativeControl } from './controlDecisions'
import { createControlImplementations, type Table } from './controlHosts'
import { expoModules } from './registry'

export type Peer = (typeof expoModules)[keyof typeof expoModules]

// Capability reads and diagnostic listeners do not need the control catalogue.
export const controlImplementations: Readonly<Record<NativeControl, Table<Peer>>> =
  createControlImplementations<Peer>(expoModules.glass)
