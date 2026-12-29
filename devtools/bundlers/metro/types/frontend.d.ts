import { type CompilerTarget } from "@thestralui/compiler/core";
import Static from "@thestralui/compiler";
import type { ThestralUIOptions } from "@thestralui/compiler";
import { type MetroZeroController } from "./zeroRuntime.js";
import { type MetroCompilerDiagnostic } from "./diagnostics.js";
import { type MetroResolverConfig } from "./metroResolver.js";
export interface MetroCompilerFrontendConfig extends MetroResolverConfig {
	cacheRoot?: string;
	/** Present only for an enforced zero-runtime web build. */
	zero?: MetroZeroController | null;
	originalBabelTransformerPath: string;
	transformer?: Record<string, any>;
	thestraluiOptions?: Partial<ThestralUIOptions>;
	loadCompilerProject?: (target: CompilerTarget, platform: string | null) => Promise<MetroCompilerProject>;
	watch?: boolean;
	reportDiagnostic?: (diagnostic: MetroCompilerDiagnostic) => void;
}
export interface MetroCompilerProject extends Static.CompilerProject {}
export interface MetroCompilerScanOptions {
	dev: boolean;
	entryFiles: readonly string[];
	hot: boolean;
	platform: string | null;
	transform?: Record<string, any>;
}
export interface MetroCompilerGeneration {
	generation: string;
	moduleIds: string[];
	diagnostics: MetroCompilerDiagnostic[];
}
export interface MetroCompilerUpdate {
	changed: boolean;
	affectedIds: string[];
	generation: string | null;
}
export declare class MetroCompilerFrontend {
	#private;
	readonly config: MetroCompilerFrontendConfig;
	constructor(config: MetroCompilerFrontendConfig);
	get metroResolverVersion(): string;
	/**
	* Per-file cache accounting for the last scan. The point of these caches is
	* that one edited module leaves every other module's entry valid, and this is
	* how that is observed rather than assumed.
	*/
	get compileCacheStats(): {
		plans: {
			hits: number;
			misses: number;
			writes: number;
		};
		records: {
			hits: number;
			misses: number;
			writes: number;
		};
	};
	cacheRootFor(platform: string | null): string;
	scan(options: MetroCompilerScanOptions): Promise<MetroCompilerGeneration>;
	ensureValidCache(options: MetroCompilerScanOptions): Promise<MetroCompilerGeneration>;
	updateFile(path: string): Promise<MetroCompilerUpdate>;
	close(): Promise<void>;
}

//# sourceMappingURL=frontend.d.ts.map