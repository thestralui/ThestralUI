type Compose = <E extends object>(first: ((event: E) => void) | undefined, second: (event: E) => void) => ((event: E) => void) | undefined;
export declare function createPointerEvents(composeEventHandlers: Compose): (props: any, viewProps: any) => void;
export {};
//# sourceMappingURL=pointer-capture.d.ts.map