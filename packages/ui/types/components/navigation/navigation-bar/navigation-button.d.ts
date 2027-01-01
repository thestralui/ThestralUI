import { type ReactNode, type SyntheticEvent } from 'react';
import type { ColorValue, TextStyle, TextLayoutEvent, GestureResponderEvent, PressableProps, StyleProp, ViewStyle } from '../../../styling/ports/native-host.js';
export type { ColorValue, GestureResponderEvent, StyleProp, TextLayoutEvent, TextStyle, ViewStyle, };
export type PressEvent = GestureResponderEvent | SyntheticEvent<React.ComponentRef<'span'>>;
type Props = Pick<PressableProps, 'accessibilityLabel' | 'accessibilityState' | 'accessibilityRole' | 'disabled' | 'testID'> & {
    children: ReactNode;
    onPress: (event: PressEvent) => void;
    onLongPress?: PressableProps['onLongPress'];
    onFocusChange?: (focused: boolean) => void;
    /** A smaller Android surface inside the hit target draws its own state layer. */
    onInsetPressChange?: (pressed: boolean) => void;
    style?: StyleProp<ViewStyle>;
    prominent?: boolean;
    selected?: boolean;
    current?: boolean;
    revealInTabStrip?: boolean;
    onReveal?: (node: unknown) => void;
    circular?: boolean;
    /** Keep the native ripple visible over an opaque inset icon. */
    foregroundRipple?: boolean;
    /** Mask Android state layers without imposing a fixed size on text actions. */
    clipAction?: boolean;
    /** Keep the Android ripple mask concentric with a rounded portrait. */
    clipRadius?: number;
    tonal?: boolean;
    foregroundColor?: string;
    href?: string;
    render?: React.ReactElement;
};
/** A shared state layer for the drawn bar, sidebar and tab destinations. */
export declare function NavigationButton({ children, onPress, onFocusChange, onInsetPressChange, style, prominent, selected, current, revealInTabStrip, onReveal, circular, foregroundRipple, clipAction, clipRadius, tonal, foregroundColor, href, render, ...props }: Props): import("react").JSX.Element;
//# sourceMappingURL=navigation-button.d.ts.map