import type { ReactNode } from 'react';
import type { ViewNonStyleProps } from './View.js';
interface SlotProps extends ViewNonStyleProps {
    children: ReactNode;
}
export declare const Slot: import("react").NamedExoticComponent<SlotProps & import("../runtime/refs/index.js").RefProp<any>>;
export declare const Slottable: (({ children }: {
    children: ReactNode;
}) => import("react").JSX.Element) & {
    displayName: string;
};
export {};
//# sourceMappingURL=Slot.d.ts.map