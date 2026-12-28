export interface MetroBabelTransformArgs {
	filename: string;
	src: string;
	options: Record<string, any>;
	plugins: unknown[];
}
export interface MetroBabelTransformResult {
	ast: Record<string, any>;
	metadata?: Record<string, any>;
	functionMap?: unknown;
	[key: string]: unknown;
}
export interface CompiledMetroModule {
	code: string;
	map: Record<string, any>;
	result: MetroBabelTransformResult;
}
export declare function compileWithUserBabel(transformerPath: string, args: MetroBabelTransformArgs): Promise<CompiledMetroModule>;
export declare function userBabelCacheKey(transformerPath: string): string;

//# sourceMappingURL=babel.d.ts.map