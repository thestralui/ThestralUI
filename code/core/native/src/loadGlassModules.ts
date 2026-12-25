import { nativeControlView } from './nativeControlView'

// Declaring a component does not query the Expo registry. Keep the loader below
// both Glass and the UI primitives so neither has to import the other's skin.
type GlassHosts = Record<
  | 'GlassView'
  | 'GlassContainer'
  | 'NativeButton'
  | 'NativeWindowTint'
  | 'NativePageControl'
  | 'NativeProgress'
  | 'NativeAccordion'
  | 'NativeCollapsible'
  | 'NativeListItem'
  | 'NativeCard'
  | 'SystemEmpty'
  | 'SystemShape'
  | 'SystemTextPlaceholder'
  | 'NativeDivider'
  | 'NativeTabs'
  | 'NativeSegments',
  React.ComponentType<any>
>
const hosts: GlassHosts = {
  GlassView: nativeControlView('Glass'),
  GlassContainer: nativeControlView('GlassGroup'),
  NativeButton: nativeControlView('GlassButton'),
  NativeWindowTint: nativeControlView('SystemWindowTint'),
  NativePageControl: nativeControlView('PageIndicator'),
  NativeProgress: nativeControlView('Progress'),
  NativeAccordion: nativeControlView('Accordion'),
  NativeCollapsible: nativeControlView('Collapsible'),
  NativeListItem: nativeControlView('ListItem'),
  NativeCard: nativeControlView('Card'),
  SystemEmpty: nativeControlView('Empty'),
  SystemShape: nativeControlView('Shape'),
  SystemTextPlaceholder: nativeControlView('TextPlaceholder'),
  NativeDivider: nativeControlView('Separator'),
  NativeTabs: nativeControlView('Tabs'),
  NativeSegments: nativeControlView('SystemSegmentedControl'),
}

export function loadGlassModules(): GlassHosts {
  return hosts
}
