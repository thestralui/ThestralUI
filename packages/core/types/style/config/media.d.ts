import type { MediaQueryObject } from './schema';
export declare function serializeMediaQuery(query: string | MediaQueryObject): string;
export declare function matchesMediaQuery(mediaQueries: MediaQueryObject, dimensions: {
    width: number;
    height: number;
}): boolean;
