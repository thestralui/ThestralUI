import type { ReactNode } from 'react';
import type { CardMoveOptions } from '../../../behaviors/gestures/useCardMove.js';
export type { AppCommand } from '../../../behaviors/commands/CommandScope.js';
export type { RowAction } from '../../../behaviors/gestures/behaviourTypes.js';
export interface CardInteractionProps extends CardMoveOptions {
    children: ReactNode;
    testID?: string;
}
//# sourceMappingURL=card-interaction.types.d.ts.map