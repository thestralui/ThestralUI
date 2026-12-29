import type { PreferenceUpdate, SystemPreferences } from '@thestralui/contracts/environment/preferences';
type Setting = 'reduceMotionChanged' | 'highTextContrastChanged' | 'darkerSystemColorsChanged' | 'boldTextChanged' | 'reduceTransparencyChanged';
type Subscription = {
    remove(): void;
};
type Accessibility = {
    addEventListener(event: Setting, receive: (enabled: boolean) => void): Subscription;
    isReduceMotionEnabled(): Promise<boolean>;
    isHighTextContrastEnabled(): Promise<boolean>;
    isDarkerSystemColorsEnabled(): Promise<boolean>;
    isBoldTextEnabled(): Promise<boolean>;
    isReduceTransparencyEnabled(): Promise<boolean>;
};
type AppearanceModule = {
    getSettings(): Promise<SystemPreferences>;
    addListener(event: 'settingsChanged', callback: (value: SystemPreferences) => void): Subscription;
};
interface Modules {
    ThestralAppearance?: AppearanceModule;
    ThestralMaterial?: {
        isBoldTextEnabled?(): boolean;
        addListener(event: 'boldTextChanged', callback: (value: {
            enabled: boolean;
        }) => void): Subscription;
    };
}
export declare let observePreferences: (receive: PreferenceUpdate, environment: {
    platform: string;
    modules: Modules;
}, readAccessibility: () => Accessibility, observeMaterialTransparency: (receive: (value: boolean) => void) => (() => void) | undefined) => () => void;
export declare function bindDevicePreferences(host: {
    observePreferences: typeof observePreferences;
}): void;
export {};
//# sourceMappingURL=device-preferences.d.ts.map