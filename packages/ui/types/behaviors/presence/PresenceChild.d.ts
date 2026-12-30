import * as React from 'react';
import type { AnimatePresenceProps, VariantLabels } from './types.js';
interface PresenceChildProps {
    children: React.ReactElement<any>;
    isPresent: boolean;
    onExitComplete?: () => void;
    initial?: false | VariantLabels;
    custom?: AnimatePresenceProps['custom'];
    presenceAffectsLayout?: boolean;
    passThrough?: boolean;
}
export declare const PresenceChild: React.MemoExoticComponent<({ children, initial, isPresent, onExitComplete, presenceAffectsLayout, custom, passThrough, }: PresenceChildProps) => React.JSX.Element>;
export {};
//# sourceMappingURL=PresenceChild.d.ts.map