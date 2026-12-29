import type { Frames } from '@thestralui/contracts/environment/frames';
import type { getBrowserWindow } from './browserMedia.js';
export declare let ThestralUIProvider: {
    view: typeof getBrowserWindow;
};
export declare let createFrontendViews: (kind: 'host') => Pick<Frames, 'requestFrame' | 'cancelFrame'> & {
    view: typeof getBrowserWindow;
};
export declare function bindWebEnvironmentComponentHost(host: {
    ThestralUIProvider: typeof ThestralUIProvider;
    createFrontendViews: typeof createFrontendViews;
}): void;
//# sourceMappingURL=component-host.d.ts.map