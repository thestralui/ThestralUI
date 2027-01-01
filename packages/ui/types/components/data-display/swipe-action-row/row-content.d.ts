import type { Ref } from 'react';
import { View } from '../../../styling/types/native-view.js';
import type { SwipeActionRowProps } from './swipe-action-row.types.js';
export declare function RowBody({ children, label, onOpen, testID, disabled, }: SwipeActionRowProps): import("react").JSX.Element;
export declare function RowButton({ action, testID, onPress, target, }: Pick<SwipeActionRowProps, 'action' | 'testID'> & {
    onPress(): void;
    target?: Ref<View>;
}): import("react").JSX.Element;
//# sourceMappingURL=row-content.d.ts.map