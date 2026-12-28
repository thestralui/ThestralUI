import type { MediaQueryObject } from './styleSchema.js';
export type ConfigRevisionPart = 'media' | 'themeNames' | 'themeVariables' | 'tokens' | 'fonts' | 'shorthands';
export type ConfigRevisionParts = Readonly<Record<ConfigRevisionPart, string>>;
export interface ConfigRevisionSnapshot {
    revision: string;
    parts: ConfigRevisionParts;
}
export declare function revisionSnapshot(config: {
    media?: Record<string, MediaQueryObject>;
    themes?: Record<string, object>;
    tokensParsed?: Record<string, object | undefined>;
    fontsParsed?: Record<string, object>;
    shorthands?: Record<string, string>;
}, simpleHash: (key: string, policy: 'strict') => string): ConfigRevisionSnapshot;
//# sourceMappingURL=revisionSnapshot.d.ts.map