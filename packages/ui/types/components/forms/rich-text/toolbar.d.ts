import type { RichCommand, RichState } from '@thestralui/contracts/input/rich-text';
import type { RichTextLabels } from './rich-text.types.js';
type Props = {
    system: boolean;
    testID?: string;
    labels?: RichTextLabels;
    state: RichState;
    undo: boolean;
    redo: boolean;
    run: (command: RichCommand) => void;
};
export declare function Toolbar({ system, testID, labels, state, undo, redo, run }: Props): import("react").JSX.Element;
export {};
//# sourceMappingURL=toolbar.d.ts.map