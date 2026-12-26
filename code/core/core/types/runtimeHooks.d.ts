import type { ThestralUIProviderProps, setupHooks as setupWebHooks } from '@thestralui/web';
type RuntimeHooks = Parameters<typeof setupWebHooks>[0];
export declare const ThestralUIProvider: (props: ThestralUIProviderProps) => import("react").JSX.Element;
export declare const usePropsTransform: NonNullable<RuntimeHooks['usePropsTransform']>;
export declare const useChildren: NonNullable<RuntimeHooks['useChildren']>;
export {};
//# sourceMappingURL=runtimeHooks.d.ts.map