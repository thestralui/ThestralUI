import { animationPresets, type AnimationsConfig } from '@thestralui/ui/styling/motion/index';
import type { CreateAnimationsOptions } from '../../setup/motion/react-native/types.js';
export declare function createAnimations<A extends AnimationsConfig>(animations: A, _options?: CreateAnimationsOptions): {
    readonly animations: A;
    readonly needsCustomComponent: true;
    readonly inputStyle: 'value';
    readonly outputStyle: 'inline';
    readonly avoidReRenders: true;
    readonly useAnimations: () => never;
};
export declare const animationsReactNative: ReturnType<typeof createAnimations<typeof animationPresets>>;
export { animationsReactNative as animations };
//# sourceMappingURL=rn.compiler.d.ts.map