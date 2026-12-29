import { type GrammarSourceConfig } from '@thestralui/core/style-grammar/tooling';
export declare const TAILWIND_VERSION = "4.3.0";
export declare const TAILWIND_VIRTUAL_ID = "virtual:thestralui-tailwind.css";
export declare const TAILWIND_RESOLVED_ID = "\0virtual:thestralui-tailwind.css";
export declare function wrapWithThestralUILayer(css: string): string;
export declare function isThestralUICoreResetCSS(id: string): boolean;
export type TailwindScannerState = ReturnType<typeof createTailwindScannerState>;
export type TailwindWatchEvent = 'create' | 'update' | 'delete';
/**
 * The official Tailwind scanner and compiler, owned by `@thestralui/vite-plugin/tailwind`.
 *
 * It compiles only the candidates ThestralUI's own grammar does not claim: claimed
 * candidates already became ThestralUI atoms through the shared renderer, so emitting
 * them again would duplicate the rules and hand the cascade to whichever landed
 * last. There is no style-mode gate here — the state exists because the app
 * imported the Tailwind plugin.
 */
export declare function createTailwindScannerState(): {
    clear: () => void;
    configure: (nextRoot: string, nextGeneration: number, config: GrammarSourceConfig | null | undefined, onDependency: (file: string) => void, onSourceGlob?: (glob: string) => void) => Promise<boolean>;
    removeSource: (id: string) => Promise<boolean>;
    scanSource: (id: string, source: string) => Promise<boolean>;
    readonly enabled: boolean;
    readonly css: string;
    readonly candidateCount: number;
};
export declare function updateTailwindForWatchChange(state: TailwindScannerState, id: string, event: TailwindWatchEvent, configure: () => Promise<boolean>): Promise<boolean>;
//# sourceMappingURL=state.d.ts.map