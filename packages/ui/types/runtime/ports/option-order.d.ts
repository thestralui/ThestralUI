import type { ComponentRef } from 'react';
export declare let hasOrder: (node: unknown) => node is ReturnType<ComponentRef<'span'>['getRootNode']>;
export declare let compareOrder: (aNode: unknown, bNode: unknown) => 0 | 1 | -1;
export declare function bindOptionOrder(host: {
    hasOrder: typeof hasOrder;
    compareOrder: typeof compareOrder;
}): void;
//# sourceMappingURL=option-order.d.ts.map