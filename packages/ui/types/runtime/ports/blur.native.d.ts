import type { Effects } from '@thestralui/contracts/system-ui/effects';
export declare let loadBlur: <Host>() => Pick<Effects<Host>, 'BlurTargetView' | 'BlurView'> | undefined;
export declare function bindBlurNative(host: {
    loadBlur: typeof loadBlur;
}): void;
//# sourceMappingURL=blur.native.d.ts.map