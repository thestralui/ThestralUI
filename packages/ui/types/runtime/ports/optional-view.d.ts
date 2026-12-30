import type { ComponentType } from 'react';
export declare let optionalNativeView: <Props = Record<string, unknown>>(available: unknown, ...names: [module: string, view?: string]) => ComponentType<Props> | undefined;
export declare function bindOptionalView(host: {
    optionalNativeView: typeof optionalNativeView;
}): void;
//# sourceMappingURL=optional-view.d.ts.map