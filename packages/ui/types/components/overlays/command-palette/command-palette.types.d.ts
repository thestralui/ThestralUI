import type { Named } from '../../control.types.js';
import type { Open, Status, Suggestion } from '../../forms/combobox/combobox.types.js';
export type Command = Suggestion & {
    run: () => void;
};
export type CommandPaletteProps = Named & Open & Status & {
    commands: readonly Command[];
    disabled?: boolean;
};
//# sourceMappingURL=command-palette.types.d.ts.map