import React, { type ReactElement } from 'react';
export declare const PartSource: React.MemoExoticComponent<({ source, register, }: {
    source: ReactElement;
    register: (source: ReactElement, key: string, part: ReactElement | null) => void;
}) => React.JSX.Element>;
export declare function collectiblePart<T extends React.ComponentType<any>>(Part: T): T;
export type NativeTriggerState = {
    disabled?: boolean;
    placeholder?: string;
    label?: string;
    labelledBy?: string;
};
export declare const NativeTriggerContext: React.Context<React.Dispatch<React.SetStateAction<NativeTriggerState | null>> | null>;
//# sourceMappingURL=native-select-parts.d.ts.map