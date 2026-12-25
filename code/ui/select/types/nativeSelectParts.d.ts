import React, { type ReactElement } from 'react';
export declare const PartSource: React.MemoExoticComponent<({ source, register, }: {
    source: ReactElement;
    register: (source: ReactElement, key: string, part: ReactElement | null) => void;
}) => React.JSX.Element>;
export declare function collectiblePart<P extends object>(Part: React.FC<P>): React.FC<P>;
//# sourceMappingURL=nativeSelectParts.d.ts.map