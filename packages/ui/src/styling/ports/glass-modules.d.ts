import type { ComponentType } from 'react'
import type { ControlHost } from '../../../../core/src/controls/decide'
import type { HostProps } from '../../../../contracts/src/system-ui/controls'
import type { Size } from '../../../../contracts/src/environment/viewport'
import type { NativeSyntheticEvent } from '../types/native'

type GlassHost<Id extends ControlHost, Props = Record<string, unknown>> = ComponentType<
  HostProps<Id> & Props
>

export function loadGlassModules(): {
  readonly usesSystemMaterial: boolean
  GlassView: GlassHost<'glass'>
  GlassContainer: GlassHost<'glassGroup'>
  NativeButton: GlassHost<'glassButton'>
  NativeWindowTint: GlassHost<
    'windowTint',
    {
      accessibilityElementsHidden: boolean
      pointerEvents: 'none'
    }
  >
  NativePageControl: GlassHost<
    'pageIndicator',
    {
      compact?: boolean
      controlLabel: string
      controlValue?: string
      controlID?: string
      count: number
      page: number
      selectionRevision: number
      direction: 'ltr' | 'rtl'
      onPageSize(event: NativeSyntheticEvent<Size>): void
      onPageChange(event: NativeSyntheticEvent<{ page: number; revision?: number }>): void
    }
  >
}
