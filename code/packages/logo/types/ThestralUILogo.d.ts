import type { ComponentProps } from "react";
import type { JSX } from "react/jsx-runtime";
import { XStack } from "@thestralui/stacks";
type LogoProps = {
	showWords?: boolean;
	downscale?: number;
	animated?: boolean;
	color?: string;
} & ComponentProps<typeof XStack>;
export declare const ThestralUILogo: ({ showWords, downscale, animated, color, ref, ...props }: LogoProps) => JSX.Element;
export {};

//# sourceMappingURL=ThestralUILogo.d.ts.map