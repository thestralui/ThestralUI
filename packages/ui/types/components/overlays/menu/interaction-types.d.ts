import type { GetProps } from '../../../styling/types/types.js';
import type { Text } from '../../../styling/types/native-view.js';
export type SystemTextProps = GetProps<typeof Text>;
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from '../../../styling/ports/native-host.js';
import type { MenuItem } from './menu.model.js';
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
export type { SelectableTextProps } from '../../typography/selectable-text/selectable-text.types.js';
//# sourceMappingURL=interaction-types.d.ts.map