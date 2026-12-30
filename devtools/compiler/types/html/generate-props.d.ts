/**
 * Generates src/props.ts, the strict DOM prop interfaces, from the tables.
 *
 *   bun run --cwd devtools/compiler generate:props
 *
 * The output is checked in and a test regenerates it to prove it is current, so
 * editing src/props.ts by hand fails rather than drifts. Interfaces extending
 * one base interface are the cheapest shape TypeScript has: no mapped types, no
 * conditional types, and nothing pulls React's whole `HTMLAttributes` in.
 */
export declare function generateProps(): string;
//# sourceMappingURL=generate-props.d.ts.map