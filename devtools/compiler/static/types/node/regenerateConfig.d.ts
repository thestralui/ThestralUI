import type { ThestralUIOptions } from '@thestralui/types';
import type { BundledConfig } from './bundleConfig.js';
/**
 * Sort of a super-set of bundleConfig(), this code needs some refactoring ideally
 */
export declare function regenerateConfig(thestraluiOptions: ThestralUIOptions, configIn?: BundledConfig | null, rebuild?: boolean): Promise<void>;
export declare function regenerateConfigSync(thestraluiOptions: ThestralUIOptions, config: BundledConfig): void;
export declare function generateThestralUIThemes(thestraluiOptions: ThestralUIOptions, force?: boolean): Promise<boolean | undefined>;
//# sourceMappingURL=regenerateConfig.d.ts.map