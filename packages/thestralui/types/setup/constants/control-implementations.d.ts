import type { ControlSnapshot } from '@thestralui/contracts/system-ui/controls';
import { type NativeControl } from '@thestralui/core/controls/decide';
export type ControlCapabilities = ControlSnapshot<any>;
export type ControlPlatform = ControlCapabilities['platform'];
export declare const controlModules: readonly ['ThestralGlass', 'ThestralMaterial', 'ThestralMaterialControls', 'ThestralPresentation', 'ThestralInteraction', 'ThestralPlaces', 'ThestralChart', 'ThestralAppearance', 'ThestralComponents', 'ThestralBehaviours', 'ThestralWebView', 'ThestralNavigationTypography'];
type NativeImplementation<Peer extends string> = {
    readonly kind: 'native';
    readonly module: (typeof controlModules)[number] | Peer | 'react-native' | 'react-native-screens' | 'Burnt' | 'NativeMenuAdapter';
    readonly view?: string;
    readonly method?: string;
    readonly usesSystemMaterial?: boolean;
};
type Unavailable = {
    readonly kind: 'unavailable';
    readonly reason: string;
};
type DrawnImplementation<Peer extends string> = Omit<NativeImplementation<Peer>, 'kind'> & {
    readonly kind: 'drawn';
    readonly reason: string;
};
export type Mobile<Peer extends string> = NativeImplementation<Peer> | DrawnImplementation<Peer> | Unavailable;
export type Web = {
    readonly kind: 'web';
};
type PlatformEntry<Peer extends string> = Mobile<Peer> | ((capabilities: ControlCapabilities) => Mobile<Peer>);
export type Table<Peer extends string> = {
    readonly ios: PlatformEntry<Peer>;
    readonly android: PlatformEntry<Peer>;
    readonly web: Web;
};
export declare function createControlImplementations<Peer extends string>(glassModule: Peer): Readonly<Record<NativeControl, Table<Peer>>>;
export {};
//# sourceMappingURL=control-implementations.d.ts.map