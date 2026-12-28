export type NativePlatform = 'web' | 'mobile' | 'android' | 'ios';
export type ExplicitNativePlatform = Exclude<NativePlatform, 'mobile'>;
export type NativeValue<Target extends NativePlatform = NativePlatform> = boolean | Target | Target[];
export declare function selectNativePlatform(nativeProp: NativeValue | undefined, platform: ExplicitNativePlatform): ExplicitNativePlatform | null;
//# sourceMappingURL=nativePlatform.d.ts.map