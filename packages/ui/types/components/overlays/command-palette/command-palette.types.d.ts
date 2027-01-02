import type { Named } from '../../control.types.js';
import type { Open, Status, Suggestion } from '../../forms/combobox/combobox.types.js';
export type Command = Suggestion & {
    /** Label above each consecutive group of matching commands. */
    section?: string;
    /** Display hint for an existing shortcut. The app handles the keys. */
    shortcut?: string;
    run: () => void;
};
export type CommandPaletteProps = Named & Open & Status & {
    commands: readonly Command[];
    placeholder?: string;
    disabled?: boolean;
};
//# sourceMappingURL=command-palette.types.d.ts.map