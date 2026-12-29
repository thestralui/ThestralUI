import type { ReactNode } from 'react';
import type { CardMoveOptions } from './useCardMove.js';
export type { AppCommand } from './CommandScope.js';
export type { RowAction } from './gestureTypes.js';
export interface CardInteractionProps extends CardMoveOptions {
    children: ReactNode;
    testID?: string;
}
//# sourceMappingURL=behaviourTypes.d.ts.map