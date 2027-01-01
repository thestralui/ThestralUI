import { View } from '../../../styling/types/native-view.js';
import type { GlassButtonProps, GlassProps } from '../../surfaces/glass/glass.types.js';
export declare function FallbackButton(props: Parameters<typeof FallbackButtonContent>[0]): import("react").JSX.Element | null;
declare function FallbackButtonContent({ filledFrame, filterChip: _filterChip, buttonVariant: _buttonVariant, leadingSystemImage: _leadingSystemImage, materialIconFrame: MaterialIconFrame, typographyRole, size: titleSize, menu, menuTrigger, menuSelection, onMenuOpenChange: _menuOpenChange, title, titleUnderline, contentSizeCategory: _category, materialAppearance: _appearance, highlightedTint, systemImage: _symbol, systemImageSize: _symbolSize, systemImageColor, symbolEffect: _symbolEffect, compactHeight, compactWidth, matchRowHeight, imagePlacement, foregroundColor, disabledForegroundColor, shape, prominent, filled, children, tint, opaqueTint, surface, ...props }: GlassButtonProps & {
    materialIconFrame?: React.ComponentType<GlassProps & {
        pressedInk?: GlassProps['tint'];
    }>;
    filledFrame?: React.ComponentType<React.ComponentProps<typeof View> & {
        renderInsetTitle?: (padding: React.ComponentProps<typeof View>['style']) => React.ReactNode;
    }>;
    minimumTitleInset?: number;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=fallback-button.d.ts.map