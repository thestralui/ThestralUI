export { mediaKeyMatch } from '../helpers/mediaState.js';
import type { DebugProp, MediaQueryState, ThestralUIInternalConfig, UseMediaState, WidthHeight } from '../types.js';
export declare const configureMedia: (config: ThestralUIInternalConfig) => void;
export declare function setupMediaListeners(): void;
type MediaListener = (state: MediaQueryState) => void;
/**
 * instrumentation for the media render-count fixture. `notified` counts
 * subscriber callbacks actually invoked, which is a different number from
 * committed React renders: a woken callback re-reads its snapshot and usually
 * bails out, and the native fast path can commit a style without a render.
 */
export declare const _mediaListenerStats: {
    publishes: number;
    notified: number;
};
export declare function updateMediaListeners(): void;
type MediaState = {
    enabled?: boolean;
    keys?: Set<string> | null;
};
export type MediaEmitter = {
    mediaEmit?: (state: UseMediaState) => void;
};
export declare function setMediaShouldUpdate(ref: any, enabled?: boolean, keys?: MediaState['keys'], optimizeForFirstRender?: boolean): void;
type MediaRef = {
    keys: Set<string> | null;
    lastState: MediaQueryState;
    pendingState?: MediaQueryState;
    renderVersion: number;
    configVersion: number;
    onChange?: MediaListener;
    listeningTo?: Set<string> | null;
    proxyTarget: MediaQueryState;
    proxy: UseMediaState;
    emitter?: MediaEmitter;
    uid?: object;
    debug?: DebugProp;
    optimizeForFirstRender: boolean;
};
export declare function unindexMediaListener(ref: MediaRef): void;
export declare function createMediaSubscription(forceUpdate: () => void, emitter?: MediaEmitter, debug?: DebugProp, uid?: object): MediaRef;
export declare function updateMediaSubscription(subscription: MediaRef): void;
export declare function syncMediaSnapshot(ref: MediaRef, forceUpdate: () => void, allowNative: boolean): void;
export declare function readMediaSnapshot(ref: MediaRef, emitter?: MediaEmitter, debug?: DebugProp, uid?: object): UseMediaState;
export declare function _disableMediaTouch(val: boolean): void;
export declare function getMediaState(mediaGroups: Set<string>, layout: WidthHeight): Record<string, boolean>;
export declare function mediaKeyToQuery(key: string): string;
//# sourceMappingURL=useMedia.d.ts.map