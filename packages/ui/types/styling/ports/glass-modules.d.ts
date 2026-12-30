import type { ComponentType } from 'react';
import type { ControlHost } from '@thestralui/core/controls/decide';
import type { HostProps } from '@thestralui/contracts/system-ui/controls';
import type { Size } from '@thestralui/contracts/environment/viewport';
import type { NativeSyntheticEvent } from '../types/native/index.js';
type GlassHost<Id extends ControlHost, Props = Record<string, unknown>> = ComponentType<HostProps<Id> & Props>;
export declare let loadGlassModules: () => {
    readonly usesSystemMaterial: boolean;
    GlassView: GlassHost<'glass'>;
    GlassContainer: GlassHost<'glassGroup'>;
    NativeButton: GlassHost<'glassButton'>;
    NativeWindowTint: GlassHost<'windowTint', {
        accessibilityElementsHidden: boolean;
        pointerEvents: 'none';
    }>;
    NativePageControl: GlassHost<'pageIndicator', {
        compact?: boolean;
        controlLabel: string;
        controlValue?: string;
        controlID?: string;
        count: number;
        page: number;
        selectionRevision: number;
        direction: 'ltr' | 'rtl';
        onPageSize(event: NativeSyntheticEvent<Size>): void;
        onPageChange(event: NativeSyntheticEvent<{
            page: number;
            revision?: number;
        }>): void;
    }>;
};
export declare function bindStylingPortsGlassModules(host: {
    loadGlassModules: typeof loadGlassModules;
}): void;
export {};
//# sourceMappingURL=glass-modules.d.ts.map