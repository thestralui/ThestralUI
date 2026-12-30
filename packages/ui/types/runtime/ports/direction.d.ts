import type { ComponentRef } from 'react';
export declare let documentDirection: (page?: ComponentRef<'span'>['ownerDocument'] | undefined) => 'rtl' | 'ltr';
export declare let elementDirection: (node: unknown) => 'ltr' | 'rtl' | undefined;
export declare function bindDirection(host: {
    documentDirection: typeof documentDirection;
    elementDirection: typeof elementDirection;
}): void;
//# sourceMappingURL=direction.d.ts.map