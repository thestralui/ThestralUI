import { type ReactNode, type SyntheticEvent } from 'react';
import type { GestureResponderEvent, PressableProps, StyleProp, ViewStyle } from 'react-native';
import type { NavigationPressEvent } from './tabRouter.js';
type PressEvent = GestureResponderEvent | SyntheticEvent<HTMLElement>;
export declare function isTabPress(event: PressEvent): event is NavigationPressEvent;
type Props = Pick<PressableProps, 'accessibilityLabel' | 'accessibilityState' | 'accessibilityRole' | 'disabled' | 'testID'> & {
    children: ReactNode;
    onPress: (event: PressEvent) => void;
    onLongPress?: PressableProps['onLongPress'];
    onFocusChange?: (focused: boolean) => void;
    style?: StyleProp<ViewStyle>;
    prominent?: boolean;
    selected?: boolean;
    revealInTabStrip?: boolean;
    circular?: boolean;
    tonal?: boolean;
    foregroundColor?: string;
    href?: string;
};
/** A shared state layer for the drawn bar, sidebar and tab destinations. */
export declare function NavigationButton({ children, onPress, onFocusChange, style, prominent, selected, revealInTabStrip, circular, tonal, foregroundColor, href, ...props }: Props): import("react").JSX.Element;
export {};
//# sourceMappingURL=NavigationButton.d.ts.map