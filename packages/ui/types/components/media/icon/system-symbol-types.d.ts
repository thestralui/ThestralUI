import type { ReactNode } from 'react';
export type SymbolEffect = 'bounce' | 'pulse' | 'replace';
export type SystemSymbolProps = {
    name: string;
    size: number;
    color?: string | object;
    weight?: 'regular' | 'medium' | 'semibold' | 'bold';
    /** A changed trigger plays one effect. A changed name can use the replace transition. */
    effect?: SymbolEffect;
    trigger?: string | number | boolean;
    children?: ReactNode;
};
//# sourceMappingURL=system-symbol-types.d.ts.map