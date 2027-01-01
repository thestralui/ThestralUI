import type { ChoiceEvent, ChoiceSnapshot } from '@thestralui/contracts/input/choice-host';
import type { Ref } from 'react';
export type AndroidChoicesProps = Omit<ChoiceSnapshot, 'revision' | 'dark' | 'textEventCount'> & {
    controlRef?: Ref<{
        focus(): void;
    }>;
    onBackspace?: () => void;
    onEvent: (event: ChoiceEvent) => void;
};
export declare function AndroidChoices(_props: AndroidChoicesProps): never;
//# sourceMappingURL=combobox.system.d.ts.map