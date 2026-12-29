import type { Frames } from '@thestralui/contracts/environment/frames';
import type { Runtime } from '../runtime.js';
export type ComponentHost = Pick<Frames, 'requestFrame' | 'cancelFrame'> & {
    getOverlayRuntime(): Pick<Runtime<unknown>, 'overlay' | 'systemUi' | 'presentationContext'>;
};
export declare let ThestralUIProvider: ComponentHost;
export declare let setupHooks: () => {
    presentationContext?: object;
} | undefined;
export declare function bindComponentHost(host: {
    ThestralUIProvider: typeof ThestralUIProvider;
    setupHooks: typeof setupHooks;
}): void;
//# sourceMappingURL=component-host.d.ts.map