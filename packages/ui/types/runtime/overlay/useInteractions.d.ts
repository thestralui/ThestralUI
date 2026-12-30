import type { HTMLProps } from 'react';
import type { Anchor, ElementProps, Host } from './interaction-types.js';
export declare function useInteractions(propsList: Array<ElementProps | void>): {
    getReferenceProps: (userProps?: HTMLProps<Anchor>) => Record<string, any>;
    getFloatingProps: (userProps?: HTMLProps<Host>) => Record<string, any>;
    getItemProps: (userProps?: HTMLProps<Host>) => Record<string, any>;
};
//# sourceMappingURL=useInteractions.d.ts.map