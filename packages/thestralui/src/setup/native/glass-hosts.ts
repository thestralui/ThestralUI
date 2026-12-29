import type { ComponentType } from 'react'

// Each alias creates a lazy host component without loading the module registry.
const names = {
  GlassView: 'Glass',
  GlassContainer: 'GlassGroup',
  NativeButton: 'GlassButton',
  NativeWindowTint: 'SystemWindowTint',
  NativePageControl: 'PageIndicator',
  NativeProgress: 'Progress',
  NativeAccordion: 'Accordion',
  NativeCollapsible: 'Collapsible',
  NativeListItem: 'ListItem',
  NativeCard: 'Card',
  SystemEmpty: 'Empty',
  SystemShape: 'Shape',
  SystemTextPlaceholder: 'TextPlaceholder',
  NativeDivider: 'Separator',
  NativeTabs: 'Tabs',
  NativeSegments: 'SystemSegmentedControl',
} as const
type Alias = keyof typeof names
export type GlassHosts = Record<Alias, ComponentType<any>>

export function createGlassHosts(
  nativeControlView: (name: (typeof names)[Alias]) => ComponentType<any>
): GlassHosts {
  const hosts = {} as GlassHosts
  for (const alias of Object.keys(names) as Alias[])
    hosts[alias] = nativeControlView(names[alias])
  return hosts
}
