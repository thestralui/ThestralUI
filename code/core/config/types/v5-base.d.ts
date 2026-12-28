import type { Shorthands } from '@thestralui/shorthands/v4';
import type { GenericSizing } from '@thestralui/web';
import { animations } from './animations-css.js';
import { type V5Fonts, type V5Media, type V5Settings, type V5Themes, type V5Tokens } from './v5-preset.js';
export * from './v5-preset.js';
export type V5DefaultConfig = {
    media: V5Media;
    shorthands: Shorthands;
    themes: V5Themes;
    tokens: V5Tokens;
    fonts: V5Fonts;
    settings: V5Settings;
    sizing: GenericSizing;
};
export declare const defaultConfig: V5DefaultConfig & {
    animations: typeof animations;
};
//# sourceMappingURL=v5-base.d.ts.map