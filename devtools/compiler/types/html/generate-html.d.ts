/**
 * Generates the regular-ThestralUI `html` namespace into
 * `packages/ui/src/styling/html/html.tsx`, from the tables.
 *
 *   bun run --cwd devtools/compiler generate:html
 *
 * It is generated rather than written because the alternative is reading the
 * tag tables at runtime, which would put `@thestralui/core/html` in `thestralui/styling`'s
 * runtime graph for every app that imports `html`. The tables are a build-time
 * contract; nothing about a tag changes while the app runs, so the element
 * defaults belong inlined in the source. A test regenerates this and fails if
 * the checked-in copy is stale.
 *
 * On web each tag is an ordinary ThestralUI component rendering the literal
 * element, so it gets the whole regular ThestralUI prop surface plus the strict
 * DOM props for that tag. On native the compiler rewrites these to the DOM
 * primitives, and where it did not run each tag renders the primitive through
 * the same kind of component: see `html.native.tsx`.
 */
export declare function generateHtmlHosts(): string;
export declare function generateHtml(): string;
/**
 * The zero-specificity reset for html.* hosts, as CSS text for the design
 * system. Every host carries `is_DOM`; the selector lists come from the
 * `display` column of the tag table so the table stays the only source, while
 * the declarations are the fixed browser-stylesheet undo. No rule sets
 * `display`: that is what leaves block vs inline to the browser.
 */
export declare function generateHtmlReset(): string;
/**
 * The native half. Each tag is the same regular ThestralUI component the web half
 * builds, rendering the native DOM primitive its backing names instead of a
 * literal element, wrapped by the runtime prop mapping in
 * `htmlRuntime.native.tsx`. The compiler still replaces all of it when it runs;
 * this is what `html.*` does in a native build where it did not.
 */
export declare function generateHtmlNative(): string;
export declare function generateDomEventPropsNative(): string;
/**
 * The standalone `thestralui/dom` namespace. Same 49 tags, but each one takes only
 * the strict DOM props for that element plus a `style` handle — no regular
 * ThestralUI style props — and every member throws, because the standalone entry
 * is compile-only on both platforms. See `standalone.ts` for why.
 */
export declare function generateStandaloneHtml(): string;
//# sourceMappingURL=generate-html.d.ts.map