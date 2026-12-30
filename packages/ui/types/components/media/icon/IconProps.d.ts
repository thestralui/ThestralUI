import type { FontSizeTokens, GetFinalProps, SizeTokens, StackStyleBase } from '../../../styling/types/types.js';
import type { ComponentProps } from 'react';
import type { Svg } from '../../../runtime/ports/vector.js';
type SvgProps = ComponentProps<typeof Svg> & Pick<ComponentProps<'svg'>, 'style'>;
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
export {};
//# sourceMappingURL=IconProps.d.ts.map