import type { Frames } from './frameClock.js';
type Visibility = {
    currentState: string | null | undefined;
    addEventListener(event: 'change', listener: (state: string) => void): {
        remove(): void;
    };
};
export declare function createFrameClock(requestFrame: Frames['requestFrame'], cancelFrame: Frames['cancelFrame'], appState: () => Visibility): Frames;
export {};
//# sourceMappingURL=frames.native.d.ts.map