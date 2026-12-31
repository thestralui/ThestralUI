import type { CreateThestralUIProps, InferThestralUIConfig, ThestralUIInternalConfig } from '@thestralui/ui/styling/types/types';
export declare function installThestralUIConfig(config: ThestralUIInternalConfig): ThestralUIInternalConfig;
type CheckDesign<Conf> = Conf extends {
    settings: {
        design: infer D extends object;
    };
} ? {
    settings: {
        design: Record<Exclude<keyof D, 'ios' | 'android'>, never>;
    };
} : unknown;
export declare function createThestralUI<Conf extends CreateThestralUIProps>(configIn: Conf & CheckDesign<Conf>): InferThestralUIConfig<Conf>;
export {};
//# sourceMappingURL=createThestralUI.d.ts.map