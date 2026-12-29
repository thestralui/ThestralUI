import type { FontSizeTokens, GetFinalProps, SizeTokens, StackStyleBase } from '@thestralui/core';
import type { SvgProps } from './vectorProps.js';
export interface IconStyleProps extends Omit<StackStyleBase, 'strokeWidth'> {
    size?: number | FontSizeTokens;
    strokeWidth?: number | SizeTokens;
    color?: string;
}
export type NonStyleProps = Omit<SvgProps, keyof IconStyleProps> & {
    disableTheme?: boolean;
    style?: SvgProps['style'];
};
export type IconProps = GetFinalProps<NonStyleProps, IconStyleProps, {}>;
//# sourceMappingURL=IconProps.d.ts.map