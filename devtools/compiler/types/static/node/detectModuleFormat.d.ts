type ModuleFormat = 'cjs' | 'esm';
export declare function detectModuleFormat(filePath: string): ModuleFormat;
export declare function readModuleFormat(filePath: string, cache?: Map<string, ModuleFormat>): ModuleFormat;
export declare function clearFormatCache(): void;
export {};
//# sourceMappingURL=detectModuleFormat.d.ts.map