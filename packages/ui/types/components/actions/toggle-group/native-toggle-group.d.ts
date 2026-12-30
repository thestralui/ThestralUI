import { type ThestralUIElement } from '../../../styling/types/types.js';
import * as React from 'react';
import type { ToggleGroupSingleProps } from './toggle-group.parts.js';
type Group = Omit<ToggleGroupSingleProps, 'type' | 'value' | 'defaultValue' | 'onValueChange'>;
type Multiple = {
    type: 'multiple';
    value: string[];
    onChange: (value: string[]) => void;
    onToggle: (item: string) => void;
};
type Single = {
    type: 'single';
    value: string;
    disableDeactivation?: boolean;
    onChange: (value: string) => void;
};
type Props = {
    group: Group;
    ref?: React.Ref<ThestralUIElement>;
} & (Multiple | Single);
export declare function NativeToggleGroup(props: Props): React.JSX.Element | null;
export {};
//# sourceMappingURL=native-toggle-group.d.ts.map