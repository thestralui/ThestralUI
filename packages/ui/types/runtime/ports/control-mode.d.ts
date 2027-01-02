import type { ControlSnapshot } from '@thestralui/contracts/system-ui/controls';
import type { MaterialToasts } from '@thestralui/contracts/system-ui/toasts';
import type { Presentations } from '@thestralui/contracts/system-ui/presentations';
import type { NativeControl } from '@thestralui/core/controls/decide';
import type { NativeValue, ExplicitNativePlatform } from '@thestralui/core/controls/platform';
import type { Downloader } from './device-image-requests.js';
import type { bindIndicator } from './indicator.js';
import type { copySelection } from './device-clipboard.js';
import type { createMaterialTextMetrics } from './text-metrics.js';
import type { createSelectionReveal } from './selection-reveal.js';
import type { createSharing } from './device-share.js';
import type { createSystemServices } from './device-services.js';
import type { createTransparencySource } from './transparency.js';
import type { dismissSearchKeyboard } from './navigation.js';
import type { fitNativeImage } from './image.js';
import type { measureKeyboardInset } from './device-keyboard-layout.js';
import type { nativeHistory } from './undo-history.js';
import type { observePreferences } from './device-preferences.js';
import type { openSheetSnapshot } from './restoration.js';
import type { performHaptic } from './haptics.js';
import type { requestReaderFocus } from './reader-focus.js';
import type { setReadingOrder } from './screen-reader.js';
import type { windowAlert } from './presentations.js';
type Preferences = Parameters<typeof observePreferences>[1]['modules'];
type Feedback = Parameters<typeof performHaptic>[0] & Parameters<typeof copySelection>[1];
type Symbols = {
    hasSymbol?(name: string): boolean;
    plainLabels?: boolean;
};
type ShareHost = NonNullable<ReturnType<Parameters<typeof createSharing>[1]>>;
type Material = Preferences['ThestralMaterial'] & Pick<ShareHost, 'shareText'> & Feedback & ReturnType<Parameters<typeof createTransparencySource>[0]> & ReturnType<Parameters<typeof createMaterialTextMetrics>[0]> & ReturnType<Parameters<typeof createSelectionReveal>[0]> & Parameters<typeof dismissSearchKeyboard>[2] & Parameters<typeof requestReaderFocus>[1] & Parameters<typeof setReadingOrder>[0] & Parameters<typeof openSheetSnapshot>[0] & Parameters<typeof windowAlert>[0] & {
    pageSelectionRevisions?: boolean;
    sheetLayout?: {
        maxWidth: number;
        addsNavigationInset: boolean;
    };
    prepareMenuReturn?(anchorID: string): Promise<void>;
    prepareShareText?(tag: number, value: string): Promise<void>;
    selectShareText(tag: number, value: string): Promise<void>;
};
type ToastMethods = MaterialToasts | {
    showToast?: MaterialToasts['showToast'];
    dismissToast?: undefined;
};
type Modules = {
    ThestralAppearance?: Preferences['ThestralAppearance'] & Feedback;
    ThestralBehaviours?: Parameters<typeof nativeHistory>[0] & Downloader & ReturnType<Parameters<typeof measureKeyboardInset>[5]['readBridge']> & {
        regionNames?(regions: string[], locale: string | null): string[];
    };
    ThestralComponents?: Symbols & ReturnType<Parameters<typeof fitNativeImage>[2]> & {
        circularProgress?: boolean;
        contentUnavailable?: boolean;
        linearBrush?: boolean;
        systemShapes?: boolean;
    };
    ThestralGlass?: {
        alignedSwitch?: boolean;
        buttonMenus?: boolean;
        controlGroups?: boolean;
        resolveMenuItems(request: string, children: readonly object[]): Promise<void>;
    };
    ThestralInteraction?: {
        contextMenuEvents?: boolean;
    };
    ThestralMaterial?: Material;
    ThestralMaterialControls?: Symbols & ToastMethods & {
        anchoredPopovers?: boolean;
        commandMenus?: boolean;
        tintedBlur?: boolean;
        systemColors?(dark: boolean): Record<string, string>;
        resolveMenuItems(request: string, children: string): Promise<void>;
    };
    ThestralPlaces?: ReturnType<Parameters<typeof createSystemServices>[0]>;
    ThestralPresentation?: Pick<Presentations, 'alert' | 'dismissAlert' | 'actionSheet'> & Required<Pick<ShareHost, 'share'>>;
    Burnt?: Parameters<typeof bindIndicator>[0];
};
type Capabilities = ControlSnapshot<unknown> & {
    readonly modules: Readonly<Modules>;
};
type Registration<N extends NativeControl> = {
    readonly module: N extends 'Toast' ? 'ThestralMaterialControls' : N extends 'Alert' | 'AlertTextField' | 'ActionSheet' | 'ShareSheet' ? 'ThestralPresentation' | 'ThestralMaterial' : string;
    readonly view?: string;
};
export declare let getNativeCapabilities: () => Capabilities;
export declare let resolveControl: <N extends NativeControl>(name: N, capabilities?: Capabilities) => {
    kind: 'web';
} | {
    kind: 'unavailable';
    reason: string;
} | ({
    kind: 'native';
} & Registration<N>) | ({
    kind: 'drawn';
    reason: string;
} & Registration<N>);
export declare let nativeControlFailure: (component: string, reason: string) => void;
export declare let validateNativeControls: (names?: readonly NativeControl[]) => boolean;
export declare let guardDrawnControl: (name: NativeControl, reason: string, mode?: 'native' | 'same-style') => boolean;
export declare let shouldRenderNativePlatform: (value?: NativeValue, fallback?: boolean | (() => boolean)) => ExplicitNativePlatform | null;
export declare function bindControlMode(host: {
    getNativeCapabilities: typeof getNativeCapabilities;
    resolveControl: typeof resolveControl;
    nativeControlFailure: typeof nativeControlFailure;
    validateNativeControls: typeof validateNativeControls;
    guardDrawnControl: typeof guardDrawnControl;
    shouldRenderNativePlatform: typeof shouldRenderNativePlatform;
}): void;
export {};
//# sourceMappingURL=control-mode.d.ts.map