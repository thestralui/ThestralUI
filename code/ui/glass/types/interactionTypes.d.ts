import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { MenuItem } from './menuModel.js';
type InteractionProps = {
    children: ReactNode;
    items: readonly MenuItem[];
    /** Localized name for the Android hold action, including menus with deferred items. */
    accessibilityLabel?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
};
export type ContextMenuProps = InteractionProps & {
    /** Optional content to display in the lifted preview. The child supplies the default preview. */
    preview?: ReactNode;
    /** Called after the user taps the preview and the menu closes. */
    onCommit?: () => void;
    commitLabel?: string;
};
export type EditMenuProps = InteractionProps & {
    /** Represents the selection as plain text for the standard Copy command. */
    selectedText?: string;
    /** Localized Copy action for drawn menus. UIKit supplies its own translation. */
    copyLabel?: string;
};
export type SelectableTextProps = Omit<import('@thestralui/core').GetProps<typeof import('@thestralui/core').Text>, 'children' | 'render'> & {
    children: string;
};
export {};
//# sourceMappingURL=interactionTypes.d.ts.map