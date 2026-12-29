import type { Frames } from '@thestralui/contracts/environment/frames';
type Visibility = {
    currentState: string | null | undefined;
    addEventListener(event: 'change', listener: (state: string) => void): {
        remove(): void;
    };
};
export declare function createFrameClock(requestFrame: Frames['requestFrame'], cancelFrame: Frames['cancelFrame'], appState: () => Visibility): Frames;
export {};
//# sourceMappingURL=frames.d.ts.map