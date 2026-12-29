import React from 'react';
type BoundaryView<Event, Instance> = {
    [Key in 'onTouchStart' | 'onTouchEnd' | 'onTouchCancel' | 'onResponderGrant' | 'onResponderRelease' | 'onResponderTerminate']?: (event: Event) => void;
} & {
    ref?: React.Ref<Instance>;
};
type PressBoundaryProps<Event, Instance> = BoundaryView<Event, Instance> & {
    enabled?: boolean;
    stopPropagation?: boolean;
    debugName?: string | null;
};
export declare function createPressBoundary<Event, Instance>(claimExternalPressOwnership: (name?: string | null) => object, releaseExternalPressOwnership: (token: object, name?: string | null) => void, renderView: (props: BoundaryView<Event, Instance>) => React.ReactNode): (props: PressBoundaryProps<Event, Instance>) => React.ReactNode;
export {};
//# sourceMappingURL=press-boundary.d.ts.map