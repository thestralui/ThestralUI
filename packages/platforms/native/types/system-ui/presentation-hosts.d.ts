import { type RefObject } from 'react';
export declare function createPresentationHosts<Host>(nativeControlView: (name: 'Sheet' | 'Popover' | 'Dialog') => Host): {
    sheet: {
        Host: Host;
        name: "Dialog" | "Popover" | "Sheet";
    };
    popover: {
        Host: Host;
        name: "Dialog" | "Popover" | "Sheet";
    };
    dialog: {
        Host: Host;
        name: "Dialog" | "Popover" | "Sheet";
    };
};
export declare function useAnchorTag(open: boolean | undefined, needsAnchor: boolean, anchorRef: RefObject<unknown> | null | undefined, children: unknown, readTag: (source: unknown) => number | undefined | null): number | null | undefined;
//# sourceMappingURL=presentation-hosts.d.ts.map