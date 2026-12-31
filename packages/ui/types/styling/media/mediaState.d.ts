import type { MediaQueries, MediaQueryState } from '../types/types.js';
export declare let mediaState: MediaQueryState;
export declare const setMediaState: (next: MediaQueryState) => void;
export declare const mediaQueryConfig: MediaQueries;
export declare const getMedia: () => MediaQueryState;
export declare function setMediaQueries(media: MediaQueries): void;
export declare const getMediaQueries: () => MediaQueries;
export declare function mediaKeyMatch(key: string, dimensions: {
    width: number;
    height: number;
}): boolean;
//# sourceMappingURL=mediaState.d.ts.map