import type { ReactNode } from 'react';
import type { ViewNonStyleProps } from './View.js';
interface SlotProps extends ViewNonStyleProps {
    children: ReactNode;
}
export declare const Slot: import("react").NamedExoticComponent<SlotProps & import("@thestralui/compose-refs").RefProp<any>>;
export declare function Slottable({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
export declare namespace Slottable {
    var displayName: string;
}
export {};
//# sourceMappingURL=Slot.d.ts.map