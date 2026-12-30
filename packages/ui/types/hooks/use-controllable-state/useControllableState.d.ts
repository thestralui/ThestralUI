import * as React from 'react';
import type { ThestralUIChangeEventDetails } from '../../styling/eventDetails.js';
type ChangeCb<T, Details extends ThestralUIChangeEventDetails> = (next: T, details?: Details) => void;
export type ControllableStateSetter<T, Details extends ThestralUIChangeEventDetails = ThestralUIChangeEventDetails> = {
    (next: React.SetStateAction<T>): void;
    (next: React.SetStateAction<T>, details: Details): void;
};
export declare function useControllableState<T, Details extends ThestralUIChangeEventDetails = ThestralUIChangeEventDetails>({ prop, defaultProp, onChange, strategy, preventUpdate, notifyOnEdit, transition, }: {
    prop?: T | undefined;
    defaultProp: T;
    onChange?: ChangeCb<T, Details>;
    strategy?: 'prop-wins' | 'most-recent-wins';
    preventUpdate?: boolean;
    /** Notify during an accepted edit even when this commit removes the control. */
    notifyOnEdit?: boolean;
    transition?: boolean;
}): [T, ControllableStateSetter<T, Details>];
export {};
//# sourceMappingURL=useControllableState.d.ts.map