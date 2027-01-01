import type { Named } from '../../control.types';
import type { Open, Status, Suggestion } from '../../forms/combobox/combobox.types';
export type Command = Suggestion & {
    run: () => void;
};
export type CommandPaletteProps = Named & Open & Status & {
    commands: readonly Command[];
    disabled?: boolean;
};
