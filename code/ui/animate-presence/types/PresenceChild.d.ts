import * as React from 'react';
import type { VariantLabels } from './types.js';
interface PresenceChildProps {
    children: React.ReactElement<any>;
    isPresent: boolean;
    onExitComplete?: () => void;
    initial?: false | VariantLabels;
    custom?: any;
    presenceAffectsLayout?: boolean;
    passThrough?: boolean;
}
export declare const PresenceChild: React.MemoExoticComponent<({ children, initial, isPresent, onExitComplete, presenceAffectsLayout, custom, passThrough, }: PresenceChildProps) => React.JSX.Element>;
export {};
//# sourceMappingURL=PresenceChild.d.ts.map