import { type ComponentRef, type ReactNode, type SyntheticEvent } from 'react';
import type { GestureResponderEvent, PressableProps, StyleProp, ViewStyle } from 'react-native';
import type { NavigationPressEvent } from './tabRouter.js';
import { Pressable } from './navigationPrimitives.js';
type PressEvent = GestureResponderEvent | SyntheticEvent<HTMLElement>;
export declare function isTabPress(event: PressEvent): event is NavigationPressEvent;
type Props = Pick<PressableProps, 'accessibilityLabel' | 'accessibilityState' | 'accessibilityRole' | 'disabled' | 'testID'> & {
    children: ReactNode;
    onPress: (event: PressEvent) => void;
    onLongPress?: PressableProps['onLongPress'];
    onFocusChange?: (focused: boolean) => void;
    onTabSelected?: (node: ComponentRef<typeof Pressable>) => void | (() => void);
    /** A smaller Android surface inside the hit target draws its own state layer. */
    onInsetPressChange?: (pressed: boolean) => void;
    style?: StyleProp<ViewStyle>;
    prominent?: boolean;
    selected?: boolean;
    revealInTabStrip?: boolean;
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
};
/** A shared state layer for the drawn bar, sidebar and tab destinations. */
export declare function NavigationButton({ children, onPress, onFocusChange, onTabSelected, onInsetPressChange, style, prominent, selected, revealInTabStrip, circular, foregroundRipple, clipAction, clipRadius, tonal, foregroundColor, href, ...props }: Props): import("react").JSX.Element;
export {};
//# sourceMappingURL=NavigationButton.d.ts.map