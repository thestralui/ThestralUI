import { type AccessibilityActionEvent, type LayoutChangeEvent } from '../../../styling/ports/native-host.js';
import type { AlertRequest, PresentationActions } from './presentation-types.js';
import { createSharing } from '../../../runtime/ports/device-share.js';
export declare function getSystemPresentation(control?: 'Alert' | 'AlertTextField' | 'ActionSheet' | 'ShareSheet'): PresentationActions | undefined;
export declare function getWindowAlert(request: AlertRequest, dark: boolean, kind?: 'alert' | 'actionSheet'): (() => Promise<import("@thestralui/contracts/system-ui/presentations").DialogResult>) | undefined;
type Handlers = ReturnType<typeof createSharing>;
export declare const getDirectShare: Handlers['getDirectShare'];
export declare const shareOptions: Handlers['shareOptions'];
export declare function shareTextActions(value: string): {
    onLayout?: ((event: LayoutChangeEvent) => void) | undefined;
    accessibilityActions: {
        name: string;
    }[];
    onAccessibilityAction(event: AccessibilityActionEvent): void;
} | undefined;
export {};
//# sourceMappingURL=presentation-host.native.d.ts.map