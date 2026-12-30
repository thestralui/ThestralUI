import type { FunctionComponent, ReactNode } from 'react';
import type { ComponentHost } from './component-host.js';
export declare let createFrontendViews: ((kind: 'host') => ComponentHost) & ((kind: 'select') => {
    option: FunctionComponent<{
        value: string;
        children?: ReactNode;
    }>;
    optgroup: FunctionComponent<{
        label: string;
        children?: ReactNode;
    }>;
});
export declare function bindFrontend(host: {
    createFrontendViews: typeof createFrontendViews;
}): void;
//# sourceMappingURL=frontend.d.ts.map