import type { Frames } from '@thestralui/contracts/environment/frames';
type Visibility = {
    currentState: string | null | undefined;
    addEventListener(event: 'change', listener: (state: string) => void): {
        remove(): void;
    };
};
export declare let createFrameClock: (requestFrame: Frames['requestFrame'], cancelFrame: Frames['cancelFrame'], appState: () => Visibility) => Frames;
export declare function bindDeviceFrames(host: {
    createFrameClock: typeof createFrameClock;
}): void;
export {};
//# sourceMappingURL=device-frames.d.ts.map