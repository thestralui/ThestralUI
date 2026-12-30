import type { ComponentRef, SyntheticEvent } from 'react';
export declare let fieldValue: (event: {
    currentTarget: SyntheticEvent['target'];
}) => string;
export declare let moveSegment: (target: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>) => void;
export declare let pageLanguage: () => string | undefined;
export declare let calendarFocus: (target: NonNullable<ReturnType<ComponentRef<'span'>['querySelector']>>) => (key: string) => void | undefined;
export declare function bindInputControls(host: {
    fieldValue: typeof fieldValue;
    moveSegment: typeof moveSegment;
    pageLanguage: typeof pageLanguage;
    calendarFocus: typeof calendarFocus;
}): void;
//# sourceMappingURL=input-controls.d.ts.map