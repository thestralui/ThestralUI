import type { ComponentType } from 'react';
import type { MenuItem } from './menuModel.js';
import type { GlassButtonProps } from './types.js';
type ButtonProps = Omit<GlassButtonProps, 'menu' | 'menuTrigger' | 'menuSelection'>;
export type PullDownButtonProps = Omit<ButtonProps, 'items'> & {
    items: readonly MenuItem[];
};
export type PopUpOption = {
    value: string;
    title: string;
    systemImage?: string;
    disabled?: boolean;
};
export type PopUpButtonProps = ButtonProps & {
    value: string;
    options: readonly PopUpOption[];
    onValueChange: (value: string) => void;
};
export declare function createMenuButtons(GlassButton: ComponentType<GlassButtonProps>, usesUIKitButton: boolean): {
    PullDownButton: ({ items, ...props }: PullDownButtonProps) => import("react").JSX.Element;
    PopUpButton: ({ value, options, onValueChange, ...props }: PopUpButtonProps) => import("react").JSX.Element;
};
export {};
//# sourceMappingURL=menuButtonParts.d.ts.map