import { View } from '../../../styling/types/native-view.js';
import { type GetProps } from '../../../styling/types/types.js';
import { type ReactElement } from 'react';
export type AlertSize = 'sm' | 'md' | 'lg';
export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';
export type AlertProps = Omit<GetProps<typeof View>, 'children' | 'role' | 'size' | 'title'> & {
    variant?: AlertVariant;
    size?: AlertSize;
    title?: string;
    description?: string;
    /** Decorative artwork. Include meaningful information in the message. */
    icon?: ReactElement;
    /** A separately accessible control, such as a button or link. */
    action?: ReactElement;
    role?: 'alert' | 'status';
    /** Show the dismiss button and receive its activation. */
    onDismiss?: () => void;
    /** Localized name and visible mark for the dismiss action. */
    messages?: {
        dismissLabel?: string;
        dismissMark?: string;
    };
    dismissLabel?: string;
};
export declare function createAlert(useAnnouncement: (message: string, live: 'assertive' | 'polite') => void): ({ variant, size, role, title, description, icon, action, onDismiss, messages, dismissLabel: dismissLabelProp, theme, accessibilityLabel, 'aria-label': label, ...frameProps }: AlertProps) => import("react").JSX.Element | null;
//# sourceMappingURL=alert.parts.d.ts.map