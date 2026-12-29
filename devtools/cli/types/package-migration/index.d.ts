type Options = {
    privateUI?: boolean;
    write?: boolean;
};
type Notice = (message: string) => void;
type Targets = Map<string, Set<string>>;
export declare function migrateSource(path: string, source: string, options?: Options, notice?: Notice, targets?: Targets): string;
export declare function migratePackages(directory: string, options?: Options): void;
export {};
//# sourceMappingURL=index.d.ts.map