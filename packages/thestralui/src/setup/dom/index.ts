/**
 * `@thestralui/core/dom` and `thestralui/dom` — standalone ThestralUI DOM.
 *
 * The entry is compile-only on web: `html.*` and `style()` are replaced by the
 * compiler, so everything exported here throws if it is reached at runtime.
 * See `index.native.ts` for the one addition native needs.
 */

export type {
  CompiledStyle,
  ConditionalCompiledStyle,
  DOMStyleProps,
  StyleDefinition,
} from './standalone'
export { style } from './standalone'
export { html } from './standaloneHtml'
