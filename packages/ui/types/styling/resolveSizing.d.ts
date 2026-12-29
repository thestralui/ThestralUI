import { type ResolvedSizing } from '@thestralui/core/style/expand/sizing';
export type { ResolvedSizing } from '@thestralui/core/style/expand/sizing';
import type { ComponentSize, Font, Fonts, GenericFont, GenericSizing, ThestralUIConfig, TokensParsed } from './types/types.js';
/** the env slice resolveSizing reads: a styled.dynamic env or hand-built */
export type SizingEnv = {
    sizing: GenericSizing;
    fonts: ThestralUIConfig['fonts'];
    tokens: TokensParsed;
    font?: [Fonts] extends [never] ? GenericFont : Font;
};
import { defaultSizing } from '@thestralui/core/style/expand/sizing';
export { defaultSizing };
/**
 * a size name -> its rung resolved to pixels, against the sizing in `env`.
 * `true`/absent resolve to the default rung, `false` to no styles. Without
 * an env (plain render code, no styled.dynamic callback) it reads the active
 * config and default font: a sync global read, not a subscription, so static
 * sizes never re-render on media or theme changes. Unknown names resolve to
 * no styles, exactly like a miss in the old static tables: numeric sizes and
 * cascaded values pass through variants that do not know them, and must never
 * throw. A rung pointing at missing tokens is a broken config: it warns in
 * development and resolves to no styles.
 */
export declare function resolveSizing(size: false, env?: SizingEnv): undefined;
export declare function resolveSizing(size: ComponentSize | true | undefined, env?: SizingEnv): ResolvedSizing;
export declare function resolveSizing(size: ComponentSize | boolean | undefined, env?: SizingEnv): ResolvedSizing | undefined;
//# sourceMappingURL=resolveSizing.d.ts.map