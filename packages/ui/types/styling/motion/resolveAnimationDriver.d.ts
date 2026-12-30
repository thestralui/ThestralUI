import type { AnimationDriverLike, ComponentContextI, ThestralUIInternalConfig } from '../types/types.js';
/**
 * Resolves a value that might be an animation driver or a multi-driver config
 * object like { default: motionDriver, css: cssDriver } into a driver.
 */
export declare function resolveAnimationDriver(driver: AnimationDriverLike | Record<string, AnimationDriverLike> | null | undefined): AnimationDriverLike | null;
export declare function selectAnimationDriver(props: {
    animatedBy?: string | null;
}, config: ThestralUIInternalConfig, componentContext: ComponentContextI): AnimationDriverLike | null;
//# sourceMappingURL=resolveAnimationDriver.d.ts.map