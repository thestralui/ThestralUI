import type { ReactElement, Ref } from 'react';
export type SystemLabelProps = {
    text: string;
    typography?: 'body' | 'badge' | 'link' | 'bodyLarge';
    href?: string;
    dark?: boolean;
    accessible?: boolean;
    heading?: boolean;
    accessibilityLabel?: string;
    nativeID?: string;
    testID?: string;
    ref?: Ref<any>;
    style?: unknown;
    onLayout?: (event: any) => void;
};
export declare let SystemLabel: (_props: SystemLabelProps) => ReactElement | null;
export declare function bindSystemLabelHost(hosts: {
    SystemLabel: typeof SystemLabel;
}): void;
//# sourceMappingURL=systemLabel.d.ts.map