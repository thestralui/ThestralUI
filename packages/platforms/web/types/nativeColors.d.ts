/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
export declare function getNativeColorFactories(platform: string): {
    PlatformColor(...args: Array<string | {
        fallback: string;
    }>): {
        resource_paths: string[];
        semantic?: undefined;
    } | {
        resource_paths?: undefined;
        semantic: string[];
    } | {
        resource_paths: string[];
        semantic?: undefined;
        fallback: string;
    } | {
        resource_paths?: undefined;
        semantic: string[];
        fallback: string;
    };
    DynamicColorIOS(colors: Record<string, unknown>): {
        dynamic: {
            light: unknown;
            dark: unknown;
            highContrastLight: unknown;
            highContrastDark: unknown;
        };
    };
};
export declare function getNativeEvaluationPlatform(os: string): {
    OS: string;
    select<T>(values: Record<string, T>): T;
};
//# sourceMappingURL=nativeColors.d.ts.map